import test from "node:test";
import assert from "node:assert/strict";
import {
  Street,
  move,
  route,
  inside,
  clear,
  dist,
  pt,
  waypoint,
  random,
  roads,
  capacity,
  roadsidePiles,
  Vitality,
} from "../src/sim.ts";
function step(street, n, visible = false, caught = false) {
  for (let i = 0; i < Math.round(n * 30); i++)
    street.tick(1 / 30, visible, caught);
}
test("two seeds give different gatherings, without targeting an observer", () => {
  const outcomes = new Set();
  for (const seed of [0, 5]) {
    const s = new Street(seed);
    step(s, 30, true, true);
    assert.equal(s.mood, "gather");
    step(s, s.span - s.age + 0.1, true, true);
    outcomes.add(s.mood);
    step(s, 180, true, true);
    assert.equal(s.pursuit, "free");
  }
  assert.deepEqual(outcomes, new Set(["rush", "settle"]));
});
test("remaining unseen clears the chase independently of the disturbance", () => {
  const s = new Street(9);
  s.stones = 2;
  s.throwStone();
  assert.equal(s.pursuit, "chase");
  step(s, 4);
  step(s, 0.25, true);
  step(s, 2);
  assert.equal(s.pursuit, "chase");
  step(s, 3);
  assert.equal(s.pursuit, "free");
  assert.equal(s.mood, "rush");
  step(s, 4, true, true);
  assert.equal(s.pursuit, "free");
  s.throwStone();
  assert.equal(s.pursuit, "chase");
});
test("detention lasts 4.2s and the neighbourhood keeps moving", () => {
  const s = new Street(3);
  s.stones = 2;
  s.throwStone();
  step(s, 1, true);
  step(s, 0.1, true, true);
  assert.equal(s.pursuit, "held");
  s.throwStone();
  step(s, 3.9, true, true);
  assert.equal(s.pursuit, "held");
  step(s, 0.4, true, true);
  assert.equal(s.pursuit, "free");
  assert.equal(s.mood, "rush");
  assert.ok(s.age > 5);
});
test("rain starts and stops even while nobody acts", () => {
  const s = new Street(10);
  step(s, 90);
  assert.equal(s.weather, 1);
  step(s, 58);
  assert.equal(s.weather, 0);
});
test("the courtyard, park and southern and eastern lanes are reachable", () => {
  const spawn = pt(-5, 72.5);
  for (const destination of [
    pt(-4, 23),
    pt(-14, 124),
    pt(100, 190),
    pt(-21, 53),
    pt(60, 97),
  ]) {
    const p = { ...spawn };
    for (let i = 0; i < 1500 && dist(p, destination) > 0.45; i++) {
      const q = waypoint(p, destination),
        f = 0.24 / dist(p, q);
      const before = { ...p };
      move(p, (q.x - p.x) * f, (q.z - p.z) * f, 0.44, false);
      assert.ok(inside(p) && clear(before, p));
    }
    assert.ok(dist(destination, p) < 0.5, JSON.stringify(destination));
  }
  assert.equal(roads.length, 6);
});
test("walking against walls and corners stays on the street", () => {
  const rng = random(31);
  for (const a of route.filter(inside)) {
    const p = { ...a };
    for (let n = 0; n < 500; n++) {
      const before = { ...p };
      move(p, 0.58 * (rng() - 0.5), 0.58 * (rng() - 0.5));
      assert.ok(inside(p));
      assert.ok(clear(before, p), JSON.stringify([before, p]));
    }
  }
});

test("empty throw never alerts police and the carry limit preserves spare stones", () => {
  const s = new Street(1),
    p = pt(-5, 72.5),
    piles = roadsidePiles();
  assert.equal(s.stones, 0);
  assert.equal(s.throwStone(), false);
  assert.equal(s.pursuit, "free");
  assert.equal(s.mood, "quiet");
  assert.equal(s.pickUp(piles[0], p), 0);
  for (const q of piles.slice(0, 2)) {
    assert.equal(s.pickUp(q, q), 3);
    assert.equal(s.pickUp(q, q), 0);
  }
  assert.equal(s.pursuit, "free");
  assert.equal(s.stones, capacity);
  assert.equal(s.pickUp(piles[2], piles[2]), 0);
  assert.ok(s.throwStone());
  assert.equal(s.stones, 5);
  assert.equal(s.pickUp(piles[2], piles[2]), 1);
  assert.equal(piles[2].left, 2);
  for (let i = 0; i < capacity; i++) assert.ok(s.throwStone());
  assert.equal(s.throwStone(), false);
  assert.equal(s.stones, 0);
  assert.ok(piles.length > 30);
  assert.ok(piles.every(inside));
});
test("health depletion temporarily stops a character and releases the player with full health", () => {
  const a = new Vitality();
  a.damage(22);
  assert.equal(a.hp, 78);
  a.damage(100);
  assert.equal(a.hp, 0);
  a.tick(7);
  assert.equal(a.hp, 0);
  a.tick(1.1);
  assert.ok(a.hp > 0);
  const s = new Street(3);
  s.stones = 2;
  s.throwStone();
  s.health.damage(100);
  s.tick(0.01);
  assert.equal(s.pursuit, "held");
  assert.equal(s.throwStone(), false);
  assert.equal(s.stones, 1);
  step(s, 4.3);
  assert.equal(s.pursuit, "free");
  assert.equal(s.health.hp, 100);
});
