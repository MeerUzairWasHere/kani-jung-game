import * as T from "three";
import { canvas, texture, noise, rng, range, pick, mesh } from "./art.ts";

const bricks = ["#ae6e55", "#be8a64", "#9a5940", "#c8a582"];
export const brands = [
  ["Yousuf Kandur", "یوسف کاندُر", "#265048", "BAKERS  •  MAHARAJ GUNJ"],
  ["Shah Textiles", "شاہ ٹیکسٹائلز", "#883d2a", "SHAWLS  •  PASHMINA"],
  ["Zoon Chai", "زون چائے", "#2c5259", "KAHWA  •  NOON CHAI"],
  ["Dar & Sons", "ڈار اینڈ سنز", "#d19f4d", "COPPER & BRASS"],
  ["Mir Spices", "میر مصالحہ", "#8d3a28", "KESAR  •  DRY FRUIT"],
  ["Wani Traders", "وانی ٹریڈرز", "#2b544d", "WHOLESALE STORE"],
  ["Bhat Brothers", "بٹ برادران", "#314759", "WOOL  •  HANDLOOM"],
  ["Kashmir Arts", "کشمیر آرٹس", "#722e2c", "CARPETS  •  CRAFTS"],
  ["Safa Stores", "صفا سٹور", "#a16b35", "PROVISIONS"],
  ["Naseem Tailors", "نسیم ٹیلرز", "#3c5344", "TAILORING  •  REPAIRS"],
  ["Ali Cycle Works", "علی سائیکل", "#46545d", "CYCLE  •  REPAIR"],
  ["Maharaj Gunj", "مہاراج گنج", "#224f47", "SHEHR-E-KHAAS   •   SRINAGAR"],
  ["S.R. Gunj", "ڈاک خانہ", "#923324", "POST OFFICE   •   SRINAGAR"],
  ["Maharaj Gunj", "مہاراج گنج", "#48624a", "NEIGHBOURHOOD PARK"],
];
function makeAtlas() {
  const ctx = canvas(2048, 2048);
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  for (let id = 0; id < 16; id++) {
    ctx.save();
    ctx.translate((id % 4) * 512, Math.floor(id / 4) * 512);
    if (id < 4) {
      rect(0, 0, 512, 512, "#7b6153");
      for (let y = 0; y < 32; y++)
        for (let x = -1; x < 9; x++) {
          const u = x * 64 + 32 * (y % 2),
            v = y * 16;
          rect(u, v, 63, 15, bricks[id]);
          rect(u, v, 63, 2, "#ffdeae44");
          rect(
            u,
            v,
            63,
            15,
            rng() > 0.55
              ? "#321d1966"
              : pick(["#f4cb981a", "#401f1d20", "#45201211", "#d2b98866"]),
          );
        }
      for (let j = 0; j < 120; j++)
        rect(range(0, 512), 0, range(2, 8), range(25, 500), "#4827140d");
    } else if (id < 8) {
      const wood = ["#713f27", "#436763", "#93613b", "#624932"][id - 4];
      rect(0, 0, 512, 512, "#31241c");
      for (let i = 0; i < 16; i++) {
        rect(i * 32 + 1, 0, 29, 512, wood);
        for (let j = 0; j < 23; j++)
          rect(
            i * 32 + range(1, 30),
            range(0, 452),
            1,
            range(40, 250),
            "#27161044",
          );
      }
      for (let j = 0; j < 3; j++) {
        const l = 19 + j * 163;
        rect(l - 6, 38, 156, 416, "#301d14");
        rect(l, 44, 144, 404, "#a47650");
        rect(l + 5, 53, 134, 389, wood);
        for (let a = 0; a < 2; a++)
          for (let b = 0; b < 4; b++) {
            const u = l + 10 + a * 64,
              v = 63 + b * 93;
            rect(u, v, 60, 91, "#c79965");
            rect(u, v, 58, 88, "#1a1916");
            const gr = ctx.createLinearGradient(u, v, u + 45, v + 86);
            gr.addColorStop(0, b === 0 ? "#788382" : "#384040");
            gr.addColorStop(1, id === 6 && b > 1 ? "#dda45e" : "#18191a");
            ctx.fillStyle = gr;
            ctx.fillRect(u + 2, v + 4, 54, 80);
            if (id === 5 || (id === 7 && b === 0)) {
              ctx.strokeStyle = "#b59067";
              ctx.lineWidth = 3;
              for (let k = 0; k < 2; k++)
                for (let p = 0; p < 3; p++) {
                  ctx.beginPath();
                  ctx.moveTo(u + 3 + 26 * k, v + 17 + p * 26);
                  ctx.lineTo(u + 16 + k * 26, v + 4 + p * 26);
                  ctx.lineTo(u + 29 + 26 * k, v + 17 + p * 26);
                  ctx.lineTo(u + 16 + 26 * k, v + 30 + p * 26);
                  ctx.closePath();
                  ctx.stroke();
                }
            }
          }
      }
      rect(0, 458, 512, 12, "#291c17");
      rect(0, 438, 512, 10, "#ab805a");
    } else if (id < 12) {
      const c = ["#766b58", "#516969", "#804733", "#676960"][id - 8];
      for (let y = 0; y < 32; y++) {
        rect(0, 16 * y, 512, 16, "#352f28");
        rect(0, 16 * y, 512, 14, c);
        rect(0, 16 * y + 2, 512, 2, "#fff2c355");
      }
      for (let j = 0; j < 160; j++)
        rect(
          range(0, 512),
          range(0, 512),
          range(2, 13),
          range(1, 4),
          "#302a2288",
        );
      rect(4, 4, 9, 508, "#22181799");
      rect(496, 4, 9, 508, "#22181799");
      rect(0, 491, 512, 18, "#31241a");
      rect(212, 457, 95, 12, "#2a231d");
      rect(220, 457, 80, 2, "#ead0a5");
      rect(249, 476, 21, 31, "#ad8853");
    } else if (id === 12) {
      for (let i = 0; i < 32; i++) {
        rect(i * 16, 0, 16, 512, "#555759");
        rect(i * 16 + 3, 0, 13, 512, "#888b88");
        rect(i * 16 + 6, 0, 5, 512, "#b0aba2");
      }
    } else if (id === 13) {
      rect(0, 0, 512, 512, "#81402a");
      for (let j = 0; j < 32; j++)
        for (let i = 0; i < 32; i++) {
          ctx.save();
          ctx.translate(i * 16 + 8, j * 16 + 8);
          ctx.rotate(0.785);
          rect(
            -5,
            -5,
            10,
            10,
            i % 7 === 0 || j % 7 === 0 ? "#d39c4e" : "#55211f",
          );
          rect(-3, -3, 6, 6, (j + i) % 3 === 0 ? "#216254" : "#edb46b");
          ctx.restore();
        }
    } else {
      rect(0, 0, 512, 512, id === 14 ? "#332318" : "#7c4834");
      for (let j = 0; j < 6; j++) {
        for (let i = 0; i < 14; i++) {
          const w = range(21, 37),
            h = range(36, 74);
          rect(
            i * 36 + 5,
            j * 84 + 76 - h,
            w,
            h,
            pick([
              "#91613d",
              "#bb6b2e",
              "#733925",
              "#7f8a61",
              "#ba8a55",
              "#89432c",
            ]),
          );
          rect(i * 36 + 7, j * 84 + 54 - h / 2, w - 4, 6, "#e5b472");
        }
        rect(0, j * 84 + 74, 512, 12, "#341e10");
      }
    }
    if (id === 15) {
      rect(0, 0, 512, 512, "#28190f");
      for (let j = 0; j < 5; j++) {
        for (let i = 0; i < 7; i++) {
          const x = i * 74 + 36,
            y = j * 99 + 57;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.ellipse(x, y - 9 * k, 32, 18, 0, 0, 2 * Math.PI);
            ctx.fillStyle = ["#a75a29", "#ca7635", "#f2b252"][k];
            ctx.fill();
            ctx.strokeStyle = "#7e411d";
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          for (let a = -1; a <= 1; a++)
            for (let b = -1; b <= 1; b++)
              rect(x + a * 11 - 3, y + b * 7 - 20, 4, 3, "#a4642a");
        }
        rect(0, j * 99 + 78, 512, 13, "#80401e");
        rect(0, j * 99 + 78, 512, 2, "#eba966");
      }
    }
    let grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#190f0bbb");
    grad.addColorStop(0.25, "#29151200");
    grad.addColorStop(0.76, "#00000000");
    grad.addColorStop(1, "#1b130e77");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.restore();
  }
  noise(ctx, 32);
  return new T.MeshLambertMaterial({ map: texture(ctx) });
}
function signage() {
  const c = canvas(2048, 1792);
  brands.forEach(([name, ur, col, sub], i) => {
    c.save();
    c.translate((i % 2) * 1024, Math.floor(i / 2) * 256);
    c.fillStyle = col;
    c.fillRect(0, 0, 1024, 256);
    const ink = i === 3 ? "#30291c" : "#ffedc3";
    c.strokeStyle = ink;
    c.lineWidth = 4;
    c.strokeRect(14, 12, 996, 232);
    c.fillStyle = ink;
    c.font = "600 85px Oswald";
    c.fillText(name.toUpperCase(), 42, 135, 602);
    c.font = '500 31px "IBM Plex Sans"';
    c.fillText(sub, 45, 206, 601);
    c.textAlign = "center";
    c.font = '400 67px "Noto Nastaliq Urdu"';
    c.fillText(ur, 825, 137, 295);
    for (let j = 0; j < 720; j++) {
      c.fillStyle = "#29160738";
      c.fillRect(range(0, 1024), range(0, 256), range(1, 9), range(1, 5));
    }
    c.restore();
  });
  noise(c, 22);
  return new T.MeshLambertMaterial({ map: texture(c) });
}
const geo = new Map<number, T.PlaneGeometry>();
let atlas: T.Material, signs: T.Material;
export function createTextures() {
  atlas = makeAtlas();
  signs = signage();
}
export function panel(
  o: T.Object3D,
  i: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const s = i >= 16,
    rows = s ? 7 : 4,
    cols = s ? 2 : 4,
    k = s ? i - 16 : i;
  if (!geo.has(i)) {
    const g = new T.PlaneGeometry(),
      uv = g.attributes.uv;
    for (let j = 0; j < 4; j++)
      uv.setXY(
        j,
        (uv.getX(j) * 0.99 + 0.005 + (k % cols)) / cols,
        1 - ((1 - uv.getY(j)) * 0.99 + 0.005 + Math.floor(k / cols)) / rows,
      );
    geo.set(i, g);
  }
  return mesh(o, geo.get(i)!, s ? signs : atlas, x, y, z, w, h);
}
export function groundMaterial() {
  const c = canvas(1024, 1024);
  c.fillStyle = "#908982";
  c.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 2100; j++) {
    const x = range(0, 1024),
      y = range(0, 1024),
      r = range(2, 76),
      g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? "#44322824" : "#fff3d326");
    g.addColorStop(1, "#75523400");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let j = 0; j < 18; j++) {
    let x = range(0, 1024),
      y = range(0, 1024);
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 16; k++)
      c.lineTo((x += range(-14, 20)), (y += range(-3, 19)));
    c.strokeStyle = "#39291f4a";
    c.lineWidth = range(0.5, 2.1);
    c.stroke();
  }
  for (let i = 0; i < 12000; i++) {
    c.fillStyle = pick(["#d4c8aa99", "#4e484085", "#6f6457aa"]);
    c.fillRect(range(0, 1024), range(0, 1024), range(0.6, 5), range(0.5, 3));
  }
  noise(c, 52);
  const tex = texture(c, 32);
  return new T.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.025,
    roughness: 0.86,
  });
}
