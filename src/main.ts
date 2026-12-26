import "./style.css";
import * as T from "three";
import { makeWorld, shops } from "./world.ts";
import { atmosphere } from "./sky.ts";
import { person } from "./people.ts";
import { BazaarSound } from "./audio.ts";
import { Market, hub, shift, turn } from "./market.ts";
import {
  Street,
  capacity,
  clamp,
  clear,
  dist,
  move,
  obstacles,
  inside,
} from "./sim.ts";
import { Hud, $, input } from "./hud.ts";

const view = $("scene") as HTMLCanvasElement;
const sound = new BazaarSound();
const hud = new Hud(sound);
const keys = new Set<string>();
const axis = (a: string, b: string) =>
  Number(keys.has(a)) - Number(keys.has(b));
const street = new Street(Math.floor(Math.random() * 4294967296));
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(57, innerWidth / innerHeight, 0.055, 520);
let renderer: T.WebGLRenderer,
  market: Market,
  sky: ReturnType<typeof atmosphere>,
  ground: T.Mesh;
const player = person("local"),
  p = player.root.position.set(-5, 0, 72.5);
let yaw = 0.637,
  pitch = 0.16,
  distCam = 3.64,
  now = 0,
  prev = 0,
  wet = 0;
let intro = true,
  paused = false,
  drag = false,
  allowClick = 0,
  menu = "";
let dy = 0,
  action = 0,
  chant = 0,
  speed = 0,
  launch = false,
  lastDir = 0.637,
  picking = 0;
const aim = new T.Raycaster();
let warmed = false;
function resize() {
  const q = input("quality").value;
  const ratio =
    q === "low" ? 0.73 : q === "med" ? 1 : Math.min(devicePixelRatio, 1.6);
  renderer.setPixelRatio(
    Math.min(
      ratio,
      Math.sqrt(
        (q === "high" ? 2800000 : 1550000) / (innerWidth * innerHeight),
      ),
    ),
  );
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = q !== "low";
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
function changeSound() {
  sound.enabled = input("enabled").checked;
  sound.fx = Number(input("effects").value) * 0.01;
  sound.voice = Number(input("speech").value) * 0.01;
  sound.volume();
  $("mute")
    .querySelector("use")!
    .setAttribute("href", sound.enabled ? "#sound" : "#muted");
  $("mute").setAttribute(
    "aria-label",
    sound.enabled ? "Mute sound" : "Turn sound on",
  );
}
function mute() {
  input("enabled").checked = !input("enabled").checked;
  changeSound();
  if (!paused && sound.enabled) sound.start();
}
function show(name: string) {
  menu = name;
  paused = !!name;
  keys.clear();
  drag = false;
  $("overlay").hidden = !name;
  $("intro").inert = $("hud").inert = paused;
  for (const id of ["pause", "controls", "options", "atlas"])
    $(id).hidden = id !== name;
  if (name === "atlas") hud.atlas(p);
  if (paused) {
    if (document.pointerLockElement) document.exitPointerLock();
    sound.pause();
    $("panel").scrollTop = 0;
    if (name === "pause") $("resume").focus();
    else $("close").focus();
  }
}
function play() {
  if (!warmed) return;
  if (intro) {
    cam.clearViewOffset();
    intro = false;
    $("intro").hidden = true;
    $("hud").hidden = false;
  }
  show("");
  allowClick = performance.now() + 400;
  sound.start();
  // A sandbox or the browser's Escape cooldown can deny lock. Drag and arrows still work.
  try {
    view.requestPointerLock?.()?.catch(() => {});
  } catch {}
  prev = performance.now();
}
function back() {
  if (intro) {
    show("");
    $("playButton").focus();
  } else if (menu === "pause") play();
  else show("pause");
}
function pause() {
  if (!intro && !paused) show("pause");
}
function toss() {
  if (intro || paused || action > 0 || street.pursuit === "held") return;
  if (picking > 0) return;
  if (!street.throwStone()) {
    hud.notice("No stones · Find a roadside pile and press <kbd>R</kbd>", 2.5);
    return;
  }
  aim.setFromCamera(new T.Vector2(0, 0), cam);
  launch = true;
  action = 1;
  lastDir = yaw;

  chant = 0;

  market.respond(p);
}
function controls() {
  $("mute").onclick = mute;
  $("gear").onclick = () => show("options");
  $("playButton").onclick = $("resume").onclick = play;
  $("close").onclick = back;
  $("controlsButton").onclick = $("pauseControls").onclick = () =>
    show("controls");
  $("pauseMap").onclick = () => show("atlas");
  $("pauseOptions").onclick = () => show("options");
  $("home").onclick = () => location.reload();
  document
    .querySelectorAll<HTMLButtonElement>(".back")
    .forEach((el) => (el.onclick = back));
  for (const id of ["enabled", "speech", "effects"])
    input(id).oninput = changeSound;
  input("quality").onchange = resize;
  changeSound();
  window.addEventListener("resize", resize);
  window.addEventListener("blur", () => {
    keys.clear();
    pause();
    if (intro) sound.pause();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === view) {
      if (intro || paused) document.exitPointerLock();
      else allowClick = performance.now() + 300;
    } else pause();
  });
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.code;
    if (k === "Escape" && !e.repeat) {
      if (paused) back();
      else pause();
      return;
    }
    if (k === "KeyG" && !intro && !e.repeat) {
      if (menu === "atlas") play();
      else if (!paused) show("atlas");
      return;
    }
    if (paused) return;
    if (k === "KeyM" && !e.repeat) mute();
    if (k === "KeyH" && !e.repeat) {
      show("controls");
      return;
    }
    if (intro) return;
    if (
      [
        "Space",
        "Tab",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(k)
    )
      e.preventDefault();
    keys.add(k);
    if (e.repeat || street.pursuit === "held") return;
    if (k === "KeyR" && !action && !picking && p.y === 0) {
      const items = market.roadside.collect(street, p);
      if (items) {
        picking = 0.48;
        chant = 0;
        lastDir = items.dir;
        hud.notice("+" + items.n + (items.n === 1 ? " stone" : " stones"), 1.1);
        sound.burst(510, 0.13, 0.3);
        sound.burst(960, 0.12, 0.24, 0, false, 0.11);
      } else
        hud.notice(
          street.stones >= capacity
            ? "Pockets full"
            : "Move closer to a roadside pile",
          1.45,
        );
    }
    if (k === "Space" && p.y === 0 && !picking) dy = 4.92;
    if (k === "KeyF") toss();
    if (k === "Tab") hud.map = !hud.map;
    if (k === "KeyE") hud.talk(p, yaw);
    if (k === "KeyC" && chant <= 0) {
      chant = 1.85;
      if (hud.timer <= 0) hud.display("You", "[Joining the chant]", 1.8);
      sound.burst(370, 0.45, 0.13);
    }
  });
  document.addEventListener("keyup", (e) => keys.delete(e.code));
  view.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || intro || paused) return;
    if (document.pointerLockElement === view) {
      if (performance.now() > allowClick && document.hasFocus()) toss();
    } else drag = true;
  });
  window.addEventListener("mouseup", () => (drag = false));
  document.addEventListener("mousemove", (e) => {
    if (
      intro ||
      paused ||
      street.pursuit === "held" ||
      (!drag && document.pointerLockElement !== view)
    )
      return;
    const f = 0.00053 * Number(input("sensitivity").value);
    yaw -= clamp(e.movementX, -200, 200) * f;
    pitch = clamp(pitch + clamp(e.movementY, -200, 200) * f, -0.41, 0.89);
  });
}
function walk(dt: number) {
  const held = street.pursuit === "held";
  if (!held) {
    yaw += axis("ArrowLeft", "ArrowRight") * dt * 2;
    pitch = clamp(
      pitch + axis("ArrowDown", "ArrowUp") * dt * 1.38,
      -0.41,
      0.89,
    );
  }
  const f = axis("KeyW", "KeyS"),
    r = axis("KeyD", "KeyA"),
    len = Math.hypot(f, r);
  const pace =
    (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 6.05 : 2.29) *
    Number(len > 0 && !held && !picking);
  speed += (pace - speed) * Math.min(1, dt * 17);
  if (len > 0 && !held && !picking) {
    const dir = yaw - Math.atan2(r, f);
    move(p, Math.sin(dir) * speed * dt, Math.cos(dir) * speed * dt, 0.44);
    player.root.rotation.y = turn(player.root.rotation.y, dir, dt);
  } else move(p, 0, 0, 0.44);
  dy -= dt * 12.1;
  p.y = Math.max(0, p.y + dy * dt);
  if (p.y === 0) dy = 0;
  chant = Math.max(0, chant - dt);
  if (action > 0) {
    player.root.rotation.y = turn(player.root.rotation.y, lastDir, dt);
    action = Math.max(0, action - dt / 0.69);
    if (launch && action < 0.46) {
      launch = false;
      if (!held) {
        market.encounter.playerThrow(p, aim.ray, market.officers);
        sound.burst(650, 0.27, 0.18);
      }
    }
  }
  player.animate(now, dt, speed, action, p.y > 0, chant > 0);
  if (picking > 0) {
    player.root.rotation.y = turn(player.root.rotation.y, lastDir, dt);
    player.stoop(Math.sin((Math.PI * picking) / 0.48));
    picking = Math.max(0, picking - dt);
  }
  player.root.children[1].position.y = 0.019 - p.y;
}
function camera(dt: number) {
  const held = street.pursuit === "held";
  const a = intro
    ? 0.653 + Math.sin(now * 0.15) * 0.037
    : held
      ? yaw + 0.66 * (4.2 - street.held)
      : yaw;
  const tilt = intro ? -0.039 : held ? 0.13 : pitch;
  const targetY = intro ? 1.47 : 1.42 + p.y * 0.64;
  const desired = intro ? 3.08 : held ? 3.15 : 3.88 + speed * 0.041;
  let length = desired;
  if (!intro) {
    // Sweep a padded boom from the shoulder to keep the camera in the street.
    for (let d = 0.14; d < desired + 0.13; d += 0.115) {
      const test = shift(p, a, -d * Math.cos(tilt)),
        h = targetY + Math.sin(tilt) * d;
      let hit = h < 0.29 || !clear(p, test);
      if (!hit && h < 2.5)
        hit = obstacles.some(
          (v) => Math.abs(v.x - test.x) < 1.6 && dist(v, test) < v.r + 0.09,
        );
      if (hit) {
        length = Math.max(0.12, d - 0.24);
        break;
      }
    }
  }
  distCam = Math.min(length, distCam + dt * 5);
  // At a wall, lift over the player's shoulder before shortening further.
  const lift = intro ? 0 : clamp((1.65 - distCam) * 0.96, 0, 1.52);
  const q = shift(p, a, -distCam * Math.cos(tilt));
  cam.position.set(q.x, targetY + distCam * Math.sin(tilt) + lift, q.z);
  const focus = shift(p, a, lift * 0.68);
  cam.lookAt(focus.x, targetY - lift * 0.14, focus.z);
  const offset = intro
    ? innerWidth > innerHeight
      ? -0.177
      : 0
    : 0.064 * clamp(distCam / 2, 0, 1);
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    innerWidth * offset,
    0,
    innerWidth,
    innerHeight,
  );
  player.root.visible = true;
}
function step(dt: number) {
  now += dt;
  const before = street.pursuit;
  if (!intro) walk(dt);
  else {
    player.root.rotation.y = 0.65;
    player.animate(now, dt, 0);
  }
  market.update(dt, now, street, p, yaw, sound, intro);
  if (before === "held" && street.pursuit === "free") {
    for (let i = 0; i < 18; i++) {
      const q = shift(p, yaw + Math.PI + i * 0.37, 5.6);
      if (
        inside(q) &&
        clear(p, q) &&
        obstacles.every((v) => dist(v, q) > v.r + 0.56)
      ) {
        p.set(q.x, 0, q.z);
        move(p, 0, 0);
        break;
      }
    }
    keys.clear();
    pitch = 0.16;
    speed = 0;
  }
  const choice = input("weather").value;
  const target = choice === "auto" ? street.weather : choice === "rain" ? 1 : 0;
  wet += clamp(target - wet, -dt * 0.62, dt * 0.62);
  const surface = ground.material as T.MeshStandardMaterial;
  surface.roughness = 0.87 - 0.64 * wet;
  surface.color.setScalar(1 - 0.36 * wet);
  camera(dt);
  sky(cam, now, dt, wet);
  if (!intro) {
    cam.updateMatrixWorld();
    hud.update(
      dt,
      cam,
      p,
      yaw,
      street,
      market,
      document.pointerLockElement === view,
    );
    if (hud.talker >= 0) {
      const torso = market.vendors[hud.talker].root.children[0];
      torso.children[1].rotation.x += 0.085 * Math.sin(now * 7);
      torso.children[3].rotation.x = -0.59 + 0.23 * Math.sin(now * 4);
    }
  }
  sound.update(
    dt,
    p,
    hub,
    yaw,
    p.y > 0 ? 0 : speed,
    street.pursuit === "chase",
    chant > 0
      ? 1
      : street.mood === "rush"
        ? 0.92
        : street.mood === "gather"
          ? 0.56
          : 0.035,
    wet,
  );
}
function frame(time: number) {
  const dt = clamp((time - prev) / 1000, 0.001, 0.1);
  prev = time;
  if (!paused) {
    if (dt > 0.051) {
      step(dt / 2);
      step(dt / 2);
    } else step(dt);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
}
async function run() {
  renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.type = T.PCFShadowMap;
  resize();
  await Promise.allSettled([
    document.fonts.load("600 50px Oswald"),
    document.fonts.load('400 40px "Noto Nastaliq Urdu"', "یوسف"),
    document.fonts.load('500 30px "IBM Plex Sans"'),
  ]);
  ground = makeWorld(scene);
  sky = atmosphere(scene);
  scene.add(player.root);
  market = new Market(scene);
  controls();
  step(0.016);
  renderer.render(scene, cam);
  warmed = true;
  prev = performance.now();
  $("startText").textContent = "Enter Free Roam";
  input("playButton").disabled = false;
  if (import.meta.env.DEV)
    Object.assign(window, {
      game: {
        street,
        market,
        p,
        player,
        cam,
        renderer,
        step,
        sound,
        hud,
        shops,
      },
    });
  requestAnimationFrame(frame);
}
run().catch((error) => {
  console.error(error);
  $("error").hidden = false;
  $("error").textContent =
    "Could not load the streets. Please check WebGL 2 support and reload. " +
    error.message;
});
