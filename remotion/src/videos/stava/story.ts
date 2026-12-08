// Stava Dam. Timed to words.json (223 words, 64.491 s). Respectful memorial.
export const FPS = 30;
export const TOTAL = 1935;
export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150];
export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 32.94; // upper dam gives way (gentle kick, respectful)
export const HIT = 34.94; // lower dam follows
export const FLAK = 43.44; // died
export const PATCH = 21.20; // sagged
export const KETTLE = 28.13; // sandcastle
export type Light = "day" | "golden";
export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 122, light: "day", crowd: "none", tau: (t) => t },
  { id: 2, a: 122, b: 255, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 255, b: 376, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 376, b: 479, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 479, b: 584, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 584, b: 716, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 716, b: 824, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 824, b: 922, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 922, b: 1061, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1061, b: 1170, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1170, b: 1311, light: "day", crowd: "none", tau: (t) => t },
  { id: 12, a: 1311, b: 1446, light: "golden", crowd: "none", tau: (t) => t },
  { id: 13, a: 1446, b: 1585, light: "day", crowd: "none", tau: (t) => t },
  { id: 14, a: 1585, b: 1706, light: "day", crowd: "none", tau: (t) => t },
  { id: 15, a: 1706, b: 1935, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 7: 8, 9: 8, 10: 8, 11: 8, 14: 8, 15: 8 };
export const FLASH_AT = 122;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S1a=(f:number)=>dolly([-9,10,27],[0,3.6,-4],pushK(f,0,0.0017),{fov:48,roll:0});
const S1b=(f:number)=>dolly([9,10,27],[0,3.6,-4],pushK(f,61,0.0017),{fov:48,roll:0.03});
const S2a=(f:number)=>dolly([8,8,23],[0,2.8,-3],pushK(f,122,0.0017),{fov:46,roll:0});
const S2b=(f:number)=>dolly([-8,8,23],[0,2.8,-3],pushK(f,195,0.0017),{fov:46,roll:0.03});
const S3a=(f:number)=>dolly([-9,8,22],[0,2.6,-2],pushK(f,268,0.0017),{fov:46,roll:0});
const S3b=(f:number)=>dolly([9,8,22],[0,2.6,-2],pushK(f,325,0.0017),{fov:46,roll:0.03});
const S4a=(f:number)=>dolly([8,7.5,21],[0,3.2,-2],pushK(f,382,0.0017),{fov:46,roll:0});
const S4b=(f:number)=>dolly([-8,7.5,21],[0,3.2,-2],pushK(f,468,0.0017),{fov:46,roll:0.03});
const S5a=(f:number)=>dolly([-8,7,20],[0,3,-1],pushK(f,554,0.0017),{fov:46,roll:0});
const S5b=(f:number)=>dolly([8,7,20],[0,3,-1],pushK(f,668,0.0017),{fov:46,roll:0.03});
const S6a=(f:number)=>dolly([7.5,6.5,19],[0,2.6,-1],pushK(f,783,0.0017),{fov:46,roll:0});
const S6b=(f:number)=>dolly([-7.5,6.5,19],[0,2.6,-1],pushK(f,845,0.0017),{fov:46,roll:0.03});
const S7a=(f:number)=>dolly([-7.5,7,20],[0,3.2,-1],pushK(f,908,0.0017),{fov:46,roll:0});
const S7b=(f:number)=>dolly([7.5,7,20],[0,3.2,-1],pushK(f,984,0.0017),{fov:46,roll:0.03});
const S8a=(f:number)=>dolly([7,6.5,18],[0,2.4,-0.5],pushK(f,1060,0.0017),{fov:46,roll:0});
const S8b=(f:number)=>dolly([-7,6.5,18],[0,2.4,-0.5],pushK(f,1123,0.0017),{fov:46,roll:0.03});
const S9a=(f:number)=>dolly([-10,11,28],[0,3.4,-4],pushK(f,1187,0.0017),{fov:48,roll:0});
const S9b=(f:number)=>dolly([10,11,28],[0,3.4,-4],pushK(f,1237,0.0017),{fov:48,roll:0.03});
const S10a=(f:number)=>dolly([10,10,26],[0,3,-3],pushK(f,1287,0.0017),{fov:48,roll:0});
const S10b=(f:number)=>dolly([-10,10,26],[0,3,-3],pushK(f,1343,0.0017),{fov:48,roll:0.03});
const S11a=(f:number)=>dolly([-9,9,25],[0,2.6,-2],pushK(f,1400,0.0017),{fov:46,roll:0});
const S11b=(f:number)=>dolly([9,9,25],[0,2.6,-2],pushK(f,1459,0.0017),{fov:46,roll:0.03});
const S12a=(f:number)=>dolly([8,7,20],[0,2.4,-1],pushK(f,1519,0.0017),{fov:46,roll:0});
const S12b=(f:number)=>dolly([-8,7,20],[0,2.4,-1],pushK(f,1567,0.0017),{fov:46,roll:0.03});
const S13a=(f:number)=>dolly([-8,7.5,21],[0,3.2,-2],pushK(f,1615,0.0017),{fov:46,roll:0});
const S13b=(f:number)=>dolly([8,7.5,21],[0,3.2,-2],pushK(f,1682,0.0017),{fov:46,roll:0.03});
const S14a=(f:number)=>dolly([8,7,20],[0,2.4,-1],pushK(f,1750,0.0017),{fov:46,roll:0});
const S14b=(f:number)=>dolly([-8,7,20],[0,2.4,-1],pushK(f,1787,0.0017),{fov:46,roll:0.03});
const S15a=(f:number)=>dolly([-9,9,24],[0,2.8,-2],pushK(f,1825,0.0017),{fov:46,roll:0});
const S15b=(f:number)=>dolly([9,9,24],[0,2.8,-2],pushK(f,1898,0.0017),{fov:46,roll:0.03});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:61,dur:26,s:S1b}],
 2:[{f:122,s:S2a},{f:188,dur:26,s:S2b}],
 3:[{f:255,s:S3a},{f:315,dur:26,s:S3b}],
 4:[{f:376,s:S4a},{f:427,dur:26,s:S4b}],
 5:[{f:479,s:S5a},{f:531,dur:26,s:S5b}],
 6:[{f:584,s:S6a},{f:650,dur:26,s:S6b}],
 7:[{f:716,s:S7a},{f:770,dur:26,s:S7b}],
 8:[{f:824,s:S8a},{f:873,dur:26,s:S8b}],
 9:[{f:922,s:S9a},{f:991,dur:26,s:S9b}],
 10:[{f:1061,s:S10a},{f:1115,dur:26,s:S10b}],
 11:[{f:1170,s:S11a},{f:1240,dur:26,s:S11b}],
 12:[{f:1311,s:S12a},{f:1378,dur:26,s:S12b}],
 13:[{f:1446,s:S13a},{f:1515,dur:26,s:S13b}],
 14:[{f:1585,s:S14a},{f:1645,dur:26,s:S14b}],
 15:[{f:1706,s:S15a},{f:1820,dur:26,s:S15b}],
};
const KICKS: [number, number][] = [[HIT, 0.3], [EXPLODE, 0.4]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
{f:0,cInf:5,focus:()=>[0,2.0,0]}, {f:122,cInf:5,focus:()=>[0,2.0,0]}, {f:255,cInf:6,focus:()=>[0,2.0,0]}, {f:376,cInf:5,focus:()=>[0,2.0,0]}, {f:479,cInf:7,focus:()=>[0,2.0,0]}, {f:584,cInf:8,focus:()=>[0,2.0,0]}, {f:716,cInf:8,focus:()=>[0,2.0,0]}, {f:824,cInf:7,focus:()=>[0,2.0,0]}, {f:922,cInf:5,focus:()=>[0,2.0,0]}, {f:1061,cInf:4,focus:()=>[0,2.0,0]}, {f:1170,cInf:6,focus:()=>[0,2.0,0]}, {f:1311,cInf:7,focus:()=>[0,2.0,0]}, {f:1446,cInf:6,focus:()=>[0,2.0,0]}, {f:1585,cInf:6,focus:()=>[0,2.0,0]}, {f:1706,cInf:5,focus:()=>[0,2.0,0]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
