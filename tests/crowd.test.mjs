import test from "node:test";
import assert from "node:assert/strict";
import { Crowd } from "../src/crowd.ts";
import { Street, pt, dist, clear } from "../src/sim.ts";

const hub = pt(0, 79.4);
function actor(pos) {
  return {
    pos: { ...pos },
    home: pos,
    health: { hp: 100 },
    fear: 0,
    stones: 0,
    action: 0,
    root: { rotation: { y: 0 } },
  };
}
function setup(count = 1, stock = 3) {
  const locals = [actor(pt(0.2, 79.5)), actor(pt(-0.2, 79.4))].slice(0, count);
  const officers = [actor(pt(5, 87)), actor(pt(7, 88))].slice(0, count);
  const pile = { ...hub, left: stock };
  const crowd = new Crowd(hub, [pile]);
  const shots = [];
  crowd.start(locals);
  function advance(seconds, { busy = true, reserved } = {}) {
    for (let i = 0; i < Math.round(seconds * 30); i++)
      crowd.update(1 / 30, busy, officers, reserved, (a, o) =>
        shots.push([a, o]),
      );
  }
  return { locals, officers, pile, crowd, shots, advance };
}

test("a local must get within reach and spend a real stone before a chase", () => {
  const {
    locals: [a],
    officers: [o],
    pile,
    crowd,
    shots,
    advance,
  } = setup();
  a.pos = pt(-5, 72.5);
  advance(3);
  assert.ok(dist(a.pos, pile) > 2.15);
  assert.equal(crowd.locals.get(a).phase, "fetch");
  assert.equal(pile.left, 3);
  assert.equal(shots.length, 0);
  a.pos = { ...hub };
  advance(0.65);
  assert.equal(pile.left, 2);
  assert.equal(a.stones, 1);
  assert.equal(crowd.assignments.size, 0);
  advance(1);
  assert.equal(a.stones, 0);
  assert.equal(shots.length, 1);
  assert.equal(shots[0][0], a);
  assert.equal(shots[0][1], o);
  assert.equal(crowd.assignments.get(o).local, a);
  assert.equal(crowd.locals.get(a).phase, "run");
});

test("taking the last stone mid-pickup cancels the NPC throw without alerting police", () => {
  const { pile, crowd, shots, advance } = setup(1, 1);
  advance(0.25);
  const s = new Street(1);
  assert.equal(s.pickUp(pile, hub), 1);
  advance(8);
  assert.equal(shots.length, 0);
  assert.equal(crowd.collected, 0);
  assert.equal(crowd.assignments.size, 0);
  assert.equal(s.pursuit, "free");
});

test("two independent chases survive a mood change and end separately", () => {
  const { locals, officers, pile, crowd, shots, advance } = setup(2);
  advance(3);
  assert.equal(shots.length, 2);
  assert.equal(pile.left, 1);
  assert.equal(crowd.assignments.size, 2);
  for (const [a, o] of shots) assert.equal(crowd.assignments.get(o).local, a);
  const [[first, guard], [second, other]] = shots;
  guard.pos = { ...first.pos };
  second.pos = pt(-14, 124);
  assert.ok(!clear(other.pos, second.pos));
  const seen = crowd.assignments.get(other).lastSeen;
  advance(1, { busy: false });
  assert.equal(crowd.locals.get(first).phase, "held");
  assert.equal(crowd.locals.get(second).phase, "run");
  assert.deepEqual(crowd.assignments.get(other).lastSeen, seen);
  advance(3.4, { busy: false });
  assert.equal(crowd.locals.has(first), false);
  assert.equal(crowd.assignments.has(guard), false);
  assert.equal(crowd.assignments.has(other), true);
  advance(0.5, { busy: false });
  assert.equal(crowd.assignments.size, 0);
  assert.equal(crowd.caught, 1);
  assert.equal(crowd.escaped, 1);
  assert.ok(
    locals.every((a) => a.stones === 0) &&
      officers.every((o) => !crowd.assignments.has(o)),
  );
});

test("one officer remains available for the player when pursuits overlap", () => {
  const { officers, shots, crowd, advance } = setup(2);
  advance(5, { reserved: officers[0] });
  assert.equal(shots.length, 1);
  assert.ok(!crowd.assignments.has(officers[0]));
  assert.equal(shots[0][1], officers[1]);
  advance(1);
  assert.equal(crowd.assignments.size, 2);
});

test("a blocked sight line rules out a throw and a peaceful street cancels the attempt", () => {
  const {
    officers: [o],
    crowd,
    shots,
    advance,
  } = setup();
  o.pos = pt(-14, 124);
  advance(3);
  assert.equal(crowd.collected, 1);
  assert.equal(shots.length, 0);
  advance(0.1, { busy: false });
  assert.equal(crowd.locals.size, 0);
  assert.equal(crowd.assignments.size, 0);
});
