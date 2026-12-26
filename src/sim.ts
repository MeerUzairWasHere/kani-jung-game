import map from "./map.json" with { type: "json" };
// Local east/south metres. No live map calls are made by the game.
export const roads = map.roads;
export const blocks = map.blocks;
export type XZ = { x: number; z: number };
export type Disc = XZ & { r: number };
export function pt(x: number, z: number): XZ {
  return { x, z };
}
export const dist = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z);
export function random(seed: number) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export const obstacles: Disc[] = [];
export function obstacle(x: number, z: number, r: number) {
  obstacles.push({ x, z, r });
}
export const walls = blocks.flatMap((b, bi) =>
  b.map(([x, z], i) => {
    const [u, v] = b[(i + 1) % b.length],
      len = Math.hypot(u - x, v - z);
    return { x, z, u, v, dx: (u - x) / len, dz: (v - z) / len, len, bi, i };
  }),
);
export function inside({ x, z }: XZ) {
  let inStreet = false;
  for (const e of walls)
    if (e.z > z != e.v > z && x < e.x + ((z - e.z) * (e.u - e.x)) / (e.v - e.z))
      inStreet = !inStreet;
  return inStreet;
}
export function clear(a: XZ, b: XZ, margin = 0) {
  for (const e of walls) {
    if (
      (a.x < Math.min(e.x, e.u) && b.x < Math.min(e.x, e.u)) ||
      (a.x > Math.max(e.x, e.u) && b.x > Math.max(e.x, e.u))
    )
      continue;
    const x = b.x - a.x,
      z = b.z - a.z,
      n = x * e.dz - z * e.dx;
    if (Math.abs(n) < 0.00001) continue;
    const t = ((e.x - a.x) * e.dz - (e.z - a.z) * e.dx) / n;
    if (t <= 0 || t >= 1) continue;
    const k = (a.x + t * x - e.x) * e.dx + (a.z + t * z - e.z) * e.dz;
    if (k >= -margin && k <= e.len + margin) return false;
  }
  return true;
}
export function move(o: XZ, x: number, z: number, r = 0.45, props = true) {
  let u = o.x + x,
    v = o.z + z;
  function repel(cx: number, cz: number, range: number) {
    const d2 = (u - cx) ** 2 + (v - cz) ** 2;
    if (d2 >= range * range || d2 < 0.0000001) return;
    const k = range / Math.sqrt(d2);
    u = cx + (u - cx) * k;
    v = cz + (v - cz) * k;
  }
  for (const e of walls) {
    if (
      u < Math.min(e.x, e.u) - r ||
      u > Math.max(e.x, e.u) + r ||
      v < Math.min(e.z, e.v) - r ||
      v > Math.max(e.z, e.v) + r
    )
      continue;
    const f = clamp((u - e.x) * e.dx + (v - e.z) * e.dz, 0, e.len);
    repel(e.x + f * e.dx, e.z + f * e.dz, r);
  }
  if (props)
    for (const p of obstacles)
      if (Math.abs(p.x - u) < r + p.r) repel(p.x, p.z, p.r + r);
  if (inside({ x: u, z: v })) {
    o.x = u;
    o.z = v;
  }
}
// A small shared routing graph. Short connections across squares remain possible.
export const route = roads
  .flatMap((r) => r.p.map(([x, z]) => pt(x, z)))
  .concat([pt(-23, 98), pt(-13, 118), pt(-14, 125), pt(-7, 21), pt(-2, 28)]);
const cost = route.map((a) =>
  route.map((b) => (clear(a, b, 0.4) ? dist(a, b) : Infinity)),
);
for (let k = 0; k < route.length; k++)
  for (let i = 0; i < route.length; i++)
    for (let j = 0; j < route.length; j++)
      cost[i][j] = Math.min(cost[i][j], cost[i][k] + cost[k][j]);
export function waypoint(a: XZ, b: XZ) {
  if (clear(a, b)) return b;
  let first = b,
    best = Infinity;
  for (let i = 0; i < route.length; i++) {
    const d = dist(a, route[i]);
    if (d < 0.6 || d > best || !clear(a, route[i])) continue;
    for (let j = 0; j < route.length; j++) {
      const f = d + cost[i][j] + dist(b, route[j]);
      if (f < best && clear(route[j], b)) {
        best = f;
        first = route[i];
      }
    }
  }
  return first;
}

export type Mood = "quiet" | "gather" | "rush" | "settle";
export type Pursuit = "free" | "chase" | "held";
export const capacity = 6;
export const reach = 2.15;
export type Pile = XZ & { left: number };
// The player and locals share a finite supply. Recheck at pickup time because
// someone else may have emptied this pile while the character approached it.
export function takeStones(pile: Pile, pos: XZ, count: number) {
  if (
    count <= 0 ||
    pile.left <= 0 ||
    dist(pile, pos) > reach ||
    !clear(pile, pos)
  )
    return 0;
  const n = Math.min(pile.left, count);
  pile.left -= n;
  return n;
}

// The same pile records drive collisions, rendering, the radar and inventory.
export function roadsidePiles() {
  const piles: Pile[] = [];
  function place(q: XZ) {
    if (
      !inside(q) ||
      piles.some((p) => dist(p, q) < 9) ||
      obstacles.some((p) => dist(p, q) < p.r + 0.65)
    )
      return;
    piles.push({ ...q, left: 3 });
  }
  place(pt(-8.85, 75.3));
  place(pt(0.1, 71.6));
  place(pt(-5.2, 86.1));
  for (const w of walls) {
    for (let f = 4; f < w.len - 1; f += 15) {
      const q = pt(w.x + w.dx * f + w.dz * 1.63, w.z + w.dz * f - w.dx * 1.63);
      const check = { ...q };
      move(check, 0, 0, 0.64);
      if (dist(check, q) < 0.01) place(q);
    }
  }
  return piles;
}

export class Vitality {
  hp = 100;
  rest = 0;
  flash = 0;
  damage(amount: number) {
    if (this.hp === 0 || amount <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.rest = this.hp === 0 ? 8 : 6;
    this.flash = 0.42;
  }
  tick(dt: number, canHeal = true) {
    this.flash = Math.max(0, this.flash - dt);
    this.rest = Math.max(0, this.rest - dt);
    if (this.rest > 0) return;
    if (!this.hp) this.hp = 50;
    if (canHeal) this.hp = Math.min(100, this.hp + dt * 6);
  }
}

export class Street {
  stones = 0;
  health = new Vitality();
  mood: Mood = "quiet";
  pursuit: Pursuit = "free";
  time = 0;
  age = 0;
  span = 24;
  lost = 0;
  held = 0;
  restless = false;
  weather = 0;
  drizzle = false;
  private rng: () => number;
  private nextRain = 80;
  constructor(seed: number) {
    this.rng = random(seed);
    this.span = 18 + this.rng() * 11;
  }
  private stage(v: Mood, seconds: number) {
    this.mood = v;
    this.age = 0;
    this.span = seconds;
  }
  pickUp(pile: Pile, player: XZ) {
    if (this.pursuit === "held") return 0;
    const n = takeStones(pile, player, capacity - this.stones);
    this.stones += n;
    return n;
  }
  throwStone() {
    if (this.pursuit === "held" || !this.stones) return false;
    this.stones--;
    this.pursuit = "chase";
    this.lost = 0;
    if (this.mood !== "rush") this.stage("rush", 22 + this.rng() * 10);
    return true;
  }
  tick(dt: number, visible = false, caught = false) {
    this.time += dt;
    this.age += dt;
    if (this.time > this.nextRain) {
      this.drizzle = !this.drizzle;
      this.nextRain = this.time + (this.drizzle ? 23 : 65) + this.rng() * 30;
    }
    this.weather = clamp(
      this.weather + (this.drizzle ? 1 : -1) * dt * 0.15,
      0,
      1,
    );
    if (this.age >= this.span) {
      switch (this.mood) {
        case "quiet":
          this.restless = this.rng() < 0.68;
          this.stage("gather", 10 + this.rng() * 9);
          break;
        case "gather":
          if (this.restless) this.stage("rush", 21 + this.rng() * 15);
          else this.stage("settle", 9);
          break;
        case "rush":
          this.stage("settle", 14 + this.rng() * 9);
          break;
        case "settle":
          this.stage("quiet", 24 + this.rng() * 21);
      }
    }
    this.health.tick(dt, this.pursuit === "free");
    if (this.pursuit === "chase") {
      this.lost = visible ? 0 : this.lost + dt;
      if (caught || this.health.hp === 0) {
        this.pursuit = "held";
        this.held = 4.2;
      } else if (this.lost > 4.8) this.pursuit = "free";
    } else if (this.pursuit === "held") {
      this.held -= dt;
      if (this.held <= 0) {
        this.pursuit = "free";
        this.health = new Vitality();
      }
    }
  }
}
