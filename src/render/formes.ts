import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, ShapeUtils, Vector2, type Material } from 'three';
import type { P2 } from '../pose.ts';

/** Adoucit un contour en coupant ses angles (Chaikin). */
export function doux(p: P2[], tours = 1, ferme = true): P2[] {
  for (let t = 0; t < tours; t++) {
    const r: P2[] = [];
    if (!ferme) r.push(p[0]);
    const n = p.length, fin = ferme ? n : n - 1;
    for (let i = 0; i < fin; i++) {
      const a = p[i], b = p[(i + 1) % n];
      r.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!ferme) r.push(p[n - 1]);
    p = r;
  }
  return p;
}
function net(p: P2[]): P2[] {
  const r: P2[] = [];
  for (const q of p) { const d = r[r.length - 1]; if (!d || Math.hypot(d[0] - q[0], d[1] - q[1]) > 0.012) r.push(q); }
  while (r.length > 3 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 0.012) r.pop();
  return r;
}

/** Pièce découpée à plat, au bord bombé façon jouet, qui se redessine à chaque mouvement. Sa face regarde -z. */
export class Piece {
  readonly mesh: Mesh;
  contour: P2[] = [];
  private g = new BufferGeometry();
  private pos: Float32Array; private nor: Float32Array; private idx: Uint32Array;
  constructor(mat: Material, private o: { bord?: number; fond?: number; z?: number; max?: number; ombre?: boolean } = {}) {
    const max = o.max ?? 260;
    this.pos = new Float32Array(max * 5 * 3); this.nor = new Float32Array(max * 5 * 3); this.idx = new Uint32Array(max * 3 * 3 * 3);
    this.g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    this.g.setAttribute('normal', new BufferAttribute(this.nor, 3).setUsage(DynamicDrawUsage));
    this.g.setIndex(new BufferAttribute(this.idx, 1).setUsage(DynamicDrawUsage));
    this.mesh = new Mesh(this.g, mat);
    this.mesh.castShadow = o.ombre ?? true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  trace(brut: P2[]): void {
    let p = net(brut);
    let aire = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; aire += a[0] * b[1] - b[0] * a[1]; }
    if (aire < 0) p = p.reverse();
    this.contour = p;
    const n = p.length, b = this.o.bord ?? 0.12, f = this.o.fond ?? 0.5, z = this.o.z ?? 0;
    const { pos, nor, idx } = this;
    const cap: Vector2[] = [];
    // Anneaux : fond, arête, bombé, face.
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], q = p[i], c = p[(i + 1) % n];
      let x1 = q[1] - a[1], y1 = a[0] - q[0], x2 = c[1] - q[1], y2 = q[0] - c[0];
      const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1;
      x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2;
      let nx = x1 + x2, ny = y1 + y2; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const R: [number, number, number, number][] = [[0, z + f, 1, 0], [0, z, 1, 0], [b * 0.32, z - b * 0.72, 0.68, -0.73], [b, z - b, 0.12, -0.99]];
      R.forEach(([d, zz, k, nz], r) => {
        const o = (r * n + i) * 3;
        pos[o] = q[0] - nx * d; pos[o + 1] = q[1] - ny * d; pos[o + 2] = zz;
        nor[o] = nx * k; nor[o + 1] = ny * k; nor[o + 2] = nz;
      });
      cap.push(new Vector2(q[0] - nx * b, q[1] - ny * b));
    }
    let k = 0;
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = r * n + i, c = r * n + j, d = a + n, e = c + n;
      idx[k++] = a; idx[k++] = d; idx[k++] = c; idx[k++] = c; idx[k++] = d; idx[k++] = e;
    }
    for (const t of ShapeUtils.triangulateShape(cap, [])) {
      const [a, c, e] = t.map((i) => cap[i]);
      const s = (c.x - a.x) * (e.y - a.y) - (c.y - a.y) * (e.x - a.x) > 0;
      idx[k++] = 3 * n + t[0]; idx[k++] = 3 * n + t[s ? 2 : 1]; idx[k++] = 3 * n + t[s ? 1 : 2];
    }
    this.g.setDrawRange(0, k);
    this.g.getAttribute('position').needsUpdate = true; this.g.getAttribute('normal').needsUpdate = true; this.g.index!.needsUpdate = true;
  }
}

/** Surface en grille, dont on peut déplacer les points. */
export class Nappe {
  readonly geo = new BufferGeometry();
  readonly pos: Float32Array;
  constructor(readonly n: number, readonly m: number, garde?: (i: number, j: number) => boolean) {
    this.pos = new Float32Array(n * m * 3);
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      if (garde && !(garde(i, j) && garde(i + 1, j) && garde(i, j + 1) && garde(i + 1, j + 1))) continue;
      const a = i * m + j, b = a + 1, c = a + m, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    this.geo.setIndex(idx);
  }
  met(i: number, j: number, x: number, y: number, z: number): void { const o = (i * this.m + j) * 3; this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z; }
  fini(): void { this.geo.getAttribute('position').needsUpdate = true; this.geo.computeVertexNormals(); }
}
