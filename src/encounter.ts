import * as T from "three";
import { group, mesh, vec, shadow } from "./art.ts";
import {
  capacity,
  clear,
  clamp,
  dist,
  move,
  obstacles,
  pt,
  reach,
  roadsidePiles,
  type Street,
  type XZ,
} from "./sim.ts";
import type { BazaarSound } from "./audio.ts";
import type { Actor } from "./market.ts";

const stoneShape = new T.DodecahedronGeometry(1, 0);
const gravity = 10;
type Shot = { mesh: T.Mesh; v: T.Vector3; owner: "player" | Actor; source: XZ };
const active = (a: Actor) => a.health.hp > 0 && a.fear <= 0;
const direction = (a: XZ, b: XZ) => Math.atan2(b.x - a.x, b.z - a.z);

export class Roadside {
  piles = roadsidePiles().map((q) => ({ ...q, root: new T.Group() }));
  constructor(scene: T.Scene) {
    for (const pile of this.piles) {
      const g = pile.root;
      scene.add(g);
      g.position.set(pile.x, 0, pile.z);
      for (const [i, col] of ["#847460", "#aa9783", "#736960"].entries()) {
        const stone = group(
          g,
          [-0.18, 0.17, 0.04][i],
          0,
          [0.13, 0.09, -0.17][i],
        );
        const m = mesh(stone, stoneShape, col, 0, 0.105, 0, 0.19, 0.127, 0.163);
        m.rotation.set(i * 0.18, i * 1.84, i * 0.2);
        shadow(stone, 0, 0, 0.61, 0.52);
      }
    }
  }
  nearby(p: XZ) {
    return this.piles.find(
      (q) => q.left > 0 && dist(q, p) <= reach && clear(q, p),
    );
  }
  update(p: XZ, intro: boolean) {
    for (const q of this.piles) {
      q.root.visible = !intro && q.left > 0 && dist(p, q) < 38;
      if (q.root.visible)
        q.root.children.forEach((c, i) => (c.visible = i < q.left));
    }
  }
  collect(s: Street, p: XZ) {
    const q = this.nearby(p);
    if (!q || s.stones === capacity) return;
    const n = s.pickUp(q, p);
    if (n) return { n, dir: direction(p, q) };
  }
}

// All incoming stones use the same short, swept flight steps, even on a slow frame.
export class Encounter {
  shots: Shot[] = [];
  launched = 0;
  returned = 0;
  private wait = 0;
  private everChasing = false;
  private pending?: { officer: Actor; aim: XZ; remaining: number };
  constructor(scene: T.Scene) {
    for (let i = 0; i < 12; i++) {
      const m = mesh(
        scene,
        stoneShape,
        "#574b40",
        0,
        0,
        0,
        0.108,
        0.089,
        0.097,
      );
      m.visible = false;
      this.shots.push({ mesh: m, v: vec(), source: pt(0, 0), owner: "player" });
    }
  }
  private fire(
    owner: Shot["owner"],
    o: XZ,
    y: number,
    dir: number,
    speed: number,
    vy: number,
  ) {
    const m = this.shots[this.launched++ % this.shots.length];
    m.owner = owner;
    m.source = pt(o.x, o.z);
    m.mesh.visible = true;
    m.mesh.position.set(o.x, y, o.z);
    m.v.set(Math.sin(dir) * speed, vy, Math.cos(dir) * speed);
    if (owner !== "player" && owner.kind === "officer") this.returned++;
  }
  private arc(
    owner: Shot["owner"],
    from: XZ,
    to: XZ,
    speed: number,
    height = 0,
  ) {
    const flight = Math.max(0.12, dist(from, to) / speed);
    const y = 1.57 + height;
    this.fire(
      owner,
      from,
      y,
      direction(from, to),
      speed,
      (1.09 - y) / flight + gravity * flight * 0.5,
    );
  }
  crowdThrow(from: Actor, target: Actor) {
    this.arc(from, from.pos, target.pos, 14);
  }
  // Compensate for the off-centre third-person camera. A small aim allowance
  // keeps a shield under the reticle within reach while an officer moves.
  playerThrow(p: T.Vector3, ray: T.Ray, officers: Actor[]) {
    let target: Actor | undefined,
      best = 0.165;
    for (const a of officers) {
      const d = dist(a.pos, p);
      if (!a.health.hp || d > 28 || !clear(p, a.pos)) continue;
      const center = vec(a.pos.x, 1.17, a.pos.z);
      const angle = ray.distanceToPoint(center) / ray.origin.distanceTo(center);
      if (angle < best && center.sub(p).dot(ray.direction) > 0) {
        best = angle;
        target = a;
      }
    }
    if (target) {
      this.arc("player", p, target.pos, 20, p.y);
    } else {
      const aim = ray.at(17, vec());
      const d = dist(aim, p),
        flight = Math.max(0.2, d / 19);
      this.fire(
        "player",
        p,
        p.y + 1.57,
        direction(p, aim),
        19,
        clamp((aim.y - p.y - 0.57) / flight + gravity * flight * 0.5, -11, 10),
      );
    }
    const m = this.shots[(this.launched - 1) % this.shots.length];
    // Incoming throws break a charge. Nearby officers also flinch on a miss.
    for (const a of officers) {
      const dx = a.pos.x - p.x,
        dz = a.pos.z - p.z;
      const arrival = (dx * m.v.x + dz * m.v.z) / (m.v.x ** 2 + m.v.z ** 2);
      if (arrival < 0 || arrival > 1.45 || !clear(p, a.pos)) continue;
      const lateral = Math.hypot(dx - m.v.x * arrival, dz - m.v.z * arrival);
      const y =
        m.mesh.position.y + m.v.y * arrival - gravity * arrival ** 2 * 0.5;
      if (lateral < 2.45 && y > -0.5 && y < 3.7)
        this.scare(a, p, 0.82 + arrival * 0.65);
    }
  }
  private scare(a: Actor, from: XZ, seconds: number) {
    a.fear = Math.max(a.fear, seconds);
    a.away = direction(from, a.pos);
    a.reroute = 0;
    a.action = 0;
    if (this.pending?.officer === a) this.pending = undefined;
  }
  private counter(
    dt: number,
    s: Street,
    p: XZ,
    officers: Actor[],
    sound: BazaarSound,
    pan: (q: XZ) => number,
  ) {
    if (s.pursuit !== "chase") {
      if (this.pending) this.pending.officer.action = 0;
      this.pending = undefined;
      this.everChasing = false;
      for (const m of this.shots)
        if (m.owner !== "player" && m.owner.kind === "officer")
          m.mesh.visible = false;
      return;
    }
    if (!this.everChasing) {
      this.everChasing = true;
      this.wait = 0.35;
    }
    this.wait -= dt;
    if (this.pending) {
      const { officer: a, aim } = this.pending;
      if (!active(a) || !clear(a.pos, p) || dist(p, a.pos) > 27) {
        a.action = 0;
        this.pending = undefined;
        return;
      }
      this.pending.remaining -= dt;
      a.root.rotation.y = direction(a.pos, aim);
      a.action = 0.47 + Math.max(0, this.pending.remaining) * 0.72;
      if (this.pending.remaining <= 0) {
        this.arc(a, a.pos, aim, 14);
        sound.burst(830, 0.3, 0.17, pan(a.pos));
        this.pending = undefined;
      }
    } else if (this.wait <= 0) {
      const a = officers.find((a) => {
        const d = dist(p, a.pos);
        return (
          active(a) && a.cooldown <= 0 && d >= 4.6 && d < 26 && clear(a.pos, p)
        );
      });
      if (a) {
        this.pending = { officer: a, remaining: 0.69, aim: pt(p.x, p.z) };
        a.cooldown = 4.3;
        a.action = 1;
        this.wait = 2.2;
      }
    }
  }
  incoming() {
    return (
      this.pending?.officer.pos ??
      this.shots.find(
        (m) =>
          m.mesh.visible && m.owner !== "player" && m.owner.kind === "officer",
      )?.source
    );
  }
  throwing(a: Actor) {
    return this.pending?.officer === a;
  }
  private impact(a: Actor, shot: Shot, officers: Actor[]) {
    const guard = a.kind === "officer";
    const frontal =
      guard &&
      Math.cos(a.root.rotation.y - direction(a.pos, shot.source)) > 0.15;
    a.health.damage(frontal ? 22 : 32);
    this.scare(a, shot.source, guard ? 1.85 : 1.25);
    if (guard) {
      for (const ally of officers) {
        if (ally !== a && dist(a.pos, ally.pos) < 4.7 && clear(a.pos, ally.pos))
          this.scare(ally, shot.source, 1.18);
      }
    }
    return frontal;
  }
  update(
    dt: number,
    s: Street,
    p: T.Vector3,
    officers: Actor[],
    all: Actor[],
    sound: BazaarSound,
    pan: (q: XZ) => number,
    playerOfficers: Actor[],
  ) {
    for (const a of all) {
      a.health.tick(dt);
      a.fear = Math.max(0, a.fear - dt);
      a.cooldown = Math.max(0, a.cooldown - dt);
    }
    this.counter(dt, s, p, playerOfficers, sound, pan);
    for (const m of this.shots) {
      if (!m.mesh.visible) continue;
      const o = m.mesh.position;
      const steps = Math.max(1, Math.ceil((dt * m.v.length()) / 0.26)),
        h = dt / steps;
      for (let i = 0; i < steps && m.mesh.visible; i++) {
        const prev = pt(o.x, o.z);
        o.addScaledVector(m.v, h);
        o.y -= gravity * h * h * 0.5;
        m.v.y -= gravity * h;
        m.mesh.rotation.z += h * 14;
        const wall = !clear(prev, o);
        const prop = obstacles.some(
          (q) => q.r >= 1 && o.y < 2.12 && dist(q, o) < q.r,
        );
        if (wall || prop || o.y < 0.052) {
          m.mesh.visible = false;
          if (dist(p, o) < 30)
            sound.impact(prop || (wall && o.y < 2.9), pan(o));
          break;
        }
        const police = m.owner !== "player" && m.owner.kind === "officer";
        if (
          police &&
          s.pursuit === "chase" &&
          o.y > p.y + 0.1 &&
          o.y < p.y + 1.86 &&
          dist(o, p) < 0.52
        ) {
          s.health.damage(20);
          sound.burst(183, 0.26, 0.66, pan(m.source));
          m.mesh.visible = false;
          break;
        }
        const targets = m.owner === "player" || police ? all : officers;
        const a = targets.find(
          (a) =>
            a !== m.owner &&
            a.health.hp > 0 &&
            !a.sheltered &&
            !(police && a.kind === "officer") &&
            o.y > 0.08 &&
            o.y < (a.kind === "dog" ? 0.78 : 1.88) &&
            dist(o, a.pos) < (a.kind === "officer" ? 0.68 : 0.39),
        );
        if (!a) continue;
        const shield = this.impact(a, m, officers);
        m.mesh.visible = false;
        if (dist(o, p) < 30) {
          sound.burst(213, 0.18, 0.58, pan(o));
          if (shield) sound.burst(311, 0.3, 0.11, pan(o), true);
        }
      }
    }
  }
}

export function recoil(a: Actor, dt: number) {
  if (!a.health.hp) return;
  const step =
    dt * (a.kind === "officer" ? 2.21 : 2.95) * clamp(a.fear * 3, 0, 1);
  move(a.pos, Math.sin(a.away) * step, Math.cos(a.away) * step, 0.33);
  a.root.rotation.y = a.away + (a.kind === "officer" ? Math.PI : 0);
}

export function reactPose(a: Actor, t: number, dt: number) {
  const resting = a.health.hp === 0;
  a.animate(t, dt, resting ? 0 : a.kind === "officer" ? -1.6 : 2.9);
  if (a.kind === "dog") return;
  const body = a.root.children[0];
  if (resting) {
    body.position.y = 0.52;
    body.rotation.x = 0.52;
    for (const i of [2, 4]) {
      body.children[i].rotation.x = -1.16;
      body.children[i].children[1].rotation.x = 1.94;
    }
  } else if (a.kind === "officer") {
    body.rotation.x = -0.17 - 0.12 * a.health.flash;
    // Raise the shield and keep its face upright as the arm rises.
    body.children[5].rotation.x = -1.9;
    body.children[5].children[1].rotation.x = 1.99;
    body.children[3].rotation.x = -0.97;
  }
}
