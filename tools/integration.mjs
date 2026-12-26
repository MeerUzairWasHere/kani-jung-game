import { chromium, webkit } from "playwright";
import { createServer } from "vite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const engine = process.env.ENGINE || "chrome";
const browser =
  engine === "webkit"
    ? await webkit.launch()
    : await chromium.launch({ channel: engine });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5199 },
  logLevel: "error",
});
try {
  await server.listen();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("Missing audio"))
      errors.push(m.text());
  });
  const press = (key) => page.keyboard.press(key);
  const snap = (name) =>
    page.screenshot({
      path: join(tmpdir(), "kj-" + name + ".jpg"),
      quality: 89,
    });
  const state = () =>
    page.evaluate(() => {
      const { street, p, shops, sound, market } = window.game;
      return {
        mood: street.mood,
        pursuit: street.pursuit,
        age: street.age,
        time: street.time,
        eye: !document.getElementById("eye").hidden,
        coords: p.toArray(),
        closed: shops.find((s) => s.isBaker).y > 2,
        muted: !sound.enabled,
        missiles: market.encounter.launched,
        localTakes: market.crowd.collected,
        localThrows: market.crowd.throws,
        pursuing: [...market.crowd.assignments.entries()].map(([guard, r]) => ({
          officer: market.officers.indexOf(guard),
          local: market.civilians.indexOf(r.local),
          phase: r.phase,
          position: guard.pos.toArray(),
          runner: r.local.pos.toArray(),
        })),
        grabbing: [...market.crowd.locals.values()].some(
          (r) => r.phase === "pickup",
        ),
        returns: market.encounter.returned,
        hp: street.health.hp,
        stones: street.stones,
        piles: market.roadside.piles.map((q) => q.left),
        alarmed: market.officers.filter((a) => a.fear > 0).length,
        leastHp: Math.min(...market.officers.map((a) => a.health.hp)),
        police: market.officers.slice(0, 3).map((a) => a.pos.toArray()),
      };
    });
  const advance = (seconds) =>
    page.evaluate((n) => {
      for (let i = 0; i < n * 30; i++) window.game.step(1 / 30);
    }, seconds);
  const locate = (x, z) =>
    page.evaluate(([x, z]) => window.game.p.set(x, 0, z), [x, z]);
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector("#playButton:enabled");
  await snap("intro");
  await page.click("#controlsButton");
  await page.click("#controls .back");
  await page.click("#playButton");
  await page.waitForFunction(
    () => Object.keys(window.game.sound.buffer).length === 4,
  );
  await snap("empty");
  assert.equal((await state()).stones, 0);
  assert.equal(await page.textContent("#stones"), "0");
  await press("f");
  await advance(0.52);
  assert.equal((await state()).pursuit, "free");
  assert.equal((await state()).missiles, 0);
  await press("r");
  await advance(0.2);
  assert.equal((await state()).stones, 0);
  await page.keyboard.down("d");
  await advance(1.94);
  await page.keyboard.up("d");
  await advance(0.1);
  await snap("roadside");
  await press("r");
  await advance(0.55);
  assert.equal((await state()).stones, 3);
  assert.equal((await state()).piles[0], 0);
  await press("r");
  await advance(0.15);
  assert.equal((await state()).stones, 3);
  assert.equal((await state()).pursuit, "free");
  await locate(-5, 72.5);
  await advance(0.1);
  console.log(
    "Empty pockets, walking to the roadside, pickup and depletion passed.",
  );
  await press("Space");
  await page.waitForTimeout(140);
  assert.ok((await state()).coords[1] > 0);
  await page.keyboard.down("w");
  await advance(0.8);
  await page.keyboard.up("w");
  assert.ok((await state()).coords[2] > 73);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForSelector("#resume");
  const paused = await state();
  await page.waitForTimeout(140);
  assert.equal((await state()).time, paused.time);
  await page.click("#resume");
  await page.mouse.click(700, 350);
  await page.waitForTimeout(180);
  assert.equal((await state()).pursuit, "free");
  await press("g");
  await page.waitForSelector("#atlas");
  await snap("map");
  await press("g");
  await page.waitForSelector("#atlas", { state: "hidden" });
  console.log(
    "Movement, jump, focus loss, neighbourhood map and safe resume passed.",
  );
  await locate(2, 88);
  await advance(0.1);
  await press("e");
  await advance(0.2);
  assert.match(await page.innerText("#caption"), /Yousuf/);
  await snap("bakery");
  await advance(2.5);
  assert.match(await page.innerText("#caption"), /Neighbour/);
  console.log("Baker, reply and four decoded audio assets passed.");
  await page.evaluate(() => {
    const s = window.game.street;
    s.span = s.age;
  });
  await advance(0.2);
  await page.evaluate(() => (window.game.street.restless = true));
  await press("c");
  await advance(2);
  assert.equal((await state()).mood, "gather");
  assert.equal((await state()).pursuit, "free");
  await page.evaluate(() => {
    const s = window.game.street;
    s.span = s.age;
  });
  await locate(-7.6, 68.8);
  for (let i = 0; i < 60 && !(await state()).grabbing; i++) await advance(0.1);
  assert.ok((await state()).grabbing, "no pickup animation");
  await advance(0.2);
  await snap("gather-stones");
  await press("c");
  assert.equal((await state()).pursuit, "free");
  await locate(-14, 124);
  await advance(4.5);
  await locate(-5, 72.5);
  await advance(0.25);
  for (let i = 0; i < 24 && !(await state()).pursuing.length; i++)
    await advance(0.15);
  const observed = await state();
  assert.equal(observed.mood, "rush");
  assert.ok(observed.missiles > 0);
  assert.ok(
    observed.localThrows > 0 && observed.localTakes >= observed.localThrows,
  );
  assert.equal(
    observed.piles.reduce((sum, n) => sum + 3 - n, 0),
    3 + observed.localTakes,
  );
  assert.equal(observed.stones, 3);
  assert.ok(observed.pursuing.length > 0);
  assert.equal(
    new Set(observed.pursuing.map((a) => a.local)).size,
    observed.pursuing.length,
  );
  assert.equal(observed.eye, false);
  assert.equal(observed.closed, true);
  await snap("incident");
  console.log(
    "Crowd throw, chanting, travel away and shutter persistence passed.",
  );
  assert.equal(observed.returns, 0);
  assert.equal(observed.hp, 100);
  await press("m");
  await press("f");
  await advance(0.22);
  const pursued = await state();
  assert.equal(pursued.stones, 2);
  assert.ok(
    pursued.pursuing.some((pair) =>
      observed.pursuing.some(
        (prev) => prev.officer === pair.officer && prev.local === pair.local,
      ),
    ),
    "a player throw interrupted every local chase",
  );
  console.log("Shared roadside stock and simultaneous pursuits passed.");
  assert.ok(pursued.muted && pursued.eye && pursued.pursuit === "chase");
  await locate(-14, 124);
  await advance(5.1);
  assert.equal((await state()).pursuit, "free");
  await locate(-5, 72.5);
  await advance(0.3);
  assert.equal((await state()).eye, false);
  console.log("Muted escape and return passed.");
  await press("m");
  await press("f");
  await advance(0.2);
  for (let i = 0; i < 65 && (await state()).pursuit === "chase"; i++)
    await advance(0.23);
  const detained = await state();
  assert.equal(detained.pursuit, "held", JSON.stringify(detained));
  await page.waitForTimeout(1100);
  await snap("held");
  await advance(4.5);
  const released = await state();
  assert.ok(
    !released.eye &&
      released.pursuit === "free" &&
      released.time > detained.time + 4,
  );
  assert.ok(
    Math.hypot(
      released.coords[0] - detained.coords[0],
      released.coords[2] - detained.coords[2],
    ) > 2,
  );
  console.log("Officer contact, brief detention and nearby release passed.");
  await press("h");
  await page.click("#controls .back");
  await page.click("#pauseOptions");
  await page.selectOption("#weather", "rain");
  await page.click("#options .back");
  await page.click("#resume");
  await advance(2);
  await snap("rain");
  // Check the camera boom on both sides of a narrow lane and inside the court.
  const valid = await page.evaluate(async () => {
    const { p, step, cam } = window.game,
      { clear, inside } = await import("/src/sim.ts");
    for (const [x, z] of [
      [-30, 104],
      [-14, 124],
      [-5, 23],
      [60.4, 97.2],
      [24, 53],
      [85, 186],
    ]) {
      if (!inside({ x, z })) continue;
      p.set(x, 0, z);
      document.dispatchEvent(
        new KeyboardEvent("keydown", { code: "ArrowRight" }),
      );
      for (let frame = 0; frame < 96; frame++) {
        step(1 / 30);
        if (!clear(p, cam.position) || !inside(cam.position)) return false;
      }
      document.dispatchEvent(
        new KeyboardEvent("keyup", { code: "ArrowRight" }),
      );
    }
    return true;
  });
  assert.ok(valid, "camera inside street boundaries");
  console.log("Lane and courtyard camera sweeps passed.");
  assert.deepEqual(errors, []);
  // One controlled encounter isolates the player throw from the crowd.
  await page.reload();
  await page.click("#playButton");
  await locate(-8.85, 75.3);
  await press("r");
  await advance(0.6);
  await locate(-5, 72.5);
  await page.evaluate(() => {
    const { market: m, street: s } = game;
    s.mood = "rush";
    s.span = 40;
    m.last = "rush";

    for (const a of m.actors) {
      a.pos.set(-14, 0, 124);
      a.home = { x: -14, z: 124 };
      a.delay = 60;
    }
    const a = m.officers[0];
    a.pos.set(0.42, 0, 82.1);
    a.home = { x: 0.42, z: 82.1 };
    a.root.rotation.y = Math.PI + 0.5;
  });
  await advance(0.1);
  await press("f");
  await advance(0.53);
  const brace = await state();
  assert.equal(brace.stones, 2);
  assert.ok(brace.alarmed >= 1);
  await advance(0.52);
  const back = await state();
  assert.ok(
    back.police[0][2] > brace.police[0][2],
    "officer should move backwards",
  );
  assert.ok(back.leastHp < 100 && back.alarmed > 0);
  await snap("retreat");
  for (let i = 0; i < 52 && (await state()).hp === 100; i++) await advance(0.1);
  const hit = await state();
  assert.ok(hit.returns > 0, "return throw missing");
  assert.equal(hit.hp, 80);
  assert.equal(await page.textContent("#health"), "80");
  await snap("return");
  console.log(
    "Player throw, guard retreat, health bars and police return hit passed.",
  );
  assert.deepEqual(errors, []);
  await page.close();
  const offline = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    offline: true,
  });
  offline.on("pageerror", (e) => errors.push(e.message));
  offline.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("Missing audio"))
      errors.push(m.text());
  });
  await offline.addInitScript(() => {
    window.decoded = 0;
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (...args) {
      return decode.apply(this, args).then((result) => {
        window.decoded++;
        return result;
      });
    };
  });
  await offline.goto(pathToFileURL("Kani-Jung.html").href);
  await offline.click("#playButton");
  await offline.waitForFunction(() => window.decoded === 4, null, {
    timeout: 6000,
  });
  await offline.keyboard.press("f");
  await offline.waitForTimeout(350);
  assert.equal(await offline.isVisible("#eye"), false);
  await offline.keyboard.down("d");
  await offline.waitForFunction(
    () => document.getElementById("hint").innerText.includes("Pick up 3"),
    null,
    { timeout: 5500 },
  );
  await offline.keyboard.up("d");
  await offline.keyboard.press("r");
  await offline.waitForTimeout(650);
  assert.equal(await offline.textContent("#stones"), "3");
  await offline.keyboard.press("f");
  await offline.waitForSelector("#eye", { timeout: 3000 });
  assert.equal(await offline.textContent("#stones"), "2");
  assert.deepEqual(errors, []);
  console.log(
    "Offline HTML, sound and throw passed in " +
      engine +
      " " +
      browser.version(),
  );
} finally {
  await browser.close();
  await server.close();
}
