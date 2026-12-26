import type { PerspectiveCamera } from "three";
import { markers } from "./markers.ts";
import {
  capacity,
  dist,
  type XZ,
  clamp,
  roads,
  clear,
  Street,
  pt,
} from "./sim.ts";
import { baker, neighbour } from "./world.ts";
import { BazaarSound } from "./audio.ts";
import data from "./map.json";
import type { Market } from "./market.ts";
export const $ = (id: string) => document.getElementById(id)!;
export const input = (id: string) => $(id) as HTMLInputElement;
const radar = ($("radar") as HTMLCanvasElement).getContext("2d")!;
const lines = [
  ["Adaab! Vaaray chhivaa?", "Hello! How are you?"],
  ["Valiv, behiv. Chai chhe tayaar!", "Come, sit. Tea’s ready!"],
  ["Akh girda, ya treh?", "One girda or three?"],
  ["Waalaikum salaam! Bi chhas vaaray.", "Hello! I’m well."],
  ["Yousuf saeb! Chai chhe tayaar?", "Yousuf, is the tea ready?"],
  ["Treh? Yusufa, me dyu paanch!", "Three? Yousuf, give me five!"],
];
export class Hud {
  timer = 0;
  noticeText = "";
  noticeTime = 0;
  notice(text: string, seconds: number) {
    this.noticeText = text;
    this.noticeTime = seconds;
  }
  status(dt: number, cam: PerspectiveCamera, p: XZ, s: Street, m: Market) {
    this.noticeTime = Math.max(0, this.noticeTime - dt);
    const health = Math.ceil(s.health.hp);
    const bar = $("healthFill");
    if ($("health").textContent !== String(health)) {
      $("health").textContent = String(health);
      $("healthTrack").setAttribute("aria-valuenow", String(health));
      bar.style.width = health + "%";
      bar.style.backgroundColor =
        health > 60 ? "#98dbad" : health > 30 ? "#ffc166" : "#f7785a";
    }
    if ($("stones").textContent !== String(s.stones))
      $("stones").textContent = String(s.stones);
    $("dot").classList.toggle("ready", s.stones > 0);
    $("damage").style.opacity = String(s.health.flash * 2.3);
    markers(cam, p, s, m);
  }
  next = -1;
  turn = 0;
  near = -1;
  map = true;
  lastHint = "";
  talker = -1;
  constructor(private sound: BazaarSound) {}
  display(name: string, text: string, duration: number) {
    this.timer = duration;
    $("caption").querySelector("b")!.textContent = name;
    $("caption").querySelector("span")!.textContent = text;
  }
  line(i: number, p: XZ, yaw: number) {
    const q = i < 3 ? baker : neighbour;
    const pan = clamp(
      ((p.x - q.x) * Math.cos(yaw) + (q.z - p.z) * Math.sin(yaw)) /
        (dist(p, q) + 0.01),
      -1,
      1,
    );
    this.sound.say(i < 3 ? "baker" : "neighbour", i % 3, pan);
    this.talker = i < 3 ? 0 : 1;
    this.display(
      i < 3 ? "Yousuf" : "Neighbour",
      lines[i][0] + "  ·  " + lines[i][1],
      i === 0 ? 2.36 : 3.95,
    );
  }
  talk(p: XZ, yaw: number) {
    if (this.near < 0 || this.timer > 0) return;
    if (this.near <= 1) {
      const [a, b] = [
        [0, 3],
        [2, 5],
        [4, 1],
      ][this.turn++ % 3];
      this.line(a, p, yaw);
      this.next = b;
    } else {
      this.display(
        "Shopper",
        [
          "You’re early. Even the shopkeeper is still looking for his keys.",
          "My list said one girda. My stomach disagreed.",
          "The tea’s getting cold. Come along!",
        ][this.turn++ % 3],
        3.1,
      );
    }
  }
  atlas(p: XZ) {
    const c = ($("streets") as HTMLCanvasElement).getContext("2d")!;
    c.resetTransform();
    c.clearRect(0, 0, 824, 866);
    c.translate(306, 59);
    c.scale(3.16, 3.16);
    const trace = (points: number[][]) => {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
    };
    c.strokeStyle = "#aa9980";
    c.lineWidth = 0.5;
    c.fillStyle = "#59615a";
    c.beginPath();
    for (const block of data.blocks) {
      c.moveTo(...(block[0] as [number, number]));
      for (const [x, y] of block) c.lineTo(x, y);
      c.closePath();
    }
    c.fill("evenodd");
    c.stroke();
    c.strokeStyle = "#e7cca2";
    for (const [i, r] of roads.entries()) {
      trace(r.p);
      c.lineWidth = i ? 1.16 : 2.12;
      c.stroke();
    }
    trace(data.park);
    c.fillStyle = "#95a966";
    c.fill();
    trace(data.court);
    c.fillStyle = "#b68f65";
    c.fill();
    c.font = '500 7.9px "IBM Plex Sans"';
    c.textBaseline = "middle";
    function label(q: XZ, x: number, y: number, name: string, gold = false) {
      c.strokeStyle = gold ? "#ffc561" : "#d5ccb4";
      c.lineWidth = 0.56;
      trace([
        [q.x, q.z],
        [x, y],
      ]);
      c.stroke();
      c.fillStyle = gold ? "#ffc561" : "#efe6ce";
      c.beginPath();
      c.arc(q.x, q.z, gold ? 3.4 : 2.35, 0, 7);
      c.fill();
      c.textAlign = x < q.x ? "right" : "left";
      c.lineWidth = 2.6;
      c.lineJoin = "round";
      c.strokeStyle = "#15201f";
      const tx = x + (x < q.x ? -2 : 2);
      c.strokeText(name, tx, y);
      c.fillText(name, tx, y);
    }
    label(pt(0, 0), 24, -4, "S.R. Gunj Post Office");
    label(pt(-4, 23), -31, 11, "Courtyard");
    label(pt(-14, 124), -34, 139, "Market park");
    label(pt(...(data.tomb as [number, number])), 75, 239, "Budshah tomb");
    label(baker, 31, 104, "Yousuf’s bakery");
    label(p, p.x + (p.x > 50 ? -14 : 14), p.z - 12, "You", true);
    c.textAlign = "center";
    c.fillStyle = "#f5e5cc";
    c.fillText("N", 137, 3);
    trace([
      [137, 10],
      [133, 23],
      [137, 20],
      [141, 23],
    ]);
    c.fill();
  }
  draw(p: XZ, yaw: number, m: Market) {
    const c = radar,
      s = 3.1;
    c.resetTransform();
    c.clearRect(0, 0, 320, 320);
    c.save();
    c.translate(160, 160);
    c.scale(s, s);
    c.translate(-p.x, -p.z);
    c.lineCap = "round";
    c.lineJoin = "round";
    const trace = (pts: number[][]) => {
      c.beginPath();
      for (const [x, z] of pts) c.lineTo(x, z);
    };
    for (const b of data.blocks) {
      trace(b);
      c.closePath();
      c.strokeStyle = "#d3c49f6b";
      c.lineWidth = 0.57;
      c.stroke();
    }
    trace(data.park);
    c.fillStyle = "#8f9d65";
    c.fill();
    trace(data.court);
    c.fillStyle = "#dcc7a575";
    c.fill();
    for (const r of roads) {
      trace(r.p);
      c.lineWidth = r.r * 1.78;
      c.strokeStyle = "#baa785";
      c.stroke();
      c.lineWidth = 0.28;
      c.strokeStyle = "#eee1b1";
      c.stroke();
    }
    for (const pile of m.roadside.piles) {
      if (!pile.left || dist(pile, p) > 38) continue;
      c.beginPath();
      c.moveTo(pile.x, pile.z - 1.6);
      c.lineTo(pile.x + 1.6, pile.z);
      c.lineTo(pile.x, pile.z + 1.6);
      c.lineTo(pile.x - 1.6, pile.z);
      c.closePath();
      c.strokeStyle = "#3b2b18";
      c.lineWidth = 0.95;
      c.stroke();
      c.fillStyle = "#fff1cd";
      c.fill();
    }
    c.beginPath();
    c.arc(baker.x, baker.z, 2.2, 0, 7);
    c.fillStyle = "#f9b043";
    c.fill();
    c.lineWidth = 0.73;
    c.strokeStyle = "#271a13";
    c.stroke();
    c.restore();
    c.save();
    c.translate(160, 160);
    c.rotate(-yaw);
    trace([
      [0, 21],
      [-13, -14],
      [0, -9],
      [13, -14],
    ]);
    c.closePath();
    c.fillStyle = "#fff4cf";
    c.lineWidth = 5;
    c.strokeStyle = "#271a13";
    c.stroke();
    c.fill();
    c.restore();
  }
  update(
    dt: number,
    cam: PerspectiveCamera,
    p: XZ,
    yaw: number,
    s: Street,
    m: Market,
    locked: boolean,
  ) {
    const held = s.pursuit === "held",
      chase = s.pursuit === "chase";
    this.status(dt, cam, p, s, m);
    $("eye").hidden = !chase;
    $("eye").style.opacity = String(1 - s.lost * 0.12);
    $("cinema").hidden = !held;
    $("hud").classList.toggle("detained", held);
    $("map").hidden = $("place").hidden = !this.map;
    if (this.map) {
      this.draw(p, yaw, m);
      const name =
        dist(p, pt(-14, 124)) < 18
          ? "Maharaj Gunj Park"
          : dist(p, pt(-4, 24)) < 12
            ? "Courtyard"
            : dist(p, baker) < 8
              ? "Yousuf’s Bakery"
              : dist(p, pt(96, 190)) < 23
                ? "Budshah Tomb"
                : dist(p, pt(0, 9)) < 10
                  ? "S.R. Gunj Post Office"
                  : "Maharaj Gunj";
      if ($("place").textContent !== name) $("place").textContent = name;
    }
    this.near = -1;
    if (!held && !chase) {
      this.near = m.vendors.findIndex(
        (a) =>
          a.root.visible &&
          a.health.hp > 0 &&
          dist(p, a.pos) < 4.4 &&
          clear(p, a.pos),
      );
      if (
        this.near < 0 &&
        m.actors.some(
          (a) =>
            a.health.hp > 0 &&
            !m.crowd.locals.has(a) &&
            a.kind !== "dog" &&
            a.kind !== "officer" &&
            dist(p, a.pos) < 2.25 &&
            clear(p, a.pos),
        ) &&
        s.mood !== "rush"
      )
        this.near = 2;
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.talker = -1;
      if (this.next >= 0) {
        if (!held && !chase && dist(p, baker) < 12 && m.vendors[0].root.visible)
          this.line(this.next, p, yaw);
        this.next = -1;
      }
    }
    $("caption").hidden = held || this.timer <= 0 || !input("subs").checked;
    const msg =
      this.near >= 0
        ? "<kbd>E</kbd> Talk" +
          (this.near === 0
            ? " to Yousuf"
            : this.near === 1
              ? " to neighbour"
              : "")
        : s.time < 7
          ? locked
            ? "<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Walk &nbsp; <kbd>Shift</kbd> Run"
            : "Drag to look around &nbsp; <kbd>F</kbd> Throw"
          : s.time < 12 && this.map
            ? "The gold dot marks Yousuf’s bakery."
            : "";
    const pile = m.roadside.nearby(p);
    const n = pile ? Math.min(pile.left, capacity - s.stones) : 0;
    const prompt = n
      ? "<kbd>R</kbd> Pick up " + n + (n === 1 ? " stone" : " stones")
      : "";
    const introTip =
      !s.stones && s.time < 11
        ? "Look for roadside stones &nbsp; <kbd>R</kbd> Pick up"
        : "";
    const hint = held
      ? ""
      : prompt ||
        (this.noticeTime > 0
          ? this.noticeText
          : this.timer > 0 || chase
            ? ""
            : this.near >= 0
              ? msg
              : s.time > 3 && introTip
                ? introTip
                : msg);
    if (hint !== this.lastHint) {
      $("hint").innerHTML = hint;
      this.lastHint = hint;
    }
  }
}
