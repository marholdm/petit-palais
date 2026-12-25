import {
  CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, BufferGeometry, BufferAttribute, Matrix4, Mesh,
  MeshLambertMaterial, MeshPhysicalMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer, type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { POSES, resserrement, type P2, type Pose } from '../pose.ts';
import { doux } from './formes.ts';
import { C } from './palette.ts';
import { aplat, Tete } from './tete.ts';
import { corpsVache, teteVache } from './vache.ts';

export type Vue = 'coupe' | 'face';
/** Où passe l'air : bouche, nez, ou les deux. */
export interface Air { voie: 'bouche' | 'nez' | 'deux'; bloque: boolean; voix: boolean; cotes: boolean; frotte: boolean; respire: boolean }
const NB = 64;
const VUES: Record<Vue, { az: number; el: number }> = { coupe: { az: 0.42, el: 0.1 }, face: { az: 1.42, el: 0.03 } };

export class Decor {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly cam = new PerspectiveCamera(20, 1, 1, 400);
  readonly tete: Tete;
  private soleil = new DirectionalLight('#fff1dc', 1.75);
  private bulles: InstancedMesh; private grains = Array.from({ length: NB }, (_, i) => ({ u: i / NB, nez: false, dx: 0, dy: 0, s: Math.random() }));
  private anneau: Mesh; private fantome = new Mesh(new BufferGeometry(), aplat(C.citron));
  private vache = new Group(); private teteV: Mesh;
  private az = VUES.coupe.az; private el = VUES.coupe.el; private azV = this.az; private elV = this.el; private zoom = 1;
  private taille = { w: 1, h: 1 }; private t = 0; private m4 = new Matrix4(); private coul = new Color();
  /** Zone libre de l'écran, en fractions : le visage s'y centre. */
  cadre = { x: 0, y: 0, w: 1, h: 1 };
  air: Air = { voie: 'nez', bloque: false, voix: false, cotes: false, frotte: false, respire: true };
  ouvertureGlotte = 1;

  constructor(canvas: HTMLCanvasElement) {
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.outputColorSpace = SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
    this.scene.background = new Color(C.ciel);
    const env = new PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    const cache = new Map<string, Material>();
    const mat = (hex: string, o: { rugueux?: number; mat?: boolean } = {}): Material => {
      const k = hex + (o.rugueux ?? '') + (o.mat ? 'm' : ''); let m = cache.get(k);
      if (!m && o.mat) cache.set(k, (m = new MeshLambertMaterial({ color: hex, side: DoubleSide })));
      if (!m) cache.set(k, (m = new MeshPhysicalMaterial({ color: hex, roughness: o.rugueux ?? 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35, envMap: env, envMapIntensity: 0.38, side: DoubleSide })));
      return m;
    };
    this.tete = new Tete(mat);
    this.scene.add(this.tete.cote, this.tete.miroir, this.tete.coupe);
    this.scene.add(new HemisphereLight('#fff6ea', '#a89be6', 1.15));
    const s = this.soleil; s.position.set(16, 26, -30); s.target.position.set(0, -2, 0); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    s.shadow.bias = -0.0008; s.shadow.normalBias = 0.05; s.shadow.radius = 4;
    Object.assign(s.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 5, far: 90 });
    this.scene.add(s, s.target);
    // Socle, pré et collines
    const socle = new Mesh(new CylinderGeometry(9.2, 9.8, 1.5, 64), mat(C.creme)); socle.position.set(-2.6, -12.7, 0);
    const lisere = new Mesh(new CylinderGeometry(9.9, 9.9, 0.5, 64), mat(C.orange)); lisere.position.set(-2.6, -13.5, 0);
    const pre = new Mesh(new CircleGeometry(150, 64).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: '#ddfb8e' })); pre.position.y = -13.75;
    for (const m of [socle, lisere, pre]) { m.receiveShadow = true; m.castShadow = m !== pre; this.scene.add(m); }
    for (const [x, z, a, h, c] of [[60, 120, 60, 15, '#9fe08a'], [-50, 125, 70, 19, '#c4ee74'], [5, 140, 60, 24, '#8fdaa0']] as const) {
      const g = new Mesh(new SphereGeometry(1, 40, 20), new MeshLambertMaterial({ color: c })); g.scale.set(a, h, 26); g.position.set(x, -14, z); this.scene.add(g);
    }
    const poil = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.4, sheenColor: new Color('#ffe9f2'), envMap: env, envMapIntensity: 0.5 });
    this.teteV = new Mesh(teteVache(), poil); this.teteV.position.y = 0.72; const corps = new Mesh(corpsVache(), poil);
    this.vache.add(this.teteV, corps); this.teteV.castShadow = corps.castShadow = true; this.vache.scale.setScalar(4.8); this.vache.position.set(5.4, -13.7, 9); this.vache.rotation.y = 1.35; this.scene.add(this.vache);
    // Air
    this.bulles = new InstancedMesh(new SphereGeometry(0.13, 10, 8), aplat('#ffffff'), NB); this.bulles.frustumCulled = false; this.bulles.renderOrder = 30;
    this.bulles.setColorAt(0, this.coul); this.scene.add(this.bulles);
    this.anneau = new Mesh(new RingGeometry(0.42, 0.56, 40).rotateY(Math.PI), aplat(C.citron)); this.anneau.renderOrder = 31; this.anneau.visible = false; this.scene.add(this.anneau);
    this.fantome.renderOrder = 29; this.fantome.visible = false; this.fantome.frustumCulled = false; this.scene.add(this.fantome);
  }
  resize(w: number, h: number): void { this.taille = { w, h }; this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.renderer.setSize(w, h, false); }
  vue(v: Vue, net = false): void { this.az = VUES[v].az; this.el = VUES[v].el; if (net) { this.azV = this.az; this.elV = this.el; } }
  get vueActuelle(): Vue { return this.az > 0.95 ? 'face' : 'coupe'; }
  tourne(dx: number, dy: number): void { this.az = Math.min(1.62, Math.max(-0.5, this.az - dx * 0.006)); this.el = Math.min(0.6, Math.max(-0.25, this.el + dy * 0.005)); }
  zoome(k: number): void { this.zoom = Math.min(2.4, Math.max(0.7, this.zoom * k)); }
  /** Anneau posé là où ça se joue. */
  repere(p: P2 | null): void { this.anneau.visible = !!p; if (p) this.anneau.position.set(p[0], p[1], -0.5); }
  /** Contour de la langue de l'autre son, pour comparer. */
  compare(id: string | null): void {
    this.fantome.visible = !!id; if (!id) return;
    const T = POSES[id].T, l: P2[] = []; for (let i = 3; i < 35; i++) l.push([T[i * 21], T[i * 21 + 1]]);
    const d = doux(l, 2, false), a: number[] = [], idx: number[] = [], e = 0.075;
    d.forEach((p, i) => { const q = d[Math.min(i + 1, d.length - 1)], o = d[Math.max(i - 1, 0)], tx = q[0] - o[0], ty = q[1] - o[1], n = Math.hypot(tx, ty) || 1; a.push(p[0] - (ty / n) * e, p[1] + (tx / n) * e, -0.45, p[0] + (ty / n) * e, p[1] - (tx / n) * e, -0.45); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
    this.fantome.geometry.dispose(); this.fantome.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(a), 3)).setIndex(idx);
  }

  private place(dt: number): void {
    const k = 1 - Math.exp(-dt * 6); this.azV += (this.az - this.azV) * k; this.elV += (this.el - this.elV) * k;
    const { w, h } = this.taille, c = this.cadre, face = Math.min(1, Math.max(0, (this.azV - 0.6) / 0.7));
    // Hauteur et largeur à garder visibles dans la zone libre, en centimètres.
    const H = 17.5 + face * 1.5, W = 15.5, fw = w * c.w, fh = h * c.h, cm = Math.max(H / fh, W / fw) / this.zoom;
    const f = Math.tan((this.cam.fov * Math.PI) / 360), D = (cm * h) / 2 / f;
    const cible = new Vector3(1.1 - face * 1, -1.6 + face * 2.2, 0);
    const d = new Vector3(Math.sin(this.azV) * Math.cos(this.elV), Math.sin(this.elV), -Math.cos(this.azV) * Math.cos(this.elV));
    this.cam.position.copy(cible).addScaledVector(d, D); this.cam.lookAt(cible); this.cam.aspect = w / h; this.cam.near = Math.max(1, D - 60); this.cam.far = D + 320;
    this.cam.setViewOffset(w, h, w / 2 - (c.x + c.w / 2) * w, h / 2 - (c.y + c.h / 2) * h, w, h); this.cam.updateProjectionMatrix();
    this.tete.entiere(this.azV > 0.93);
  }
  /** Position à l'écran d'un point de la coupe. */
  ecran(p: P2): P2 { const v = new Vector3(p[0], p[1], -0.2).project(this.cam); return [((v.x + 1) / 2) * this.taille.w, ((1 - v.y) / 2) * this.taille.h]; }

  image(dt: number, pose: Pose): void {
    this.t += dt; this.place(dt);
    const a = this.air, voit = this.azV < 0.93;
    // Cordes vocales : écartées quand l'air passe seul, rapprochées et vibrantes pour la voix.
    this.ouvertureGlotte += ((a.voix ? 0 : 1) - this.ouvertureGlotte) * (1 - Math.exp(-dt * 12));
    this.tete.corde.position.z = 0.02 + this.ouvertureGlotte * 0.42 + (a.voix ? 0.09 * Math.sin(this.t * 60) : 0);
    this.souffle(dt, pose, voit);
    if (this.anneau.visible) { this.anneau.scale.setScalar(1 + 0.14 * Math.sin(this.t * 5)); this.anneau.visible = voit; }
    this.teteV.rotation.z = Math.sin(this.t * 1.7) * 0.04; this.teteV.rotation.y = Math.sin(this.t * 0.6) * 0.12;
    this.renderer.render(this.scene, this.cam);
  }
  private souffle(dt: number, p: Pose, voit: boolean): void {
    const a = this.air, A = p.A, kb = resserrement(p) / 47;
    const ouv = p.op[0], port: P2 = [-2.5 + 0.42 * ouv + 0.02, 0.35];
    const nez: P2[] = [[-2.5 + 0.35 * ouv, -0.8], port, [-2, 1.9], [-0.9, 2.55], [1.5, 2.95], [4, 2.85], [6, 2.35], [7, 1.75], [7.25, 0.9], [7.6, -0.2]];
    const n = this.bulles; n.visible = voit;
    let q = 0;
    for (const g of this.grains) {
      const large = g.nez ? 0.7 : A[Math.min(47, Math.round(g.u * 47)) * 3 + 2];
      let v = 0.42 * (g.nez ? 0.9 : Math.min(2.1, 0.75 / Math.max(0.3, large)));
      if (a.respire) v *= 0.45; if (g.nez && a.voie === 'bouche') v *= 3;
      const avant = g.u; g.u += v * dt * (0.85 + 0.3 * g.s);
      // Au carrefour, le voile du palais décide de la route.
      if (!g.nez && avant < 0.42 && g.u >= 0.42) { if (a.voie === 'nez' ? a.respire || g.s < 0.9 : a.voie === 'deux' && g.s < 0.45) { g.nez = true; g.u = 0; } }
      if (!g.nez && a.bloque && g.u > kb - 0.03 && avant <= kb) g.u = kb - 0.03 - 0.16 * g.s ** 2;
      if (g.u > 1.12) { g.u = 0; g.nez = false; g.s = Math.random(); }
      let x: number, y: number, z = -0.42;
      const voie = (g.s * 7.3) % 1 - 0.5;
      if (g.nez) { const t = Math.min(0.999, g.u / 1.12) * (nez.length - 1), i = Math.floor(t), f = t - i; x = nez[i][0] + (nez[i + 1][0] - nez[i][0]) * f; y = nez[i][1] + (nez[i + 1][1] - nez[i][1]) * f + voie * 0.45 * (i > 1 ? 1 : 0.3); }
      else {
        const t = Math.min(46.999, g.u * 47), i = Math.floor(t), f = t - i, o = i * 3;
        x = A[o] + (A[o + 3] - A[o]) * f; y = A[o + 1] + (A[o + 4] - A[o + 1]) * f;
        const l = Math.min(0.9, A[o + 2] + (A[o + 5] - A[o + 2]) * f), tx = A[o + 3] - A[o], ty = A[o + 4] - A[o + 1], tl = Math.hypot(tx, ty) || 1;
        x -= (ty / tl) * voie * l * 0.7; y += (tx / tl) * voie * l * 0.7;
        if (g.u > 1) { x += (g.u - 1) * 14; y += voie * (g.u - 1) * 9; }
        if (a.frotte && g.u > kb) { x += Math.sin(this.t * 41 + g.s * 60) * 0.09; y += Math.sin(this.t * 53 + g.s * 90) * 0.13; }
        if (a.bloque && Math.abs(g.u - kb + 0.1) < 0.16) { x += Math.sin(this.t * 37 + g.s * 60) * 0.04; y += Math.sin(this.t * 43 + g.s * 90) * 0.05; }
        if (a.cotes) { const e = Math.max(0, 1 - Math.abs(g.u - kb) / 0.16); y -= e * 0.45; }
      }
      const s = (a.respire ? 0.75 : 1) * (a.cotes && !g.nez && Math.abs(g.u - kb) < 0.13 ? 0.62 : 1) * Math.min(1, g.u * 12 + (g.nez ? 1 : 0)) * (g.u > 1 ? Math.max(0, 1 - (g.u - 1) * 7) : 1);
      this.m4.makeScale(s, s, s).setPosition(x, y, z); n.setMatrixAt(q, this.m4); n.setColorAt(q, this.coul.set(a.voix ? C.citron : '#bff0ff')); q++;
    }
    n.instanceMatrix.needsUpdate = true; n.instanceColor!.needsUpdate = true;
  }
}
