// Chrome or Edge. For WebKit pass ENGINE=webkit and install Playwright WebKit.
import { chromium, webkit } from "playwright";
import os from "node:os";
import { pathToFileURL } from "node:url";
const engine = process.env.ENGINE || "chrome";
const browser =
  engine === "webkit"
    ? await webkit.launch()
    : await chromium.launch({ channel: engine });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  page.on("pageerror", (e) => console.error(e.message));
  const url = process.argv[2] || pathToFileURL("Kani-Jung.html").href;
  await page.goto(url);
  await page.waitForSelector("#playButton:enabled");
  const meta = await page.evaluate(() => {
    const gl = document.querySelector("#scene").getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
      readyMs: Math.round(performance.now()),
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
    };
  });
  await page.click("#playButton");
  await page.keyboard.down("d");
  await page.waitForFunction(
    () => document.getElementById("hint").innerText.includes("Pick up 3"),
    null,
    { timeout: 5000 },
  );
  await page.keyboard.up("d");
  await page.keyboard.press("r");
  await page.waitForTimeout(700);
  await page.keyboard.down("a");
  await page.waitForTimeout(1350);
  await page.keyboard.up("a");
  if ((await page.textContent("#stones")) !== "3")
    throw Error("Pickup missing before benchmark");
  const results = await page.evaluate(async () => {
    const start = performance.now(),
      frames = [];
    let prev = start,
      activations = 0;
    const heap = () =>
      performance.memory
        ? Math.round(performance.memory.usedJSHeapSize / 1048576)
        : null;
    const heapBefore = heap();
    const send = (code, down) =>
      document.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", { code }),
      );
    const press = (k) => {
      send(k, true);
      send(k, false);
    };
    // 3 x 20 seconds. Pace back and forth through the market, then observe a chase.
    let last = -1;
    while (prev - start < 60000) {
      const t = await new Promise((r) => requestAnimationFrame(r));
      if (t > prev) frames.push(t - prev);
      prev = t;
      const second = Math.floor((t - start) / 1000);
      if (second === last) continue;
      last = second;
      switch (second % 20) {
        case 0:
          send("KeyW", true);
          break;
        case 4:
          send("KeyW", false);
          press("KeyF");
          activations++;
          break;
        case 5:
          send("KeyS", true);
          break;
        case 9:
          send("KeyS", false);
          break;
        case 16:
          press("KeyC");
          break;
      }
    }
    frames.sort((a, b) => a - b);
    return {
      frames: frames.length,
      throwsRequested: activations,
      stonesRemaining: Number(document.querySelector("#stones").textContent),
      p50: frames[Math.floor(frames.length * 0.5)],
      p95: frames[Math.floor(frames.length * 0.95)],
      withinBudget: frames.filter((f) => f <= 33.3).length / frames.length,
      heapBefore,
      heapAfter: heap(),
    };
  });
  console.log(
    JSON.stringify(
      {
        engine,
        version: browser.version(),
        system: os.type() + " " + os.release(),
        cpu: os.cpus()[0].model,
        ramGiB: os.totalmem() / 1073741824,
        ...meta,
        ...results,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
