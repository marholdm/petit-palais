import {
  CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, BufferGeometry, BufferAttribute, Mesh,
  MeshLambertMaterial, MeshPhysicalMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer, type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { POSES, profilLangue, type P2, type Pose } from '../pose.ts';
import { Souffle, type Air } from './air.ts';
import { doux } from './formes.ts';
import { C } from './palette.ts';
import { aplat, Tete } from './tete.ts';
import { corpsVache, teteVache } from './vache.ts';

/** Trois positions : de côté, entre les deux (on voit la coupe et le visage), de face. */
export type Vue = 'cote' | 'moitie' | 'face';
export type { Air };
const VUES: Record<Vue, { az: number; el: number }> = { cote: { az: 0.3, el: 0.08 }, moitie: { az: 0.88, el: 0.2 }, face: { az: Math.PI / 2, el: 0.03 } };
/** Au-delà de cet angle, on montre la tête entière. */
const ENTIERE = 1.18;

export class Decor {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly cam = new PerspectiveCamera(20, 1, 1, 400);
  readonly tete: Tete;
  private soleil = new DirectionalLight('#fff1dc', 1.75);
  private souffle = new Souffle();
  private anneau: Mesh; private fantome = new Mesh(new BufferGeometry(), aplat(C.citron));
  private vache = new Group(); private teteV: Mesh;
  private az = VUES.cote.az; private el = VUES.cote.el; private azV = this.az; private elV = this.el; private zoom = 1;
  private taille = { w: 1, h: 1 }; private t = 0;
  /** Zone libre de l'écran, en fractions : le visage s'y centre. */
  cadre = { x: 0, y: 0, w: 1, h: 1 };
  /** Cadre affiché : il rejoint l'autre en douceur quand la fiche s'ouvre ou se replie. */
  private cadreV: { x: number; y: number; w: number; h: number } | null = null;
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
    Object.assign(s.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 5, far: 90 });
    this.scene.add(s, s.target);
    // Socle, pré et collines
    const socle = new Mesh(new CylinderGeometry(9.2, 9.8, 1.5, 64), mat(C.creme)); socle.position.set(-4.6, -12.7, 0);
    const lisere = new Mesh(new CylinderGeometry(9.9, 9.9, 0.5, 64), mat(C.orange)); lisere.position.set(-4.6, -13.5, 0);
    const pre = new Mesh(new CircleGeometry(150, 64).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: '#ddfb8e' })); pre.position.y = -13.75;
    for (const m of [socle, lisere, pre]) { m.receiveShadow = true; m.castShadow = m !== pre; this.scene.add(m); }
    for (const [x, z, a, h, c] of [[60, 120, 60, 15, '#9fe08a'], [-50, 125, 70, 19, '#c4ee74'], [5, 140, 60, 24, '#8fdaa0']] as const) {
      const g = new Mesh(new SphereGeometry(1, 40, 20), new MeshLambertMaterial({ color: c })); g.scale.set(a, h, 26); g.position.set(x, -14, z); this.scene.add(g);
    }
    const poil = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.4, sheenColor: new Color('#ffe9f2'), envMap: env, envMapIntensity: 0.5 });
    this.teteV = new Mesh(teteVache(), poil); this.teteV.position.y = 0.72; const corps = new Mesh(corpsVache(), poil);
    this.vache.add(this.teteV, corps); this.teteV.castShadow = corps.castShadow = true; this.vache.scale.setScalar(4.8); this.vache.position.set(5.4, -13.7, 9); this.vache.rotation.y = 1.35; this.scene.add(this.vache);
    // Air
    this.scene.add(this.souffle.groupe);
    this.anneau = new Mesh(new RingGeometry(0.42, 0.56, 40).rotateY(Math.PI), aplat(C.citron)); this.anneau.renderOrder = 31; this.anneau.visible = false; this.scene.add(this.anneau);
    this.fantome.renderOrder = 29; this.fantome.visible = false; this.fantome.frustumCulled = false; this.scene.add(this.fantome);
  }
  resize(w: number, h: number): void { if (w === this.taille.w && h === this.taille.h) return; this.cadreV = null; this.taille = { w, h }; this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.renderer.setSize(w, h, false); }
  vue(v: Vue, net = false): void { this.az = VUES[v].az; this.el = VUES[v].el; if (net) { this.azV = this.az; this.elV = this.el; } }
  get vueActuelle(): Vue { return this.az > ENTIERE ? 'face' : this.az > 0.6 ? 'moitie' : 'cote'; }
  get enCoupe(): boolean { return this.azV < ENTIERE; }
  /** La tête suit le doigt : vers la droite, elle se tourne vers la droite. */
  tourne(dx: number, dy: number): void { this.az = Math.min(1.62, Math.max(-0.5, this.az + dx * 0.006)); this.el = Math.min(0.6, Math.max(-0.25, this.el + dy * 0.005)); }
  zoome(k: number): void { this.zoom = Math.min(2.4, Math.max(0.7, this.zoom * k)); }
  /** Anneau posé là où ça se joue. */
  repere(p: P2 | null): void { this.anneau.visible = !!p; if (p) this.anneau.position.set(p[0], p[1], -0.5); }
  /** Contour de la langue de l'autre son, pour comparer. */
  compare(id: string | null): void {
    this.fantome.visible = !!id; if (!id) return;
    const l = profilLangue(POSES[id], 3);
    const d = doux(l, 2, false), a: number[] = [], idx: number[] = [], e = 0.075;
    d.forEach((p, i) => { const q = d[Math.min(i + 1, d.length - 1)], o = d[Math.max(i - 1, 0)], tx = q[0] - o[0], ty = q[1] - o[1], n = Math.hypot(tx, ty) || 1; a.push(p[0] - (ty / n) * e, p[1] + (tx / n) * e, -0.45, p[0] + (ty / n) * e, p[1] - (tx / n) * e, -0.45); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
    this.fantome.geometry.dispose(); this.fantome.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(a), 3)).setIndex(idx);
  }

  private place(dt: number): void {
    const k = 1 - Math.exp(-dt * 6); this.azV += (this.az - this.azV) * k; this.elV += (this.el - this.elV) * k;
    if (this.cadreV) for (const n of ['x', 'y', 'w', 'h'] as const) this.cadreV[n] += (this.cadre[n] - this.cadreV[n]) * k;
    const { w, h } = this.taille, c = (this.cadreV ??= { ...this.cadre }), face = Math.min(1, Math.max(0, (this.azV - 0.75) / 0.6));
    // Hauteur et largeur à garder visibles dans la zone libre, en centimètres.
    const H = 17.5 + face * 9.5, W = 15.5 + face * 4, fw = w * c.w, fh = h * c.h, cm = Math.max(H / fh, W / fw) / this.zoom;
    const f = Math.tan((this.cam.fov * Math.PI) / 360), D = (cm * h) / 2 / f;
    const cible = new Vector3(1.1 - face * 2.5, -1.6 + face * 9.2, 0);
    // De face, la lumière vient de devant : sinon l'ombre du nez barre le visage.
    this.soleil.position.set(16 + face * 18, 26, -30 + face * 18);
    const d = new Vector3(Math.sin(this.azV) * Math.cos(this.elV), Math.sin(this.elV), -Math.cos(this.azV) * Math.cos(this.elV));
    this.cam.position.copy(cible).addScaledVector(d, D); this.cam.lookAt(cible); this.cam.aspect = w / h; this.cam.near = Math.max(1, D - 60); this.cam.far = D + 320;
    this.cam.setViewOffset(w, h, w / 2 - (c.x + c.w / 2) * w, h / 2 - (c.y + c.h / 2) * h, w, h); this.cam.updateProjectionMatrix();
    this.tete.entiere(!this.enCoupe);
  }
  /** Position à l'écran d'un point de la coupe. */
  ecran(p: P2): P2 { const v = new Vector3(p[0], p[1], -0.2).project(this.cam); return [((v.x + 1) / 2) * this.taille.w, ((1 - v.y) / 2) * this.taille.h]; }

  image(dt: number, pose: Pose): void {
    this.t += dt; this.place(dt);
    const a = this.air, voit = this.enCoupe;
    // Cordes vocales : écartées quand l'air passe seul, rapprochées et vibrantes pour la voix.
    this.ouvertureGlotte += ((a.voix ? 0 : 1) - this.ouvertureGlotte) * (1 - Math.exp(-dt * 12));
    this.tete.corde.position.z = 0.02 + this.ouvertureGlotte * 0.42 + (a.voix ? 0.09 * Math.sin(this.t * 60) : 0);
    this.souffle.groupe.visible = voit; this.souffle.image(dt, pose, a);
    if (this.anneau.visible) { this.anneau.scale.setScalar(1 + 0.14 * Math.sin(this.t * 5)); this.anneau.visible = voit; }
    this.teteV.rotation.z = Math.sin(this.t * 1.7) * 0.04; this.teteV.rotation.y = Math.sin(this.t * 0.6) * 0.12;
    this.renderer.render(this.scene, this.cam);
  }
}
