import type { Actor } from "./market.ts";
import {
  clear,
  dist,
  inside,
  pt,
  route,
  takeStones,
  type Pile,
  type XZ,
} from "./sim.ts";

type Phase =
  "waiting" | "fetch" | "pickup" | "approach" | "windup" | "run" | "held";
export type Activity = {
  local: Actor;
  phase: Phase;
  elapsed: number;
  delay: number;
  pile?: Pile;
  guard?: Actor;
  aim?: Actor;
  lastSeen: XZ;
  lost: number;
  destination: XZ;
  pace: number;
  chaseTime: number;
};
const exits = route.filter(inside);
const facing = (a: XZ, b: XZ) => Math.atan2(b.x - a.x, b.z - a.z);
const healthy = (a: Actor) => a.health.hp > 0;
const nearest = (a: XZ, b: XZ, origin: XZ) => dist(origin, a) - dist(origin, b);

// An officer owns at most one pursuit. The player's eye and detention timer
// belong to Street and are never touched by a local's incident.
export class Crowd {
  locals = new Map<Actor, Activity>();
  assignments = new Map<Actor, Activity>();
  collected = 0;
  throws = 0;
  caught = 0;
  escaped = 0;
  hub: XZ;
  piles: Pile[];
  constructor(hub: XZ, piles: Pile[]) {
    this.hub = hub;
    this.piles = piles;
  }

  start(civilians: Actor[]) {
    const choices = civilians
      .filter(
        (a) =>
          healthy(a) &&
          !this.locals.has(a) &&
          dist(a.pos, this.hub) < 27 &&
          !a.fear,
      )
      .sort((a, b) => nearest(a.pos, b.pos, this.hub));
    const delays = [0, 1.1, 4.3, 7.8];
    // Stagger the group while everyone else disperses. Each participant can
    // carry one stone, including one left over from an interrupted wind-up.
    for (const [i, local] of choices.slice(0, delays.length).entries()) {
      this.locals.set(local, {
        local,
        phase: "waiting",
        elapsed: 0,
        delay: delays[i],
        lastSeen: pt(0, 0),
        lost: 0,
        destination: this.hub,
        pace: 0,
        chaseTime: 0,
      });
      local.reroute = 0;
      local.delay = 0;
    }
  }
  private change(r: Activity, phase: Phase) {
    r.phase = phase;
    r.elapsed = 0;
    r.local.reroute = 0;
    r.pace = 0;
  }
  private finish(r: Activity) {
    const { local, guard } = r;
    if (guard) {
      this.assignments.delete(guard);
      guard.reroute = 0;
    }
    this.locals.delete(local);
    local.goal = local.home;
    local.reroute = 0;
    local.delay = 1.3;
    local.action = 0;
  }
  private findPile(r: Activity) {
    const p = r.local.pos;
    const available = this.piles.filter((q) => q.left > 0 && dist(q, p) < 36);
    // Prefer separate piles, without reserving stones away from the player.
    const taken = new Set(
      [...this.locals.values()].filter((a) => a !== r).map((a) => a.pile),
    );
    const cost = (q: Pile) =>
      dist(p, q) + (taken.has(q) ? 9 : 0) + (clear(p, q) ? 0 : 10);
    return available.sort((a, b) => cost(a) - cost(b))[0];
  }
  private exit(r: Activity) {
    const { local, guard } = r;
    const candidates = exits.filter(
      (q) => dist(q, local.pos) > 18 && dist(q, local.pos) < 60,
    );
    const score = (q: XZ) =>
      (guard ? dist(guard.pos, q) : 0) +
      (clear(local.pos, q) ? 24 : 0) -
      Math.abs(dist(q, local.pos) - 36) * 0.45;
    r.destination =
      candidates.sort((a, b) => score(b) - score(a))[0] ?? local.home;
    local.reroute = 0;
  }
  private follow(r: Activity, dt: number) {
    const { guard, local } = r;
    if (!guard || !healthy(guard)) {
      this.escaped++;
      this.finish(r);
      return;
    }
    if (r.phase === "held") {
      if (r.elapsed >= 4.2) this.finish(r);
      return;
    }
    const d = dist(guard.pos, local.pos);
    if (d < 32 && clear(guard.pos, local.pos)) {
      r.lastSeen = pt(local.pos.x, local.pos.z);
      r.lost = 0;
      if (!guard.fear && !guard.action && d < 1.21) {
        this.caught++;
        this.change(r, "held");
        return;
      }
    } else {
      r.lost += dt;
      if (r.lost >= 4.8) {
        this.escaped++;
        this.finish(r);
        return;
      }
    }
    r.chaseTime += dt;
    if (dist(local.pos, r.destination) < 1.5) this.exit(r);
    r.pace = r.elapsed < 0.3 ? 0 : r.chaseTime < 5 ? 4.3 : 3.05;
  }
  update(
    dt: number,
    busy: boolean,
    officers: Actor[],
    reserved: Actor | undefined,
    throwStone: (local: Actor, guard: Actor) => void,
    onPickup?: (local: Actor) => void,
  ) {
    for (const r of this.locals.values()) {
      const a = r.local;
      r.elapsed += dt;
      if (!healthy(a)) {
        this.finish(r);
        continue;
      }
      if (r.phase === "held" || r.phase === "run") {
        this.follow(r, dt);
        continue;
      }
      if (!busy) {
        this.finish(r);
        continue;
      }
      if (a.fear) {
        if (r.phase === "pickup")
          this.change(r, a.stones ? "approach" : "fetch");
        if (r.phase === "windup") this.change(r, "approach");
        continue;
      }
      const eligible = (o: Actor) =>
        o !== reserved &&
        !this.assignments.has(o) &&
        healthy(o) &&
        !o.action &&
        dist(a.pos, o.pos) < 25 &&
        clear(a.pos, o.pos);
      switch (r.phase) {
        case "waiting":
          if (r.elapsed >= r.delay)
            this.change(r, a.stones ? "approach" : "fetch");
          break;
        case "fetch":
          if (!r.pile?.left) {
            r.pile = this.findPile(r);
            a.reroute = 0;
          }
          if (!r.pile || r.elapsed > 12) {
            this.finish(r);
            break;
          }
          r.destination = r.pile;
          r.pace = 3.45;
          if (dist(a.pos, r.pile) < 1.24 && clear(a.pos, r.pile)) {
            a.root.rotation.y = facing(a.pos, r.pile);
            this.change(r, "pickup");
          }
          break;
        case "pickup":
          if (r.elapsed >= 0.36 && !a.stones && r.pile) {
            a.stones = takeStones(r.pile, a.pos, 1);
            this.collected += a.stones;
            if (a.stones) onPickup?.(a);
            r.pile = undefined;
            if (!a.stones) {
              this.change(r, "fetch");
              break;
            }
          }
          if (r.elapsed >= 0.72) this.change(r, "approach");
          break;
        case "approach": {
          if (!a.stones) {
            this.change(r, "fetch");
            break;
          }
          const guard = officers
            .filter(eligible)
            .sort((x, y) => nearest(x.pos, y.pos, a.pos))[0];
          if (!guard) {
            r.destination = this.hub;
            r.pace = dist(a.pos, this.hub) > 2 ? 3.25 : 0;
            if (r.elapsed > 8) this.finish(r);
            break;
          }
          r.aim = guard;
          a.root.rotation.y = facing(a.pos, guard.pos);
          this.change(r, "windup");
          a.action = 1;
          break;
        }
        case "windup": {
          const guard = r.aim;
          if (!guard || !eligible(guard)) {
            a.action = 0;
            this.change(r, "approach");
            break;
          }
          a.root.rotation.y = facing(a.pos, guard.pos);
          if (r.elapsed < 0.4) break;
          if (!a.stones) {
            this.change(r, "fetch");
            break;
          }
          a.stones--;
          this.throws++;
          throwStone(a, guard);
          r.guard = guard;
          r.lastSeen = pt(a.pos.x, a.pos.z);
          this.assignments.set(guard, r);
          guard.reroute = 0;
          this.change(r, "run");
          this.exit(r);
          break;
        }
      }
    }
  }
  label(a: Actor) {
    const phase = this.locals.get(a)?.phase;
    if (phase === "pickup") return "PICKING UP";
    if (phase === "windup") return "THROWING";
    if (phase === "held") return "DETAINED";
    if (phase === "run") return "PURSUED";
    return "";
  }
}
