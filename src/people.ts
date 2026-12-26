import * as T from "three";
import {
  group,
  box,
  ball,
  cyl,
  bar,
  vec,
  shadow,
  bake,
  mesh,
  rad,
  TAU,
} from "./art.ts";
export type Kind = "local" | "baker" | "woman" | "officer" | "man" | "coat";
const shoe = "#262729",
  skin = "#ae7150",
  hair = "#231d1b",
  cream = "#ecdbb5";
const profiles: Record<Kind, string> = {
  local: "#2d5555",
  man: "#8e4b34",
  baker: "#ede0c3",
  woman: "#713c47",
  officer: "#3e4b45",
  coat: "#635947",
};
// Tailored cross sections, from heel to collar, ellipse widths are in metres.
function cut(g: T.Group, c: string, rings: number[][], steps = 14) {
  const v: number[] = [],
    idx: number[] = [];
  for (const [i, [y, a, b, z = 0]] of rings.entries()) {
    for (let j = 0; j < steps; j++) {
      const f = (j * TAU) / steps;
      v.push(Math.sin(f) * a, y, Math.cos(f) * b + z);
      if (i) {
        const k = (i - 1) * steps + j,
          l = (i - 1) * steps + ((j + 1) % steps);
        idx.push(k, l, k + steps, l, l + steps, k + steps);
      }
    }
  }
  const geom = new T.BufferGeometry();
  geom.setIndex(idx);
  geom.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  geom.computeVertexNormals();
  mesh(g, geom, c);
}
function build(kind: Kind) {
  const local = kind === "local",
    police = kind === "officer",
    long = kind === "coat" || kind === "woman",
    c = profiles[kind],
    pants = police ? "#353e39" : local ? "#303e4a" : "#383439";
  const root = new T.Group(),
    body = group(root, 0, 0.92, 0),
    torso = group(body);
  cut(torso, c, [
    [long ? -0.39 : -0.054, 0.005, 0.005],
    [long ? -0.37 : -0.047, long ? 0.283 : 0.196, long ? 0.19 : 0.148],
    [0.015, 0.208, 0.153],
    [0.089, 0.192, 0.135],
    [0.129, 0.211, 0.15],
    [0.3, 0.215, 0.148],
    [0.435, 0.239, 0.159],
    [0.508, 0.207, 0.123],
    [0.56, 0.089, 0.099],
  ]);
  if (!long)
    cut(torso, police ? shoe : "#243a3c", [
      [-0.053, 0.194, 0.149],
      [0.002, 0.201, 0.156],
    ]);
  cyl(torso, skin, 0, 0.555, 0, 0.152, 0.16);
  if (local) {
    // gathered hood and a small weathered leather satchel
    ball(torso, "#213638", 0, 0.39, -0.127, 0.415, 0.321, 0.205);
    ball(torso, "#365e5a", 0, 0.431, -0.142, 0.41, 0.306, 0.196);
    bar(
      torso,
      "#643e29",
      vec(-0.2, 0.505, -0.142),
      vec(0.18, 0.08, -0.178),
      0.055,
    );
    bar(
      torso,
      "#78462c",
      vec(-0.195, 0.509, 0.1),
      vec(0.18, 0.09, 0.164),
      0.054,
    );
    bar(
      torso,
      "#643e29",
      vec(-0.191, 0.51, -0.147),
      vec(-0.191, 0.51, 0.1),
      0.06,
    );
    box(torso, "#513420", 0.078, 0.057, -0.175, 0.325, 0.24, 0.117);
    box(torso, "#855737", 0.078, 0.079, -0.22, 0.316, 0.18, 0.048);
    box(torso, "#9e6848", 0.078, 0.116, -0.25, 0.33, 0.135, 0.03);
    for (const x of [-0.025, 0.18]) {
      box(torso, "#553527", x, 0.067, -0.27, 0.031, 0.167, 0.01);
      box(torso, "#c2a365", x, 0.047, -0.279, 0.036, 0.026, 0.012);
    }
    for (let j = 0; j < 5; j++)
      ball(
        torso,
        j === 2 ? "#d28344" : j % 2 ? "#8f3324" : "#aa4528",
        0,
        0.5 + j * 0.023,
        -0.012,
        0.388 - j * 0.018,
        0.085,
        0.375,
      );
    const scarf = group(torso, 0.073, 0.544, -0.24);
    scarf.rotation.z = -0.16;
    box(scarf, "#a93f22", 0, -0.107, 0, 0.117, 0.24, 0.023);
    for (let i = 0; i < 3; i++)
      box(scarf, cream, 0, -0.218 + i * 0.016, -0.014, 0.118, 0.005, 0.004);
    for (let s = -4; s <= 4; s++)
      box(scarf, "#a34b23", s * 0.013, -0.243, 0, 0.007, 0.045, 0.01);
    for (let s of [-1, 1])
      bar(
        torso,
        "#66847b",
        vec(s * 0.178, 0.11, -0.093),
        vec(s * 0.208, 0.37, -0.075),
        0.009,
      );
  }
  if (police) {
    box(torso, "#262d2b", 0, 0.297, 0, 0.416, 0.351, 0.313);
    for (let i = -1; i <= 1; i++)
      box(torso, "#4a5143", i * 0.123, 0.256, 0.169, 0.113, 0.137, 0.06);
    box(torso, "#141919", 0, 0.052, 0, 0.441, 0.067, 0.29);
  }
  if (kind === "baker") {
    box(torso, "#967957", 0, 0.104, 0.152, 0.32, 0.59, 0.022);
    box(torso, "#bea584", 0, 0.055, 0.166, 0.23, 0.143, 0.012);
  }
  bake(torso);
  const head = group(body, 0, 0.57, 0.017);
  ball(head, skin, 0, 0.126, 0, 0.244, 0.311, 0.276);
  ball(head, skin, 0, 0.083, 0.129, 0.049, 0.069, 0.064);
  for (const s of [-1, 1]) {
    ball(head, skin, s * 0.116, 0.114, -0.002, 0.045, 0.074, 0.045);
    ball(head, hair, s * 0.047, 0.142, 0.124, 0.024, 0.016, 0.015);
    box(head, hair, s * 0.048, 0.164, 0.123, 0.054, 0.011, 0.012);
  }
  ball(head, "#693524", 0, 0.045, 0.111, 0.059, 0.012, 0.012);
  ball(head, hair, 0, 0.218, -0.026, 0.27, 0.193, 0.287);
  ball(head, hair, 0, 0.132, -0.08, 0.256, 0.237, 0.175);
  if (kind === "woman") {
    ball(head, "#b77658", 0, 0.18, -0.076, 0.344, 0.338, 0.277);
    ball(head, "#c4885e", 0, -0.036, -0.069, 0.472, 0.237, 0.31);
  } else if (police) {
    ball(head, "#263233", 0, 0.24, -0.014, 0.328, 0.276, 0.366);
    box(head, "#192422", 0, 0.202, 0.116, 0.314, 0.038, 0.156);
    for (const s of [-1, 1])
      box(head, "#253430", s * 0.14, 0.113, 0.004, 0.045, 0.136, 0.12);
  } else {
    if (kind !== "local") ball(head, hair, 0, 0.02, 0.057, 0.187, 0.13, 0.17);
    const hat =
      kind === "baker"
        ? cream
        : local
          ? "#283134"
          : kind === "coat"
            ? "#463536"
            : "#8d462b";
    ball(head, hat, 0, 0.273, -0.018, 0.286, 0.184, 0.314);
    cyl(head, hat, 0, 0.236, -0.021, 0.297, 0.096, 0.324);
    if (local) {
      for (let i = 0; i < 32; i++) {
        const a = (i * TAU) / 32;
        cyl(
          head,
          "#343d3e",
          0.147 * Math.sin(a),
          0.234,
          0.16 * Math.cos(a) - 0.021,
          0.007,
          0.083,
        );
      }
      box(
        head,
        "#bc884e",
        -0.079,
        0.237,
        -0.162,
        0.04,
        0.033,
        0.011,
      ).rotation.y = 0.51;
    }
  }
  bake(head);
  const limbs = [-1, 1].map((s) => {
    const leg = group(body, 0.108 * s, -0.043, 0),
      thigh = group(leg);
    cut(thigh, pants, [
      [-0.445, 0.078, 0.079, 0.029],
      [-0.37, 0.086, 0.094, 0.024],
      [-0.1, 0.104, 0.116],
      [0.06, 0.104, 0.126],
    ]);
    ball(thigh, pants, 0, -0.4, 0.029, 0.164, 0.17, 0.169);
    bake(thigh);
    const calf = group(leg, 0, -0.4, 0.029),
      lower = group(calf);
    cut(lower, pants, [
      [-0.377, 0.071, 0.071, -0.01],
      [-0.333, 0.083, 0.08, -0.012],
      [-0.29, 0.069, 0.069, -0.01],
      [-0.15, 0.083, 0.083, -0.02],
      [0, 0.08, 0.082],
    ]);
    ball(lower, shoe, 0, -0.38, 0.023, 0.165, 0.136, 0.29);
    box(
      lower,
      police ? "#181718" : "#baa988",
      0,
      -0.426,
      0.032,
      0.155,
      0.031,
      0.268,
    );
    if (local) box(lower, "#a84627", 0, -0.387, -0.1, 0.105, 0.026, 0.026);
    bake(lower);
    const arm = group(body, 0.221 * s, 0.422, 0);
    arm.rotation.z = 0.115 * s;
    const sleeve = group(arm);
    cut(sleeve, c, [
      [-0.316, 0.075, 0.076],
      [-0.23, 0.084, 0.085],
      [-0.113, 0.09, 0.096],
      [0, 0.094, 0.102],
      [0.06, 0.063, 0.077],
      [0.084, 0.005, 0.005],
    ]);
    ball(sleeve, c, 0, -0.295, 0, 0.157, 0.159, 0.157);
    if (police)
      box(sleeve, "#222a29", s * 0.061, -0.056, 0, 0.08, 0.144, 0.184);
    bake(sleeve);
    const elbow = group(arm, 0, -0.296, 0);
    cut(elbow, c, [
      [-0.269, 0.056, 0.055],
      [-0.224, 0.071, 0.077],
      [-0.112, 0.08, 0.081],
      [0, 0.074, 0.074],
    ]);
    cyl(elbow, police ? shoe : "#2b3532", 0, -0.268, 0, 0.12, 0.05);
    ball(elbow, police ? shoe : skin, 0, -0.347, 0.009, 0.113, 0.163, 0.111);
    if (police && s > 0) {
      box(elbow, "#53666a", 0, -0.33, 0.178, 0.545, 0.906, 0.044);
      for (const a of [-1, 1])
        box(elbow, shoe, a * 0.27, -0.33, 0.185, 0.027, 0.925, 0.063);
      for (const a of [-1, 1])
        box(elbow, shoe, 0, -0.33 + a * 0.45, 0.185, 0.546, 0.035, 0.06);
      box(elbow, "#242e32", 0, -0.235, 0.204, 0.557, 0.119, 0.023);
      box(elbow, "#91a5a4", 0, -0.048, 0.203, 0.452, 0.157, 0.018);
    }
    bake(elbow);
    return { leg, calf, arm, elbow, s };
  });
  return { root, body, head, limbs };
}
const templates = new Map<Kind, ReturnType<typeof build>>();
export function person(kind: Kind) {
  if (!templates.has(kind)) templates.set(kind, build(kind));
  const source = templates.get(kind)!,
    root = source.root.clone(),
    body = root.children[0],
    head = body.children[1];
  const limbs = source.limbs.map(({ s }, i) => {
    const arm = body.children[3 + i * 2],
      leg = body.children[2 + i * 2];
    return { arm, leg, s, calf: leg.children[1], elbow: arm.children[1] };
  });
  shadow(root, 0, 0, 1.19, 0.82);
  const carried =
    kind === "man" || kind === "woman" || kind === "coat"
      ? mesh(
          limbs[0].elbow,
          new T.DodecahedronGeometry(0.096),
          "#766552",
          0,
          -0.36,
          0.066,
        )
      : undefined;
  if (carried) carried.visible = false;
  function carry(stones: number) {
    if (carried) carried.visible = stones > 0;
  }
  let phase = 0;
  function animate(
    t: number,
    dt: number,
    speed: number,
    action = 0,
    air = false,
    chant = false,
  ) {
    const stride = Math.min(1, Math.abs(speed) / 1.36),
      run = Math.max(0, Math.min(1, (speed - 1.7) / 3.3));
    phase += Math.sign(speed) * dt * (6 + run * 4.5) * stride;
    body.position.y =
      0.92 +
      Math.sin(t * 2.2) * 0.005 -
      Math.cos(2 * phase) * (0.023 + 0.027 * run) * stride;
    body.rotation.x = 0.036 + run * 0.204;
    body.rotation.y = -Math.sin(phase) * stride * 0.128;
    head.rotation.y = Math.sin(t * 1.26) * 0.114;
    head.rotation.x =
      -body.rotation.x * 0.83 + Math.sin(phase * 2) * stride * 0.031;
    for (const { leg, arm, elbow, calf, s } of limbs) {
      const swing = s * Math.sin(phase),
        lift = Math.max(0, s * Math.cos(phase));
      leg.rotation.x = air
        ? s * 0.43 - 0.28
        : -swing * stride * (0.46 + 0.43 * run) - lift * 0.43 * run;
      calf.rotation.x = air
        ? 0.67
        : 0.054 + lift * stride * (0.63 + 0.83 * run);
      arm.rotation.x = swing * stride * (0.43 + 0.51 * run) + 0.08;
      elbow.rotation.x = -0.19 - run * 0.93 - lift * 0.18;
      if (kind === "officer" && s > 0) {
        arm.rotation.x = -0.18;
        elbow.rotation.x = -0.7;
      }
      if (s < 0 && action > 0) {
        const p = 1 - action;
        arm.rotation.x = p < 0.42 ? -p * 7 : -2.94 + (p - 0.42) * 5.1;
        elbow.rotation.x = -0.24 - 1.26 * Math.max(0, 1 - p * 1.7);
      } else if (chant || air) {
        arm.rotation.x = chant ? -2.48 + Math.cos(7 * t) * 0.32 : -0.8;
        arm.rotation.z = s * (chant ? 0.36 : 0.97);
      } else arm.rotation.z = s * (0.116 + run * 0.08);
    }
  }
  function stoop(depth: number) {
    body.position.y -= depth * 0.28;
    body.rotation.x += depth * 0.89;
    for (const { leg, calf, arm, s } of limbs) {
      leg.rotation.x -= depth * 1.8;
      calf.rotation.x += depth * 1.55;
      arm.rotation.x -= depth * (s < 0 ? 1.28 : 0.31);
    }
  }
  return { root, animate, stoop, carry };
}
export function dog() {
  const root = new T.Group(),
    body = group(root);
  ball(body, "#a56738", 0, 0.43, 0, 0.28, 0.35, 0.78);
  ball(body, "#dfb58a", 0, 0.5, 0.29, 0.275, 0.349, 0.288);
  ball(body, "#b57647", 0, 0.657, 0.42, 0.283, 0.29, 0.323);
  ball(body, "#ecd2ab", 0, 0.617, 0.57, 0.183, 0.138, 0.226);
  ball(body, shoe, 0, 0.636, 0.656, 0.089, 0.062, 0.083);
  for (const s of [-1, 1]) {
    ball(body, shoe, s * 0.082, 0.695, 0.537, 0.039, 0.041, 0.042);
    mesh(
      body,
      new T.ConeGeometry(0.079, 0.2, 6),
      "#7e492a",
      s * 0.092,
      0.813,
      0.389,
    );
  }
  bar(body, "#9f602b", vec(0, 0.4, -0.28), vec(0, 0.78, -0.54), 0.059, true);
  bake(body);
  shadow(root, 0, 0, 0.88, 1.14);
  const legs = [-1, 1].flatMap((a) =>
    [-1, 1].map((b) => {
      const g = group(root, a * 0.091, 0.43, b * 0.235);
      cyl(g, "#ae7046", 0, -0.194, 0, 0.082, 0.392);
      ball(g, cream, 0, -0.382, 0.024, 0.09, 0.093, 0.125);
      bake(g);
      return { g, s: a * b };
    }),
  );
  return {
    root,
    animate: (t: number, _dt: number, speed: number) =>
      legs.forEach(
        ({ g, s }) =>
          (g.rotation.x = s * Math.sin(t * 10) * 0.52 * Math.min(1, speed)),
      ),
  };
}
export function vehicle(police: boolean) {
  const root = new T.Group(),
    g = group(root),
    c = police ? "#435552" : "#9e927a",
    glass = "#293937";
  box(g, c, 0, 0.79, 0, 1.94, 0.91, 4.26);
  box(g, c, 0, 1.59, -0.48, 1.86, 1.13, 3.17);
  box(g, glass, 0, 1.665, 1.131, 1.698, 0.604, 0.071);
  box(g, c, 0, 1.672, 1.186, 0.069, 0.654, 0.043);
  box(g, "#262a28", 0, 0.92, 2.15, 0.889, 0.482, 0.075);
  for (let i = -3; i <= 3; i++)
    box(g, c, i * 0.117, 0.914, 2.198, 0.061, 0.435, 0.032);
  box(g, shoe, 0, 0.43, 2.19, 2.03, 0.194, 0.217);
  for (const s of [-1, 1]) {
    box(g, cream, s * 0.71, 0.94, 2.16, 0.318, 0.251, 0.088);
    box(g, glass, s * 0.948, 1.66, -0.5, 0.038, 0.56, 2.79);
    for (let i = 0; i < 3; i++)
      box(g, c, 0.966 * s, 1.657, -1.52 + i * 0.99, 0.067, 0.652, 0.091);
    for (const b of [-1, 1]) {
      cyl(g, shoe, s * 0.961, 0.403, b * 1.37, 0.827, 0.3).rotation.z = rad;
      cyl(g, "#62615a", s * 1.125, 0.403, b * 1.37, 0.472, 0.03).rotation.z =
        rad;
    }
    if (police)
      box(
        g,
        s > 0 ? "#315ab4" : "#bd3823",
        s * 0.33,
        2.256,
        0.37,
        0.59,
        0.144,
        0.26,
      );
  }
  if (police)
    for (let i = -5; i <= 5; i++)
      box(g, shoe, i * 0.149, 1.66, 1.206, 0.022, 0.64, 0.018);
  bake(g);
  shadow(root, 0, 0, 3.6, 6.2);
  return root;
}
