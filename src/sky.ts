import * as T from "three";
import { canvas, texture, range, noise, TAU } from "./art.ts";

export function atmosphere(scene: T.Scene) {
  const c = canvas(4096, 1024);
  const sky = c.createLinearGradient(0, 0, 0, 675);
  sky.addColorStop(0, "#6090a6");
  sky.addColorStop(0.46, "#97bcc7");
  sky.addColorStop(0.83, "#f6dec2");
  sky.addColorStop(1, "#fae0b5");
  c.fillStyle = sky;
  c.fillRect(0, 0, 4096, 1024);
  for (let k = 0; k < 68; k++) {
    const x = range(0, 4096),
      y = range(90, 476);
    for (let j = 0; j < 15; j++) {
      const u = x + range(-100, 100),
        v = y + range(-16, 16),
        r = range(15, 67);
      const g = c.createRadialGradient(u, v, 0, u, v, r);
      g.addColorStop(0, "rgba(255,249,233,.23)");
      g.addColorStop(1, "rgba(247,245,233,0)");
      c.fillStyle = g;
      c.fillRect(u - r, v - r, 2 * r, 2 * r);
    }
  }
  for (let i = 0; i < 3; i++) {
    let walk = 0;
    for (let x = 0; x < 4096; x++) {
      const theta = (x * TAU) / 4096;
      walk = walk * 0.976 + range(-4, 4);
      const y =
        483 +
        i * 74 +
        (54 - i * 16) * Math.sin(theta * 11 + 1.57 * i) +
        21 * Math.cos(theta * 25 + i) +
        10 * Math.sin(theta * 84) +
        walk;
      c.fillStyle = ["#909cab", "#80919a", "#758587"][i];
      c.fillRect(x, y, 1, 1024 - y);
      if (!i) {
        c.fillStyle = "#f7ebe0";
        c.fillRect(
          x,
          y,
          1,
          Math.max(
            0,
            (475 - y) * 0.57 + Math.cos(127 * theta) * 8 + range(-3, 3),
          ),
        );
      }
    }
  }
  const veil = c.createLinearGradient(0, 380, 0, 717);
  veil.addColorStop(0, "#ffe3c900");
  veil.addColorStop(0.68, "#ffe8cf66");
  veil.addColorStop(1, "#ebd4b9");
  c.fillStyle = veil;
  c.fillRect(0, 0, 4096, 1024);
  noise(c, 5);
  const skyMat = new T.MeshBasicMaterial({
    map: texture(c),
    side: T.BackSide,
    fog: false,
    depthWrite: false,
  });
  const dome = new T.Mesh(
    new T.CylinderGeometry(285, 285, 444, 96, 1, true),
    skyMat,
  );
  dome.renderOrder = -100;
  scene.add(dome);
  const fog = new T.FogExp2("#eedbc0", 0.0125);
  scene.fog = fog;
  scene.background = new T.Color("#84acbf");
  const hemi = new T.HemisphereLight("#ddecff", "#ddb18b", 1.8);
  scene.add(hemi);
  const sun = new T.DirectionalLight("#ffdfac", 3.2);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -42,
    right: 42,
    top: 42,
    bottom: -42,
    near: 1,
    far: 180,
  });
  sun.shadow.bias = -0.00038;
  sun.shadow.normalBias = 0.039;
  sun.shadow.radius = 2;
  sun.shadow.camera.updateProjectionMatrix();
  const rainGeo = new T.BufferGeometry(),
    pos = new Float32Array(1100 * 6);
  for (let j = 0; j < pos.length; j += 6) {
    pos[j] = range(-16, 16);
    pos[j + 1] = range(-10, 14);
    pos[j + 2] = range(-16, 16);
  }
  rainGeo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({
      color: "#e6f7ff",
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
  );
  scene.add(rain);
  rain.frustumCulled = false;
  const birds = new T.Group();
  scene.add(birds);
  for (let i = 0; i < 12; i++) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [-0.52, 0.2, 0, -0.24, 0.16, 0, 0, 0, 0, 0.21, 0.15, 0, 0.51, 0.17, 0],
        3,
      ),
    );
    const a = new T.Line(g, new T.LineBasicMaterial({ color: "#362e24" }));
    birds.add(a);
  }
  const dustGeo = new T.BufferGeometry(),
    dustP = new Float32Array(900);
  for (let i = 0; i < dustP.length; i++) dustP[i] = range(-14, 14);
  dustGeo.setAttribute("position", new T.BufferAttribute(dustP, 3));
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      color: "#ffdc8b",
      size: 0.029,
      transparent: true,
      opacity: 0.77,
    }),
  );
  scene.add(dust);
  return (cam: T.Camera, t: number, dt: number, wet: number) => {
    dome.position.copy(cam.position);
    dome.position.y += 63;
    dome.rotation.y = 0.43;
    skyMat.color.setRGB(1 - 0.58 * wet, 1 - 0.48 * wet, 1 - 0.37 * wet);
    const x = Math.round(cam.position.x / 3) * 3,
      z = Math.round(cam.position.z / 3) * 3;
    sun.position.set(x + 16, 54, z + 52);
    sun.target.position.set(x, 0, z);
    sun.intensity = 3.15 - wet * 2.64;
    hemi.intensity = 1.85 - wet * 0.25;
    fog.density = 0.012 + wet * 0.007;
    fog.color.set("#ecd6b9").lerp(new T.Color("#afbdc6"), wet);
    birds.position.set(8, 22, 101);
    birds.children.forEach((child, i) => {
      child.position.set(
        24 * Math.cos(i + t * 0.14),
        i * 0.63 + 3 * Math.sin(i + t * 0.14),
        24 * Math.sin(i + t * 0.14),
      );
      child.scale.y = 0.6 + Math.sin(i + t * 8);
    });
    dust.visible = wet < 0.2;
    dust.position.copy(cam.position);
    dust.rotation.y = t * 0.043;
    rain.visible = wet > 0.02;
    if (rain.visible) {
      rain.position.copy(cam.position);
      rain.material.opacity = wet * 0.26;
      for (let j = 0; j < pos.length; j += 6) {
        pos[j + 1] -= dt * 12;
        if (pos[j + 1] < -10) pos[j + 1] += 24;
        pos[j + 3] = pos[j] + 0.032;
        pos[j + 4] = pos[j + 1] - 0.31;
        pos[j + 5] = pos[j + 2];
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
  };
}
