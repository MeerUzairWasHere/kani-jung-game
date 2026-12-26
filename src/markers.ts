import { PerspectiveCamera, Vector3 } from "three";
import {
  capacity,
  clamp,
  clear,
  dist,
  reach,
  type Street,
  type XZ,
} from "./sim.ts";
import type { Market } from "./market.ts";

const layer = document.getElementById("markers") as HTMLCanvasElement;
const ctx = layer.getContext("2d")!;
const point = new Vector3();
function project(camera: PerspectiveCamera, pos: XZ, height: number) {
  point.set(pos.x, height, pos.z).project(camera);
  if (
    point.z < 0 ||
    point.z > 1 ||
    Math.abs(point.x) > 1.04 ||
    Math.abs(point.y) > 1.08
  )
    return false;
  point.x = (1 + point.x) * innerWidth * 0.5;
  point.y = (1 - point.y) * innerHeight * 0.5;
  return true;
}
function pickup(x: number, y: number, near: boolean) {
  const c = ctx;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (near) c.scale(1.16, 1.16);
  c.lineWidth = 1.5;
  c.strokeStyle = "#ffc86b";
  c.fillStyle = "#17201eef";
  c.beginPath();
  c.arc(0, 0, 12, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-6, 2);
  c.lineTo(-4, -3);
  c.lineTo(2, -5);
  c.lineTo(6, -1);
  c.lineTo(5, 3);
  c.lineTo(-3, 5);
  c.closePath();
  c.fillStyle = "#ffce83";
  c.fill();
  c.strokeStyle = "#745134";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-4, -3);
  c.lineTo(-1, 0);
  c.lineTo(6, -1);
  c.moveTo(-1, 0);
  c.lineTo(-3, 5);
  c.stroke();
  c.beginPath();
  c.moveTo(-4, 15);
  c.lineTo(4, 15);
  c.lineTo(0, 20);
  c.fillStyle = "#ffc86b";
  c.fill();
  c.restore();
}
export function markers(cam: PerspectiveCamera, p: XZ, s: Street, m: Market) {
  const c = ctx;
  const ratio = Math.min(1.5, devicePixelRatio);
  const w = Math.round(innerWidth * ratio),
    h = Math.round(innerHeight * ratio);
  if (layer.width !== w || layer.height !== h) {
    layer.width = w;
    layer.height = h;
  }
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, innerWidth, innerHeight);
  if (s.pursuit === "held") return;
  if (s.stones < capacity)
    for (const q of m.roadside.piles) {
      const d = dist(q, p);
      if (!q.left || d > 15 || !clear(p, q) || !project(cam, q, 0.46)) continue;
      c.globalAlpha = clamp((15 - d) / 5, 0.12, 1);
      pickup(point.x, point.y, d <= reach);
    }
  c.textAlign = "center";
  c.font = '600 11px "IBM Plex Sans", sans-serif';
  for (const a of m.everyone) {
    if (!a.root.visible) continue;
    const d = dist(p, a.pos),
      police = a.kind === "officer",
      hp = a.health.hp;
    const range = police || hp < 100 || m.crowd.locals.has(a) ? 31 : 17;
    const y = a.kind === "dog" ? 1.04 : hp === 0 ? 1.47 : 2.04;
    if (d > range || !clear(cam.position, a.pos) || !project(cam, a.pos, y))
      continue;
    const x = Math.round(point.x),
      top = Math.round(point.y);
    const width = Math.round(clamp(350 / (d + 4), 24, 52)),
      left = x - Math.round(width * 0.5);
    c.globalAlpha =
      clamp((range - d) / 4, 0, 1) * (hp === 100 && !police ? 0.78 : 1);
    c.fillStyle = "#13201ff0";
    c.fillRect(left - 1, top - 1, width + 2, 6);
    c.fillStyle = "#64534e";
    c.fillRect(left, top, width, 4);
    c.fillStyle =
      a.health.flash > 0.22
        ? "#fff9ec"
        : hp < 34
          ? "#fe775d"
          : hp < 65
            ? "#ffc166"
            : police
              ? "#98c9ed"
              : "#a5dbae";
    c.fillRect(left, top, width * hp * 0.01, 4);
    const label =
      hp === 0
        ? "RECOVERING"
        : m.encounter.throwing(a)
          ? "THROWING"
          : police && a.fear > 0 && a.health.flash > 0
            ? "FALLING BACK"
            : m.crowd.label(a);
    if (label) {
      c.lineWidth = 3;
      c.strokeStyle = "#19201dda";
      c.strokeText(label, x, top - 6);
      c.fillStyle = label === "THROWING" ? "#ffbb67" : "#fff1d2";
      c.fillText(label, x, top - 6);
    }
  }
  c.globalAlpha = 1;
  const incoming = m.encounter.incoming();
  if (incoming && s.pursuit === "chase") {
    // An amber chevron around the reticle also warns about offscreen throws.
    const facing = cam.getWorldDirection(point);
    const angle =
      Math.atan2(facing.x, facing.z) -
      Math.atan2(incoming.x - p.x, incoming.z - p.z);
    c.save();
    c.translate(innerWidth * 0.5, innerHeight * 0.5);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(-12, -40);
    c.lineTo(0, -48);
    c.lineTo(12, -40);
    c.lineTo(0, -43);
    c.closePath();
    c.lineWidth = 2;
    c.strokeStyle = "#512715cc";
    c.stroke();
    c.fillStyle = "#ffb64a";
    c.fill();
    c.restore();
  }
}
