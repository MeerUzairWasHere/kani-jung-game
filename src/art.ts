import * as T from "three";
import { random } from "./sim.ts";
export const TAU = Math.PI * 2,
  rad = Math.PI / 2;
export const rng = random(7731);
export const range = (a: number, b: number) => a + rng() * (b - a);
export const pick = <A>(a: A[]) => a[Math.floor(rng() * a.length)];
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 12, 9),
  pipe = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  plane = new T.PlaneGeometry();
const mats = new Map<string, T.Material>();
export type Paint = string | T.Material;
export function paint(c: Paint) {
  if (typeof c !== "string") return c;
  if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }));
  return mats.get(c)!;
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0, rot = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = rot;
  parent.add(g);
  return g;
}
export function mesh(
  parent: T.Object3D,
  geom: T.BufferGeometry,
  c: Paint,
  x = 0,
  y = 0,
  z = 0,
  w = 1,
  h = 1,
  d = 1,
) {
  const m = new T.Mesh(geom, paint(c));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (
  o: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => mesh(o, cube, c, x, y, z, w, h, d);
export const ball = (
  o: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => mesh(o, sphere, c, x, y, z, w, h, d);
export const cyl = (
  o: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d = w,
) => mesh(o, pipe, c, x, y, z, w, h, d);
export const face = (
  o: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) => mesh(o, plane, c, x, y, z, w, h);
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function bar(
  o: T.Object3D,
  c: Paint,
  a: T.Vector3,
  b: T.Vector3,
  w: number,
  round = false,
) {
  const m = (round ? cyl : box)(
    o,
    c,
    (b.x + a.x) / 2,
    (b.y + a.y) / 2,
    (b.z + a.z) / 2,
    w,
    a.distanceTo(b),
    w,
  );
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
export function canvas(w: number, h: number) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  return cv.getContext("2d")!;
}
export function texture(ctx: CanvasRenderingContext2D, repeat = 1) {
  const tex = new T.CanvasTexture(ctx.canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}
export function noise(c: CanvasRenderingContext2D, n: number) {
  const { width: w, height: h } = c.canvas,
    a = c.getImageData(0, 0, w, h);
  for (let i = 0; i < a.data.length; i += 4) {
    const v = (rng() - 0.5) * n;
    for (let j = 0; j < 3; j++) a.data[i + j] += v;
  }
  c.putImageData(a, 0, 0);
}
// Batch opaque geometry by world cell and texture. Local transforms and face colours
// are baked into typed arrays once, so an entire block draws in a handful of calls.
const solid = new T.MeshLambertMaterial({ vertexColors: true });
export function bake(root: T.Group, chunk = 0) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map<string, T.Mesh[]>();
  root.traverse((child) => {
    if (!(child instanceof T.Mesh)) return;
    const m = child.material,
      K = m.map || m.isMeshBasicMaterial ? m.uuid : "v",
      p = child.matrixWorld.elements;
    const k = chunk
      ? K + Math.floor(p[12] / chunk) + ":" + Math.floor(p[14] / chunk)
      : K;
    if (!sets.has(k)) sets.set(k, []);
    sets.get(k)!.push(child);
  });
  root.clear();
  const mat = new T.Matrix4(),
    norm = new T.Matrix3(),
    v = vec();
  for (const list of sets.values()) {
    const m = list[0].material as T.MeshLambertMaterial;
    const shared = !m.map && !(m instanceof T.MeshBasicMaterial);
    let count = 0,
      indices = 0;
    for (const obj of list) {
      const g = obj.geometry;
      count += g.attributes.position.count;
      indices += g.index?.count ?? g.attributes.position.count;
    }
    const pos = new Float32Array(count * 3),
      nor = new Float32Array(count * 3),
      uv = new Float32Array(count * 2),
      col = new Float32Array(count * 3),
      ix = new Uint32Array(indices);
    let a = 0,
      b = 0;
    for (const obj of list) {
      const g = obj.geometry,
        attr = g.attributes,
        idx = g.index,
        n = attr.position.count;
      mat.multiplyMatrices(inv, obj.matrixWorld);
      norm.getNormalMatrix(mat);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(attr.position, i)
          .applyMatrix4(mat)
          .toArray(pos, (a + i) * 3);
        v.fromBufferAttribute(attr.normal, i)
          .applyMatrix3(norm)
          .normalize()
          .toArray(nor, (a + i) * 3);
        if (shared)
          (obj.material as T.MeshLambertMaterial).color.toArray(
            col,
            (a + i) * 3,
          );
        else if (attr.uv) {
          uv[(a + i) * 2] = attr.uv.getX(i);
          uv[(a + i) * 2 + 1] = attr.uv.getY(i);
        }
      }
      for (let i = 0; i < (idx?.count ?? n); i++)
        ix[b++] = a + (idx ? idx.getX(i) : i);
      a += n;
    }
    const g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(ix, 1));
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.BufferAttribute(nor, 3));
    if (shared) g.setAttribute("color", new T.BufferAttribute(col, 3));
    else g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    const obj = mesh(root, g, shared ? solid : m);
    if (m.transparent) {
      obj.castShadow = false;
    }
  }
  return root;
}
export function softShadow() {
  const c = canvas(64, 64),
    g = c.createRadialGradient(32, 32, 3, 32, 32, 32);
  g.addColorStop(0, "rgba(34,20,18,.78)");
  g.addColorStop(0.56, "rgba(43,27,18,.33)");
  g.addColorStop(1, "rgba(35,25,20,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new T.MeshBasicMaterial({
    map: texture(c),
    transparent: true,
    depthWrite: false,
  });
}
export const shade = softShadow();
export function shadow(
  o: T.Object3D,
  x: number,
  z: number,
  w: number,
  d: number,
) {
  const m = face(o, shade, x, 0.022, z, w, d);
  m.rotation.x = -rad;
  m.castShadow = m.receiveShadow = false;
  return m;
}
