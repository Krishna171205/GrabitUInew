/**
 * The yak: The Hims Cafe Knowledge Park's mascot, modelled in code for three.js (yak3d.ts brings it to life).
 *
 * Drawn from the cafe's own picture of it: a young yak in a shaggy chocolate coat with a mop over its eyes, big
 * crescent horns, soft sideways ears, a broad cream muzzle and an open smile, a cream bib and socks, dark hooves and a
 * chunky mustard scarf wound twice round its neck with its tails hanging at one side.
 *
 * It is all real geometry. Smooth fields (the skull, the cheeks, the trunk, the legs) melt into one another to give the
 * body its shape; the coat is combed over them lock by lock, each lock a tapered, domed blade that follows the surface
 * and lifts off it towards its tip, so the next one down tucks in under it. The mouth is a hollow with lips and a tongue
 * in it, the eyes are glossy balls with lids that close over them, the scarf is a swept band with a knit in its surface.
 *
 * Nothing is fetched. Every random number is seeded, so it is the same yak on every visit. Built once, in many small steps
 * (buildSteps) so that yak3d can hand the page back in between, then shared by every yak on the page.
 *
 * Units: a hundred to one of the old drawing's 240 by 260 frame, as the bunny's (mascot3d.ts): the floor at y 0, about
 * 2.4 tall to the tip of its cowlick.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CustomBlending,
  DoubleSide,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type MeshLambertMaterialParameters,
  OneFactor,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  Vector3,
  ZeroFactor,
} from 'three';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (u: number) => u * u * (3 - 2 * u);
const step = (a: number, b: number, x: number) => ease(clamp((x - a) / (b - a)));
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
/** A colour in the renderer's linear space, as vertex colours are read. */
const C = (hex: string) => new Color(hex);

/** Repeatable randomness (mulberry32): the same yak every time. */
function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rnd = () => number;
const between = (r: Rnd, a: number, b: number) => a + (b - a) * r();

/* ── Colours, read off the picture ── */
const HAIR: Coat = { root: C('#282020'), mid: C('#322928'), tip: C('#7D6356'), deep: 0.5 };
const CREAM: Coat = { root: C('#AB835C'), mid: C('#CFA87E'), tip: C('#EBCDA8'), deep: 0.8 };
/** Its ears: thin, so the light comes through them a little. */
const EAR: Coat = { root: C('#463835'), mid: C('#54443F'), tip: C('#86695C'), deep: 0.95 };
/** Its socks: short, close and pale. */
const SOCK: Coat = { root: C('#DABC9B'), mid: C('#E5CAAD'), tip: C('#F3E2CD'), deep: 0.94 };
/** The short fur of its cheeks, all one cream, high on them and low: it grows out of a cheek painted the same. */
const DOWNY: Coat = { root: C('#EFCCA2'), mid: C('#EECBA2'), tip: C('#F6DDBC'), deep: 1 };
const DOWNY_LOW: Coat = { root: C('#E2B587'), mid: C('#E2B789'), tip: C('#EFCDA4'), deep: 1 };
const YARN = { groove: C('#9E5A04'), yarn: C('#C97F06'), lit: C('#E0920C') };

/* ── Fields: the smooth shapes under the coat ─────────────────────────────────────────────────────── */

/** How far a point is from a shape's surface: negative inside it. */
type Field = (x: number, y: number, z: number) => number;

const ball = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Field => (x, y, z) => {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const qx = px / rx, qy = py / ry, qz = pz / rz;
  const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** A rounded rod between two points, its thickness easing from one end to the other. */
const rod = (a: [number, number, number], b: [number, number, number], ra: number, rb: number): Field => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const dd = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * dx + py * dy + pz * dz) / dd);
    const qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t;
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - lerp(ra, rb, t);
  };
};
/** Shapes melted into one another over a seam `k` wide. */
const meld = (k: number, ...fs: Field[]): Field => (x, y, z) => {
  let d = fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) {
    const e = fs[i](x, y, z);
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
};
/** Which way is out, at a point. */
function outward(f: Field, p: Vector3, out = new Vector3()) {
  const e = 0.004, { x, y, z } = p;
  const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
  return out.set(a - b - c + d, -a - b + c + d, -a + b - c + d).normalize();
}
/** The point on the surface nearest `p`. */
function settle(f: Field, p: Vector3, n: Vector3, turns = 3) {
  for (let i = 0; i < turns; i++) {
    const d = f(p.x, p.y, p.z);
    outward(f, p, n);
    p.addScaledVector(n, -d);
  }
  return p;
}

/* ── Mould: geometry, gathered part by part into one mesh a material ──────────────────────────────── */

/** What a vertex carries: where, which way it faces, its colour, where it sits on the texture; on a lock of hair, also
    how far across it is, how far along, and how much it sways. */
const WIDE = 14;
export class Mould {
  private v = new Float32Array(WIDE * 4096);
  private n = 0;
  private ix = new Uint32Array(3 * 8192);
  private m = 0;

  get count() {
    return this.n;
  }
  put(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, u = 0, w = 0, across = 0, along = 0, sway = 0) {
    if ((this.n + 1) * WIDE > this.v.length) {
      const big = new Float32Array(this.v.length * 2);
      big.set(this.v);
      this.v = big;
    }
    const o = this.n * WIDE, v = this.v;
    v[o] = x; v[o + 1] = y; v[o + 2] = z;
    v[o + 3] = nx; v[o + 4] = ny; v[o + 5] = nz;
    v[o + 6] = r; v[o + 7] = g; v[o + 8] = b;
    v[o + 9] = u; v[o + 10] = w;
    v[o + 11] = across; v[o + 12] = along; v[o + 13] = sway;
    return this.n++;
  }
  tri(a: number, b: number, c: number) {
    if (this.m + 3 > this.ix.length) {
      const big = new Uint32Array(this.ix.length * 2);
      big.set(this.ix);
      this.ix = big;
    }
    this.ix[this.m++] = a;
    this.ix[this.m++] = b;
    this.ix[this.m++] = c;
  }
  /** The mesh's shape; `hair` with what the coat's shader reads besides (`lay`: across, along, sway). */
  geometry(hair = false) {
    const n = this.n, v = this.v;
    const g = new BufferGeometry();
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), uv = new Float32Array(n * 2);
    const lay = hair ? new Int8Array(n * 4) : null;
    for (let i = 0; i < n; i++) {
      const o = i * WIDE;
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = v[o + k];
        nor[i * 4 + k] = Math.round(clamp(v[o + 3 + k], -1, 1) * 127);
        // Kept as its square root: in a byte, the dark browns would band otherwise (the shader squares it back).
        col[i * 4 + k] = Math.round(Math.sqrt(clamp(v[o + 6 + k])) * 255);
        if (lay) lay[i * 4 + k] = Math.round(clamp(v[o + 11 + k], -1, 1) * 127);
      }
      uv[i * 2] = v[o + 9];
      uv[i * 2 + 1] = v[o + 10];
    }
    // Small whole numbers, four bytes to a vertex each: a third of the memory floats would take.
    const small = (a: Int8Array | Uint8Array) => new InterleavedBufferAttribute(new InterleavedBuffer(a, 4), 3, 0, true);
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', small(nor));
    g.setAttribute('color', small(col));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    if (lay) g.setAttribute('lay', small(lay));
    g.setIndex(new BufferAttribute(n < 65536 ? new Uint16Array(this.ix.subarray(0, this.m)) : this.ix.slice(0, this.m), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/* ── The coat: locks ──────────────────────────────────────────────────────────────────────────────── */

interface Coat {
  root: Color;
  mid: Color;
  tip: Color;
  /** How dark it is where it grows out from under the lock above: 1 no darker than the rest. */
  deep: number;
}
interface LockLook {
  /** Half its width at its widest. */
  w: number;
  coat: Coat;
  /** Lighter or darker than the rest, 1 as it is. */
  tone: number;
  /** How far its tip swings with the animal. */
  sway: number;
  /** Which of the painted tufts it wears, and which way round: 0 to 1, by chance. */
  u: number;
  /** Where the light comes from, in the part's own space: the lock's edge on that side is lit. */
  lit: Vector3;
  /** How far its middle stands up from its edges, in half widths. */
  dome?: number;
}

/** Across a lock: domed, its edges tucked down. */
const ACROSS = [-1, -0.5, 0, 0.5, 1];

/** A lock of hair along `pts`, its back to the animal (`nor`, outward at each point): a domed ribbon wearing one of the
    painted tufts (tufts), which gives it its outline. */
function lock(m: Mould, pts: Vector3[], nor: Vector3[], o: LockLook) {
  const n = pts.length - 1, k = ACROSS.length, dome = (o.dome ?? 0.5) * o.w;
  const t = new Vector3(), b = new Vector3(), up = new Vector3();
  const { root, mid, tip } = o.coat;
  const which = Math.min(TUFTS * 2 - 1, Math.floor(o.u * TUFTS * 2)), cell = which >> 1, turn = which & 1 ? -1 : 1;
  let first = 0;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const p = pts[i];
    t.subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    b.crossVectors(t, nor[i]).normalize();
    up.crossVectors(b, t);
    const w = o.w * lerp(0.8, 1, step(0, 0.3, s)), h = dome * (1 - 0.7 * step(0.5, 1, s));
    // Dark where it grows out from under the lock above, its own colour along it, lighter where light gets through.
    const a = step(0, 0.3, s), c = step(0.55, 1, s) * 0.42;
    const deep = lerp(o.coat.deep, 1, step(0, 0.42, s)) * o.tone;
    // Which of its edges the light comes from.
    const side = clamp(b.dot(o.lit) * 1.6, -1, 1) * step(0.12, 0.55, s);
    for (let j = 0; j < k; j++) {
      const x = ACROSS[j], y = h * (1 - 1.3 * x * x);
      const nx = b.x * x * 0.5 + up.x, ny = b.y * x * 0.5 + up.y, nz = b.z * x * 0.5 + up.z;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const mix = clamp(c + Math.max(0, x * side) ** 2 * 0.6), shade = deep * (1 - 0.22 * Math.max(0, -x * side) ** 2);
      const id = m.put(
        p.x + b.x * x * w + up.x * y, p.y + b.y * x * w + up.y * y, p.z + b.z * x * w + up.z * y, nx / l, ny / l, nz / l,
        lerp(lerp(root.r, mid.r, a), tip.r, mix) * shade, lerp(lerp(root.g, mid.g, a), tip.g, mix) * shade, lerp(lerp(root.b, mid.b, a), tip.b, mix) * shade,
        (cell + 0.5 + x * turn * 0.492) * CELL, 1 - s, x, s, o.sway * s * s,
      );
      if (!i && !j) first = id;
    }
    if (!i) continue;
    const at = first + i * k;
    for (let j = 0; j < k - 1; j++) {
      m.tri(at - k + j, at - k + j + 1, at + j);
      m.tri(at - k + j + 1, at + j + 1, at + j);
    }
  }
}

interface Comb {
  /** The surface it lies on. */
  on: Field;
  /** Which way the hair lies at a point (any length; only its run along the surface counts). */
  flow: (p: Vector3, n: Vector3, out: Vector3) => void;
  steps: number;
}
const T = new Vector3(), N = new Vector3();
const DOWN = V(0, -1, 0);
/** A lock combed from `at` along the coat's lie for `len`: pressed down at its root, off the surface at its tip. It
    sweeps `bend` one way as it goes and half of that back again at its end. */
function combed(m: Mould, c: Comb, at: Vector3, len: number, lift: number, flick: number, bend: number, look: LockLook) {
  const pts: Vector3[] = [], nor: Vector3[] = [];
  const p = at.clone();
  const d = len / c.steps;
  for (let i = 0; i <= c.steps; i++) {
    const s = i / c.steps;
    outward(c.on, p, N);
    pts.push(p.clone().addScaledVector(N, -0.008 + lift * step(0, 0.4, s) + flick * s * s * s));
    nor.push(N.clone());
    c.flow(p, N, T);
    T.addScaledVector(N, -T.dot(N)).normalize();
    T.applyAxisAngle(N, bend * (0.9 - 1.8 * s));
    // Where the surface turns under, the hair hangs straight down instead of following it.
    const hang = step(0.05, -0.35, N.y);
    if (hang > 0) T.lerp(DOWN, hang).normalize();
    p.addScaledVector(T, d);
    p.addScaledVector(N, -c.on(p.x, p.y, p.z) * (1 - hang));
  }
  lock(m, pts, nor, look);
}
/** Which way the hair turns as it goes, near a point: alike for neighbours, so the coat runs in waves. */
const wave = (p: Vector3, r: Rnd) => 0.8 * Math.sin(p.x * 4.2 + p.y * 3.1 + 1.3) + 0.62 * Math.sin(p.z * 5.1 - p.y * 2.7 + 0.4) + between(r, -0.34, 0.34);
/** A lock through the air (a cowlick, a tail's hair): from `a`, off along `dir`, curving by `curve` at its tip. */
function loose(m: Mould, a: Vector3, dir: Vector3, curve: Vector3, back: Vector3, steps: number, look: LockLook) {
  const pts: Vector3[] = [], nor: Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    pts.push(a.clone().addScaledVector(dir, s).addScaledVector(curve, s * s));
    nor.push(back);
  }
  lock(m, pts, nor, look);
}
/** How far out a shape stands towards you at (x, y); null where it isn't. */
function frontOf(f: Field, x: number, y: number): number | null {
  let z = 0.8;
  for (let i = 0; i < 40; i++) {
    const d = f(x, y, z);
    if (d < 0.0012) return z;
    z -= d * 0.92;
    if (z < -0.12) return null;
  }
  return z;
}
/** A lock drawn by hand from in front: from (x0, y0) through the middle point to its tip, `over` the surface behind it
    (past its edge, on through the air). */
function drawnLock(m: Mould, f: Field, q: readonly number[], over: number, steps: number, look: LockLook) {
  const [x0, y0, x1, y1, x2, y2] = q;
  const cx = 2 * x1 - 0.5 * (x0 + x2), cy = 2 * y1 - 0.5 * (y0 + y2);
  const pts: Vector3[] = [], nor: Vector3[] = [];
  const n = new Vector3(0, 0, 1);
  let last = 0.02;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s;
    const x = a * x0 + b * cx + c * x2, y = a * y0 + b * cy + c * y2;
    const z = frontOf(f, x, y);
    const p = V(x, y, z ?? last);
    if (z !== null) {
      outward(f, p, n);
      // Turned to you more than the head is: these are the locks that draw the mop.
      n.z += 0.55;
      n.normalize();
      last = z;
    }
    pts.push(p.addScaledVector(n, -0.015 + over * step(0, 0.3, s)));
    nor.push(n.clone());
  }
  lock(m, pts, nor, look);
}

/** A piece of the work: each `yield` in it is a good moment to let the page have a turn. */
type Steps<T = void> = Generator<void, T>;

/** Points spread evenly over a surface, no two closer than `gap`, where `keep` lets them be. */
function* scatter(f: Field, lo: Vector3, hi: Vector3, gap: (p: Vector3) => number, keep: (p: Vector3, n: Vector3) => boolean, tries: number, r: Rnd): Steps<Vector3[]> {
  const out: Vector3[] = [];
  const cell = 0.12, grid = new Map<number, Vector3[]>();
  const key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 64) * 16384 + (Math.floor(y / cell) + 64) * 128 + (Math.floor(z / cell) + 64);
  const n = new Vector3();
  for (let i = 0; i < tries; i++) {
    if (i % 300 === 299) yield;
    const p = V(between(r, lo.x, hi.x), between(r, lo.y, hi.y), between(r, lo.z, hi.z));
    if (Math.abs(f(p.x, p.y, p.z)) > 0.14) continue;
    settle(f, p, n);
    if (!keep(p, n)) continue;
    const g = gap(p);
    let free = true;
    for (let a = -1; a <= 1 && free; a++)
      for (let b = -1; b <= 1 && free; b++)
        for (let c = -1; c <= 1 && free; c++)
          for (const q of grid.get(key(p.x + a * cell, p.y + b * cell, p.z + c * cell)) ?? []) if (q.distanceToSquared(p) < g * g) { free = false; break; }
    if (!free) continue;
    out.push(p);
    const k = key(p.x, p.y, p.z), at = grid.get(k);
    if (at) at.push(p);
    else grid.set(k, [p]);
  }
  return out;
}

/* ── Surfaces from a grid ─────────────────────────────────────────────────────────────────────────── */

interface GridLook {
  /** It closes on itself along, across. */
  ringI?: boolean;
  ringJ?: boolean;
  color: (i: number, j: number, p: Vector3) => Color;
  uv?: (i: number, j: number) => [number, number];
  /** Turned inside out. */
  flip?: boolean;
}
/** A surface through `at(i, j)`, i along 0..n and j across 0..k, its normals from its neighbours. */
function sheet(m: Mould, n: number, k: number, at: (i: number, j: number, out: Vector3) => void, o: GridLook) {
  const P: Vector3[][] = [];
  const ni = o.ringI ? n : n + 1, kj = o.ringJ ? k : k + 1;
  for (let i = 0; i < ni; i++) {
    P.push([]);
    for (let j = 0; j < kj; j++) {
      const p = new Vector3();
      at(i, j, p);
      P[i].push(p);
    }
  }
  const row = (i: number) => (o.ringI ? (i + n) % n : clamp(i, 0, n));
  const col = (j: number) => (o.ringJ ? (j + k) % k : clamp(j, 0, k));
  const a = new Vector3(), b = new Vector3(), nn = new Vector3();
  const first = m.count;
  // A seam where it closes, for the texture: the last row and column again, with their own place on it.
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= k; j++) {
      const p = P[row(i)][col(j)];
      a.subVectors(P[row(i + 1)][col(j)], P[row(i - 1)][col(j)]);
      b.subVectors(P[row(i)][col(j + 1)], P[row(i)][col(j - 1)]);
      nn.crossVectors(a, b);
      if (nn.lengthSq() < 1e-14) {
        // A pole, or a pinched end: the next ring in has the answer.
        const q = row(i + (i < n / 2 ? 1 : -1));
        a.subVectors(P[row(q + 1)][col(j)], P[row(q - 1)][col(j)]);
        b.subVectors(P[q][col(j + 1)], P[q][col(j - 1)]);
        nn.crossVectors(a, b);
      }
      nn.normalize();
      if (o.flip) nn.negate();
      const c = o.color(i, j, p);
      const [u, w] = o.uv ? o.uv(i, j) : [0, 0];
      m.put(p.x, p.y, p.z, nn.x, nn.y, nn.z, c.r, c.g, c.b, u, w);
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const q = first + i * (k + 1) + j, r = q + k + 1;
      if (o.flip) {
        m.tri(q, q + 1, r);
        m.tri(q + 1, r + 1, r);
      } else {
        m.tri(q, r, q + 1);
        m.tri(q + 1, r, r + 1);
      }
    }
}
/** A smooth line through points, by arc length: where it is at `s`, 0 to 1. */
function line(points: [number, number, number][], closed = false) {
  const P = points.map((p) => V(...p));
  const n = P.length;
  const pt = (i: number) => (closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]);
  const spans = closed ? n : n - 1;
  return (s: number, out = new Vector3()) => {
    const f = clamp(s, closed ? -1 : 0, closed ? 2 : 1) * spans;
    const i = Math.min(Math.floor(f), closed ? 1e9 : spans - 1), t = f - i;
    const a = pt(i - 1), b = pt(i), c = pt(i + 1), d = pt(i + 2);
    const t2 = t * t, t3 = t2 * t;
    for (const k of ['x', 'y', 'z'] as const)
      out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
    return out;
  };
}

/* ── Textures, drawn here ─────────────────────────────────────────────────────────────────────────── */

function canvas(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d') as CanvasRenderingContext2D] as const;
}
function texture(c: HTMLCanvasElement, color: boolean, repeat = true) {
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
/** How many tufts are painted side by side, and how much of the picture's width each takes; past them, plain close hair. */
const TUFTS = 4, CELL = 2 / 9;
/** Where plain close hair is on it, `u` (0 to 1) across and `v` along. */
const plainHair = (u: number, v: number): [number, number] => [1 - (0.1 + 0.8 * clamp(u)) * CELL * 0.5, v];
/** Each tuft's points: where across it (-1 to 1), how far down, and the last of its roots, from left to right, drawn to it. */
const POINTS: [number, number, number][][] = [
  [[0.3, 1, 1]],
  [[-0.3, 1, 0.3], [0.44, 0.8, 1]],
  [[-0.52, 0.8, -0.34], [0.26, 1, 1]],
  [[-0.5, 0.86, -0.28], [0.06, 1, 0.46], [0.6, 0.8, 1]],
];
/** Hair, painted: tufts of it seen from above, growing down the picture, each hair from its own root along the tuft's side
    and in to one of its points. Red is how light a hair is (and how high), green where there is any, blue which catch the light. */
function tufts(r: Rnd) {
  const w = 256, h = 512;
  const [c, g] = canvas(w / CELL / 1, h);
  g.fillStyle = 'rgb(120,0,0)';
  g.fillRect(0, 0, c.width, h);
  /** One hair along a curve (its two ends and its two turns), from `t0` to `t1` of it, `thick` in its middle: to a point at
      its far end, and at its near end too unless it grows from there. */
  const hair = (q: number[], t0: number, t1: number, thick: number, tone: number, light: number) => {
    const at = (t: number, k: number) => {
      const s = 1 - t;
      return s * s * s * q[k] + 3 * s * s * t * q[k + 2] + 3 * s * t * t * q[k + 4] + t * t * t * q[k + 6];
    };
    const d = thick / 2, a = lerp(t0, t1, 0.33), b = lerp(t0, t1, 0.67), root = t0 < 0.02 ? d * 0.6 : 0;
    const x0 = at(t0, 0), y0 = at(t0, 1), x3 = at(t1, 0), y3 = at(t1, 1);
    // Its two turns, so that the curve passes through the points a third and two thirds along.
    const p1x = at(a, 0), p1y = at(a, 1), p2x = at(b, 0), p2y = at(b, 1);
    const turn = (e0: number, m1: number, m2: number, e3: number) => [(-5 * e0 + 18 * m1 - 9 * m2 + 2 * e3) / 6, (2 * e0 - 9 * m1 + 18 * m2 - 5 * e3) / 6];
    const [ax, bx] = turn(x0, p1x, p2x, x3), [ay, by] = turn(y0, p1y, p2y, y3);
    g.fillStyle = `rgb(${Math.round(255 * clamp(tone))},255,${Math.round(255 * clamp(light))})`;
    g.beginPath();
    g.moveTo(x0 - root, y0);
    g.bezierCurveTo(ax - d, ay, bx - d * 0.8, by, x3, y3);
    g.bezierCurveTo(bx + d * 0.8, by, ax + d, ay, x0 + root, y0);
    g.fill();
  };
  /** Smooth chance across a tuft, 0 to 1, changing `n` times on the way. */
  const drift = (n: number) => {
    const v = Array.from({ length: n + 2 }, r);
    return (u: number) => {
      const f = clamp((u + 1) / 2) * n, j = Math.floor(f);
      return lerp(v[j], v[j + 1], ease(f - j));
    };
  };
  POINTS.forEach((points, i) => {
    const mid = (i + 0.5) * w, H = w * 0.46, broad = drift(7), fine = drift(37);
    // Hairs side by side are alike: lighter and darker strands run down it.
    const strand = (u: number) => 0.5 * broad(u) + 0.5 * fine(u);
    const one = (thick: number, low: number, high: number, light: number, loose: number, part = false) => {
      const u = between(r, -1, 1);
      const at = points.findIndex((p) => u <= p[2]), [px, far] = points[at];
      const from = at ? points[at - 1][2] : -1, to = points[at][2];
      // Where it grows within its own strand: -1 to 1. The outer hairs are the shorter ones.
      const q = ((u - from) / (to - from)) * 2 - 1;
      const end = far * h * (0.99 - 0.26 * Math.abs(q) ** 1.8 * r() - loose * r());
      const y0 = h * between(r, -0.02, 0.17);
      const belly = u * H * between(r, 0.96, 1.04 + loose * 0.5), tip = (px + q * 0.1 * between(r, 0.2, 1) * (1 + loose * 3)) * H;
      const line_ = [mid + u * H * 0.8, y0, mid + belly, lerp(y0, end, 0.36), mid + lerp(belly, tip, 0.3), lerp(y0, end, 0.76), mid + tip, end];
      const t0 = part ? between(r, 0, 0.72) : 0, t1 = part ? Math.min(1, t0 + between(r, 0.2, 0.5)) : 1;
      hair(line_, t0, t1, thick, lerp(low, high, strand(u)) * between(r, 0.8, 1.2), light * lerp(0.4, 1, strand(u)));
    };
    // Close dark hair first, so there are no gaps in it; finer hairs from root to end over that; then ones that come up
    // from under the rest and go back in, which is what hair looks like close to.
    for (let k = 0; k < 120; k++) one(between(r, 14, 24), 0.4, 0.46, 0, 0.02);
    for (let k = 0; k < 150; k++) one(between(r, 2.5, 5), 0.36, 0.56, 0, 0.1);
    for (let k = 0; k < 560; k++) one(between(r, 2, 4.4), 0.24, 0.8, r() > 0.62 ? between(r, 0.3, 1) : 0, 0.08, true);
  });
  // Plain close hair, for what shows between the tufts: no end to it.
  const x0 = TUFTS * w, wide = c.width - x0;
  g.save();
  g.beginPath();
  g.rect(x0, 0, wide, h);
  g.clip();
  g.fillStyle = 'rgb(104,255,0)';
  g.fillRect(x0, 0, wide, h);
  for (let k = 0; k < 420; k++) {
    const x = x0 + r() * wide, y = r() * (h + 60), l = between(r, 50, 130), lean = between(r, -12, 12);
    hair([x, y - l, x, y - l * 0.6, x + lean, y - l * 0.3, x + lean, y], 0.02, 1, between(r, 2, 5), between(r, 0.28, 0.72), r() > 0.8 ? 0.4 : 0);
  }
  g.restore();
  return c;
}
/** How much of the scarf one tile of its knit covers, and its columns and rows to a tile. */
const KNIT = { size: 0.235, cols: 5, rows: 8 };
/** A thick soft waffle knit's height: plump stitches with a groove between one row and the next, deepest where the columns
    meet it, and short loose fibres over all of it. */
function knit(r: Rnd) {
  const n = 256, { cols, rows } = KNIT;
  const [c, g] = canvas(n);
  const img = g.createImageData(n, n), d = img.data;
  const plump = Array.from({ length: cols * rows }, () => between(r, 0.88, 1));
  for (let y = 0, o = 0; y < n; y++) {
    const fy = ((y + 0.5) * rows) / n, v = (fy % 1) * 2 - 1;
    for (let x = 0; x < n; x++, o += 4) {
      const fx = ((x + 0.5) * cols) / n, u = (fx % 1) * 2 - 1;
      // A stitch: a soft cushion, and the thin dark gaps round it.
      const row = Math.pow(Math.abs(v), 5), col = Math.pow(Math.abs(u), 7);
      const k = (1 - 0.46 * row * (0.55 + 0.45 * Math.abs(u)) - 0.3 * col * (0.45 + 0.55 * Math.abs(v)) - 0.07 * u * u) * plump[Math.floor(fy) * cols + Math.floor(fx)];
      d[o] = d[o + 1] = d[o + 2] = 255 * clamp(0.9 * k);
      d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 4200; i++) {
    const x = r() * n, y = r() * n, a = between(r, 0, TAU), l = between(r, 4, 13), k = r() > 0.4 ? 255 : 110;
    g.strokeStyle = `rgba(${k},${k},${k},${between(r, 0.06, 0.24)})`;
    g.lineWidth = between(r, 0.6, 1.3);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + between(r, -2, 2), y + Math.sin(a) * l * 0.5 + between(r, -2, 2), x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return c;
}
/** The yarn of its tassels: fibres down their length, twisted a little. */
function yarn(r: Rnd) {
  const n = 128;
  const [c, g] = canvas(n);
  g.fillStyle = '#C2C2C2';
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 380; i++) {
    const x = r() * n, y = r() * n, l = between(r, 20, 60), k = r() > 0.45 ? 246 : 120;
    g.strokeStyle = `rgba(${k},${k},${k},${between(r, 0.1, 0.34)})`;
    g.lineWidth = between(r, 0.6, 1.8);
    for (const dx of [-n, 0, n])
      for (const dy of [-n, 0]) {
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.lineTo(x + dx + l * 0.24, y + dy + l);
        g.stroke();
      }
  }
  return c;
}
/** A horn, from its base (the foot of the picture) to its tip: tan going to cream, its grain down its length, and the
    rings it grows by, closer together towards the base. */
function hornPaint(r: Rnd) {
  const w = 128, h = 512;
  const [c, g] = canvas(w, h);
  const along = g.createLinearGradient(0, h, 0, 0);
  ([[0, '#7C5738'], [0.18, '#9A734E'], [0.45, '#B58E66'], [0.8, '#CCA97F'], [0.93, '#B0875F'], [1, '#8E6340']] as const).forEach(([o, k]) => along.addColorStop(o, k));
  g.fillStyle = along;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = r() * h, l = between(r, 30, 150);
    g.strokeStyle = r() > 0.5 ? `rgba(120,78,42,${between(r, 0.03, 0.12)})` : `rgba(255,238,208,${between(r, 0.04, 0.16)})`;
    g.lineWidth = between(r, 0.6, 2);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + between(r, -3, 3), y + l);
    g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const at = h * (1 - (0.07 + 0.46 * Math.pow(i / 7, 0.9))), phase = r() * TAU, fade = 1 - 0.55 * (i / 7);
    const ring = (dy: number, style: string, width: number) => {
      g.strokeStyle = style;
      g.lineWidth = width;
      g.beginPath();
      // A whole turn of a wave, so its ends meet round the back.
      for (let x = -2; x <= w + 2; x += 6) g.lineTo(x, at + dy + Math.sin((x / w) * TAU + phase) * 3.5);
      g.stroke();
    };
    ring(5, `rgba(255,240,212,${0.34 * fade})`, 5);
    ring(0, `rgba(122,78,40,${0.62 * fade})`, 2.6);
  }
  return c;
}
/** Wool's colours from its height: shaded down in the grooves, mustard, lit yellow on top. */
function dyed(h: HTMLCanvasElement) {
  const n = h.width;
  const [c, g] = canvas(n);
  g.drawImage(h, 0, 0);
  const img = g.getImageData(0, 0, n, n), d = img.data;
  const { groove, yarn: mid, lit } = YARN, col = new Color();
  // The dye for each of the 256 heights there are, rather than for each of its thousands of points.
  const dye = Array.from({ length: 256 }, (_, i) => {
    const k = i / 255;
    col.copy(groove).lerp(mid, step(0.3, 0.74, k)).lerp(lit, step(0.74, 1, k));
    return col.convertLinearToSRGB().toArray().map((v) => v * 255);
  });
  for (let i = 0; i < d.length; i += 4) {
    const as = dye[d[i]];
    d[i] = as[0]; d[i + 1] = as[1]; d[i + 2] = as[2];
  }
  g.putImageData(img, 0, 0);
  return c;
}
/** Soft noise that tiles: the skin's and the horns' grain. */
function grain(r: Rnd) {
  const n = 128;
  const [c, g] = canvas(n);
  const img = g.createImageData(n, n);
  const o = [6, 15, 34].map((cells) => {
    const v = Array.from({ length: cells * cells }, r);
    const at = (i: number, j: number) => v[(j % cells) * cells + (i % cells)];
    return (x: number, y: number) => {
      const fx = (x / n) * cells, fy = (y / n) * cells, i = Math.floor(fx), j = Math.floor(fy), a = ease(fx - i), b = ease(fy - j);
      return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
    };
  });
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = o[0](x, y) * 0.4 + o[1](x, y) * 0.3 + o[2](x, y) * 0.2 + r() * 0.1;
      const i = (y * n + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(255 * clamp(v));
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c;
}

/** How much of the face its picture covers, either side of the line between its eyes. */
const FACE = 0.64;
/** The eyes, in the head's own space (its origin is midway between them). */
export const EYE = { x: 0.272, y: -0.006, rx: 0.088, ry: 0.095, rz: 0.062 };
/** The cream of its cheeks: its edge, from under an eye round to the chin (the right side; the left mirrors it). */
const CHEEK: [number, number][] = [
  [0, -0.08], [0.1, -0.07], [0.17, -0.075], [0.26, -0.092], [0.36, -0.075], [0.425, -0.09], [0.47, -0.15], [0.475, -0.25], [0.435, -0.37], [0.3, -0.48], [0, -0.54],
];

/** The face's own colouring, seen from in front: short chocolate fur, cream cheeks and eye patches, a blush. */
function facePaint(r: Rnd) {
  const n = 768, k = n / (2 * FACE);
  const [c, g] = canvas(n);
  const X = (x: number) => (x + FACE) * k, Y = (y: number) => (FACE - y) * k;
  g.fillStyle = '#51433E';
  g.fillRect(0, 0, n, n);
  // Short fur, lying away from the bridge of the nose.
  const fur = (count: number, dark: string, light: string, where: Path2D | null, len: number) => {
    g.save();
    if (where) g.clip(where);
    for (let i = 0; i < count; i++) {
      const x = between(r, -FACE, FACE), y = between(r, -FACE, FACE);
      const dy = y + 0.1, d = Math.hypot(x, dy) || 1, a = between(r, -0.35, 0.35);
      const ux = (x / d) * Math.cos(a) - (dy / d) * Math.sin(a), uy = (x / d) * Math.sin(a) + (dy / d) * Math.cos(a) - 0.35;
      const l = between(r, 0.5, 1) * len;
      g.strokeStyle = r() > 0.5 ? light : dark;
      g.lineWidth = between(r, 0.7, 1.9);
      g.beginPath();
      g.moveTo(X(x), Y(y));
      g.lineTo(X(x + ux * l), Y(y + uy * l));
      g.stroke();
    }
    g.restore();
  };
  fur(2600, 'rgba(30,21,17,.3)', 'rgba(140,114,100,.24)', null, 0.05);
  // Into the shade of its hair, either side.
  for (const s of [-1, 1]) {
    const dim = g.createLinearGradient(X(s * 0.36), 0, X(s * 0.47), 0);
    dim.addColorStop(0, 'rgba(20,13,10,0)');
    dim.addColorStop(1, 'rgba(20,13,10,.85)');
    g.fillStyle = dim;
    g.fillRect(s < 0 ? 0 : X(0.36), 0, X(FACE) - X(0.36), n);
  }
  // In the shade of its fringe.
  const under = g.createLinearGradient(0, Y(0.3), 0, Y(0.02));
  under.addColorStop(0, 'rgba(18,11,8,.72)');
  under.addColorStop(0.55, 'rgba(18,11,8,.3)');
  under.addColorStop(1, 'rgba(18,11,8,0)');
  g.fillStyle = under;
  g.fillRect(0, 0, n, Y(0.02));
  // Its cheeks.
  const edge = [...CHEEK, ...[...CHEEK].reverse().slice(1, -1).map(([x, y]) => [-x, y] as [number, number])];
  const path = new Path2D();
  edge.forEach(([x, y], i) => {
    const q = edge[(i + 1) % edge.length];
    const mx = X((x + q[0]) / 2), my = Y((y + q[1]) / 2);
    if (i) path.quadraticCurveTo(X(x), Y(y), mx, my);
    else path.moveTo(mx, my);
  });
  path.quadraticCurveTo(X(edge[0][0]), Y(edge[0][1]), X((edge[0][0] + edge[1][0]) / 2), Y((edge[0][1] + edge[1][1]) / 2));
  path.closePath();
  const warm = g.createLinearGradient(0, Y(-0.05), 0, Y(-0.5));
  warm.addColorStop(0, '#F6D8B2');
  warm.addColorStop(0.5, '#EFC99D');
  warm.addColorStop(1, '#E7BD8E');
  g.fillStyle = warm;
  g.fill(path);
  // The patch round each eye, tall over it.
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(X(s * 0.27), Y(0.036), 0.098 * k, 0.134 * k, -s * 0.08, 0, TAU);
    const patch = g.createLinearGradient(0, Y(0.17), 0, Y(-0.08));
    patch.addColorStop(0, '#EFCDA4');
    patch.addColorStop(1, '#F8DDB9');
    g.fillStyle = patch;
    g.fill();
  }
  fur(2600, 'rgba(184,126,78,.15)', 'rgba(255,244,222,.3)', path, 0.045);
  g.save();
  g.clip(path);
  // Darker where the muzzle stands out over them.
  g.strokeStyle = 'rgba(160,98,54,.05)';
  for (let i = 1; i <= 9; i++) {
    g.lineWidth = i * 9;
    g.beginPath();
    g.ellipse(X(0), Y(-0.24), 0.284 * k, 0.236 * k, 0, 0, TAU);
    g.stroke();
  }
  // A blush high on each cheek, and its little strokes.
  for (const s of [-1, 1]) {
    const x = s * 0.358, y = -0.152;
    const gr = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), 0.15 * k);
    gr.addColorStop(0, 'rgba(246,132,104,.78)');
    gr.addColorStop(0.45, 'rgba(246,142,112,.46)');
    gr.addColorStop(1, 'rgba(246,154,122,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, n, n);
    g.strokeStyle = 'rgba(206,82,58,.62)';
    g.lineCap = 'round';
    g.lineWidth = 3.4;
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.moveTo(X(x + i * 0.034 + 0.01), Y(y + 0.022));
      g.quadraticCurveTo(X(x + i * 0.034 + 0.004), Y(y), X(x + i * 0.034 - 0.01), Y(y - 0.02));
      g.stroke();
    }
  }
  g.restore();
  return c;
}
/** An eye, seen straight on: white at its rim, a big near-black iris with a brown glow low in it. */
function eyePaint() {
  const n = 256;
  const [c, g] = canvas(n);
  const white = g.createLinearGradient(0, 0, 0, n);
  white.addColorStop(0, '#B9ABA2');
  white.addColorStop(0.45, '#F4EFEA');
  white.addColorStop(1, '#FFFFFF');
  g.fillStyle = white;
  g.fillRect(0, 0, n, n);
  const x = n / 2, y = n / 2, R = n * 0.405;
  g.beginPath();
  g.arc(x, y, R, 0, TAU);
  g.clip();
  g.fillStyle = '#0E0806';
  g.fillRect(0, 0, n, n);
  const glow = g.createRadialGradient(x, y + R * 0.72, 0, x, y + R * 0.66, R * 0.78);
  glow.addColorStop(0, '#54341E');
  glow.addColorStop(0.5, 'rgba(58,35,20,.66)');
  glow.addColorStop(1, 'rgba(40,22,12,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, n, n);
  const rim = g.createRadialGradient(x, y, R * 0.86, x, y, R);
  rim.addColorStop(0, 'rgba(10,5,3,0)');
  rim.addColorStop(1, 'rgba(10,5,3,.9)');
  g.fillStyle = rim;
  g.fillRect(0, 0, n, n);
  return c;
}
function spot() {
  const n = 128;
  const [c, g] = canvas(n);
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  [[0, 1], [0.3, 0.72], [0.6, 0.28], [0.82, 0.07], [1, 0]].forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`));
  g.fillStyle = gr;
  g.fillRect(0, 0, n, n);
  return c;
}

/* ── The head ─────────────────────────────────────────────────────────────────────────────────────── */
/* In its own space: the origin midway between the eyes, z out of its face, x to the viewer's right. */

const SKULL = meld(0.14, ball(0, 0.03, -0.02, 0.5, 0.5, 0.46), ball(0, -0.25, 0.04, 0.475, 0.265, 0.41));
/** The mass its mop and mane lie over: fuller on top, down each side and behind. */
const MOP = meld(
  0.12,
  ball(0, 0.1, -0.08, 0.53, 0.46, 0.46),
  ball(-0.41, -0.14, -0.13, 0.17, 0.36, 0.27),
  ball(0.41, -0.14, -0.13, 0.17, 0.36, 0.27),
  ball(0, -0.24, -0.25, 0.42, 0.36, 0.24),
);
const HEAD: Field = (x, y, z) => Math.min(SKULL(x, y, z), MOP(x, y, z));
/** Where the mop whirls out from: on top, a little forward, a little to one side. */
const WHORL = V(0.1, 0.47, 0.24);
/** Up to its left and a little in front: the side its locks catch the light on, in the head's space. */
const LIT = V(-0.78, 0.5, 0.3).normalize();

/** How low the hair may come at `x` across the face: short over the eyes, a point between them, long at the sides. */
function hairline(x: number) {
  const a = Math.abs(x);
  if (a > 0.45) return lerp(0.12, -0.6, step(0.45, 0.52, a));
  return 0.13 + 0.07 * step(0.08, 0.2, a) - 0.08 * step(0.32, 0.44, a);
}
const onFace = (p: Vector3) => p.z > 0.02 && p.y < hairline(p.x);

/** Out from the whorl, falling as it goes; below the ears it turns out again, off the scarf. */
function mopFlow(p: Vector3, _n: Vector3, out: Vector3) {
  out.subVectors(p, WHORL);
  const far = out.length();
  out.normalize();
  out.y -= step(0.12, 0.75, far) * 1.1;
  out.x += (p.x < 0 ? -0.6 : 0.6) * step(-0.02, -0.36, p.y);
}

/* The mop you see, drawn lock by lock after the picture: from, through, to (x, y each), half its width. */
/** The under layer of the fringe, over its brow. */
const FRINGE: number[][] = [
  [0.19, 0.32, 0.17, 0.215, 0.1, 0.142, 0.042],
  [-0.15, 0.38, -0.205, 0.2, -0.055, 0.071, 0.056],
  [-0.03, 0.36, -0.06, 0.16, 0.054, 0.05, 0.06],
  [0.07, 0.35, 0.034, 0.175, 0.112, 0.09, 0.055],
];
/** Down either side of its face, over the roots of its ears, and the mane under them. */
const SIDES: number[][] = [
  [-0.44, -0.1, -0.46, -0.3, -0.49, -0.46, 0.055],
  [-0.48, -0.08, -0.535, -0.26, -0.6, -0.4, 0.06],
  [-0.5, 0.02, -0.575, -0.13, -0.66, -0.25, 0.055],
  [0.45, -0.1, 0.465, -0.3, 0.5, -0.47, 0.055],
  [0.48, -0.08, 0.53, -0.26, 0.575, -0.42, 0.06],
  [0.49, 0.02, 0.56, -0.14, 0.62, -0.28, 0.055],
  [-0.495, 0.2, -0.588, 0.113, -0.587, 0.0, 0.05],
  [-0.453, 0.3, -0.562, 0.181, -0.689, 0.142, 0.048],
  [-0.38, 0.3, -0.48, 0.168, -0.455, 0.03, 0.055],
  [-0.331, 0.38, -0.479, 0.273, -0.536, 0.15, 0.055],
  [0.404, 0.16, 0.48, 0.02, 0.472, -0.1, 0.05],
  [0.353, 0.22, 0.45, 0.05, 0.523, -0.1, 0.056],
  [0.34, 0.28, 0.45, 0.13, 0.569, 0.052, 0.056],
  [0.33, 0.39, 0.473, 0.28, 0.539, 0.141, 0.05],
];
/** Over the top of its head, falling forward either side of the whorl. */
const FRONT: number[][] = [
  [0.13, 0.46, 0.06, 0.34, 0.01, 0.2, 0.085],
  [0.13, 0.46, 0.15, 0.33, 0.12, 0.2, 0.08],
  [-0.05, 0.46, -0.16, 0.38, -0.2, 0.25, 0.075],
  [-0.3, 0.45, -0.52, 0.36, -0.608, 0.228, 0.052],
  [-0.2, 0.48, -0.414, 0.39, -0.494, 0.226, 0.06],
  [-0.12, 0.42, -0.287, 0.345, -0.354, 0.245, 0.055],
  [-0.06, 0.515, -0.255, 0.476, -0.3, 0.355, 0.05],
  [0.18, 0.45, 0.279, 0.345, 0.27, 0.235, 0.042],
  [0.14, 0.455, 0.34, 0.36, 0.33, 0.185, 0.06],
  [0.125, 0.455, 0.225, 0.3, 0.092, 0.15, 0.085],
  [0.12, 0.46, -0.145, 0.395, -0.015, 0.222, 0.09],
  [0.07, 0.53, -0.15, 0.535, -0.232, 0.395, 0.06],
  [0.115, 0.47, 0.014, 0.546, -0.066, 0.44, 0.045],
];
/** Standing off the top of it against the light: the cowlick, and the ends that won't lie down. */
const CROWN: number[][] = [
  [-0.3, 0.42, -0.424, 0.433, -0.52, 0.475, 0.03],
  [-0.02, 0.5, -0.293, 0.505, -0.45, 0.562, 0.056],
  [0.12, 0.47, -0.033, 0.612, -0.222, 0.608, 0.05],
  [0.27, 0.39, 0.387, 0.411, 0.468, 0.33, 0.035],
  [0.16, 0.45, 0.275, 0.462, 0.3, 0.535, 0.034],
  [0.3, 0.41, 0.325, 0.447, 0.33, 0.478, 0.012],
  [0.11, 0.52, 0.1, 0.588, 0.074, 0.624, 0.012],
  [0.18, 0.47, 0.2, 0.54, 0.187, 0.598, 0.014],
  [0.14, 0.43, 0.182, 0.575, 0.045, 0.685, 0.058],
];

function* buildHead(fur: Mould, r: Rnd): Steps {
  const comb: Comb = { on: HEAD, flow: mopFlow, steps: 6 };
  // All over, from the whorl down to the scarf.
  const at = yield* scatter(
    HEAD,
    V(-0.7, -0.42, -0.62),
    V(0.7, 0.62, 0.5),
    () => 0.105,
    (p, n) => !(p.z > 0.05 && p.y < hairline(p.x) + 0.04) && p.y > -0.36 && !(n.z > 0.8 && p.y < 0),
    4200,
    r,
  );
  const probe = new Vector3(), pn = new Vector3(), dir = new Vector3();
  let done = 0;
  for (const p of at) {
    if (++done % 12 === 0) yield;
    // Shorter towards the bottom, so the mane stops at the scarf.
    let len = Math.min(0.3 * between(r, 0.85, 1.2), Math.max(0.17, (p.y + 0.56) * 0.95));
    // Not over the face: a lock that would run onto it stops at the hairline.
    probe.copy(p);
    const d = len / 8;
    for (let i = 1; i <= 8; i++) {
      outward(HEAD, probe, pn);
      mopFlow(probe, pn, dir);
      dir.addScaledVector(pn, -dir.dot(pn)).normalize();
      probe.addScaledVector(dir, d);
      probe.addScaledVector(pn, -HEAD(probe.x, probe.y, probe.z));
      if (onFace(probe)) {
        len = d * (i + 0.5);
        break;
      }
    }
    if (len < 0.13) continue;
    const edge = Math.abs(p.x) > 0.36 || p.z < -0.1;
    combed(fur, comb, p, len, between(r, 0.03, 0.05), edge ? between(r, 0.02, 0.07) : between(r, 0, 0.02), wave(p, r), {
      w: between(r, 0.072, 0.096) * (len < 0.2 ? 0.8 : 1), coat: HAIR, tone: between(r, 0.8, 1.05), sway: 0.5, u: r(), lit: LIT,
    });
  }
  // How far over the surface each sheaf lies, and each lock of it over the last; how light it is; how much it sways.
  const sheaves: [number[][], number, number, number, number][] = [
    [FRINGE, 0.03, 0.006, 0.95, 0.35], [SIDES, 0.035, 0.003, 1, 0.55], [FRONT, 0.045, 0.005, 1.14, 0.4], [CROWN, 0.05, 0.002, 1.12, 1],
  ];
  for (const [rows, over, up, tone, sway] of sheaves)
    for (const [i, q] of rows.entries()) {
      drawnLock(fur, HEAD, q, over + i * up, 9, { w: q[6] * 1.12, coat: HAIR, tone: tone * between(r, 0.95, 1.08), sway, u: r(), lit: LIT });
      if (i % 4 === 3) yield;
    }

  // Its cheeks' fur, cream, standing out over the mane from under each eye round to the chin.
  const p = new Vector3(), n = new Vector3(), jaw = CHEEK.slice(4);
  for (const [inset, count, len] of [[0.02, 40, 0.075], [0.05, 30, 0.065]] as const)
    for (const side of [-1, 1])
      for (let i = 0; i < count; i++) {
        const e = lineAt(jaw, (i + between(r, 0.1, 0.9)) / count), ex = e[0], ey = e[1] + 0.2, d = Math.hypot(ex, ey) || 1;
        p.set(side * (ex - (ex / d) * inset), e[1] - (ey / d) * inset, 0.3);
        settle(SKULL, p, n, 5);
        // Out from the middle of its face and always a little down.
        const out = V((side * ex) / d, ey / d - 0.55, 0).normalize();
        loose(fur, p.clone().addScaledVector(n, -0.006), out.clone().multiplyScalar(len * between(r, 0.8, 1.2)).addScaledVector(n, 0.016), V(0, -0.02, -0.03), n.clone().add(V(0, 0, 0.5)).normalize(), 4, {
          w: between(r, 0.019, 0.027), dome: 0.25, coat: p.y < between(r, -0.42, -0.24) ? DOWNY_LOW : DOWNY, tone: between(r, 0.97, 1.02), sway: 0.12, u: r(), lit: LIT,
        });
      }
}
/** A point `s` (0 to 1) along a line of 2D points. */
function lineAt(P: [number, number][], s: number): [number, number] {
  const f = clamp(s) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), t = f - i;
  return [lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)];
}

/** A surface all round a field, from its middle out. */
function skinOf(m: Mould, f: Field, c: Vector3, n: number, k: number, color: (p: Vector3) => Color, uv: (p: Vector3) => [number, number]) {
  const d = new Vector3();
  const P: Vector3[] = [];
  const at = (i: number, j: number, out: Vector3) => {
    const a = (i / n) * Math.PI, b = (j / k) * TAU;
    d.set(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b));
    let t = 1.1;
    for (let q = 0; q < 26; q++) {
      const e = f(c.x + d.x * t, c.y + d.y * t, c.z + d.z * t);
      t -= e * 0.9;
      if (Math.abs(e) < 0.0008) break;
    }
    out.copy(c).addScaledVector(d, t);
    P[i * (k + 1) + j] = out.clone();
  };
  sheet(m, n, k, at, {
    ringJ: true,
    color: (_i, _j, p) => color(p),
    uv: (i, j) => uv(P[i * (k + 1) + (j % k)]),
  });
}

/* ── Muzzle and mouth ── */

const MUZZLE = { y: -0.235, z: 0.34, rx: 0.288, ry: 0.235, rz: 0.285, e: 2.35 };
/** How far the muzzle stands out at (x, y). */
function muzzleZ(x: number, y: number) {
  const { rx, ry, rz, e } = MUZZLE;
  const k = 1 - Math.pow(Math.abs(x / rx), e) - Math.pow(Math.abs((y - MUZZLE.y) / ry), e);
  return MUZZLE.z + rz * Math.pow(Math.max(0, k), 1 / e);
}
/** Its open mouth: half its width, the height of its corners, of the lip's two dips and its middle, and of its floor. */
const MOUTH = { w: 0.136, corner: -0.196, dip: -0.216, lip: -0.203, low: -0.362 };
/** The upper lip: down from each corner, up again a little in the middle. */
const lipAt = (x: number) => {
  const a = Math.abs(x) / MOUTH.w;
  return a > 0.62 ? lerp(MOUTH.dip, MOUTH.corner, step(0.62, 1.1, a)) : lerp(MOUTH.lip, MOUTH.dip, step(0, 0.62, a));
};
const MOUTH_MID = (MOUTH.dip + MOUTH.low) / 2;
/** The open mouth's edge, at an angle round its middle. */
function mouthEdge(a: number): [number, number] {
  const dx = Math.cos(a), dy = Math.sin(a);
  const inside = (t: number) => {
    const x = Math.abs(dx * t) / MOUTH.w, y = MOUTH_MID + dy * t;
    if (x >= 1) return false;
    return y < lipAt(dx * t) && y > lerp(MOUTH.low, MOUTH.corner - 0.006, 1 - Math.pow(1 - Math.pow(x, 2), 0.66));
  };
  let lo = 0, hi = 0.3;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (inside(mid)) lo = mid;
    else hi = mid;
  }
  return [dx * lo, MOUTH_MID + dy * lo];
}
/** Where its lips meet, shut: a smile running into the creases at its corners. */
const shutAt = (x: number) => -0.219 + 0.019 * Math.pow(Math.abs(x) / 0.118, 2);
/** The muzzle round its mouth, all one skin: in from its back edge to the lips, then down inside. Open or `shut`, it's the
    same skin point for point, each lip going straight to where they meet, so the mouth can stop anywhere in between. */
function muzzle(m: Mould, shut: boolean) {
  const n = 32, k = 72, lips = 23;
  const skin = { top: C('#FCE1C6'), mid: C('#F5D0A6'), low: C('#E2B080'), side: C('#DDA676') };
  const wet = { edge: C('#5A1A10'), in: C('#4A130C'), deep: C('#2A0806') };
  const cy = MOUTH_MID;
  const col = new Color();
  sheet(
    m, n, k,
    (i, j, out) => {
      const a = (j / k) * TAU;
      const [ox, oy] = mouthEdge(a);
      const mx = shut ? ox * 0.86 : ox, my = shut ? shutAt(mx) + (Math.sin(a) > 0 ? 0.0035 : -0.0035) : oy;
      if (i <= lips) {
        // From the back edge (hidden in the cheeks) round to the lips.
        const back = i < 3 ? 3 - i : 0;
        const t = Math.sin((clamp((lips - Math.max(i, 3)) / (lips - 3)) * Math.PI) / 2);
        const e = MUZZLE.e, ca = Math.cos(a), sa = Math.sin(a);
        // The edge of the muzzle the same way round from the mouth's middle.
        let lo = 0, hi = 0.6;
        for (let q = 0; q < 16; q++) {
          const mid = (lo + hi) / 2;
          const x = (ca * mid) / MUZZLE.rx, y = (cy + sa * mid - MUZZLE.y) / MUZZLE.ry;
          if (Math.pow(Math.abs(x), e) + Math.pow(Math.abs(y), e) < 0.9995) lo = mid;
          else hi = mid;
        }
        const x = lerp(mx, ca * lo, t), y = lerp(my, cy + sa * lo, t);
        const lip = Math.exp(-(((lips - i) / 2.2) ** 2)) * 0.007;
        out.set(x, y, muzzleZ(x, y) + lip - back * 0.07);
      } else {
        const t = (i - lips) / (n - lips);
        const x = mx * (1 - t), y = shut ? lerp(my, shutAt(x), t) : lerp(my, cy, t);
        out.set(x, y, muzzleZ(x, y) + 0.007 - (shut ? 0.03 : 0.165) * (1 - (1 - t) ** 3.4));
      }
    },
    {
      ringJ: true,
      color: (i, _j, p) => {
        if (i < lips) {
          const t = clamp((p.y - MUZZLE.y + MUZZLE.ry) / (2 * MUZZLE.ry));
          col.copy(skin.low).lerp(skin.mid, step(0, 0.45, t)).lerp(skin.top, step(0.45, 1, t));
          col.lerp(skin.side, 0.6 * step(6, 2, i));
          return i === lips - 1 ? col.lerp(wet.edge, 0.1) : col;
        }
        const t = (i - lips) / (n - lips);
        return col.copy(i === lips ? wet.edge : wet.in).lerp(wet.deep, t);
      },
      uv: (i, j) => [(j / k) * 3, i / 9],
    },
  );
}
/** A stroke along a surface (the smile running on past the mouth's corners, a brow), thin at its ends. */
function crease(m: Mould, pts: [number, number][], w: number, color: Color, at: (x: number, y: number) => number, proud = 0.5) {
  const P = line(pts.map(([x, y]) => [x, y, 0]));
  const n = 14, p = new Vector3(), q = new Vector3();
  sheet(
    m, n, 8,
    (i, j, out) => {
      const s = i / n;
      P(Math.min(1, s + 0.01), q).sub(P(Math.max(0, s - 0.01), out)).normalize();
      P(s, p);
      const a = (j / 8) * TAU, r0 = w * Math.sin(Math.PI * clamp(s * 0.94 + 0.03)) ** 0.65;
      const x = p.x - q.y * Math.cos(a) * r0, y = p.y + q.x * Math.cos(a) * r0;
      out.set(x, y, at(x, y) + Math.sin(a) * r0 * proud);
    },
    { ringJ: true, color: () => color, flip: true },
  );
}
function ellipsoid(m: Mould, c: Vector3, rx: number, ry: number, rz: number, n: number, k: number, color: (p: Vector3, a: number) => Color) {
  sheet(
    m, n, k,
    (i, j, out) => {
      const a = (i / n) * Math.PI, b = (j / k) * TAU;
      out.set(c.x + Math.sin(a) * Math.sin(b) * rx, c.y + Math.cos(a) * ry, c.z + Math.sin(a) * Math.cos(b) * rz);
    },
    { ringJ: true, color: (i, _j, p) => color(p, i / n) },
  );
}
/** A nostril: a tear drop, round at its outer end, coming to a point in towards the mouth, sunk in the muzzle. */
function nostril(m: Mould, side: 1 | -1) {
  const dark = C('#26100A'), rim = C('#7A4630'), col = new Color();
  const n = 5, k = 28, cs = Math.cos(0.42), sn = Math.sin(0.42);
  sheet(
    m, n, k,
    (i, j, out) => {
      const a = (j / k) * TAU, t = 1 - i / n;
      // Along its length (u 1 at the point), and up and down across it, flatter underneath.
      const u = Math.cos(a), v = Math.sin(a) * (u > 0 ? Math.pow(1 - u * 0.94, 0.6) : 1);
      const px = -u * 0.036 * t, py = v * (v > 0 ? 0.024 : 0.016) * t;
      const x = side * (0.103 + px * cs - py * sn), y = -0.105 + px * sn + py * cs;
      out.set(x, y, muzzleZ(x, y) + 0.0015 + 0.0025 * (1 - t));
    },
    { ringJ: true, flip: side > 0, color: (i) => col.copy(rim).lerp(dark, step(0, 1.6, i)) },
  );
}

/* ── Horns ── */

function horn(m: Mould, side: 1 | -1) {
  const P = line([
    [0.34, 0.215, -0.06], [0.48, 0.21, -0.03], [0.62, 0.25, 0], [0.71, 0.35, 0.02], [0.72, 0.475, 0.04], [0.65, 0.585, 0.06], [0.525, 0.635, 0.07],
  ]);
  const n = 40, k = 20;
  const t = new Vector3(), a = new Vector3(), b = new Vector3(), q = new Vector3();
  const girth = (s: number) => lerp(0.124, 0.032, Math.pow(s, 1.5)) * (s > 0.94 ? Math.sqrt(Math.max(0, 1 - ((s - 0.94) / 0.06) ** 2)) : 1);
  sheet(
    m, n, k,
    (i, j, out) => {
      // Closer together at the tip, which is rounded off.
      const s = 1 - Math.pow(1 - i / n, 1.35);
      P(Math.min(1, s + 0.01), t).sub(P(Math.max(0, s - 0.01), q)).normalize();
      a.set(0, 0, 1).addScaledVector(t, -t.z).normalize();
      b.crossVectors(t, a);
      const r0 = girth(s), w = (j / k) * TAU;
      P(s, q).addScaledVector(a, Math.cos(w) * r0).addScaledVector(b, Math.sin(w) * r0);
      out.set(q.x * side, q.y, q.z);
    },
    { ringJ: true, flip: side > 0, color: () => WHITE, uv: (i, j) => [j / k, 1 - Math.pow(1 - i / n, 1.35)] },
  );
}

/* ── Ears: about their root, out along x (the right one; the left mirrors it) ── */

function ear(skin: Mould, fur: Mould, r: Rnd) {
  const L = 0.385, W = 0.178;
  const wide = (s: number) => W * Math.pow(Math.sin(Math.PI * clamp(0.14 + 0.86 * Math.pow(s, 1.15))), 0.58);
  const drop = (s: number) => -0.03 * s * s;
  const body = (s: number) => Math.sin(Math.PI * clamp(0.16 + s * 0.84));
  /** How far forward its front stands, `v` across it: a full soft rim with a hollow inside. */
  const front = (s: number, v: number) => {
    const rim = Math.exp(-(((Math.abs(v) - 0.84) / 0.22) ** 2)), hollow = Math.max(0, 1 - (v / 0.72) ** 2);
    return Math.sqrt(Math.max(0, 1 - v ** 8)) * (0.014 + 0.036 * rim * body(s)) - 0.05 * hollow * Math.sin(Math.PI * clamp(0.1 + s * 0.9));
  };
  const n = 20, k = 36, p = new Vector3();
  const even = (i: number, m: number) => 1 - Math.pow(1 - i / m, 1.5);
  // The whole of it, soft dark fur, front and back in one.
  const dark = EAR.mid, back = EAR.root;
  sheet(
    fur, n, k,
    (i, j, out) => {
      const s = even(i, n), u = j / k, near = u < 0.5, v = near ? 1 - u * 4 : (u - 0.5) * 4 - 1;
      out.set(L * s, drop(s) + v * wide(s), near ? front(s, v) : -0.02 - 0.07 * (1 - v * v) * body(s));
    },
    { ringJ: true, flip: true, color: (i, j) => (j / k < 0.5 ? dark : back), uv: (i, j) => plainHair(Math.abs((j / k) * 2 - 1), i / n) },
  );
  // Its hollow: peach, deep and warm towards the root, paler out towards the rim.
  const inA = C('#9C412A'), inB = C('#DB8D6D'), inC = C('#F0B996'), col = new Color();
  sheet(
    skin, 14, 16,
    (i, j, out) => {
      const s = 0.02 + 0.82 * even(i, 14), v = ((j / 16) * 2 - 1) * 0.7 * Math.sqrt(Math.max(0, 1 - ((s - 0.02) / 0.82) ** 4)) - 0.07;
      out.set(L * s, drop(s) + v * wide(s), front(s, v) + 0.005);
    },
    {
      color: (i, j) => {
        const s = i / 14, v = (j / 16) * 2 - 1;
        return col.copy(inA).lerp(inB, step(0.02, 0.45, s)).lerp(inC, clamp(step(0.35, 1, s) * 0.6 + 0.35 * v * v));
      },
    },
  );
  // Short fine fur all along its edge, leaning out towards the tip, so its outline is fur's and not a leaf's.
  const F = V(0, 0.1, 1).normalize(), q = 0.02;
  for (const side of [-1, 1])
    for (let i = 0; i < 30; i++) {
      const s = (i + r()) / 30 * 0.96;
      p.set(L * s, drop(s) + side * 0.93 * wide(s), 0.004);
      const along = V(L * q, drop(s + q) - drop(s) + side * (wide(s + q) - wide(s)), 0).normalize();
      const out = V(-along.y * side, along.x * side, 0);
      const len = between(r, 0.055, 0.085);
      loose(fur, p.clone(), along.multiplyScalar(len).addScaledVector(out, len * between(r, 0.28, 0.5)), V(0, -0.012, -0.01), F, 4, {
        w: between(r, 0.014, 0.022), dome: 0.3, coat: EAR, tone: between(r, 0.88, 1.08) * (side > 0 ? 1.05 : 0.9), sway: 0.5, u: r(), lit: LIT,
      });
    }
}

/* ── The body: in its own space, its front along z ─────────────────────────────────────────────────── */

/** Where its legs stand. */
export const LEGS: [number, number][] = [[-0.3, 0.35], [0.3, 0.35], [-0.3, -0.35], [0.3, -0.35]];
const TRUNK = meld(
  0.16,
  ball(0, 0.79, -0.04, 0.46, 0.375, 0.63),
  ball(0, 0.84, 0.3, 0.42, 0.4, 0.34),
  ...LEGS.map(([x, z]) => rod([x * 0.86, 0.72, z], [x, 0.4, z], 0.22, 0.175)),
);
/** The body stands a quarter turned (yak3d): the same light, in its space. */
const LIT_BODY = V(-0.79, 0.5, -0.3).normalize();

/** Down its sides and a little back, parting along its spine; straight down its chest. */
function bodyFlow(p: Vector3, n: Vector3, out: Vector3) {
  const top = step(0.55, 0.95, n.y), chest = step(0.35, 0.8, n.z);
  out.set((p.x >= 0 ? 1 : -1) * (0.2 + 1.1 * top), -1, lerp(-0.5, 0.06, chest) - 0.3 * top);
}

function* buildBody(fur: Mould, r: Rnd): Steps {
  const comb: Comb = { on: TRUNK, flow: bodyFlow, steps: 7 };
  // The bib: cream, from under the scarf to a point between its front legs.
  const bib = (p: Vector3) => p.z > 0.36 && Math.abs(p.x + 0.06) < 0.2 * step(0.5, 0.88, p.y) + 0.02;
  const coat = yield* scatter(
    TRUNK,
    V(-0.66, 0.4, -0.86),
    V(0.66, 1.34, 0.8),
    (p) => (bib(p) ? 0.085 : 0.118),
    (p, n) => n.y > -0.55 && p.y > 0.44,
    7200,
    r,
  );
  let done = 0;
  for (const p of coat) {
    if (++done % 12 === 0) yield;
    const cream = bib(p), low = step(0.8, 0.48, p.y);
    const len = Math.min((cream ? 0.27 : lerp(0.36, 0.28, low)) * between(r, 0.85, 1.2), Math.max(0.15, (p.y - 0.25) * 1.15));
    const w = cream ? between(r, 0.065, 0.085) : between(r, 0.092, 0.126) * lerp(1, 0.85, low);
    const back = step(0.98, 1.14, p.y);
    combed(fur, comb, p, lerp(len, Math.min(len, 0.3), back), between(r, 0.035, 0.06), between(r, 0.01, 0.07) + 0.06 * back, wave(p, r), {
      w, coat: cream ? CREAM : HAIR, tone: between(r, 0.84, 1.12) * (cream ? 0.94 : 1), sway: 0.4, u: r(), lit: LIT_BODY,
    });
  }
  // A skirt of long locks round its middle, hanging to just over its knees.
  const edge = new Vector3(), out = new Vector3();
  for (const [y, len, count] of [[0.57, 0.27, 40], [0.7, 0.34, 36]] as const)
    for (let i = 0; i < count; i++) {
      const a = ((i + between(r, -0.3, 0.3)) / count) * TAU;
      edge.set(Math.sin(a) * 0.5, y + between(r, -0.02, 0.02), -0.02 + Math.cos(a) * 0.68);
      settle(TRUNK, edge, out, 4);
      if (bib(edge)) continue;
      loose(fur, edge.clone().addScaledVector(out, -0.01), V(out.x * 0.07 + between(r, -0.03, 0.03), -len * between(r, 0.88, 1.14), out.z * 0.07 - 0.05), V(-out.x * 0.04, 0, -out.z * 0.04 - between(r, 0, 0.05)), V(out.x, 0.15, out.z).normalize(), 6, {
        w: between(r, 0.085, 0.108), coat: HAIR, tone: between(r, 0.84, 1.06), sway: 0.45, u: r(), lit: LIT_BODY,
      });
    }
  // Each leg: shaggy to the knee, the cream sock under it, then the hoof.
  const P = new Vector3();
  for (const [lx, lz] of LEGS) {
    yield;
    // The sock: short fur, close and even, lying over the hoof at its hem.
    sheet(
      fur, 6, 28,
      (i, j, out_) => {
        const a = (j / 28) * TAU, q = i / 6;
        const r0 = lerp(0.158, 0.146, q) + 0.006 * Math.sin(Math.PI * q);
        out_.set(lx + Math.sin(a) * r0, lerp(0.135, 0.44, q), lz + Math.cos(a) * r0);
      },
      { ringJ: true, color: (i) => sockTint.copy(SOCK.mid).multiplyScalar(lerp(0.92, 1, i / 6)), uv: (i, j) => plainHair(Math.abs((j / 28) * 2 - 1), i / 6) },
    );
    // Height, out from the middle, how many, length, half width, coat.
    const rows: [number, number, number, number, number, Coat][] = [
      [0.19, 0.152, 26, 0.085, 0.028, SOCK],
      [0.25, 0.15, 22, 0.1, 0.034, SOCK],
      [0.32, 0.148, 18, 0.11, 0.036, SOCK],
      [0.5, 0.162, 15, 0.22, 0.072, HAIR],
    ];
    rows.forEach(([y, out_, count, len, w, coat_], row) => {
      for (let i = 0; i < count; i++) {
        const a = ((i + (row % 2) * 0.5 + between(r, -0.2, 0.2)) / count) * TAU;
        const d = V(Math.sin(a), 0, Math.cos(a));
        P.set(lx, y + between(r, -0.01, 0.01), lz).addScaledVector(d, out_);
        loose(fur, P.clone(), V(d.x * 0.02 + between(r, -0.015, 0.015), -len * between(r, 0.86, 1.14), d.z * 0.02), V(between(r, -0.02, 0.02), 0, 0), d, 5, {
          w, dome: coat_ === HAIR ? 0.4 : 0.25, coat: coat_, tone: between(r, 0.96, 1.04), sway: 0.12, u: r(), lit: LIT_BODY,
        });
      }
    });
  }
}
const sockTint = new Color();
function buildTail(fur: Mould, r: Rnd) {
  // About its root: out behind and down, a long full brush of hair.
  const spine = line([[0, 0, 0], [0, 0, -0.2], [0, -0.08, -0.38], [0, -0.26, -0.48], [0, -0.48, -0.46]]);
  const p = new Vector3(), q = new Vector3(), t = new Vector3(), d = new Vector3();
  sheet(
    fur, 10, 10,
    (i, j, out) => {
      const s = (i / 10) * 0.94, a = (j / 10) * TAU, r0 = 0.1 * Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp(0.12 + (i / 10) * 0.88))));
      spine(s, p);
      spine(Math.min(1, s + 0.03), q);
      t.subVectors(q, p).normalize();
      // Round its line, which keeps to one plane.
      out.set(Math.cos(a) * r0, p.y - t.z * Math.sin(a) * r0, p.z + t.y * Math.sin(a) * r0);
    },
    { ringJ: true, color: () => HAIR.root, flip: true, uv: () => plainHair(0.5, 0.5) },
  );
  for (let i = 0; i < 46; i++) {
    const s = Math.pow(i / 45, 0.8) * 0.78;
    spine(s, p);
    spine(Math.min(1, s + 0.03), q);
    t.subVectors(q, p).normalize();
    const a = i * 2.4;
    d.set(Math.cos(a), 0, Math.sin(a));
    d.addScaledVector(t, -d.dot(t)).normalize();
    const fat = 0.05 + 0.08 * Math.sin(Math.PI * clamp(s * 1.15));
    const len = between(r, 0.24, 0.36);
    loose(fur, p.clone().addScaledVector(d, fat * 0.5), t.clone().multiplyScalar(len).addScaledVector(d, fat), V(0, -0.07, 0).addScaledVector(d, between(r, -0.03, 0.07)), d.clone(), 6, {
      w: between(r, 0.06, 0.082), coat: HAIR, tone: between(r, 0.84, 1.1), sway: 0.6, u: r(), lit: LIT_BODY,
    });
  }
}
function hoof(m: Mould, x: number, z: number) {
  const prof: [number, number][] = [[0, 0.002], [0.1, 0.002], [0.145, 0.004], [0.157, 0.014], [0.16, 0.034], [0.155, 0.08], [0.145, 0.13], [0.128, 0.165], [0, 0.17]];
  const lit = C('#57443B'), dark = C('#33261F'), col = new Color();
  const k = 30;
  sheet(
    m, prof.length - 1, k,
    (i, j, out) => {
      const a = (j / k) * TAU;
      // Cloven: a shallow notch low down the front.
      const [r0, y] = prof[i];
      const cleft = 1 - 0.05 * step(0.14, 0.03, y) * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.12) ** 2));
      out.set(x + Math.sin(a) * r0 * cleft, y, z + Math.cos(a) * r0 * cleft * 1.03);
    },
    { ringJ: true, color: (i) => col.copy(dark).lerp(lit, step(1, 6, i)), uv: (i, j) => [(j / k) * 3, i / 6] },
  );
}

/* ── The scarf: about the neck, y up ──────────────────────────────────────────────────────────────── */

/** A grey, `k` bright: what its folds' own shade takes off the wool. */
const grey = new Color();
const shaded = (k: number) => grey.setRGB(k, k, k);
const WHITE = new Color(1, 1, 1);

/** A soft band swept round a closed line: `across` tall, `deep` thick, plump, with a crease or two in it. */
function band(m: Mould, path: (s: number, out: Vector3) => Vector3, across: number, deep: number, folds: number, lean: number, seed: number) {
  const n = 84, k = 24;
  const t = new Vector3(), o = new Vector3(), u = new Vector3(), q = new Vector3();
  sheet(
    m, n, k,
    (i, j, out) => {
      const s = i / n;
      path(s + 0.004, t).sub(path(s - 0.004, q)).normalize();
      path(s, q);
      // Out from the neck, then up it, square to the way the band runs.
      o.set(q.x, 0, q.z).normalize();
      o.addScaledVector(t, -o.dot(t)).normalize();
      u.crossVectors(t, o);
      if (u.y < 0) u.negate();
      const roll = lean + 0.16 * Math.sin(s * TAU * 2 + seed);
      const a = (j / k + 0.5) * TAU;
      const ca = Math.cos(a), sa = Math.sin(a);
      // A rounded slab rather than a rope.
      const y = Math.sign(sa) * Math.pow(Math.abs(sa), 0.85) * across * (1 + 0.08 * Math.sin(s * TAU * 3 + seed * 2));
      const pinch = 1 + folds * Math.cos(a * 4 + Math.sin(s * TAU + seed) * 1.4) * (ca > 0 ? 1 : 0.4);
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), 0.85) * deep * pinch;
      const c = Math.cos(roll), d = Math.sin(roll);
      out.copy(q).addScaledVector(o, x * c - y * d).addScaledVector(u, y * c + x * d);
    },
    {
      ringI: true, ringJ: true,
      // In shade where it turns under, and against the neck.
      color: (_i, j) => { const a = (j / k + 0.5) * TAU; return shaded(lerp(0.34, 1, step(-1.05, 0.25, Math.sin(a) + 0.35 * Math.cos(a))) * lerp(0.5, 1, step(-0.9, 0.3, Math.cos(a)))); },
      // Its rows run across the band: a whole number of stitches round it and along it.
      uv: (i, j) => [((j / k) * 12) / KNIT.cols, ((i / n) * 104) / KNIT.rows],
    },
  );
}
/** One end of the scarf, hanging from its top: pleated where it's gathered, easing flat. */
function scarfEnd(m: Mould, w: number, len: number) {
  const n = 18, k = 40;
  const v = (j: number) => (j / k < 0.5 ? 1 - (j / k) * 4 : (j / k - 0.5) * 4 - 1);
  sheet(
    m, n, k,
    (i, j, out) => {
      // Front and back in one: round the edge and home again.
      const s = i / n, x = v(j);
      const round = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 12)));
      // Narrow where it's gathered, its corners at the hem rounded off.
      const wide = w * lerp(0.68, 1, step(0, 0.62, s)) * (1 - 0.07 * Math.max(0, (s - 0.9) / 0.1) ** 2);
      out.set(x * wide, -len * s, hang(s, x) + (j / k < 0.5 ? 1 : -1) * round * 0.021);
    },
    {
      ringJ: true, flip: true,
      // In shade up under the wrap it hangs from, and down in its pleats.
      color: (i, j) => shaded(lerp(0.42, 1, step(0.06, 0.55, i / n)) * lerp(0.42, 1, step(-0.05, 0.022, hang(i / n, v(j))))),
      uv: (i, j) => [(v(j) * w) / KNIT.size, ((i / n) * len) / KNIT.size],
    },
  );
}
/** How its pleats stand at `s` down it and `v` across it. */
const hang = (s: number, v: number) => {
  const gather = lerp(1, 0.16, step(0, 0.85, s));
  return 0.03 * step(0, 0.22, s) * Math.cos(v * Math.PI * 0.5) - 0.062 * gather * Math.exp(-(((v + 0.3 - 0.1 * s) / 0.2) ** 2)) - 0.03 * gather * Math.exp(-(((v - 0.52) / 0.16) ** 2)) + 0.008 * Math.sin(v * 7 + 1);
};
/** Its tassels: fat rolls of wool, thicker and rounded off at their ends, fanning a little. */
function tassels(m: Mould, w: number, len: number, count: number, r: Rnd) {
  const at = [0, 0.08, 0.3, 0.55, 0.78, 0.88, 0.94, 0.98, 1];
  for (let i = 0; i < count; i++) {
    const v = ((i + 0.5) / count) * 2 - 1;
    const R = (w / count) * 0.94, L = between(r, 0.165, 0.185), a = v * 0.12 + between(r, -0.035, 0.035);
    const px = v * 0.97 * w, pz = hang(1, v * 0.97);
    sheet(
      m, at.length - 1, 12,
      (q, j, out) => {
        const s = at[q], b = (j / 12) * TAU;
        const fat = R * lerp(0.68, 1, step(0.02, 0.8, s)) * (s > 0.84 ? Math.sqrt(Math.max(0, 1 - ((s - 0.84) / 0.16) ** 2)) : 1);
        out.set(px + Math.sin(a) * L * s + Math.sin(b) * fat, -len + 0.02 - Math.cos(a) * L * s, pz + Math.cos(b) * fat);
      },
      { ringJ: true, flip: true, color: (q) => shaded(lerp(0.55, 1, step(0, 0.45, at[q]))), uv: (q, j) => [j / 12 + i * 0.37, at[q] * 1.4] },
    );
  }
}

/* ── Everything, once ─────────────────────────────────────────────────────────────────────────────── */

type Part =
  | 'mop' | 'face' | 'scalp' | 'mouthOpen' | 'mouthShut' | 'tongue' | 'ink' | 'brow' | 'horns' | 'earSkin' | 'earFur' | 'coat' | 'under' | 'hooves' | 'tail'
  | 'wraps' | 'endA' | 'endB' | 'fringeA' | 'fringeB' | 'eye' | 'ring' | 'lid' | 'lash' | 'beam' | 'glint' | 'heart';
type Stuff = 'fur' | 'face' | 'skin' | 'horn' | 'hoof' | 'wet' | 'ink' | 'eye' | 'knit' | 'yarn' | 'glint' | 'heart' | 'shadow';
export interface YakKit {
  geo: Record<Part, BufferGeometry>;
  mat: Record<Stuff, MeshLambertMaterial | MeshBasicMaterial>;
}
/** What a surface does with the light besides being matt (yak3d's shader reads it off the material's userData): how downy
    it is (light caught along its edge, in its own colour), how polished, and how sharp that polish. */
export type Finish = readonly [down: number, polish: number, sharp: number];

/** Builds the kit, a step at a time. */
export function* buildSteps(): Generator<void, YakKit> {
  const r = seeded(20270101);
  const geo = {} as YakKit['geo'];
  const mat = {} as YakKit['mat'];
  const make = function* (name: Part, f: (m: Mould) => void | Steps, hair = false): Steps {
    const m = new Mould(), steps = f(m);
    if (steps) yield* steps;
    geo[name] = m.geometry(hair);
    yield;
  };
  const shade = C('#2A201C'), black = C('#120A07'), col = new Color();
  /** What's under the coat, a touch of it between two locks: no picture of its own. */
  const bare = (): [number, number] => plainHair(0.5, 0.5);

  yield* make('mop', (m) => buildHead(m, r), true);
  yield* make('face', (m) => skinOf(m, SKULL, V(0, -0.1, 0), 54, 72, () => WHITE, (p) => [clamp((p.x + FACE) / (2 * FACE)), clamp((p.y + FACE) / (2 * FACE))]));
  yield* make('scalp', (m) => skinOf(m, MOP, V(0, 0, -0.1), 26, 34, () => shade, bare), true);
  yield* make('mouthOpen', (m) => muzzle(m, false));
  yield* make('mouthShut', (m) => muzzle(m, true));
  const coral = C('#E2735E'), rose = C('#B23F32');
  yield* make('tongue', (m) => ellipsoid(m, V(0, 0, 0), 0.104, 0.082, 0.055, 14, 24, (p) => col.copy(rose).lerp(coral, step(-0.005, 0.05, p.z))));
  yield* make('ink', (m) => {
    const on = (x: number, y: number) => muzzleZ(x, y) + 0.0015;
    for (const s of [-1, 1] as const) {
      nostril(m, s);
      crease(m, [[s * 0.118, -0.2], [s * 0.136, -0.195], [s * 0.154, -0.181], [s * 0.168, -0.156]], 0.0062, black, on);
    }
  });
  // Its brows: a thick dark stroke over each eye patch, hugging its edge.
  yield* make('brow', (m) => crease(m, [[0.358, 0.086], [0.33, 0.146], [0.272, 0.178], [0.212, 0.148]], 0.0135, black, (x, y) => (frontOf(SKULL, x, y) ?? 0.3) + 0.002, 0.45));
  yield* make('horns', (m) => {
    horn(m, 1);
    horn(m, -1);
  });
  const ears = [new Mould(), new Mould()];
  ear(ears[0], ears[1], r);
  geo.earSkin = ears[0].geometry();
  geo.earFur = ears[1].geometry(true);

  yield* make('coat', (m) => buildBody(m, r), true);
  yield* make('under', (m) => {
    // Short close hair, folded back and forth over its patch of the picture.
    const fold = (x: number) => Math.abs((((x % 2) + 2) % 2) - 1);
    skinOf(m, TRUNK, V(0, 0.8, 0), 40, 44, () => HAIR.root, (p) => plainHair(fold(Math.atan2(p.x, p.z) * 1.6), fold(p.y * 1.7)));
    LEGS.forEach(([x, z]) =>
      sheet(m, 2, 16, (i, j, out) => void out.set(x + Math.sin((j / 16) * TAU) * 0.145, 0.12 + i * 0.16, z + Math.cos((j / 16) * TAU) * 0.145), {
        ringJ: true, color: (i) => (i < 2 ? CREAM.mid : shade), uv: () => plainHair(0.5, 0.5),
      }));
  }, true);
  yield* make('hooves', (m) => LEGS.forEach(([x, z]) => hoof(m, x, z)));
  yield* make('tail', (m) => buildTail(m, r), true);

  // Twice round the neck: one wrap low in front, the other up under its chin and crossing behind the first.
  yield* make('wraps', (m) => {
    band(m, line([[0, 0.02, 0.4], [0.32, 0.06, 0.31], [0.49, 0.13, 0.04], [0.37, 0.18, -0.25], [0, 0.18, -0.36], [-0.37, 0.12, -0.25], [-0.5, 0.05, 0.04], [-0.33, 0.02, 0.31]], true), 0.1, 0.08, 0.07, 0.3, 2.1);
    band(m, line([[0, -0.165, 0.455], [0.31, -0.11, 0.37], [0.525, 0.0, 0.08], [0.42, 0.07, -0.26], [0, 0.1, -0.4], [-0.42, 0.08, -0.26], [-0.53, 0.02, 0.08], [-0.31, -0.09, 0.37]], true), 0.096, 0.082, 0.06, 0.26, 0.4);
  });
  yield* make('endA', (m) => scarfEnd(m, 0.175, 0.37));
  yield* make('fringeA', (m) => tassels(m, 0.175, 0.37, 7, r));
  yield* make('endB', (m) => scarfEnd(m, 0.125, 0.33));
  yield* make('fringeB', (m) => tassels(m, 0.125, 0.33, 5, r));

  // An eye: a ball of radius 1 (squashed to fit by yak3d), a dark ring round its top and outer side, the lid a shell
  // over it that turns down from the brow with a dark edge, and the arch it makes shut in a smile.
  yield* make('eye', (m) => {
    const ball_ = (i: number, j: number): [number, number] => [(i / 18) * Math.PI * 0.56, (j / 32) * TAU];
    sheet(
      m, 18, 32,
      (i, j, out) => {
        const [a, b] = ball_(i, j);
        out.set(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a));
      },
      { ringJ: true, color: () => WHITE, uv: (i, j) => { const [a, b] = ball_(i, j), d = 0.5 * Math.sin(Math.min(a, 1.57)); return [0.5 + d * Math.cos(b), 0.5 + d * Math.sin(b)]; } },
    );
  });
  yield* make('ring', (m) => ellipsoid(m, V(), 1, 1, 1, 18, 28, () => black));
  const cream = C('#F3D3AC');
  yield* make('lid', (m) =>
    sheet(
      m, 14, 24,
      (i, j, out) => {
        // Between two turns about the eye's own left to right line: 0 straight out, up to right over the top.
        const t = (i / 14) * 130 * DEG, a = (j / 24) * Math.PI;
        out.set(-Math.cos(a) * 1.06, Math.sin(a) * Math.sin(t) * 1.06, Math.sin(a) * Math.cos(t) * 1.06);
      },
      { color: () => cream, flip: true },
    ));
  yield* make('lash', (m) =>
    sheet(
      m, 30, 8,
      (i, j, out) => {
        const s = i / 30, a = lerp(0.02, 0.98, s) * Math.PI, b = (j / 8) * TAU;
        const R = 1.06, w = 0.12 * Math.pow(Math.sin(Math.PI * clamp(s * 0.94 + 0.03)), 0.6);
        const cx = -Math.cos(a) * R, cz = Math.sin(a) * R;
        out.set(cx * (1 + Math.cos(b) * w * 0.5), Math.sin(b) * w, cz * (1 + Math.cos(b) * w * 0.5));
      },
      { ringJ: true, color: () => black },
    ));
  yield* make('beam', (m) =>
    sheet(
      m, 22, 8,
      (i, j, out) => {
        const s = i / 22, x = lerp(-0.88, 0.88, s), y = 0.4 - 0.72 * (x / 0.88) ** 2, b = (j / 8) * TAU;
        const z = Math.sqrt(Math.max(0.02, 1.12 - x * x - y * y)), w = 0.125 * Math.pow(Math.sin(Math.PI * clamp(s * 0.94 + 0.03)), 0.5);
        const slope = (-1.44 * x) / 0.7744, l = Math.hypot(1, slope);
        out.set(x - (slope / l) * Math.cos(b) * w, y + (1 / l) * Math.cos(b) * w, z + Math.sin(b) * w * 0.6);
      },
      { ringJ: true, color: () => black, flip: true },
    ));
  yield* make('glint', (m) => ellipsoid(m, V(), 1, 1, 0.25, 8, 18, () => WHITE));
  // A heart, plump: for when it's tapped.
  yield* make('heart', (m) =>
    sheet(
      m, 20, 24,
      (i, j, out) => {
        const p = (i / 20) * Math.PI, q = (j / 24) * TAU;
        const x = Math.sin(p) * Math.cos(q), y = Math.cos(p), z = Math.sin(p) * Math.sin(q);
        const ax = Math.abs(x);
        out.set(x * 0.072, (y * 0.9 + 0.62 * ax * Math.sqrt(Math.max(0, 1.05 - ax)) - 0.12) * 0.066, z * 0.036);
      },
      { ringJ: true, color: () => WHITE, flip: true },
    ));

  // Its pictures, one at a time.
  const pictures: Record<string, HTMLCanvasElement> = {};
  for (const [name, paint] of Object.entries({ tufts, knit, grain, yarn, facePaint, hornPaint })) {
    pictures[name] = paint(r);
    yield;
  }
  const { tufts: painted, knit: wool, yarn: roll, facePaint: face, hornPaint: ringed } = pictures;
  const rough = texture(pictures.grain, false), blank = texture(canvas(1)[0], true);
  const g = (blank.image as HTMLCanvasElement).getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#FFF';
  g.fillRect(0, 0, 1, 1);

  // Every material is made with the same features on, whether it has a use for them or not, so that they all run on the
  // same few shaders and there's little to compile.
  const stuff = (finish: Finish, o: MeshLambertMaterialParameters = {}) => {
    const made = new MeshLambertMaterial({ vertexColors: true, map: blank, bumpMap: rough, bumpScale: 0.2, side: DoubleSide, ...o });
    made.userData.finish = finish;
    return made;
  };
  mat.face = stuff([0.3, 0, 1], { map: texture(face, true, false), bumpMap: texture(face, false, false), bumpScale: 0.35 });
  mat.skin = stuff([0.16, 0.05, 6], { bumpScale: 0.22 });
  mat.horn = stuff([0.1, 0.22, 9], { map: texture(ringed, true), bumpMap: texture(ringed, false), bumpScale: 1.2 });
  mat.hoof = stuff([0.1, 0.24, 5], { bumpScale: 0.18 });
  mat.ink = stuff([0, 0.04, 3], { bumpScale: 0 });
  mat.wet = stuff([0.1, 0.4, 26], { bumpScale: 0 });
  mat.eye = stuff([0, 0.3, 30], { map: texture(eyePaint(), true, false), bumpScale: 0 });
  mat.heart = stuff([0.3, 0.6, 22], { color: C('#F0705C'), bumpScale: 0 });
  // Its scarf keeps its own yellow: the tone mapping that tames the light elsewhere would wash it out.
  mat.knit = stuff([0.25, 0, 1], { toneMapped: false, map: texture(dyed(wool), true), bumpMap: texture(wool, false), bumpScale: 2 });
  mat.yarn = stuff([0.25, 0, 1], { toneMapped: false, map: texture(dyed(roll), true), bumpMap: texture(roll, false), bumpScale: 1 });
  // Its map is the painted tufts: yak3d's shader takes its light, its outline and its lit hairs from the three colours of it.
  // Where a hair half covers a dot, it takes half of its samples (alphaToCoverage) and yak3d makes each of those solid after,
  // so no lock has to be drawn before or after another.
  const hair = texture(painted, false, false);
  mat.fur = stuff([0.25, 0.11, 1.1], { map: hair, bumpMap: hair, bumpScale: 0.3, alphaToCoverage: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor });
  mat.glint = new MeshBasicMaterial({ map: blank, transparent: true });
  mat.shadow = new MeshBasicMaterial({ map: texture(spot(), false, false), color: '#1E120A', transparent: true, depthWrite: false });
  return { geo, mat };
}
