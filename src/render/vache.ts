import { BufferGeometry, TorusGeometry } from 'three';
import { at, ball, capsule, merge, paint, torus } from './geo.ts';

/** Marguerite, la vache de Petit Créneau. */
const INK = '#2b2550', BLACK = '#26233a';
/** Sourire : un arc posé sur le museau, qui en suit l'arrondi. */
function smile(x: number, y: number, r: number, color: string, thick = 0.017, bend = 1.6): BufferGeometry {
  const arc = Math.PI * 0.78, g = new TorusGeometry(r, thick, 6, 14, arc);
  g.rotateZ(-Math.PI / 2 - arc / 2); g.rotateY(Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - bend * p.getZ(i) ** 2);
  g.computeVertexNormals();
  return at(paint(g, color), x, y, 0);
}
/** Tache plaquée sur une boule : az autour de la verticale, el vers le haut (radians). */
function patch(c: [number, number, number], r: [number, number, number], az: number, el: number, w: number, h: number): BufferGeometry {
  const g = ball(0.045, h, w, BLACK, 14);
  g.rotateZ(el); g.rotateY(-az);
  return at(g, c[0] + r[0] * 0.965 * Math.cos(el) * Math.cos(az), c[1] + r[1] * 0.965 * Math.sin(el), c[2] + r[2] * 0.965 * Math.cos(el) * Math.sin(az));
}
const eyes = (x: number, y: number, z: number, r = 0.055): BufferGeometry[] => [-1, 1].flatMap((d) => [
  at(ball(r * 0.7, r * 1.15, r, INK, 10), x, y, d * z),
  at(ball(r * 0.3, r * 0.36, r * 0.34, '#ffffff', 6), x + r * 0.55, y + r * 0.45, d * z - r * 0.28),
]);
const cheeks = (x: number, y: number, z: number, c = '#ff9aa8'): BufferGeometry[] => [-1, 1].map((d) => at(ball(0.03, 0.04, 0.065, c, 8), x, y, d * z));

/** Tête d'environ 80 cm, tournée vers +x, posée sur y = 0. */
export function teteVache(): BufferGeometry {
  const g: BufferGeometry[] = [], y = 0.42;
  const fur = '#fffaf2', pink = '#ffb9bd';
  g.push(at(ball(0.4, 0.41, 0.42, fur, 22), 0, y, 0));
  const c: [number, number, number] = [0, y, 0], r: [number, number, number] = [0.4, 0.41, 0.42];
  g.push(patch(c, r, 0.55, 0.42, 0.17, 0.2), patch(c, r, -1.5, 0.35, 0.2, 0.16), patch(c, r, 2.5, 0.1, 0.2, 0.22), patch(c, r, -2.6, 0.75, 0.15, 0.13), patch(c, r, 1.7, -0.35, 0.11, 0.1));
  g.push(at(ball(0.24, 0.2, 0.31, pink, 18), 0.27, y - 0.15, 0));
  for (const d of [-1, 1]) {
    g.push(at(ball(0.03, 0.042, 0.036, '#d9707e', 8), 0.485, y - 0.09, d * 0.11));
    const ear = ball(0.08, 0.1, 0.2, d > 0 ? BLACK : fur, 12); ear.rotateX(d * 0.35); g.push(at(ear, -0.02, y + 0.12, d * 0.5));
    const inner = ball(0.03, 0.06, 0.13, pink, 10); inner.rotateX(d * 0.35); g.push(at(inner, 0.05, y + 0.12, d * 0.5));
    const h1 = capsule(0.055, 0.12, '#f1dcb4', 8); h1.rotateX(d * 0.6); g.push(at(h1, 0, y + 0.42, d * 0.23));
    // Blanc de l'œil, pour que le regard ressorte aussi sur la tache.
    g.push(at(ball(0.035, 0.085, 0.075, '#ffffff', 12), 0.352, y + 0.12, d * 0.16));
  }
  g.push(at(ball(0.12, 0.09, 0.13, BLACK, 12), 0.1, y + 0.39, 0));
  g.push(...eyes(0.378, y + 0.12, 0.16, 0.05), ...cheeks(0.335, y - 0.01, 0.29), smile(0.505, y - 0.13, 0.12, '#a8404f'));
  return merge(g);
}
/** Corps assis, environ 75 cm : pull rayé et foulard. */
export function corpsVache(): BufferGeometry {
  const shirt = '#f0584a', scarf = '#fff3df', limb = '#fffaf2', g: BufferGeometry[] = [];
  g.push(at(ball(0.25, 0.34, 0.27, shirt, 18), 0, 0.46, 0));
  for (const yy of [0.36, 0.5]) { const r = torus(0.262, 0.02, scarf); r.rotateX(Math.PI / 2); g.push(at(r, 0, yy, 0)); }
  const sc = torus(0.17, 0.05, scarf); sc.rotateX(Math.PI / 2); g.push(at(sc, 0, 0.74, 0));
  for (const d of [-1, 1]) {
    g.push(at(capsule(0.085, 0.1, limb), 0.02, 0.14, d * 0.12), at(ball(0.12, 0.06, 0.09, INK, 10), 0.05, 0.055, d * 0.12));
    const arm = capsule(0.07, 0.2, shirt); arm.rotateX(d * -0.7); g.push(at(arm, 0.02, 0.52, d * 0.3));
    g.push(at(ball(0.075, 0.075, 0.075, limb, 10), 0.02, 0.4, d * 0.4));
  }
  return merge(g);
}
