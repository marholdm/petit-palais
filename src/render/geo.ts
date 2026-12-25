import { BufferAttribute, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Teinte une géométrie avec une couleur par sommet. */
export function paint<T extends BufferGeometry>(g: T, color: string | Color): T {
  const c = color instanceof Color ? color : new Color(color);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new BufferAttribute(a, 3));
  return g;
}
export const at = <T extends BufferGeometry>(g: T, x: number, y: number, z: number): T => { g.translate(x, y, z); return g; };

export function merge(list: BufferGeometry[]): BufferGeometry {
  const clean = list.map((g) => {
    const q = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color', 'aC'].includes(k)) q.deleteAttribute(k);
    return q;
  });
  return mergeGeometries(clean, false)!;
}

export const ball = (rx: number, ry: number, rz: number, color: string, seg = 14): BufferGeometry => {
  const g = new SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7)));
  g.scale(rx, ry, rz);
  g.computeVertexNormals();
  return paint(g, color);
};
export const cyl = (r0: number, r1: number, h: number, color: string, seg = 14): BufferGeometry => paint(new CylinderGeometry(r0, r1, h, seg), color);
export const capsule = (r: number, h: number, color: string, seg = 10): BufferGeometry => paint(new CapsuleGeometry(r, h, 4, seg), color);
export const torus = (r: number, t: number, color: string): BufferGeometry => paint(new TorusGeometry(r, t, 8, 20), color);


