// Stava Dam (1985): two stacked tailings ponds above an Italian village,
// sagging drain pipe, pressure/liquefaction, upper then lower dam failure,
// mudflow down an empty channel (no people, no destruction shown), memorial.
// Respectful: 268 died, stated plainly; sandcastle analogy; green valley.
// update(id,f,camera) poses all (pure). Bridge look values unchanged.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone, house } from "./build";
import { beam, ctex, planksHD, grassHD, cloudHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 128 - 128, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 165, el: 20 }, 2: { az: 162 }, 3: { az: 162 }, 4: { az: 162 }, 5: { az: 162 },
  6: { az: 162 }, 7: { az: 162 }, 8: { az: 162 }, 9: { az: 162 }, 10: { az: 162 },
  11: { az: 165, el: 20 }, 12: { az: 165, el: 18 }, 13: { az: 165, el: 20 }, 14: { az: 162 }, 15: { az: 165, el: 18 },
};
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const cableBetween = (mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r = 0.045) => {
  const d = b.clone().sub(a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private valley = new THREE.Group(); private plant = new THREE.Group();
  private section = new THREE.Group(); private sand = new THREE.Group();
  private wave = new THREE.Group(); private memorial = new THREE.Group();
  private dams: THREE.Group | null = null; private lunchTable: THREE.Group | null = null;
  private waveDams: THREE.Group | null = null;
  private upperDam: THREE.Group | null = null; private lowerDam: THREE.Group | null = null;
  private mud: THREE.Group | null = null; private seep: THREE.Mesh | null = null;
  private pipe: THREE.Group | null = null; private trickle: THREE.Mesh | null = null;
  private warnBoard: THREE.Group | null = null;
  private sandWall: THREE.Group | null = null; private wetPatch: THREE.Mesh | null = null;
  private can: THREE.Group | null = null; private flag = new THREE.Group();
  private drops: THREE.Mesh[] = []; private flames: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream = M("cream", "#f2e3c2"), white = M("white", "#f7f2e4"), stone = M("stoneGrey", "#b8ab94");
    const steelD = M("steelDark", "#3d444c"), black = M("nearBlack", "#23262e");
    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#7e8894", specular: "#d8dde2", shininess: 45 }), 0.15);
    const wood = lam("woodBeam", () => ({ map: beam() }));
    const planks = lam("planksHD", () => ({ map: planksHD() }));
    const glassSolid = M("glassSolid", "#7fb6c9");
    const red = M("signalRed", "#c0353a"), yellow = M("ochre", "#e8b93a"), gold = M("medalGold", "#e8b93a");
    const navyHull = M("navyHull", "#38506b"), navyHull2 = M("navyHull2", "#2e435c");
    const teal = M("seaTeal", "#2f7fa3"), seaDeep = M("seaDeep", "#1d5a7a"), sandM = M("seabed", "#c9b183");
    const brass = M("brass", "#b07a3a"), rubber = M("rubber", "#2a2a30");
    const chamberPaint = M("chamberYellow", "#e8a13a"), chamberTrim = M("chamberRed", "#c0353a");

    const grassM = lam("grassHDm", () => ({ map: grassHD() }));
    const earth = M("damEarth", "#9a7a52"), earthD = M("damEarthD", "#7d5f3d"), tail = M("tailings", "#8d9291");
    const tailWet = M("tailWet", "#5f6a68"), mudM = M("mudflow", "#6e5236"), mudL = M("mudLight", "#8a6a45");
    const pine = M("pineGreen", "#3f7d44"), rockM = M("alpineRock", "#8b93a0"), snowM = M("snowCap", "#f4f6f8");
    const fluor = M("fluorite", "#7a5aa8"), fluorL = M("fluoriteL", "#a586cc");
    const ground = (G: THREE.Group, mat: THREE.Material = grassM) => {
      const g = mesh(quadUp(-60, 60, -45, 25, 24, 14), mat); g.castShadow = false; G.add(g);
    };
    const mountains = (G: THREE.Group) => {
      for (const [x, z, h, r] of [[-20, -30, 20, 15], [2, -36, 26, 18], [22, -30, 19, 14], [-34, -24, 15, 11], [36, -24, 16, 12]] as const) {
        G.add(mesh(new THREE.ConeGeometry(r, h, 7), rockM, x, h / 2 - 0.5, z));
        G.add(mesh(new THREE.ConeGeometry(r * 0.34, h * 0.34, 7), snowM, x, h - h * 0.17 - 0.5, z));
        G.add(sph(pine, r * 0.72, x, 0.4, z + 3, 1.25, 0.32, 0.8));
      }
    };
    const pines = (G: THREE.Group, list: [number, number, number][]) => {
      const b = new Batch();
      for (const [x, z, h] of list) prop(b, kit, "tree_cone", x, 0, z, h);
      b.build(G);
    };
    const damUnit = (w: number, h: number, pondY: number) => {
      const G = new THREE.Group();
      for (let i = 0; i < 4; i++) { // stepped steep earth bank
        const ww = w * (1 - i * 0.13);
        G.add(bx(i % 2 ? earthD : earth, -ww / 2, (h / 4) * i, -1.6 + i * 0.55, ww / 2, (h / 4) * (i + 1), 1.6 - i * 0.2));
      }
      G.add(bx(tailWet, -w * 0.36, pondY, -4.6, w * 0.36, pondY + 0.22, -0.4)); // grey tailings pond
      G.add(bx(tail, -w * 0.36, pondY + 0.22, -4.6, w * 0.36, pondY + 0.34, -3.4)); // pale beach
      return G;
    };
    const church = (G: THREE.Group, x: number, z: number, s = 1) => {
      const C = new THREE.Group(); C.position.set(x, 0, z); C.scale.setScalar(s);
      C.add(bx(cream, -1.8, 0, -1.4, 1.8, 3.2, 1.4));
      const rf = mesh(new THREE.ConeGeometry(2.9, 1.7, 4), M("churchRoof", "#a34a3a"), 0, 4.05, 0);
      rf.rotation.y = Math.PI / 4; rf.scale.set(1.05, 1, 0.8); C.add(rf);
      C.add(bx(stone, 2.1, 0, -0.75, 3.5, 6.4, 0.75)); // campanile
      const sp = mesh(new THREE.ConeGeometry(1.25, 2.0, 4), M("spire", "#5a6a72"), 2.8, 7.4, 0);
      sp.rotation.y = Math.PI / 4; C.add(sp);
      C.add(bx(black, 2.45, 4.9, 0.72, 3.15, 5.9, 0.82));
      C.add(bx(wood, -0.55, 0, 1.38, 0.55, 1.9, 1.5));
      C.add(sph(glassSolid, 0.5, 0, 2.45, 1.42, 1, 1, 0.25));
      G.add(C);
    };
    const housesRow = (G: THREE.Group, list: [number, number, number, number][]) => {
      const b = new Batch();
      list.forEach(([x, z, w, si], i) => house(b, x, z, (i % 3 - 1) * 0.08, w, 4.2, 3.4 + (i % 3) * 0.7, si));
      b.build(G);
    };

    // ---------- valley: village below two stacked tailings ponds ----------
    {
      const G = this.valley; ground(G); mountains(G);
      this.dams = new THREE.Group(); this.dams.position.set(0, 2.2, -13);
      const lower = damUnit(17, 3.4, 3.4); lower.position.y = 0; this.dams.add(lower);
      const upper = damUnit(14, 3.6, 3.6); upper.position.set(0, 3.5, -2.6); this.dams.add(upper);
      G.add(this.dams);
      G.add(sph(pine, 9, -13, 0.2, -12, 1.3, 0.42, 0.8)); G.add(sph(pine, 9, 13, 0.2, -12, 1.3, 0.42, 0.8));
      housesRow(G, [[-7.5, -6.5, 4.6, 0], [-3.4, -7.5, 4.2, 1], [3.6, -7.2, 4.4, 3], [7.8, -6.2, 4.6, 4], [-10.5, -4, 4.4, 5], [11, -4, 4.4, 6]]);
      church(G, 0.2, -5.2, 0.92);
      G.add(bx(teal, -30, 0.02, 4.6, 30, 0.2, 7.4)); // Avisio hint foreground
      G.add(bx(stone, -30, 0.2, 4.3, 30, 0.42, 4.65)); G.add(bx(stone, -30, 0.2, 7.35, 30, 0.42, 7.7));
      // lunch table foreground (shot 2)
      const T = new THREE.Group(); T.position.set(0, 0, 2.2);
      T.add(bx(white, -2.3, 0.92, -0.85, 2.3, 1.04, 0.85));
      for (const sx of [-1.9, 1.9]) for (const sz of [-0.6, 0.6]) T.add(bx(wood, sx - 0.09, 0, sz - 0.09, sx + 0.09, 0.92, sz + 0.09));
      for (let i = 0; i < 4; i++) {
        T.add(cyl(white, 0.34, 0.34, 0.07, -1.65 + i * 1.1, 1.08, i % 2 ? 0.42 : -0.42, 14));
        T.add(sph(M("bread", "#d9a55c"), 0.2, -1.65 + i * 1.1, 1.18, i % 2 ? 0.42 : -0.42, 1.3, 0.6, 0.8));
      }
      const umb = mesh(new THREE.ConeGeometry(2.9, 0.9, 10), M("umbrella", "#c96a4a"), 0, 3.35, 0); T.add(umb);
      T.add(cyl(wood, 0.07, 0.07, 3.3, 0, 1.65, 0, 8));
      this.lunchTable = T; G.add(T);
      pines(G, [[-9, -10, 5], [9.5, -10, 5.4], [-13, -6, 6], [14, -6, 6], [-6, 1.5, 3.6], [6.4, 1.2, 3.8], [-16, -14, 7], [17, -14, 7]]);
      R.add(G);
    }
    // ---------- fluorite plant ----------
    {
      const G = this.plant; ground(G); mountains(G);
      const shed = (x: number, z: number, w: number, h: number, col: string) => {
        G.add(bx(M("shed" + col, col), x - w / 2, 0, z - 2, x + w / 2, h, z + 2));
        const rf = mesh(new THREE.ConeGeometry(w * 0.72, 1.6, 4), M("plantRoof", "#7a4a3a"), x, h + 0.8, z);
        rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.62); G.add(rf);
        for (let i = 0; i < 3; i++) G.add(bx(glassSolid, x - w / 2 + 0.8 + i * (w / 3), h * 0.45, z + 2.0, x - w / 2 + 1.7 + i * (w / 3), h * 0.78, z + 2.12));
      };
      shed(-3.6, -5, 7, 4.2, "#c9b18a"); shed(4.2, -6, 5.6, 3.4, "#b8a888");
      G.add(cyl(M("chimney", "#a85a44"), 0.55, 0.75, 7.5, -7.6, 3.75, -6.5, 14));
      G.add(cyl(steelD, 0.62, 0.62, 0.4, -7.6, 7.6, -6.5, 14));
      // conveyor of crushed rock + fluorite crystals
      const conv = bx(steelD, -6.5, 2.6, -1.2, 3.5, 2.95, -0.4); conv.rotation.z = 0.16; G.add(conv);
      for (let i = 0; i < 7; i++) G.add(sph(i % 2 ? fluor : fluorL, 0.42, -5.6 + i * 1.35, 3.15 + i * 0.21, -0.8, 1, 0.8, 1));
      for (const [x, z, s] of [[-5.8, 1.6, 1], [-4.4, 2.2, 0.7], [5.6, 1.8, 0.9], [6.8, 0.8, 0.65]] as const)
        for (let i = 0; i < 3; i++) {
          const cr = mesh(new THREE.ConeGeometry(0.42 * s, 1.5 * s, 6), i % 2 ? fluorL : fluor, x + (i - 1) * 0.55 * s, 0.7 * s, z);
          cr.rotation.z = (i - 1) * 0.35; G.add(cr);
        }
      // slurry pipe running to the ponds (back right) + grey outflow
      G.add(cableBetween(steel, V(4.5, 2.2, -3), V(11, 4.6, -12), 0.24));
      G.add(cableBetween(tailWet, V(3.2, 1.5, -2.6), V(5.4, 0.25, 1.8), 0.3));
      G.add(bx(tailWet, 3.4, 0.03, 1.4, 8.6, 0.22, 4.4));
      pines(G, [[-10, -8, 5.5], [10.5, -8, 5.5], [-13, -3, 6], [13.5, -3, 6]]);
      R.add(G);
    }
    // ---------- dam cross-section: steep bank, sagging drain pipe, seep ----------
    {
      const G = this.section; ground(G); mountains(G);
      const bank = new THREE.Group(); bank.position.set(0.6, 0, -3);
      for (let i = 0; i < 6; i++) {
        const w = 15 - i * 1.5;
        bank.add(bx(i % 2 ? earthD : earth, -w / 2, i * 1.05, -2.2 + i * 0.42, w / 2, (i + 1) * 1.05, 2.0 - i * 0.12));
      }
      bank.add(bx(tailWet, -4.6, 6.3, -5.4, 4.6, 6.62, -0.6)); // pond behind crest
      bank.add(bx(tail, -4.6, 6.62, -5.4, 4.6, 6.8, -4.2));
      // second smaller dam stacked behind/above
      const up = damUnit(11, 2.8, 2.8); up.position.set(0, 6.6, -5.2); bank.add(up);
      this.seep = bx(M("seepDark", "#4c3a26"), -1.4, 0.4, 2.02, 1.4, 3.4, 2.16);
      bank.add(this.seep);
      for (let i = 0; i < 4; i++) { // cracks
        const cr = bx(black, -2.6 + i * 1.7, 3.2 - i * 0.35, 2.05, -2.45 + i * 1.7, 5.6 - i * 0.3, 2.14);
        cr.rotation.z = 0.22 - i * 0.1; bank.add(cr);
      }
      G.add(bank);
      // drainage pipe through the toe, sagging in the middle (animated)
      this.pipe = new THREE.Group(); this.pipe.position.set(0.6, 0, 0.6);
      const pmat = M("drainPipe", "#7e8894");
      const seg = (a: THREE.Vector3, b: THREE.Vector3) => this.pipe!.add(cableBetween(pmat, a, b, 0.34));
      seg(V(-5.4, 1.15, 0), V(-1.8, 1.05, 0)); seg(V(-1.8, 1.05, 0), V(0.4, 0.45, 0));
      seg(V(0.4, 0.45, 0), V(2.6, 1.0, 0)); seg(V(2.6, 1.0, 0), V(5.6, 1.1, 0));
      this.pipe.add(cyl(steelD, 0.44, 0.44, 0.5, 5.75, 1.1, 0, 14)).children;
      const mouth = this.pipe.children[this.pipe.children.length - 1] as THREE.Mesh; mouth.rotation.z = Math.PI / 2;
      this.trickle = bx(teal, 5.6, 0.05, -0.35, 7.6, 0.2, 0.35); this.pipe.add(this.trickle);
      G.add(this.pipe);
      // warning board (no text: red triangle + paper) for warnings/investigators
      const B = new THREE.Group(); B.position.set(-4.7, 0, 1.8); B.rotation.y = 0.25;
      B.add(bx(wood, -0.12, 0, -0.12, 0.12, 2.6, 0.12));
      B.add(bx(white, -1.05, 1.7, -0.08, 1.05, 3.3, 0.08));
      const tri = mesh(new THREE.ConeGeometry(0.62, 1.05, 3), red, 0, 2.72, 0.14); tri.scale.z = 0.16; B.add(tri);
      B.add(bx(black, -0.09, 2.42, 0.2, 0.09, 2.95, 0.26)); B.add(sph(black, 0.1, 0, 2.28, 0.22));
      for (let i = 0; i < 3; i++) B.add(bx(M("paperLine", "#9aa4ae"), -0.75, 1.92 + i * 0.16, 0.09, 0.75, 2.0 + i * 0.16, 0.13));
      this.warnBoard = B; G.add(B);
      pines(G, [[-10, -7, 5.5], [11, -7, 5.5], [-13, -2, 6], [14, -2, 6]]);
      R.add(G);
    }
    // ---------- sandcastle analogy ----------
    {
      const G = this.sand; ground(G, lam("sandGround", () => ({ color: "#e6cf9e" }))); mountains(G);
      G.add(sph(M("sandMound", "#ecd3a0"), 5.5, 0, -0.6, -1.5, 1.25, 0.42, 0.9));
      this.sandWall = new THREE.Group(); this.sandWall.position.set(0, 0.55, -0.6);
      const sm = M("castleSand", "#e2c184");
      this.sandWall.add(bx(sm, -3.4, 0, -0.7, 3.4, 2.1, 0.7));
      for (let i = 0; i < 6; i++) this.sandWall.add(bx(sm, -3.3 + i * 1.18, 2.1, -0.7, -2.6 + i * 1.18, 2.65, 0.7));
      for (const sx of [-3.9, 3.9]) {
        this.sandWall.add(cyl(sm, 0.85, 1.0, 3.1, sx, 1.55, 0, 14));
        this.sandWall.add(mesh(new THREE.ConeGeometry(0.95, 1.1, 14), M("castleRoof", "#d9a55c"), sx, 3.65, 0));
      }
      this.sandWall.add(bx(M("castleDoor", "#8a6a45"), -0.55, 0, 0.68, 0.55, 1.25, 0.78));
      G.add(this.sandWall);
      this.wetPatch = bx(M("wetSand", "#b08d55"), -3.4, 0.56, 0.72, 3.4, 2.4, 0.8); G.add(this.wetPatch);
      this.can = new THREE.Group(); this.can.position.set(3.9, 4.4, 0.8);
      this.can.add(cyl(M("canBlue", "#3f7fa8"), 0.62, 0.72, 1.15, 0, 0, 0, 14));
      this.can.add(cableBetween(M("canBlue2", "#3f7fa8"), V(-0.4, 0.25, 0), V(-1.7, -0.55, 0), 0.16));
      this.can.add(sph(M("canRose", "#c96a4a"), 0.34, -1.85, -0.65, 0, 1, 0.7, 1));
      G.add(this.can);
      for (let i = 0; i < 22; i++) {
        const d = sph(new THREE.MeshBasicMaterial({ color: "#9fd4e8", transparent: true, opacity: 0.8 }), 0.09, 0, 0, 0);
        d.castShadow = false; d.layers.set(NOINK); this.drops.push(d); G.add(d);
      }
      G.add(cyl(red, 0.55, 0.42, 0.95, -4.9, 0.48, 1.6, 14)); // bucket
      G.add(bx(yellow, -4.35, 0.75, 2.1, -3.7, 0.9, 2.45)); // spade
      pines(G, [[-10, -8, 5], [10.5, -8, 5]]);
      R.add(G);
    }
    // ---------- collapse + mudflow down an empty channel ----------
    {
      const G = this.wave; ground(G); mountains(G);
      this.waveDams = new THREE.Group(); this.waveDams.position.set(0, 2.0, -13.5);
      this.lowerDam = damUnit(17, 3.4, 3.4); this.waveDams.add(this.lowerDam);
      this.upperDam = damUnit(14, 3.6, 3.6); this.upperDam.position.set(0, 3.5, -2.6); this.waveDams.add(this.upperDam);
      G.add(this.waveDams);
      G.add(sph(pine, 9, -13, 0.2, -12, 1.3, 0.42, 0.8)); G.add(sph(pine, 9, 13, 0.2, -12, 1.3, 0.42, 0.8));
      // empty channel + bridges + houses kept to the sides (no people, no destruction shown)
      G.add(bx(M("channel", "#b6a888"), -2.6, 0.03, -11, 2.6, 0.16, 8));
      for (const bz of [-4, 2.5]) {
        G.add(bx(stone, -4.4, 1.15, bz - 0.55, 4.4, 1.5, bz + 0.55));
        for (let i = 0; i < 7; i++) G.add(bx(wood, -4.1 + i * 1.35, 1.5, bz + 0.45, -3.95 + i * 1.35, 2.25, bz + 0.58));
        G.add(bx(wood, -4.4, 2.18, bz + 0.45, 4.4, 2.34, bz + 0.58));
      }
      housesRow(G, [[-8.6, -6, 4.6, 0], [8.8, -6, 4.6, 2], [-9.4, 0.5, 4.4, 4], [9.6, 0.5, 4.4, 6]]);
      church(G, -7.8, -10.5, 0.85);
      G.add(bx(teal, -30, 0.02, 6.4, 30, 0.2, 9.6)); // Avisio River
      this.mud = new THREE.Group();
      this.mud.add(bx(mudM, -2.5, 0, -9.5, 2.5, 1.15, 0.5));
      for (let i = 0; i < 9; i++)
        this.mud.add(sph(i % 2 ? mudL : mudM, 0.85 - (i % 3) * 0.14, -2.0 + (i % 5) * 1.0, 0.95 + (i % 2) * 0.35, 0.35 - Math.floor(i / 5) * 1.1, 1.15, 0.85, 1));
      for (let i = 0; i < 8; i++) this.mud.add(sph(tail, 0.4, -2.1 + i * 0.6, 1.35, -1.2 - (i % 4) * 1.6));
      this.mud.position.set(0, 0.1, -10.5); G.add(this.mud);
      pines(G, [[-12, -9, 6], [12.5, -9, 6], [-6.2, 3.5, 3.6], [6.6, 3.5, 3.8]]);
      R.add(G);
    }
    // ---------- memorial: stone rows, candles, flowers, green valley ----------
    {
      const G = this.memorial; ground(G); mountains(G);
      G.add(sph(pine, 10, -14, 0.2, -13, 1.35, 0.45, 0.85)); G.add(sph(pine, 10, 14, 0.2, -13, 1.35, 0.45, 0.85));
      housesRow(G, [[-9.5, -7, 4.6, 0], [9.8, -7, 4.6, 3], [-12, -3, 4.4, 5], [12.4, -3, 4.4, 6]]);
      church(G, 7.6, -9.5, 0.95);
      // central memorial stone + wreath
      G.add(bx(stone, -1.5, 0, -3.4, 1.5, 3.6, -2.7));
      G.add(bx(M("memorialFace", "#d8cbb2"), -1.25, 0.35, -2.68, 1.25, 3.3, -2.6));
      const wreath = mesh(new THREE.TorusGeometry(0.78, 0.22, 10, 24), pine, 0, 2.15, -2.45); G.add(wreath);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        G.add(sph(M("wreathFlower" + (i % 3), ["#c96a7a", "#f2e3c2", "#e8b93a"][i % 3]), 0.16, Math.cos(a) * 0.78, 2.15 + Math.sin(a) * 0.78, -2.28));
      }
      // rows of small name stones (the 268, implied) + candles + flowers
      for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) {
        const x = -6.6 + i * 1.32 + (r % 2) * 0.4, z = 0.4 + r * 1.55;
        if (Math.abs(x) < 1.1 && r < 2) continue;
        G.add(bx(r % 2 ? stone : M("nameStone", "#cfc2aa"), x - 0.34, 0, z - 0.12, x + 0.34, 0.78, z + 0.12));
        if ((i + r) % 3 === 0) {
          G.add(cyl(white, 0.11, 0.13, 0.42, x + 0.48, 0.21, z + 0.3, 10));
          const fl = sph(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.35, 0.55) }), 0.11, x + 0.48, 0.56, z + 0.3, 0.75, 1.5, 0.75);
          fl.castShadow = false; fl.layers.set(NOINK); this.flames.push(fl); G.add(fl);
        }
        if ((i + r) % 4 === 1) G.add(sph(M("graveFlower" + (i % 3), ["#c96a7a", "#e8b93a", "#a586cc"][i % 3]), 0.2, x - 0.48, 0.24, z + 0.32, 1, 0.75, 1));
      }
      // Italian flag at half-mast
      this.flag = new THREE.Group(); this.flag.position.set(-4.9, 0, -2.6);
      this.flag.add(cyl(steelD, 0.06, 0.07, 7.6, 0, 3.8, 0, 8));
      const cols = ["#2f7d4f", "#f7f2e4", "#c0353a"];
      cols.forEach((c, i) => this.flag.add(bx(M("itFlag" + i, c), 0.08 + i * 0.62, 4.55, -0.03, 0.7 + i * 0.62, 5.85, 0.03)));
      G.add(this.flag);
      pines(G, [[-8, -11, 5.5], [12, -11, 5.5], [-6.8, 4.6, 3.4], [7.2, 4.6, 3.6]]);
      R.add(G);
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = true;
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- sets per shot ----
    this.valley.visible = id === 1 || id === 2;
    this.plant.visible = id === 3;
    this.section.visible = id === 4 || id === 5 || id === 6 || id === 7 || id === 13;
    this.sand.visible = id === 8;
    this.wave.visible = id === 9 || id === 10 || id === 11;
    this.memorial.visible = id === 12 || id === 14 || id === 15;
    if (this.lunchTable) this.lunchTable.visible = id === 2;
    if (this.warnBoard) this.warnBoard.visible = id === 5 || id === 13;
    this.flag.rotation.y = Math.sin(t * 1.1) * 0.07;
    // seep grows through pressure beat; pipe sags on its word
    const seepU = id === 7 ? smooth((tau - 23.85) / 3.2) : id === 13 ? 1 : id >= 5 ? 0.35 : 0.12;
    if (this.seep) { this.seep.scale.set(0.5 + seepU * 1.5, 0.35 + seepU * 0.85, 1); this.seep.position.y = -0.6 + seepU * 0.9; }
    if (this.pipe) this.pipe.position.y = id >= 6 ? -0.34 * smooth((tau - 21.2) / 1.2) : 0;
    if (this.trickle) this.trickle.scale.x = id === 6 ? 1 - smooth((tau - 21.55) / 1.6) * 0.85 : id > 6 ? 0.15 : 1;
    // sandcastle wall soaks then slumps (gentle, analogy only)
    const soak = id === 8 ? smooth((tau - 27.46) / 2.2) : 0;
    if (this.wetPatch) { this.wetPatch.visible = id === 8; this.wetPatch.scale.y = 0.15 + soak * 0.85; this.wetPatch.position.y = -0.85 + soak * 0.85; }
    if (this.sandWall) {
      const slump = id === 8 ? smooth((tau - 29.6) / 1.1) : 0;
      this.sandWall.scale.y = 1 - slump * 0.34; this.sandWall.rotation.z = slump * 0.045;
    }
    if (this.can) { this.can.rotation.z = id === 8 ? -0.5 * smooth((tau - 27.8) / 0.8) : 0; this.can.position.y = 4.4 + Math.sin(t * 1.6) * 0.08; }
    this.drops.forEach((d, i) => {
      d.visible = id === 8 && tau > 28.2 && tau < 30.6;
      if (!d.visible) return;
      const cyc = ((t * 0.9 + i / 22) % 1);
      d.position.set(2.55 + ((i * 37) % 30) / 14 - 1, 3.55 - cyc * 1.7, 0.75 + ((i * 23) % 20) / 22);
    });
    // collapse: upper slumps onto lower, then lower gives; mud races the empty channel
    if (this.upperDam && this.lowerDam) {
      const u1 = smooth((tau - 32.94) / 0.9), u2 = smooth((tau - 34.94) / 0.9);
      this.upperDam.position.y = 3.5 - u1 * 1.9; this.upperDam.rotation.x = u1 * 0.16; this.upperDam.scale.y = 1 - u1 * 0.35;
      this.lowerDam.position.y = -u2 * 1.15; this.lowerDam.rotation.x = u2 * 0.12; this.lowerDam.scale.y = 1 - u2 * 0.4;
    }
    if (this.mud) {
      const run = id === 9 ? smooth((tau - 34.94) / 1.2) * 0.25
        : id === 10 ? 0.25 + smooth((tau - 35.36) / 3.4) * 0.62
        : id === 11 ? 0.87 + smooth((tau - 38.99) / 2.6) * 0.13 : 0;
      this.mud.position.z = -10.5 + run * 17.5;
      this.mud.position.y = 0.1 + Math.sin(t * 7) * 0.05 * (id === 10 ? 1 : 0.25);
      this.mud.scale.y = id === 11 ? 1 - smooth((tau - 41.78) / 1.6) * 0.45 : 1; // settles as the loss is named
    }
    this.flames.forEach((fl, i) => {
      const s = 1 + Math.sin(t * 6.3 + i * 1.9) * 0.16;
      fl.scale.set(0.75 * s, 1.5 * (2 - s) * 0.72 + 0.42, 0.75 * s);
    });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
