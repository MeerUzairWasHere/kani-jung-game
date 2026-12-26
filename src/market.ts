import * as T from "three";
import { person, dog, vehicle, type Kind } from "./people.ts";
import { baker, neighbour, shops, residents } from "./world.ts";
import { canvas, texture, vec, pick, range } from "./art.ts";
import {
  pt,
  move,
  obstacle,
  obstacles,
  Street,
  Vitality,
  route,
  waypoint,
  clear,
  inside,
  dist,
  clamp,
  type XZ,
} from "./sim.ts";
import { Encounter, Roadside, recoil, reactPose } from "./encounter.ts";
import { Crowd } from "./crowd.ts";
import { BazaarSound } from "./audio.ts";

export const hub = pt(0, 79.4);
const targets = route.filter((p) => inside(p) && dist(p, hub) > 18);
export const turn = (a: number, b: number, dt: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, 12 * dt);
export function heading(a: XZ, b: XZ) {
  return Math.atan2(b.x - a.x, b.z - a.z);
}
export function shift(p: XZ, yaw: number, d: number) {
  return pt(p.x + Math.sin(yaw) * d, p.z + Math.cos(yaw) * d);
}
function actor(scene: T.Scene, kind: Kind | "dog", home: XZ) {
  const model = kind === "dog" ? dog() : person(kind);
  const pos = model.root.position.set(home.x, 0, home.z);
  model.root.rotation.y = heading(home, hub);
  scene.add(model.root);
  return {
    ...model,
    kind,
    sheltered: false,
    pos,
    home,
    goal: home,
    via: home as XZ,
    delay: range(0, 6),
    reroute: 0,
    fear: 0,
    away: 0,
    cooldown: 0,
    health: new Vitality(),
    stones: 0,
    action: 0,
    stuck: 0,
    offset: range(0, 15),
  };
}
export type Actor = ReturnType<typeof actor>;
function steer(
  a: Actor,
  goal: XZ,
  pace: number,
  dt: number,
  actors: Actor[],
  player: XZ,
) {
  const p = a.pos;
  a.reroute -= dt;
  if (a.reroute <= 0 || dist(p, a.via) < 0.53) {
    a.via = waypoint(p, goal);
    a.reroute = range(0.18, 0.44);
  }
  const dx = a.via.x - p.x,
    dz = a.via.z - p.z,
    d = Math.hypot(dx, dz);
  let x = dx / (d || 1),
    z = dz / (d || 1);
  // Pass on one side of stalls, poles, and parked cars.
  for (const q of obstacles) {
    if (Math.abs(p.x - q.x) > 3.4 || Math.abs(p.z - q.z) > 3.4) continue;
    const u = q.x - p.x,
      v = q.z - p.z,
      along = u * x + v * z,
      cross = u * z - v * x;
    if (along <= 0 || along > q.r + 1.21 || Math.abs(cross) > q.r + 0.39)
      continue;
    const k = (cross > 0 ? -1 : 1) * (q.r + 0.39 - Math.abs(cross)) * 1.55;
    const ox = x;
    x += k * z;
    z -= k * ox;
  }
  const l = Math.hypot(x, z) || 1;
  x *= pace / l;
  z *= pace / l;
  function avoid(q: XZ) {
    const u = p.x - q.x,
      v = p.z - q.z;
    if (Math.abs(u) > 0.82 || Math.abs(v) > 0.82) return;
    const f = Math.hypot(u, v);
    if (f > 0.001 && f < 0.82) {
      x += (u / f) * (0.82 - f) * 4;
      z += (v / f) * (0.82 - f) * 4;
    }
  }
  for (const b of actors) if (a !== b) avoid(b.pos);
  if (a.kind !== "officer") avoid(player);
  const u = p.x,
    v = p.z;
  move(p, x * dt, z * dt, 0.3, a.stuck < 1.1);
  const speed = Math.hypot(p.x - u, p.z - v) / dt;
  if (speed > 0.24)
    a.root.rotation.y = turn(a.root.rotation.y, Math.atan2(x, z), dt);
  a.stuck =
    speed < pace * 0.21 ? a.stuck + dt : Math.max(0, a.stuck - dt * 0.5);
  if (a.stuck > 1.8) {
    a.delay = 0;
    a.goal = p.clone();
    a.reroute = 0;
    a.stuck = 0;
  }
  return speed;
}
function haze(scene: T.Scene) {
  const c = canvas(128, 128),
    gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fffef5df");
  gradient.addColorStop(0.52, "#fffbef87");
  gradient.addColorStop(1, "#f5f4f000");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 128, 128);
  const map = texture(c);
  return Array.from({ length: 42 }, (_, i) => {
    const s = new T.Sprite(
      new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
    );
    scene.add(s);
    s.visible = false;
    return { s, seed: range(0, 6.28), base: range(-2, 2), offset: i / 42 };
  });
}
export class Market {
  actors: Actor[] = [];
  officers: Actor[] = [];
  vendors: Actor[] = [];
  van = vehicle(true);
  smoke: ReturnType<typeof haze>;
  encounter: Encounter;
  roadside: Roadside;
  everyone: Actor[];
  last = "";
  storm = 0;
  traffic = 0;
  radio = 1;
  crowd: Crowd;
  civilians: Actor[];
  lastSeen = pt(0, 0);

  detaining?: Actor;
  vanDiscs = [-1.24, 0, 1.24].map(() => ({ x: 0, z: 0, r: 1.06 }));
  shopPositions = shops.map((s) => s.shutter.getWorldPosition(vec()));
  constructor(scene: T.Scene) {
    for (const [x, z, ang] of [
      [-14, 54, 0.65],
      [18, 98, -2.54],
      [57, 152, 0.71],
      [-36, 112, 2.29],
      [64, 114, 0.3],
    ]) {
      if (!inside(pt(x, z))) continue;
      const car = vehicle(false);
      scene.add(car);
      car.position.set(x, 0, z);
      car.rotation.y = ang;
      for (const d of [-1.36, 0, 1.36]) {
        const p = shift(car.position, ang, d);
        obstacle(p.x, p.z, 1.05);
      }
    }
    scene.add(this.van);
    this.van.rotation.y = -2.533;
    obstacles.push(...this.vanDiscs);
    this.smoke = haze(scene);
    this.vendors = [
      actor(scene, "baker", baker),
      actor(scene, "woman", neighbour),
    ];
    const starts = [
      [-3, 77],
      [1, 77.1],
      [-4, 84],
      [4, 83.7],
      [3, 87],
      [9, 86],
      [11, 91],
      [2, 93],
      [19, 102],
      [-7, 90],
      [-11, 90],
      [-8, 68],
      [-13, 65],
      [8, 73],
      [15, 65],
      [22, 60],
      [-23, 98],
      [-14, 123],
      [-13, 16],
      [18, 39],
      [45, 69],
      [67, 116],
      [68, 171],
      [91, 190],
      [31, 165],
      [-4, 186],
      [-40, 115],
      [-31, 153],
      [28, 119],
    ];
    const civilians = starts.map(([x, z], i) =>
      actor(
        scene,
        (["coat", "man", "woman", "man"] as const)[i % 4],
        inside(pt(x, z)) ? pt(x, z) : pick(targets),
      ),
    );
    this.civilians = civilians;
    this.officers = [
      [8, 94],
      [6, 93],
      [13, 96],
      [-19, 55],
      [50, 149],
      [48, 74],
      [-51, 130],
      [14, 184],
    ].map(([x, z]) => actor(scene, "officer", pt(x, z)));
    this.actors = [
      ...civilians,
      ...this.officers,
      actor(scene, "dog", pt(-3.5, 80.2)),
      actor(scene, "dog", pt(-16, 119)),
      actor(scene, "dog", pt(38, 154)),
    ];
    for (const a of this.actors) move(a.pos, 0, 0, 0.36);
    this.roadside = new Roadside(scene);
    this.encounter = new Encounter(scene);
    this.crowd = new Crowd(hub, this.roadside.piles);
    this.everyone = [...this.actors, ...this.vendors];
  }
  // A patrol can be out of view at a distant end of the map.
  respond(player: XZ) {
    this.lastSeen = pt(player.x, player.z);
    const available = this.officers.filter(
      (o) => !this.crowd.assignments.has(o) && o.health.hp > 0,
    );
    if (available.some((o) => dist(o.pos, player) < 26 && clear(o.pos, player)))
      return;
    const backup = available.sort(
      (a, b) => dist(b.pos, player) - dist(a.pos, player),
    )[0];
    if (!backup) return;
    for (const d of [17, 11, 7])
      for (let i = 0; i < 20; i++) {
        const q = shift(player, i * 0.31416, d);
        if (inside(q) && clear(player, q, 0.3)) {
          backup.pos.set(q.x, 0, q.z);
          backup.reroute = 0;
          return;
        }
      }
  }
  update(
    dt: number,
    t: number,
    s: Street,
    p: T.Vector3,
    yaw: number,
    sound: BazaarSound,
    intro: boolean,
  ) {
    const busy = s.mood === "rush",
      gather = s.mood === "gather",
      chasing = s.pursuit === "chase";
    const pan = (q: XZ) =>
      clamp(
        ((p.x - q.x) * Math.cos(yaw) + (q.z - p.z) * Math.sin(yaw)) /
          (dist(p, q) + 0.01),
        -1,
        1,
      );
    if (this.last !== s.mood) {
      this.last = s.mood;
      this.actors.forEach((a, i) => {
        a.reroute = 0;
        if (a.kind === "officer") return;
        if (gather && i < 17) {
          a.goal = shift(hub, i * 2.4, 2.1 + (i % 5) * 0.65);
          a.delay = range(0, 2.5);
        } else if (busy && dist(a.pos, hub) < 42) {
          a.goal = pick([pt(-20, 53), pt(-24, 99), pt(29, 54), pt(27, 119)]);
          a.delay = range(0.2, 3.5);
        } else if (!intro) {
          a.delay = range(0.1, 4);
          a.goal = a.home;
        }
      });
      if (busy) {
        this.crowd.start(this.civilians);
        this.radio = 0.4;
      }
    }
    this.storm = clamp(
      this.storm + dt * (busy && s.age > 3 ? 0.26 : -0.19),
      0,
      1,
    );
    this.traffic = clamp(this.traffic + (busy ? 1 : -1) * dt * 0.125, 0, 1);
    const along = 58 - 37 * this.traffic;
    this.van.position.set(along * 0.573 - 1.9, 0, 79.4 + along * 0.82 + 1.27);
    this.vanDiscs.forEach((d, i) =>
      Object.assign(d, shift(this.van.position, -2.533, (i - 1) * 1.24)),
    );
    for (const { s: sprite, seed, base, offset } of this.smoke) {
      const f = (offset + t * 0.102) % 1;
      sprite.visible = this.storm > 0;
      if (!sprite.visible) continue;
      sprite.position.set(
        4 + base + Math.sin(seed) * f * 5 + f * 6,
        0.35 + f * (3 + base),
        86 + base + Math.cos(seed) * 5 * f,
      );
      sprite.scale.setScalar(2.4 + f * 5);
      sprite.material.opacity = this.storm * Math.sin(f * Math.PI) * 0.38;
    }
    if (!intro) {
      const available = (o: Actor) =>
        !this.crowd.assignments.has(o) && o.health.hp > 0;
      // Keep a responder for the player when both types of chase are active.
      const reserved = chasing
        ? this.officers
            .filter(available)
            .filter((o) => clear(o.pos, p))
            .sort((a, b) => dist(p, a.pos) - dist(p, b.pos))[0]
        : s.pursuit === "held"
          ? this.detaining
          : undefined;
      this.crowd.update(
        dt,
        busy,
        this.officers,
        reserved,
        (a, o) => {
          this.encounter.crowdThrow(a, o);
          if (dist(a.pos, p) < 24) sound.burst(650, 0.27, 0.13, pan(a.pos));
        },
        (a) => {
          const d = dist(a.pos, p);
          if (d < 13) sound.burst(830, 0.14, 0.26 / (1 + d * 0.25), pan(a.pos));
        },
      );
      this.encounter.update(
        dt,
        s,
        p,
        this.officers,
        this.everyone,
        sound,
        pan,
        this.officers.filter(available),
      );
    }
    this.roadside.update(p, intro);
    const closing = busy || (s.mood === "settle" && s.age < 3);
    shops.forEach((shop, i) => {
      const q = this.shopPositions[i];
      const wait = shop.isBaker ? 4.1 : shop.delay;
      const blocked =
        this.actors.some((a) => dist(a.pos, q) < 1.53) || dist(q, p) < 1.15;
      const down =
        (closing && (!(busy && s.age < wait) || shop.y > 0.23)) ||
        (shop.y > 0.23 && !closing && (s.age < wait || blocked));
      const h = down ? 2.52 : 0.22;
      if (Math.abs(h - shop.y) < 0.0001) return;
      if ((shop.y === 0.22 || shop.y === 2.52) && dist(p, q) < 22)
        sound.shutter(pan(q));
      shop.y += clamp(h - shop.y, -dt * 1.5, dt * 3.05);
      shop.shutter.scale.y = shop.y;
      shop.shutter.position.y = 2.85 - shop.y * 0.5;
    });
    for (const { wall, head, delay } of residents) {
      wall.visible = dist(p, wall.position) < 42;
      head.visible = delay === 0 || ((busy || gather) && s.age > delay);
      if (wall.visible && head.visible) {
        head.rotation.y = 0.37 * Math.sin(t * 0.72 + delay);
        head.rotation.x = 0.27 + 0.1 * Math.cos(t * 1.74);
      }
    }
    const shut = shops.some((q) => q.isBaker && q.y > 1.9);
    this.vendors.forEach((a, i) => {
      a.sheltered = shut;
      a.root.visible = !shut && dist(a.pos, p) < 65;
      if (a.fear > 0 || !a.health.hp) {
        reactPose(a, t, dt);
        return;
      }
      const target = dist(a.pos, p) < 5 ? p : this.vendors[1 - i].pos;
      a.root.rotation.y = turn(a.root.rotation.y, heading(a.pos, target), dt);
      a.animate(t + i, dt, 0);
    });
    if ((busy || chasing) && (this.radio -= dt) < 0) {
      const near = this.officers.find((o) => dist(p, o.pos) < 23);
      if (near) {
        sound.burst(1230, 0.57, 0.21, pan(near.pos));
        sound.burst(1060, 0.079, 0.035, pan(near.pos), true, 0.43);
      }
      this.radio = range(2, 5);
    }
    let visible = false,
      caught = false;
    for (const a of this.officers) {
      if (!a.health.hp || this.crowd.assignments.has(a)) continue;
      const d = dist(a.pos, p);
      if (d < 32 && clear(a.pos, p)) {
        visible = true;
        if (chasing && !a.fear && !a.action && d < 1.21) {
          caught = true;
          this.detaining = a;
        }
      }
    }
    if (visible) this.lastSeen = pt(p.x, p.z);
    this.actors.forEach((a, i) => {
      const police = a.kind === "officer",
        d = dist(p, a.pos),
        assignment = this.crowd.assignments.get(a),
        local = this.crowd.locals.get(a),
        pursue = police && !assignment && chasing && d < 50;
      const join = !local && gather && i < 17;
      if (a === this.detaining && s.pursuit === "held") {
        a.root.rotation.y = turn(a.root.rotation.y, heading(a.pos, p), dt);
        a.animate(t, dt, 0);
        a.root.children[0].children[3].rotation.x = -1.27;
        return;
      }
      a.delay -= dt;
      a.root.visible = d < 59;
      if ("carry" in a) a.carry(a.stones);
      if (a.fear > 0 || !a.health.hp) {
        recoil(a, dt);
        if (a.root.visible) reactPose(a, t + a.offset, dt);
        return;
      }
      if (local?.phase === "held" || assignment?.phase === "held") {
        const other = assignment?.local ?? local?.guard;
        if (other)
          a.root.rotation.y = turn(
            a.root.rotation.y,
            heading(a.pos, other.pos),
            dt,
          );
        a.animate(t + a.offset, dt, 0);
        if (police) a.root.children[0].children[3].rotation.x = -1.27;
        return;
      }
      if (police && a.action > 0) {
        if (!this.encounter.throwing(a))
          a.action = Math.max(0, a.action - dt * 1.45);
        if (a.root.visible) a.animate(t + a.offset, dt, 0, a.action);
        return;
      }
      a.action = Math.max(0, a.action - dt * 1.45);
      let speed = 0;
      if (assignment || local) {
        const goal = assignment ? assignment.lastSeen : local!.destination;
        const pace = assignment ? 4.72 : local!.pace;
        if (pace > 0 && dist(a.pos, goal) > 0.46)
          speed = steer(a, goal, pace, dt, this.actors, p);
        if (a.root.visible) {
          a.animate(t + a.offset, dt, speed, a.action);
          if (local?.phase === "pickup" && "stoop" in a)
            a.stoop(Math.sin((Math.PI * local.elapsed) / 0.72));
        }
        return;
      }
      if (police) {
        a.delay = 0;
        a.goal = pursue ? this.lastSeen : a.home;
      } else if (
        !intro &&
        !join &&
        a.delay <= 0 &&
        dist(a.pos, a.goal) < 0.77
      ) {
        const choices = targets.filter(
          (q) => dist(q, a.pos) < 49 && dist(q, a.pos) > 9,
        );
        a.goal = pick(choices.length ? choices : targets);
        a.delay = range(0.2, 4.1);
      }
      const pace = pursue
        ? 4.35
        : busy && dist(a.pos, hub) < 37
          ? police
            ? 3.25
            : 3.97
          : join
            ? 1.79
            : 1.12;
      if (!intro && a.delay <= 0 && dist(a.pos, a.goal) > 0.58) {
        speed = steer(a, a.goal, pace, dt, this.actors, p);
      } else if (!a.action && (join || police || intro)) {
        a.root.rotation.y = turn(
          a.root.rotation.y,
          heading(a.pos, pursue ? p : hub),
          dt,
        );
      }

      if (a.root.visible) {
        a.animate(
          t + a.offset,
          dt,
          speed,
          a.action,
          false,
          join && speed < 0.5 && i % 2 === 0,
        );
      }
    });
    if (!intro) s.tick(dt, visible, caught);
  }
}
