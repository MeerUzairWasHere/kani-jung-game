import * as T from "three";
import {
  box,
  ball,
  bar,
  cyl,
  vec,
  shadow,
  bake,
  pick,
  range,
  rng,
  group,
  mesh,
  rad,
  TAU,
} from "./art.ts";
import { panel, createTextures, groundMaterial } from "./textures.ts";
import { walls, obstacle, pt } from "./sim.ts";
import data from "./map.json";
const dark = "#38261d",
  oak = "#724735",
  wood = "#905938",
  black = "#252529";
export const residents: { head: T.Group; wall: T.Group; delay: number }[] = [];
// A recessed window with a hinged shutter. Neighbours emerge at different times.
function lookout(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  ang: number,
  ext: number,
) {
  const wall = group(parent, x, y, z, ang);
  box(wall, "#1e1815", 0, 0, ext + 0.06, 1.15, 1.67, 0.08);
  for (const s of [-1, 1]) {
    const h = group(wall, 0.56 * s, 0, ext + 0.11, -s * 0.57);
    box(h, oak, s * 0.28, 0, 0, 0.55, 1.72, 0.059);
    for (let i = -5; i <= 5; i++)
      box(h, wood, s * 0.28, i * 0.14, 0.055, 0.48, 0.11, 0.044);
  }
  box(wall, oak, 0, -0.84, ext + 0.15, 1.29, 0.125, 0.29);
  bake(wall);
  const head = group(wall, 0, -0.42, ext + 0.12);
  ball(head, "#724737", 0, -0.14, 0, 0.49, 0.45, 0.33);
  ball(head, "#c28c6a", 0, 0.19, 0.025, 0.263, 0.32, 0.259);
  ball(head, "#432f27", 0, 0.314, 0, 0.28, 0.17, 0.29);
  for (const sign of [-1, 1]) {
    ball(head, black, sign * 0.052, 0.213, 0.144, 0.025, 0.017, 0.018);
    ball(head, "#af7f61", sign * 0.17, -0.315, 0.135, 0.117, 0.085, 0.17);
  }
  bake(head);
  residents.push({ head, wall, delay: residents.length % 4 });
}
export const shops: {
  shutter: T.Mesh;
  y: number;
  delay: number;
  isBaker: boolean;
}[] = [];
export let baker = pt(0, 0),
  neighbour = pt(0, 0);
function awning(g: T.Group, w: number, col: string) {
  const n = Math.round(w / 0.36);
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5 - n / 2) * w) / n,
      c = j % 2 ? col : "#ead3a1";
    box(g, c, x, 2.91, 0.67, w / n + 0.005, 0.046, 1.5).rotation.x = 0.29;
    box(g, c, x, 2.63, 1.39, w / n + 0.002, 0.21, 0.042);
  }
  for (const s of [-1, 1])
    bar(
      g,
      dark,
      vec(s * w * 0.46, 2.33, 0.05),
      vec(s * w * 0.46, 2.73, 1.32),
      0.042,
    );
}
function display(g: T.Group, isBaker: boolean) {
  const n = isBaker ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const x = (i - n / 2 + 0.5) * 0.87,
      h = range(0.5, 0.85),
      z = range(0.56, 0.9);
    box(g, oak, x, h / 2, z, 0.81, h, 0.69);
    for (let j = 0; j < 3; j++)
      box(g, wood, x, h - j * 0.16 - 0.07, z + 0.35, 0.82, 0.125, 0.03);
    for (let s of [-1, 1])
      box(g, "#b1855e", x + s * 0.36, h / 2, z + 0.371, 0.06, h, 0.03);
    const col = isBaker
      ? "#dfa354"
      : pick(["#ce5530", "#e99829", "#748440", "#d99e57", "#a73019"]);
    for (let j = 0; j < 10; j++)
      ball(
        g,
        col,
        x + range(-0.26, 0.26),
        h + range(0, 0.13),
        z + range(-0.21, 0.21),
        0.26,
        isBaker ? 0.095 : 0.23,
        0.24,
      );
  }
}
function house(
  parent: T.Group,
  moving: T.Group,
  x: number,
  z: number,
  ang: number,
  w: number,
  bakery: boolean,
  market: boolean,
  counter: number,
) {
  const g = group(parent, x, 0, z, ang),
    h = 3.45 + pick([2.75, 5.45, 5.45, 8.15]),
    floors = Math.round((h - 3.45) / 2.72);
  const brick = Math.floor(rng() * 4),
    frame = pick([oak, "#524331", "#543321", "#674832"]),
    window = pick([4, 4, 5, 6, 7]);
  const post = Math.hypot(x, z) < 8;
  const brand = post ? 12 : bakery ? 0 : (counter % 10) + 1;
  box(g, "#644735", 0, h / 2, -1.02, w + 0.025, h, 2);
  box(g, "#68564a", 0, 0.094, 0.18, w - 0.04, 0.19, 0.94);
  box(g, "#988779", 0, 0.19, 0.25, w - 0.04, 0.08, 0.89);
  shadow(g, 0, 0.85, w * 1.53, 2.1);
  for (let j = 0; j <= floors; j++) {
    const y = j === 0 ? 1.725 : 3.45 + 2.72 * (j - 0.5);
    panel(g, brick, 0, y, 0, w, j === 0 ? 3.45 : 2.74);
    box(
      g,
      frame,
      0,
      j === 0 ? 3.45 : 3.45 + j * 2.72,
      0.032,
      w + 0.02,
      0.17,
      0.18,
    );
    if (!j) continue;
    const balcony = j === 1 && (bakery || rng() < 0.48),
      ext = balcony ? 0.56 : 0.085;
    const n = Math.max(1, Math.floor((w - 0.45) / 1.97)),
      spacing = (w - 0.65) / n;
    if (balcony) {
      box(g, frame, 0, y, 0.28, w - 0.56, 2.28, 0.52);
      box(g, dark, 0, y - 1.08, 0.32, w - 0.24, 0.15, 0.89);
      for (let i = 0; i <= n; i++) {
        const u = (i - n / 2) * spacing;
        bar(g, wood, vec(u, y - 1.53, 0.05), vec(u, y - 1.13, 0.61), 0.095);
      }
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n / 2) * spacing,
        ww = Math.min(2.12, spacing - 0.15);
      box(g, dark, u, y, ext - 0.035, ww + 0.11, 2.16, 0.132);
      panel(g, window, u, y, ext + 0.046, ww, 2.05);
      for (const s of [-1, 1])
        box(g, frame, u + s * ww * 0.5, y, ext + 0.061, 0.083, 2.16, 0.092);
      box(g, wood, u, y - 1, ext + 0.1, ww + 0.17, 0.105, 0.23);
    }
    if (j === 1 && (bakery || counter % 8 === 4)) {
      const off = (Math.floor(n / 2) + 0.5 - n / 2) * spacing;
      lookout(
        moving,
        x + off * Math.cos(ang),
        y,
        z - off * Math.sin(ang),
        ang,
        ext + 0.1,
      );
    }
    if (balcony || rng() < 0.36) {
      box(g, "#41423a", 0, y + 1.1, ext, w - 0.16, 0.12, 0.85).rotation.x =
        0.19;
      if (!bakery && rng() < 0.35)
        panel(g, 13, w * 0.15, y - 0.94, ext + 0.24, 1.24, 1.56);
    }
  }
  // The irregular pitched metal roofs and deep eaves break up the skyline.
  const roofColor = pick(["#615049", "#605e57", "#884330", "#4e5451"]);
  box(g, dark, 0, h + 0.06, 0.11, w + 0.08, 0.24, 0.94);
  box(g, roofColor, 0, h + 0.64, -1.14, w + 0.21, 0.15, 4.18).rotation.x =
    0.314;
  panel(g, 12, 0, h + 0.73, -1.14, w + 0.21, 4.14).rotation.x = -rad + 0.314;
  for (const s of [-1, 1])
    box(g, frame, s * (w / 2 - 0.086), h / 2, 0.05, 0.15, h, 0.18);
  if (rng() < 0.44)
    box(g, "#755244", w * 0.21, h + 1.27, -1.24, 0.6, 1.88, 0.62);
  if (market || post) {
    const width = w - 0.67,
      open = (bakery || rng() < 0.51) && !post;
    box(g, "#211d17", 0, 1.53, 0.04, width + 0.12, 2.68, 0.09);
    if (post) {
      panel(g, 5, 0, 1.54, 0.094, width, 2.52);
      const red = "#a83922";
      const u = -width * 0.3;
      cyl(g, red, u, 0.79, 0.9, 0.52, 1.55);
      cyl(g, "#432b26", u, 0.28, 0.9, 0.55, 0.56);
      cyl(g, red, u, 1.57, 0.9, 0.61, 0.12);
      ball(g, red, u, 1.62, 0.9, 0.55, 0.23, 0.55);
      box(g, "#251916", u, 1.37, 1.151, 0.298, 0.081, 0.061);
      box(g, "#fae2ad", u, 1.05, 1.164, 0.245, 0.26, 0.046);
      for (let k = 0; k < 4; k++)
        box(g, oak, u, 1.13 - k * 0.045, 1.19, 0.192, 0.013, 0.013);
      obstacle(
        x + u * Math.cos(ang) + 0.9 * Math.sin(ang),
        z - u * Math.sin(ang) + 0.9 * Math.cos(ang),
        0.29,
      );
    } else panel(g, bakery ? 15 : 14, 0, 1.54, 0.094, width, 2.52);
    if (open) {
      const holder = group(moving, x, 0, z, ang);
      const m = panel(holder, pick([8, 9, 10, 11]), 0, 2.74, 0.17, width, 0.22);
      shops.push({
        shutter: m,
        y: 0.22,
        delay: range(0.15, 5),
        isBaker: bakery,
      });
    } else if (!post)
      panel(g, pick([8, 9, 10, 11]), 0, 1.54, 0.17, width, 2.52);
    for (const s of [-1, 1])
      box(g, frame, (s * width) / 2, 1.62, 0.14, 0.17, 2.92, 0.29);
    box(g, dark, 0, 3.42, 0.16, width + 0.35, 1.09, 0.3);
    panel(g, 16 + brand, 0, 3.42, 0.32, width + 0.26, 1);
    if (!post && (open || rng() < 0.25))
      awning(
        g,
        width + 0.15,
        pick(["#9e3523", "#2c665e", "#b66a23", "#824b32"]),
      );
    if (open && (bakery || rng() < 0.4) && !post) {
      display(g, bakery);
      for (const a of [-0.85, 0, 0.85])
        obstacle(
          x + Math.sin(ang) * 0.82 + Math.cos(ang) * a,
          z + Math.cos(ang) * 0.82 - Math.sin(ang) * a,
          0.6,
        );
    }
    if (bakery) {
      baker = pt(
        x + Math.sin(ang) * 1.65 + Math.cos(ang) * 1.65,
        z + Math.cos(ang) * 1.65 - Math.sin(ang) * 1.65,
      );
      neighbour = pt(
        x + Math.sin(ang) * 2.5 - Math.cos(ang) * 1.77,
        z + Math.cos(ang) * 2.5 + Math.sin(ang) * 1.77,
      );
    }
  } else {
    const left = w * 0.22;
    box(g, frame, left, 1.37, 0.09, 1.45, 2.62, 0.22);
    for (let i = -3; i < 4; i++)
      box(g, i % 2 ? oak : wood, left + i * 0.18, 1.39, 0.2, 0.17, 2.38, 0.024);
    ball(g, "#c9a462", left + 0.39, 1.3, 0.24, 0.1, 0.1, 0.12);
    panel(g, window, -left, 1.69, 0.055, Math.min(2.17, w * 0.41), 1.85);
    box(g, frame, -left, 0.8, 0.12, Math.min(2.32, w * 0.43), 0.16, 0.3);
    box(g, "#544a40", left, 2.83, 0.34, 1.9, 0.11, 0.93).rotation.x = 0.18;
  }
}
function tree(g: T.Group, x: number, z: number, size: number) {
  const h = size,
    trunk = "#51402f";
  cyl(g, trunk, x, h * 0.28, z, 0.32, h * 0.56);
  for (let j = 0; j < 7; j++) {
    const u = x + range(-0.28, 0.28) * h,
      v = z + range(-0.26, 0.26) * h,
      t = h * range(0.59, 1);
    bar(g, trunk, vec(x, h * 0.31, z), vec(u, t, v), 0.129, true);
    for (let k = 0; k < 9; k++) {
      const c = pick([
        "#cc7024",
        "#e29632",
        "#db9c38",
        "#a85425",
        "#d18931",
        "#af6f21",
        "#dfb346",
      ]);
      const b = mesh(
        g,
        leaf,
        c,
        u + range(-1.2, 1.2),
        t + range(-0.7, 0.7),
        v + range(-1, 1),
        range(0.68, 1.26),
        range(0.52, 1.07),
        range(0.61, 1.3),
      );
      b.rotation.set(range(0, 3), range(0, 3), range(0, 3));
    }
  }
  obstacle(x, z, 0.26);
  shadow(g, x, z, 4.6, 4.1);
}
const leaf = new T.IcosahedronGeometry(1, 0);
function wires(g: T.Group, points: number[][], side: number) {
  const posts = points.map(([x, z], i) => {
    const h = range(6.1, 8);
    cyl(g, "#50453b", x, h / 2, z, 0.2, h);
    box(g, dark, x, h - 0.33, z, 2.1, 0.13, 0.13);
    for (let k = -2; k <= 2; k++)
      cyl(g, "#372924", x + k * 0.46, h - 0.21, z, 0.116, 0.26);
    if (i % 2 === 0) {
      bar(g, black, vec(x, h - 1, z), vec(x + side * 1.25, h - 0.66, z), 0.063);
      ball(g, "#b08c58", x + side * 1.25, h - 0.68, z, 0.59, 0.24, 0.32);
      box(g, "#494b44", x, h - 2, z, 0.48, 0.79, 0.44);
    }
    obstacle(x, z, 0.23);
    return vec(x, h - 0.1, z);
  });
  for (let i = 1; i < posts.length; i++) {
    const a = posts[i - 1],
      b = posts[i];
    for (let j = 0; j < 7; j++) {
      const sag = range(0.35, 1.78),
        k = j * 0.26 - 0.85;
      let last = vec(a.x + k, a.y, a.z);
      for (let l = 1; l <= 9; l++) {
        const t = l / 9,
          point = a.clone().lerp(b, t);
        point.y -= 4 * t * (1 - t) * sag;
        point.x += k;
        bar(g, black, last, point, j === 2 ? 0.045 : 0.024);
        last = point;
      }
    }
  }
}
function dome(g: T.Group, x: number, z: number) {
  const part = group(g, x, 0, z, 0.36);
  cyl(part, "#9f5c43", 0, 4.15, 0, 16, 8.3);
  cyl(part, "#713e30", 0, 8.22, 0, 16.9, 0.55);
  for (let i = 0; i < 16; i++) {
    const f = group(part, 0, 0, 0, (i * TAU) / 16);
    box(f, "#683929", 0, 4.16, 7.85, 1.65, 4.32, 0.25);
    ball(f, "#683929", 0, 6.33, 7.85, 1.65, 2.2, 0.24);
    cyl(f, "#b37250", 1.49, 4, 7.82, 0.41, 8.3);
  }
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      cyl(part, "#95563e", a * 6.25, 4, b * 6.25, 4.65, 8);
      ball(part, "#625241", a * 6.25, 8.26, b * 6.25, 4.79, 5.19, 4.79);
    }
  cyl(part, "#bf8058", 0, 9, 0, 11.6, 2.4);
  ball(part, "#82644b", 0, 10.17, 0, 12.1, 12.9, 12.1);
  cyl(part, "#bd924a", 0, 17, 0, 0.19, 1.4);
  ball(part, "#bd924a", 0, 16.67, 0, 0.69, 0.52, 0.69);
}
export function makeWorld(scene: T.Scene) {
  createTextures();
  const g = group(scene),
    moving = group(scene);
  const ground = mesh(
    scene,
    new T.PlaneGeometry(384, 384),
    groundMaterial(),
    30,
    0,
    110,
  );
  ground.castShadow = false;
  ground.rotation.x = -rad;
  let ctr = 0;
  for (const { x, z, dx, dz, len, bi, i } of walls) {
    const ang = Math.atan2(dz, -dx),
      f = group(g, x + (dx * len) / 2, 0, z + (dz * len) / 2, ang);
    if (bi === 0 && i >= 26 && i <= 29) {
      box(f, "#955d46", 0, 1.34, -0.13, len + 0.1, 2.68, 0.3);
      panel(f, 1, 0, 1.34, 0.04, len, 2.68);
      box(f, "#604136", 0, 2.7, 0, len + 0.1, 0.17, 0.55);
      continue;
    }
    const n = Math.max(1, Math.round(len / 6.2));
    if (len < 3.3) {
      box(f, "#774733", 0, 4, -0.26, len + 0.08, 8, 0.56);
      for (let j = 0; j < 3; j++)
        panel(f, 1, 0, 1.35 + 2.65 * j, 0.04, len, 2.67);
      for (const h of [2.98, 5.74, 7.99])
        box(f, oak, 0, h, 0.06, len, 0.13, 0.18);
      if (len > 1.32) panel(f, 5, 0, 4.4, 0.06, 1.28, 1.93);
      continue;
    }
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) * len) / n,
        bakery = bi === 3 && i === 0 && j === 0;
      house(
        g,
        moving,
        x + dx * a,
        z + dz * a,
        ang,
        len / n,
        bakery,
        bakery ||
          (bi === 3 && i === 0) ||
          (bi === 2 && i === 6) ||
          rng() < (bi === 0 ? 0.42 : 0.25),
        ctr++,
      );
    }
  }
  dome(g, ...(data.tomb as [number, number]));
  const [px, pz] = [-14, 124];
  box(g, "#727538", px, 0.024, pz, 23, 0.036, 16).rotation.y = 0.63;
  for (let k = 0; k < 5; k++)
    tree(
      g,
      px + Math.sin(k * 1.25) * 7,
      pz + Math.cos(k * 1.25) * 6,
      range(6, 10),
    );
  for (const [x, z, h] of [
    [-7, 82, 8.8],
    [3.2, 72, 9.7],
    [17, 93, 9],
    [12.5, 107, 10],
    [34, 117, 8],
    [43, 150, 9],
    [73, 177, 9],
    [-15, 94, 6],
    [-21, 110, 6],
    [20, 56, 7],
    [47, 78, 8],
    [23, 160, 6],
    [65, 206, 8],
    [-4, 26, 8],
  ])
    tree(g, x, z, h);
  wires(
    g,
    [
      [-37, 36],
      [-22, 59],
      [-5.5, 81.2],
      [10, 103.2],
      [32, 134],
      [49, 156],
      [71, 181],
      [91, 193],
    ],
    1,
  );
  wires(
    g,
    [
      [-30, 33],
      [-14, 52],
      [1.1, 73.4],
      [15, 92],
      [33, 117],
      [52, 143],
      [78, 175],
    ],
    -1,
  );
  wires(
    g,
    [
      [-45, 120],
      [-22, 101],
      [3.7, 75.8],
      [24, 55],
      [45, 71],
      [59, 99],
      [68, 135],
      [72, 161],
    ],
    -1,
  );
  const sign = group(g, 7.4, 0, 76.3, -2.25);
  for (const s of [-1, 1]) cyl(sign, "#4b4738", s * 1.58, 1.9, 0, 0.078, 3.8);
  box(sign, dark, 0, 3.54, 0, 3.9, 1.01, 0.13);
  panel(sign, 27, 0, 3.54, 0.075, 3.87, 0.97);
  for (const s of [-1, 1])
    obstacle(
      7.4 + Math.cos(-2.25) * s * 1.58,
      76.3 - Math.sin(-2.25) * s * 1.58,
      0.09,
    );
  for (let i = 0; i < 1750; i++) {
    const e = pick(walls),
      s = rng() * e.len,
      q = range(0.46, 3.6);
    const l = box(
      g,
      pick(["#c49541", "#96653e", "#744b26", "#d0b368"]),
      e.x + e.dx * s + e.dz * q,
      0.018,
      e.z + e.dz * s - e.dx * q,
      0.089,
      0.016,
      0.159,
    );
    l.rotation.y = rng() * 6.28;
  }
  // The court, benches and laundry are scenic additions.
  const cordStart = vec(-12, 4.4, 18),
    cordEnd = vec(3.25, 4.6, 26.4);
  bar(g, black, cordStart, cordEnd, 0.023);
  for (let i = 1; i < 13; i++) {
    const a = cordStart.clone().lerp(cordEnd, i / 13);
    const cloth = group(g, a.x, a.y, a.z, -0.503);
    if (i % 3 === 0) panel(cloth, 13, 0, -0.65, 0, 1, 1.33);
    else
      box(
        cloth,
        ["#aa493a", "#6c979c", "#e7ceb1", "#efd6b1", "#827056"][i % 5],
        0,
        -0.49,
        0,
        0.87,
        0.99,
        0.018,
      );
  }
  for (const [x, z, ang] of [
    [-22, 128, 2.22],
    [-8, 118, -0.92],
    [-7, 29, 2.53],
  ]) {
    const b = group(g, x, 0, z, ang);
    for (const j of [-1, 1]) {
      box(b, black, j * 0.87, 0.28, 0, 0.093, 0.56, 0.56);
      box(b, black, j * 0.87, 0.65, -0.25, 0.093, 0.6, 0.076);
      obstacle(
        x + 0.73 * j * Math.cos(ang),
        z - 0.73 * j * Math.sin(ang),
        0.46,
      );
    }
    obstacle(x, z, 0.44);
    box(b, wood, 0, 0.51, 0, 2.27, 0.105, 0.58);
    for (let k = 0; k < 2; k++)
      box(b, wood, 0, 0.705 + 0.18 * k, -0.24, 2.27, 0.14, 0.075);
  }
  const garden = group(g, -22.9, 0, 109.5, -2.69);
  for (const x of [-1, 1]) cyl(garden, black, x, 1.02, 0, 0.09, 2.04);
  box(garden, dark, 0, 1.56, 0, 2.75, 0.82, 0.12);
  panel(garden, 29, 0, 1.56, 0.066, 2.69, 0.77);
  obstacle(-22.9, 109.5, 0.94);
  bake(g, 27);
  return ground;
}
