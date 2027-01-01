/**
 * The Grabbit mascot in real 3D, drawn with three.js: the heavy half of GrabbitMascot, which imports it
 * dynamically, so a landing's first paint never waits for three.js. The flat drawing stands in until the
 * first frame here is ready, and stays if WebGL isn't there.
 *
 * Everything is modelled here in code and nothing is fetched: a lathed body with a flat crown and a full
 * belly, round ears, stubby mitten arms and flat-soled feet; eyes as real eyeballs (a glossy white, a navy
 * iris with fibres and a pupil, catchlights, eyelids that blink and droop when it looks down); a smile,
 * an open mouth with a tongue, a talking mouth; soft vinyl skin with a fine grain, sheen and clearcoat,
 * shadow in the creases (ears, arms, eye sockets, feet) baked into the skin, real shadows from a key light,
 * reflections of a small studio. Every pose's props are modelled too, with bevels: a ramen bowl (broth,
 * noodles, egg, naruto, nori, scallions, chopsticks, steam), a game pad, a phone, a Wi-Fi signal, rating
 * stars, a map pin, a coin with a reeded edge, a price tag on a string, a calendar, sparkles and hearts. And a
 * pair of oversized sunglasses it pulls from behind its back and puts on, then throws a peace sign (shades()).
 *
 * One WebGL renderer serves every mascot on the page. Each mascot has a scene of its own and a plain 2D
 * canvas; a frame renders into a corner of the shared renderer and is copied across. That keeps a page to
 * one WebGL context however many mascots it shows, compiles each shader once, and lets a mascot that
 * mounts later (a card opening into its page) draw its first frame before the browser paints.
 *
 * The renderer, the frame loop, the pointer and the card icons serve The Hims Cafe's yak (yak3d.ts) too.
 *
 * Units: the flat drawing's 240 x 260 view box at 100 to 1, floor at y 0 (sx, sy), so the 3D mascot stands
 * where the flat one did and the page's crops and transitions fit it unchanged.
 */
import {
  BackSide,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  Path,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  QuadraticBezierCurve3,
  Quaternion,
  RepeatWrapping,
  Scene,
  Shape,
  type Side,
  Sphere,
  SphereGeometry,
  SplineCurve,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Texture,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MascotPose } from './GrabbitMascot';

/* ── Small maths ─────────────────────────────────────────────────────────────────────────────────── */

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (u: number) => u * u * (3 - 2 * u);
const smooth = (a: number, b: number, x: number) => ease(clamp((x - a) / (b - a), 0, 1));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** The flat drawing's units to world units. */
const sx = (x: number) => (x - 120) / 100;
const sy = (y: number) => (248 - y) / 100;

type Frames = readonly (readonly [number, number])[];
/** A value along keyframes [offset 0..1, value], eased between each pair (like a CSS animation). */
export function kf(frames: Frames, u: number): number {
  if (u <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [o1, v1] = frames[i];
    if (u <= o1) {
      const [o0, v0] = frames[i - 1];
      return v0 + (v1 - v0) * ease((u - o0) / (o1 - o0 || 1));
    }
  }
  return frames[frames.length - 1][1];
}
/** Where in a loop of `period` ms that starts `delay` ms in, from 0 to 1; -1 before it starts. */
const loop = (t: number, period: number, delay = 0) => (t < delay ? -1 : ((t - delay) % period) / period);

/** A damped spring: a little overshoot on the way to its target, like the flat mascot's CSS springs. */
export class Spring {
  v = 0;
  constructor(public x: number) {}
  to(target: number, dt: number, k = 170, c = 16) {
    const n = Math.max(1, Math.ceil(dt * 240));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (k * (target - this.x) - c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  set(x: number) {
    this.x = x;
    this.v = 0;
    return x;
  }
}

/* ── The body's shape ────────────────────────────────────────────────────────────────────────────── */

/** Front to back, against side to side: a little flatter than round. */
const DEPTH = 0.86;
/** Half its width at each height, from the floor up: a full, low belly, sides sloping in to a flat crown
    with rounded corners (the flat drawing's outline). */
const PROFILE: [number, number][] = [
  [0, 0.15], [0.3, 0.168], [0.52, 0.238], [0.7, 0.36], [0.75, 0.52], [0.756, 0.66], [0.745, 0.8], [0.706, 1.0],
  [0.668, 1.24], [0.62, 1.42], [0.562, 1.62], [0.5, 1.755], [0.415, 1.838], [0.25, 1.873], [0, 1.88],
];
const BODY_PTS = new SplineCurve(PROFILE.map(([r, y]) => new Vector2(r, y)))
  .getPoints(140)
  .map((p) => new Vector2(Math.max(0, p.x), p.y));

function radiusAt(y: number) {
  const p = BODY_PTS;
  if (y <= p[0].y) return p[0].x;
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i].y) return lerp(p[i - 1].x, p[i].x, (y - p[i - 1].y) / (p[i].y - p[i - 1].y || 1));
  }
  return 0;
}
/** How far the body's front surface stands out at (x, y). */
function surfaceZ(x: number, y: number) {
  const r = radiusAt(y);
  return DEPTH * Math.sqrt(Math.max(0, r * r - x * x));
}
function surfaceNormal(x: number, y: number) {
  const r = radiusAt(y);
  const dr = (radiusAt(y + 0.005) - radiusAt(y - 0.005)) / 0.01;
  return new Vector3(x, -r * dr, surfaceZ(x, y) / (DEPTH * DEPTH)).normalize();
}

/* ── Textures, drawn once ────────────────────────────────────────────────────────────────────────── */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d') as CanvasRenderingContext2D] as const;
}
function tex(c: HTMLCanvasElement, color = true) {
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** A picture drawn in the flat drawing's units over the box (x0, y0, w, h), at `k` pixels a unit. */
function drawn(x0: number, y0: number, w: number, h: number, k: number, draw: (g: CanvasRenderingContext2D) => void) {
  const [c, g] = canvas(Math.round(w * k), Math.round(h * k));
  g.scale(k, k);
  g.translate(-x0, -y0);
  draw(g);
  return tex(c);
}
/** Tileable value noise, a few octaves and a fine grain on top: the skin's surface. */
function noiseTexture(n = 128, lo = 0, hi = 1) {
  const [c, g] = canvas(n, n);
  const img = g.createImageData(n, n);
  const octave = (cells: number) => {
    const v = Array.from({ length: cells * cells }, () => Math.random());
    return (x: number, y: number) => {
      const fx = (x / n) * cells, fy = (y / n) * cells;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = ease(fx - x0), ty = ease(fy - y0);
      const at = (i: number, j: number) => v[((j + cells) % cells) * cells + ((i + cells) % cells)];
      return lerp(lerp(at(x0, y0), at(x0 + 1, y0), tx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx), ty);
    };
  };
  const o = [octave(6), octave(14), octave(32)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = o[0](x, y) * 0.45 + o[1](x, y) * 0.3 + o[2](x, y) * 0.17 + Math.random() * 0.08;
      const i = (y * n + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(lerp(lo, hi, clamp(v, 0, 1)) * 255);
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = tex(c, false);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
/** The iris, laid out in polar form for a sphere cap: the top row is its middle (the pupil), the bottom row
    its rim; across is round it. Fibres running out from the pupil, a lighter collarette, a dark limbal ring. */
function irisTexture() {
  const W = 256, H = 128;
  const [c, g] = canvas(W, H);
  const img = g.createImageData(W, H);
  const fib = Array.from({ length: 96 }, () => Math.random());
  const fib2 = Array.from({ length: 41 }, () => Math.random());
  const ring = (a: number[], u: number) => {
    const f = u * a.length, i = Math.floor(f);
    return lerp(a[i % a.length], a[(i + 1) % a.length], ease(f - i));
  };
  for (let y = 0; y < H; y++) {
    const rho = (y + 0.5) / H;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const fibre = 0.86 + 0.24 * ring(fib, u) * (0.6 + 0.4 * ring(fib2, u + rho * 0.15));
      let r = lerp(30, 17, smooth(0.42, 0.9, rho)), gg = lerp(44, 26, smooth(0.42, 0.9, rho)), b = lerp(86, 58, smooth(0.42, 0.9, rho));
      r *= fibre; gg *= fibre; b *= fibre;
      const coll = Math.exp(-(((rho - 0.6) / 0.05) ** 2)) * 0.18;
      r += 26 * coll; gg += 36 * coll; b += 60 * coll;
      const limb = smooth(0.8, 1, rho);
      r = lerp(r, 8, limb); gg = lerp(gg, 14, limb); b = lerp(b, 36, limb);
      const pupil = smooth(0.36, 0.3, rho);
      r = lerp(r, 5, pupil); gg = lerp(gg, 8, pupil); b = lerp(b, 20, pupil);
      const i = (y * W + x) * 4;
      img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = tex(c);
  t.wrapS = RepeatWrapping;
  return t;
}
function radialTexture(stops: [number, string][], n = 128) {
  const [c, g] = canvas(n, n);
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr;
  g.fillRect(0, 0, n, n);
  return tex(c);
}

/* ── Geometry helpers ────────────────────────────────────────────────────────────────────────────── */

/** Bakes shade into a geometry's vertex colours: `f` gives how much light reaches each point (1 all of it). */
function shade(geo: BufferGeometry, f: (p: Vector3, n: Vector3) => number, cool = 0.3) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const p = new Vector3(), n = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nor, i);
    const a = clamp(f(p, n), 0, 1);
    // Shade on a blue body is bluer, not greyer.
    col[i * 3] = a;
    col[i * 3 + 1] = a + (1 - a) * cool * 0.35;
    col[i * 3 + 2] = a + (1 - a) * cool;
  }
  geo.setAttribute('color', new BufferAttribute(col, 3));
  return geo;
}
/** A lathed solid with its seam round the back. */
function lathe(points: [number, number][], segs: number, spline = 0) {
  let pts = points.map(([r, y]) => new Vector2(r, y));
  if (spline) pts = new SplineCurve(pts).getPoints(spline).map((p) => new Vector2(Math.max(0, p.x), p.y));
  return new LatheGeometry(pts, segs, Math.PI, TAU);
}
/** A flat outline from the flat drawing's path data (M L H V C Q Z, absolute), around (ox, oy). */
function svgShape(d: string, ox: number, oy: number, k = 0.01) {
  const s = new Shape();
  const tok = d.match(/[MLHVCQZ]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const X = (x: number) => (x - ox) * k, Y = (y: number) => -(y - oy) * k;
  let i = 0, cx = 0, cy = 0, cmd = '';
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') { cx = num(); cy = num(); s.moveTo(X(cx), Y(cy)); cmd = 'L'; }
    else if (cmd === 'L') { cx = num(); cy = num(); s.lineTo(X(cx), Y(cy)); }
    else if (cmd === 'H') { cx = num(); s.lineTo(X(cx), Y(cy)); }
    else if (cmd === 'V') { cy = num(); s.lineTo(X(cx), Y(cy)); }
    else if (cmd === 'C') {
      const x1 = num(), y1 = num(), x2 = num(), y2 = num();
      cx = num(); cy = num();
      s.bezierCurveTo(X(x1), Y(y1), X(x2), Y(y2), X(cx), Y(cy));
    } else if (cmd === 'Q') {
      const x1 = num(), y1 = num();
      cx = num(); cy = num();
      s.quadraticCurveTo(X(x1), Y(y1), X(cx), Y(cy));
    } else if (cmd === 'Z') { s.closePath(); cmd = ''; }
    else i++;
  }
  return s;
}
function roundRect(w: number, h: number, r: number, cx = 0, cy = 0) {
  const s = new Shape();
  const x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function star(outer: number, inner: number, points = 5) {
  const s = new Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / points;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}
/** A solid from an outline: `depth` thick, centred on z 0, its edges bevelled and smooth, its faces crisp. */
function extrude(shape: Shape, depth: number, bevel: number, segs = 3) {
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: segs,
    curveSegments: 24,
  });
  g.translate(0, 0, -depth / 2);
  return toCreasedNormals(g, 35 * DEG);
}
/** A plane laid onto the body's front at (cx, cy), `lift` off it, for a picture on the skin. Its origin is
    moved to (ox, oy) on the surface, so it can be scaled about that point. */
function decal(w: number, h: number, cx: number, cy: number, lift: number, ox = cx, oy = cy) {
  const g = new PlaneGeometry(w, h, 18, 14);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + cx, y = p.getY(i) + cy;
    p.setXYZ(i, x, y, surfaceZ(x, y) + lift);
  }
  g.computeVertexNormals();
  const oz = surfaceZ(ox, oy) + lift;
  g.translate(-ox, -oy, -oz);
  return { geo: g, at: new Vector3(ox, oy, oz) };
}
/** A tube along a quadratic curve in the flat drawing's units, laid onto the body's front. */
function skinStroke(x0: number, y0: number, qx: number, qy: number, x1: number, y1: number, radius: number, lift: number) {
  const on = (x: number, y: number) => new Vector3(sx(x), sy(y), surfaceZ(sx(x), sy(y)) + lift);
  const curve = new QuadraticBezierCurve3(on(x0, y0), on(qx, qy), on(x1, y1));
  // Lay every sample onto the surface, not just the ends and the control point.
  const pts = curve.getPoints(24).map((p) => new Vector3(p.x, p.y, surfaceZ(p.x, p.y) + lift));
  const path = new CatmullRomCurve3(pts);
  const tube = new TubeGeometry(path, 32, radius, 10, false);
  const capA = new SphereGeometry(radius, 12, 8).translate(pts[0].x, pts[0].y, pts[0].z);
  const capB = new SphereGeometry(radius, 12, 8).translate(pts[pts.length - 1].x, pts[pts.length - 1].y, pts[pts.length - 1].z);
  return { parts: [tube, capA, capB], mid: path.getPoint(0.5) };
}
/** Splits triangles wider than `max` across x, halving that side till none is. A flat face is cut from its outline
    alone, into triangles right across it. Two that share a side split it at the same points, so no gaps open. */
function splitAcross(geo: BufferGeometry, max: number) {
  const src = geo.index ? geo.toNonIndexed() : geo;
  const names = Object.keys(src.attributes);
  const P = names.indexOf('position');
  type Vert = number[][];
  const vert = (i: number): Vert =>
    names.map((name) => {
      const a = src.attributes[name];
      return Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k));
    });
  const out: number[][] = names.map(() => []);
  const add = (a: Vert, b: Vert, c: Vert) => {
    const wide = [[a, b], [b, c], [c, a]].map(([u, v]) => Math.abs(u[P][0] - v[P][0]));
    const most = Math.max(...wide);
    if (most <= max) {
      for (const v of [a, b, c]) v.forEach((xs, k) => out[k].push(...xs));
      return;
    }
    // Turned so its widest side is u to v.
    const [u, v, w] = [[a, b, c], [b, c, a], [c, a, b]][wide.indexOf(most)];
    const mid = u.map((xs, k) => xs.map((x, j) => (x + v[k][j]) / 2));
    add(u, mid, w);
    add(mid, v, w);
  };
  for (let i = 0; i < src.attributes.position.count; i += 3) add(vert(i), vert(i + 1), vert(i + 2));
  const g = new BufferGeometry();
  names.forEach((name, k) => g.setAttribute(name, new BufferAttribute(new Float32Array(out[k]), src.attributes[name].itemSize)));
  return g;
}
/** Wraps a flat part (x across it, z out of it) round an upright cylinder of radius `R` whose front is at z 0:
    the sunglasses, round the face. Its normals turn with it, so its creases stay crisp. Its wide triangles are
    split first, or a lens would stay flat across its middle, behind the curve, and a shut eyelid come through. */
function bend(flat: BufferGeometry, R: number) {
  const geo = splitAcross(flat, 0.05);
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / R, r = R + p.getZ(i), c = Math.cos(a), s = Math.sin(a);
    p.setXYZ(i, r * s, p.getY(i), r * c - R);
    const nx = n.getX(i), nz = n.getZ(i);
    n.setXYZ(i, nx * c + nz * s, n.getY(i), nz * c - nx * s);
  }
  geo.computeBoundingSphere();
  return geo;
}

/* ── The sunglasses ──────────────────────────────────────────────────────────────────────────────── */
/* Oversized and wrapped round the face (Gen Z's bug-eyed, shield-ish shades), a frame in the cafe's accent,
   smoky gradient lenses. Built flat, each lens round (side * LENS.x, 0), then bent round the face (bend). */

/** Each lens: half LENS.a wide and LENS.b high, its middle LENS.x out from the nose. */
const LENS = { x: 0.3, a: 0.285, b: 0.205 };
/** Worn: the bend's radius (about the face's own curve at the eyes), where the pair's middle sits, and how far
    it's tipped back (as the face is, there). */
const SHADES = { R: 0.72, y: 1.39, z: 0.64, tilt: -0.15 };
/** A point given on the flat pair (x across, y up, z out of it), where it ends up once bent. */
const onShades = (x: number, y: number, z = 0) => {
  const a = x / SHADES.R, r = SHADES.R + z;
  return new Vector3(r * Math.sin(a), y, r * Math.cos(a) - SHADES.R);
};
/** A lens's outline (its rim's, `grow` bigger), anticlockwise: flat along the top with the outer corner swept up
    (a cat's-eye flick), round underneath, cut in by the nose. `side` 1 is the lens on the right of the screen. */
function lensPoints(side: 1 | -1, grow: number) {
  const { x: cx, a, b } = LENS;
  const pts: Vector2[] = [];
  for (let i = 0; i < 72; i++) {
    // The left lens is the right one mirrored: taken the other way round, it's still anticlockwise.
    const t = ((side > 0 ? i : 72 - i) / 72) * TAU;
    const c = Math.cos(t), s = Math.sin(t);
    const e = 2 / (s > 0 ? 5 : 2.6);
    const x = (a + grow) * Math.sign(c) * Math.abs(c) ** e;
    let y = (b + grow) * Math.sign(s) * Math.abs(s) ** e;
    // Out from the nose is +x, either side.
    if (s > 0) y += 0.035 * Math.max(0, x / a) ** 2;
    else y += 0.06 * Math.max(0, -x / a) ** 2;
    pts.push(new Vector2(side * (cx + x), y));
  }
  return pts;
}
/** A lens's shape, or with `hole` a rim's: its outline `grow` bigger, round a hole `hole` bigger (clockwise). */
function lensShape(side: 1 | -1, grow: number, hole?: number) {
  const s = new Shape(lensPoints(side, grow));
  if (hole !== undefined) s.holes.push(new Path(lensPoints(side, hole).reverse()));
  return s;
}

/* ── The shared renderer and studio ──────────────────────────────────────────────────────────────── */

interface Engine {
  renderer: WebGLRenderer;
  /** The mascot's blue studio, lit the first time something is drawn in it. */
  readonly env: Texture;
  /** The neutral studio for card icons in a cafe's colours (iconEnv), made the first time one is drawn. */
  warm?: Texture;
  w: number;
  h: number;
}
let E: Engine | null = null;
let broken = false;

/** A small photo studio, rendered once into an environment map: a big softbox up front to the right
    (the key, and the catchlight in the eyes), a cool fill on the left, a rim strip behind, light from above
    and a pale blue floor bouncing light back up. */
function studio(renderer: WebGLRenderer) {
  const scene = new Scene();
  const geos: BufferGeometry[] = [];
  const mats: Material[] = [];
  const add = (geo: BufferGeometry, color: Color, pos?: [number, number, number], side: Side = DoubleSide) => {
    const mat = new MeshBasicMaterial({ color, side });
    const m = new Mesh(geo, mat);
    if (pos) {
      m.position.set(...pos);
      m.lookAt(0, 1, 0);
    }
    scene.add(m);
    geos.push(geo);
    mats.push(mat);
  };
  add(new BoxGeometry(30, 30, 30), new Color(0.34, 0.42, 0.56), undefined, BackSide);
  add(new PlaneGeometry(10, 7), new Color(7, 7, 7), [6, 9, 9]);
  add(new PlaneGeometry(9, 6), new Color(1.6, 1.8, 2.1), [-10, 3, 7]);
  add(new PlaneGeometry(4, 12), new Color(3.4, 3.7, 4), [8, 3, -8]);
  add(new PlaneGeometry(14, 14), new Color(2, 2.1, 2.3), [0, 12, 0]);
  add(new PlaneGeometry(18, 18), new Color(0.8, 0.95, 1.2), [0, -8, 3]);
  const pm = new PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.03);
  pm.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  return rt.texture;
}

/**
 * The studio for card icons drawn in a cafe's own colours: the mascot's has a cool blue fill and floor, which
 * turns white details blue and gold green. This one is neutral and darker round the edges, so metal shows dark
 * as well as bright (it reads as metal, not paint): a big softbox up front to the right, a smaller one up to the
 * left, a strip down the left, a rim behind, a little light from above and a warm grey floor.
 */
function iconEnv(renderer: WebGLRenderer, pm = new PMREMGenerator(renderer)) {
  const scene = new Scene();
  const geos: BufferGeometry[] = [];
  const mats: Material[] = [];
  const add = (geo: BufferGeometry, color: Color, pos?: [number, number, number], side: Side = DoubleSide) => {
    const mat = new MeshBasicMaterial({ color, side });
    const m = new Mesh(geo, mat);
    if (pos) {
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
    }
    scene.add(m);
    geos.push(geo);
    mats.push(mat);
  };
  add(new BoxGeometry(30, 30, 30), new Color(0.2, 0.195, 0.19), undefined, BackSide);
  add(new PlaneGeometry(11, 8), new Color(8, 7.8, 7.5), [6, 7, 9]);
  add(new PlaneGeometry(7, 6), new Color(4.2, 4.2, 4.1), [-6, 7, 6]);
  add(new PlaneGeometry(3, 12), new Color(2.6, 2.6, 2.6), [-10, 1, 4]);
  add(new PlaneGeometry(4, 12), new Color(4, 4, 4), [7, 2, -9]);
  add(new PlaneGeometry(8, 8), new Color(2.2, 2.2, 2.2), [0, 12, 0]);
  add(new PlaneGeometry(18, 18), new Color(0.6, 0.55, 0.48), [0, -9, 2]);
  const rt = pm.fromScene(scene, 0.02);
  pm.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  return rt.texture;
}

export function engine(): Engine | null {
  if (E || broken || typeof document === 'undefined') return E;
  try {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true });
    renderer.setPixelRatio(1);
    renderer.setSize(256, 256, false);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.localClippingEnabled = true;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      broken = true;
      E = null;
      for (const m of [...live]) m.lost();
    });
    let env: Texture | undefined;
    E = {
      renderer,
      get env() {
        return (env ??= studio(renderer));
      },
      w: 256,
      h: 256,
    };
  } catch {
    broken = true;
  }
  return E;
}

/** Whether 3D can be drawn here at all (WebGL available and not lost). */
export function supported() {
  return !!engine();
}

/* ── Shared models and materials, built once ─────────────────────────────────────────────────────── */

/**
 * The body's base colour: a shade under Grabbit blue (#0055D4, --c-blue), as the studio's light lifts it about a
 * third; lit, the body reads as the brand's own blue.
 */
const SKIN = '#0044AF';
const INK = '#14213B';

interface Kit {
  geo: Record<string, BufferGeometry>;
  mat: Record<string, MeshPhysicalMaterial | MeshStandardMaterial | MeshBasicMaterial>;
  tex: Record<string, Texture>;
}
let K: Kit | null = null;
let making: Generator<void, Kit> | null = null;

function phys(o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) {
  return new MeshPhysicalMaterial(o);
}

/** Lets the page have a turn: a tap, a scroll or a frame that's waiting goes first. */
export const turnOver = () =>
  new Promise<void>((go) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      go();
    };
    c.port2.postMessage(0);
  });

/** Runs `step` till it says it's done (true), a few milliseconds at a time, the page having a turn in between. */
export async function inSlices(step: () => boolean) {
  for (;;) {
    const until = performance.now() + 7;
    while (performance.now() < until) if (step()) return;
    await turnOver();
  }
}

/** Makes a little more of the kit; whether it's all there. */
function kitStep() {
  if (K) return true;
  const s = (making ??= kitSteps()).next();
  if (s.done) K = s.value;
  return !!s.done;
}

export function kit(): Kit {
  while (!kitStep());
  return K as Kit;
}

/** The kit, each `yield` a place to stop and let the page have a turn. */
function* kitSteps(): Generator<void, Kit> {
  const t: Kit['tex'] = {};
  t.grain = noiseTexture();
  t.grain.repeat.set(9, 6);
  t.rough = noiseTexture(128, 0.82, 1);
  t.rough.repeat.set(9, 6);
  yield;
  t.iris = irisTexture();
  t.blush = radialTexture([[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']], 64);
  t.shadow = radialTexture([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
  t.mouth = drawn(107, 122, 26, 19, 20, (g) => {
    const d = new Path2D('M110.5 124.6 Q120 127.6 129.5 124.6 Q128.6 138 120 138.4 Q111.4 138 110.5 124.6Z');
    const gr = g.createLinearGradient(0, 124, 0, 138);
    gr.addColorStop(0, '#0A1230');
    gr.addColorStop(1, '#1C2A52');
    g.fillStyle = gr;
    g.fill(d);
    g.save();
    g.clip(d);
    // The tongue, with a groove down its middle and a soft shine.
    const tg = g.createRadialGradient(120, 134.6, 0.4, 120, 135.4, 6.8);
    tg.addColorStop(0, '#FF9DB4');
    tg.addColorStop(0.7, '#EE7E9A');
    tg.addColorStop(1, '#C85A78');
    g.fillStyle = tg;
    g.beginPath();
    g.ellipse(120, 136.2, 6.6, 3.8, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(150,40,70,.45)';
    g.lineWidth = 0.5;
    g.beginPath();
    g.moveTo(120, 133.2);
    g.lineTo(120, 136.4);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath();
    g.ellipse(117.6, 134.2, 1.6, 0.7, -0.2, 0, TAU);
    g.fill();
    // Shade under the top lip.
    const top = g.createLinearGradient(0, 124.5, 0, 128.5);
    top.addColorStop(0, 'rgba(0,0,0,.55)');
    top.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = top;
    g.fillRect(108, 123, 24, 6);
    g.restore();
  });
  t.talk = drawn(112, 123, 16, 14, 24, (g) => {
    const gr = g.createLinearGradient(0, 125, 0, 134);
    gr.addColorStop(0, '#0A1230');
    gr.addColorStop(1, '#1C2A52');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(120, 129.6, 5.6, 4.8, 0, 0, TAU);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#EE7E9A';
    g.beginPath();
    g.ellipse(120, 133.4, 3.6, 2.2, 0, 0, TAU);
    g.fill();
    g.restore();
  });
  {
    const [c, g] = canvas(512, 32);
    g.fillStyle = '#0055D4';
    g.fillRect(0, 0, 512, 32);
    g.fillStyle = '#FFFFFF';
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      g.arc((i + 0.5) * (512 / 26), 16, 3.2, 0, TAU);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.fillRect(0, 1, 512, 1.5);
    g.fillRect(0, 29.5, 512, 1.5);
    t.band = tex(c);
    t.band.wrapS = RepeatWrapping;
  }
  yield;
  {
    // Naruto: a white fish-cake slice with a pink swirl and a scalloped edge.
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#FFFDF8';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#F07FA5';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    for (let a = 0; a < TAU * 2.3; a += 0.05) {
      const r = 4 + a * 7.5;
      const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
      if (a) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    t.naruto = tex(c);
  }
  {
    // The phone's screen: connected to the Wi-Fi.
    const [c, g] = canvas(184, 296);
    const gr = g.createLinearGradient(0, 0, 0, 296);
    gr.addColorStop(0, '#F2F7FF');
    gr.addColorStop(1, '#D9E8FF');
    g.fillStyle = gr;
    g.fillRect(0, 0, 184, 296);
    g.strokeStyle = '#0055D4';
    g.lineCap = 'round';
    g.lineWidth = 13;
    [56, 36].forEach((r) => {
      g.beginPath();
      g.arc(92, 168, r, Math.PI * 1.25, Math.PI * 1.75);
      g.stroke();
    });
    g.fillStyle = '#0055D4';
    g.beginPath();
    g.arc(92, 166, 9, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(0,85,212,.16)';
    g.beginPath();
    g.roundRect(40, 210, 104, 22, 11);
    g.fill();
    g.fillStyle = '#0055D4';
    g.beginPath();
    g.roundRect(52, 218, 44, 6, 3);
    g.fill();
    g.fillStyle = 'rgba(15,23,42,.35)';
    g.fillRect(20, 18, 26, 6);
    g.fillRect(140, 18, 24, 6);
    t.screen = tex(c);
  }
  {
    // The coin's reeded edge, as a bump in the middle band of its profile.
    const [c, g] = canvas(512, 64);
    g.fillStyle = '#808080';
    g.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 128; i++) {
      g.fillStyle = '#ffffff';
      g.fillRect(i * 4, 24, 2, 16);
    }
    t.reed = tex(c, false);
  }
  {
    // A wisp of steam.
    const [c, g] = canvas(64, 160);
    g.filter = 'blur(5px)';
    g.strokeStyle = 'rgba(255,255,255,.95)';
    g.lineWidth = 12;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(32, 150);
    g.bezierCurveTo(12, 116, 52, 92, 32, 62);
    g.bezierCurveTo(18, 40, 40, 26, 34, 12);
    g.stroke();
    t.steam = tex(c);
  }
  yield;
  {
    // The sunglasses' lenses: smoky, darkest at the top, a plum tint at the bottom. Laid over the lenses' own
    // outline (the front's uv is its x, y), bottom to top.
    const [c, g] = canvas(4, 128);
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#05070D');
    gr.addColorStop(0.55, '#141626');
    gr.addColorStop(1, '#3B2C4F');
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 128);
    t.lens = tex(c);
    t.lens.repeat.set(1, 1 / 0.54);
    t.lens.offset.set(0, 0.25 / 0.54);
  }
  {
    // The glint that sweeps across them (an emissive map, slid along: shades()): a slanted streak and a thin
    // one after it, on black, clear of the edges (which repeat past the ends).
    const [c, g] = canvas(256, 64);
    g.fillStyle = '#000000';
    g.fillRect(0, 0, 256, 64);
    g.filter = 'blur(2px)';
    g.fillStyle = '#FFFFFF';
    for (const [x, w] of [
      [112, 24],
      [148, 7],
    ]) {
      g.beginPath();
      g.moveTo(x, 64);
      g.lineTo(x + w, 64);
      g.lineTo(x + w + 24, 0);
      g.lineTo(x + 24, 0);
      g.closePath();
      g.fill();
    }
    t.glint = tex(c);
    t.glint.repeat.set(2, 1 / 0.54);
    t.glint.offset.set(2.2, 0.25 / 0.54);
  }

  yield;
  const m: Kit['mat'] = {};
  m.skin = phys({
    color: SKIN,
    vertexColors: true,
    roughness: 0.5,
    roughnessMap: t.rough,
    bumpMap: t.grain,
    bumpScale: 0.06,
    clearcoat: 0.32,
    clearcoatRoughness: 0.38,
    sheen: 0.16,
    sheenRoughness: 0.55,
    sheenColor: new Color('#1F5FD9'),
  });
  m.sclera = phys({ color: '#FFFFFF', vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 });
  m.iris = phys({ map: t.iris, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.catch = new MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.ink = phys({ color: INK, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  m.mouth = new MeshStandardMaterial({ map: t.mouth, transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.talk = new MeshStandardMaterial({ map: t.talk, transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.blush = new MeshBasicMaterial({ map: t.blush, color: '#FF9CC2', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.blue = phys({ color: '#0A5BDA', roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06 });
  m.blueMid = phys({ color: '#3F86F2', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
  m.white = phys({ color: '#F7FAFF', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  m.pale = phys({ color: '#DCE9FF', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.12 });
  m.ceramic = phys({ color: '#FBFCFF', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 });
  m.band = phys({ map: t.band, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 });
  m.broth = phys({ color: '#D8954A', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, sheen: 0.3, sheenColor: new Color('#FFD9A0') });
  m.noodle = phys({ color: '#F1D594', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  m.egg = phys({ color: '#FFFDF4', roughness: 0.34, clearcoat: 0.4 });
  m.yolk = phys({ color: '#F59E1B', roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  m.nori = phys({ color: '#1C2A20', roughness: 0.75, sheen: 0.6, sheenColor: new Color('#3D5B44') });
  m.scallion = phys({ color: '#69B84E', roughness: 0.45, clearcoat: 0.3 });
  m.naruto = phys({ map: t.naruto, roughness: 0.4 });
  m.wood = phys({ color: '#2B1C15', roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.12 });
  m.pad = phys({ color: '#1B2440', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.18 });
  m.padKey = phys({ color: '#EEF3FB', roughness: 0.3, clearcoat: 0.6 });
  m.slot = phys({ color: '#3B4A6B', roughness: 0.5 });
  m.btnA = phys({ color: '#99BBFF', roughness: 0.22, clearcoat: 1 });
  m.btnB = phys({ color: '#CCE0FF', roughness: 0.22, clearcoat: 1 });
  m.btnC = phys({ color: '#5A98FA', roughness: 0.22, clearcoat: 1 });
  m.phone = phys({ color: '#101828', roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.screen = new MeshBasicMaterial({ map: t.screen });
  m.coin = phys({ color: '#0B5ED8', metalness: 0.35, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.05, bumpMap: t.reed, bumpScale: 1.2 });
  m.string = phys({ color: '#F4EEDF', roughness: 0.8, sheen: 0.5, sheenColor: new Color('#ffffff') });
  m.paper = phys({ color: '#F5F9FF', roughness: 0.5, clearcoat: 0.2 });
  m.starEmpty = phys({ color: '#E3EEFF', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  m.starFill = phys({ color: '#2E7BE6', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.starTop = phys({ color: '#0055D4', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05 });
  // Glossy, a little mirrored (the studio shows in them); the glint is dark till shades() lights it.
  m.lens = phys({ map: t.lens, emissive: '#FFFFFF', emissiveMap: t.glint, emissiveIntensity: 0, roughness: 0.05, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 });

  yield;
  const g: Kit['geo'] = {};
  // The body, lathed from its profile, with shade baked in where light can't easily reach: underneath, round
  // the ears' and arms' roots, in a ring round each eye (they sit a little into the face) and over the feet.
  const near = (p: Vector3, x: number, y: number, z: number, r: number) => Math.exp(-((p.distanceTo(new Vector3(x, y, z)) / r) ** 2));
  g.body = shade(lathe(BODY_PTS.map((p) => [p.x, p.y]), 128).scale(1, 1, DEPTH), (p, n) => {
    let a = 1;
    a *= 1 - 0.34 * smooth(0.62, 0.16, p.y) * clamp(0.65 - n.y, 0, 1);
    for (const s of [-1, 1]) {
      a *= 1 - 0.3 * near(p, s * 0.31, 1.79, 0.04, 0.13);
      a *= 1 - 0.24 * near(p, s * 0.71, 0.92, 0.07, 0.15);
      a *= 1 - 0.28 * near(p, s * 0.275, 0.17, 0.17, 0.14);
      if (p.z > 0) {
        const d = Math.hypot(p.x - s * 0.29, (p.y - 1.37) * 1.05);
        a *= 1 - 0.34 * Math.exp(-(((d - 0.212) / 0.05) ** 2));
      }
    }
    return a;
  });
  yield;
  // Ears, tail, arms, feet and eyes at their full detail: a coarser pass (2026-12-20) to start the hop sooner left
  // their outlines faceted, and the bunny read as less round. Their build is a few milliseconds either way.
  g.ear = shade(new SphereGeometry(1, 40, 28).scale(0.152, 0.146, 0.118), (p) => 1 - 0.32 * smooth(0, -0.13, p.y));
  // A round tail, shaded where it meets the body (its front) and underneath.
  g.tail = shade(new SphereGeometry(1, 36, 26).scale(0.185, 0.175, 0.15), (p) => (1 - 0.34 * smooth(0.02, 0.14, p.z)) * (1 - 0.22 * smooth(0.02, -0.16, p.y)));
  g.arm = shade(
    lathe([[0, -0.362], [0.045, -0.357], [0.09, -0.34], [0.122, -0.31], [0.136, -0.265], [0.138, -0.2], [0.132, -0.1], [0.125, 0], [0.118, 0.06], [0.096, 0.1], [0.056, 0.12], [0, 0.124]], 40, 48).scale(1, 1, 0.9),
    (p) => 1 - 0.28 * smooth(-0.06, 0.1, p.y),
  );
  {
    // Feet: rounded, flat underneath where they stand.
    const f = new SphereGeometry(1, 40, 28);
    const p = f.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.8) p.setY(i, -0.8);
    f.computeVertexNormals();
    f.scale(0.168, 0.15, 0.215);
    g.foot = shade(f, (q) => 1 - 0.38 * smooth(0.02, 0.13, q.y));
  }
  yield;
  g.sclera = shade(new SphereGeometry(1, 64, 48), (p) => lerp(0.78, 1, smooth(0.55, 0.92, p.z)), 0.55);
  g.iris = new SphereGeometry(1.008, 48, 14, 0, TAU, 0, 0.5).rotateX(Math.PI / 2);
  // The lids reach right round to the eyeball's rim: where the face curves away, its side stands out of the
  // skin, and shut eyes would show it white there, side on.
  g.lid = shade(new SphereGeometry(1.022, 48, 32, 0, TAU, 0, 0.5 * Math.PI).rotateX(Math.PI / 2), (p) => lerp(0.62, 0.97, smooth(0.3, 0.97, p.z / 1.022)));
  g.lash = new SphereGeometry(1.032, 48, 32, 0, TAU, 0, 0.5 * Math.PI).rotateX(Math.PI / 2);
  g.catch = new CircleGeometry(1, 24);
  g.shadow = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  {
    // Happy eyes: a curve over each closed lid, like ^ ^.
    const pts: Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const x = lerp(-0.58, 0.58, i / 20);
      const y = -0.16 + 0.34 * (1 - (x / 0.58) ** 2);
      pts.push(new Vector3(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))).normalize().multiplyScalar(1.05));
    }
    g.arc = new TubeGeometry(new CatmullRomCurve3(pts), 32, 0.072, 8, false);
  }

  yield;
  // Props.
  g.pin = lathe([[0, 0], [0.025, 0.05], [0.06, 0.12], [0.105, 0.19], [0.145, 0.25], [0.168, 0.31], [0.17, 0.35], [0.158, 0.41], [0.125, 0.46], [0.07, 0.495], [0, 0.505]], 48, 48);
  g.pinDot = new SphereGeometry(0.068, 24, 16).scale(1, 1, 0.45);
  g.phone = extrude(roundRect(0.26, 0.42, 0.065), 0.03, 0.012).translate(0, 0.22, 0);
  g.screen = new PlaneGeometry(0.228, 0.366).translate(0, 0.222, 0.0305);
  g.notch = extrude(roundRect(0.06, 0.012, 0.006), 0.004, 0.002).translate(0, 0.416, 0.03);
  g.signalDot = new SphereGeometry(0.036, 20, 14);
  [0.08, 0.15, 0.22].forEach((r, i) => {
    g[`signal${i}`] = new TorusGeometry(r, 0.021, 10, 40, Math.PI / 2).rotateZ(Math.PI / 4);
  });
  yield;
  // From the bottom up, as every lathed solid here: the other way its faces turn inwards, and the coin is drawn
  // hollow, the far side's star showing through behind the near one.
  g.coin = lathe([[0, -0.02], [0.14, -0.02], [0.152, -0.026], [0.178, -0.03], [0.19, -0.022], [0.192, 0], [0.19, 0.022], [0.178, 0.03], [0.152, 0.026], [0.14, 0.02], [0, 0.02]], 72)
    .rotateX(Math.PI / 2)
    .translate(0, 0.19, 0);
  g.coinStar = extrude(star(0.085, 0.036), 0.006, 0.004, 2);
  g.coinRing = new TorusGeometry(0.135, 0.006, 8, 48);
  yield;
  {
    const s = svgShape('M212 89 L226 103 V128 Q226 132 222 132 H202 Q198 132 198 128 V103Z', 212, 132);
    s.holes.push(new Path().absarc(0, 0.305, 0.03, 0, TAU, true));
    g.tag = extrude(s, 0.02, 0.01);
    g.tagLoop = new TorusGeometry(0.05, 0.006, 8, 28).rotateY(Math.PI / 2).translate(0, 0.35, 0);
    g.tagDot = new CylinderGeometry(0.026, 0.026, 0.012, 20).rotateX(Math.PI / 2);
    g.tagBar = extrude(roundRect(0.026, 0.19, 0.013), 0.008, 0.004, 2);
  }
  yield;
  g.cal = extrude(roundRect(0.34, 0.36, 0.07, 0, 0.18), 0.04, 0.01);
  g.calTop = extrude(svgShape('M195 103 Q195 96 202 96 H222 Q229 96 229 103 V107 H195Z', 212, 132), 0.008, 0.004, 2);
  g.calRing = new CylinderGeometry(0.016, 0.016, 0.1, 14);
  g.calDot = new CylinderGeometry(0.022, 0.022, 0.008, 16).rotateX(Math.PI / 2);
  g.calPick = new CylinderGeometry(0.046, 0.046, 0.014, 24).rotateX(Math.PI / 2);
  yield;
  g.star = extrude(star(1, 0.48), 0.3, 0.16, 4);
  yield;
  g.sparkle = extrude(svgShape('M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8Z', 0, 0), 0.02, 0.012, 3);
  yield;
  g.heart = extrude(svgShape('M0 3.2 C-3.4 .4 -6.4 -1.2 -6.4 -4.2 C-6.4 -6.6 -3.6 -7.8 0 -4.6 C3.6 -7.8 6.4 -6.6 6.4 -4.2 C6.4 -1.2 3.4 .4 0 3.2Z', 0, -1.4, 0.0125), 0.035, 0.022, 4);
  yield;
  g.xBar = extrude(roundRect(0.2, 0.052, 0.026), 0.04, 0.014);
  g.o = new TorusGeometry(0.085, 0.026, 16, 44);
  // The bowl: one lathed loop, out over the foot, up the side, over the rim and back down inside.
  const BOWL: [number, number][] = [
    [0, -0.375], [0.15, -0.375], [0.16, -0.352], [0.22, -0.33], [0.31, -0.27], [0.38, -0.19], [0.425, -0.1], [0.448, -0.02],
    [0.452, 0.004], [0.445, 0.016], [0.433, 0.006], [0.42, -0.04], [0.4, -0.12], [0.35, -0.21], [0.27, -0.28], [0.16, -0.32], [0, -0.335],
  ];
  g.bowl = lathe(BOWL, 72);
  {
    const outer = BOWL.slice(3, 9);
    const rAt = (y: number) => {
      for (let i = 1; i < outer.length; i++) if (y <= outer[i][1]) return lerp(outer[i - 1][0], outer[i][0], (y - outer[i - 1][1]) / (outer[i][1] - outer[i - 1][1]));
      return outer[outer.length - 1][0];
    };
    const band: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const y = lerp(-0.26, -0.13, i / 8);
      band.push([rAt(y) + 0.003, y]);
    }
    g.band = lathe(band, 72);
  }
  g.broth = new CircleGeometry(0.405, 48).rotateX(-Math.PI / 2);
  yield;
  g.noodles = (() => {
    const parts: BufferGeometry[] = [];
    for (let k = 0; k < 6; k++) {
      const pts: Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        pts.push(new Vector3(-0.3 + u * 0.4 + k * 0.01, -0.044 + 0.008 * Math.sin(u * 9 + k), -0.2 + k * 0.055 + 0.03 * Math.sin(u * 14 + k * 1.7)));
      }
      parts.push(new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.013, 8, false));
    }
    return merge(parts);
  })();
  g.eggWhite = new SphereGeometry(0.085, 28, 14, 0, TAU, Math.PI / 2, Math.PI / 2);
  g.eggCut = new CircleGeometry(0.085, 28).rotateX(-Math.PI / 2);
  g.yolk = new SphereGeometry(0.046, 24, 12).scale(1, 0.45, 1);
  g.naruto = new CylinderGeometry(0.066, 0.066, 0.018, 36);
  g.nori = new BoxGeometry(0.2, 0.24, 0.006);
  g.scallion = new TorusGeometry(0.016, 0.0065, 6, 14).rotateX(Math.PI / 2);
  g.chopstick = new CylinderGeometry(0.0075, 0.0125, 0.64, 12).translate(0, 0.32, 0);
  yield;
  // The game pad: the flat drawing's outline, made solid.
  g.pad = extrude(
    svgShape('M93 177 H147 C162 177 170 190 170 203 C170 214 162 219 155 214 L146 206 H94 L85 214 C78 219 70 214 70 203 C70 190 78 177 93 177Z', 120, 196),
    0.07,
    0.03,
    4,
  );
  yield;
  g.dpadBar = extrude(roundRect(0.13, 0.042, 0.018), 0.016, 0.008, 2);
  g.padBtn = new CylinderGeometry(0.04, 0.042, 0.03, 24).rotateX(Math.PI / 2);
  g.padSlot = extrude(roundRect(0.14, 0.04, 0.02), 0.01, 0.004, 2);
  // The sunglasses: the lenses, a rim round each (over their edges), a bridge across the top between them, and
  // arms back to the ears; all bent round the face but the arms.
  for (const s of [-1, 1] as const) {
    const k = s < 0 ? 'L' : 'R';
    yield;
    g[`lens${k}`] = bend(extrude(lensShape(s, 0), 0.014, 0.007, 2), SHADES.R);
    yield;
    g[`rim${k}`] = bend(extrude(lensShape(s, 0.036, -0.006), 0.032, 0.012, 2), SHADES.R);
  }
  yield;
  g.bridge = bend(extrude(roundRect(0.17, 0.05, 0.025, 0, 0.13), 0.03, 0.01, 2), SHADES.R);
  g.temple = new BoxGeometry(0.03, 0.042, 0.34);
  // A finger, for the peace sign: a stubby round one, standing up from its root.
  g.finger = shade(
    lathe([[0, 0], [0.032, 0.006], [0.045, 0.036], [0.047, 0.11], [0.041, 0.158], [0.025, 0.183], [0, 0.19]], 20, 24),
    (p) => 1 - 0.3 * smooth(0.06, 0, p.y),
  );

  return { geo: g, mat: m, tex: t };
}

/** Joins geometries that share a material into one. */
function merge(parts: BufferGeometry[]) {
  const nonIndexed = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  let count = 0;
  nonIndexed.forEach((p) => (count += p.attributes.position.count));
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  let o = 0;
  nonIndexed.forEach((p) => {
    pos.set(p.attributes.position.array as Float32Array, o * 3);
    nor.set(p.attributes.normal.array as Float32Array, o * 3);
    o += p.attributes.position.count;
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  return g;
}

/* ── Props a mascot holds that are also drawn on their own, as a card's icon (Icon) ──────────────── */

/** Adds a mesh of `geo` in `mat` to `parent` (casting a shadow unless `cast` is false). */
type Put = (geo: BufferGeometry, mat: Material, parent: Object3D, cast?: boolean) => Mesh;

/** The Grabbit coin on its edge: blue, a white star in a ring on each face. Returns the group that flips it
    (about its upright, through its middle). */
function coinModel(put: Put, { geo: g, mat: m }: Kit) {
  const flip = new Group();
  flip.position.y = 0.19;
  const coin = put(g.coin, m.coin, flip);
  coin.position.y = -0.19;
  for (const s of [1, -1]) {
    const st = put(g.coinStar, m.white, flip, false);
    st.position.z = s * 0.026;
    st.rotation.y = s > 0 ? 0 : Math.PI;
    const ring = put(g.coinRing, m.pale, flip, false);
    ring.position.z = s * 0.024;
  }
  return flip;
}

/** A price tag on its loop of string, with a % on it. Returns the group that sways it. */
function tagModel(put: Put, { geo: g, mat: m }: Kit) {
  const sway = new Group();
  put(g.tag, m.blue, sway);
  put(g.tagLoop, m.string, sway, false);
  const bar = put(g.tagBar, m.white, sway, false);
  bar.position.set(0, sy(118) - sy(132), 0.022);
  bar.rotation.z = -40 * DEG;
  for (const [x, y] of [
    [207, 112.5],
    [217, 123.5],
  ]) {
    const d = put(g.tagDot, m.white, sway, false);
    d.position.set(sx(x) - sx(212), sy(y) - sy(132), 0.022);
  }
  return sway;
}

/** A map pin with a white dot. Returns the group that bobs it. */
function pinModel(put: Put, { geo: g, mat: m }: Kit) {
  const bob = new Group();
  put(g.pin, m.blue, bob);
  const dot = put(g.pinDot, m.white, bob, false);
  dot.position.set(0, 0.335, 0.148);
  return bob;
}

/** A game pad, into `pad`: its body, the d-pad, the slot and three buttons, which it returns (to be pressed). */
function padModel(put: Put, { geo: g, mat: m }: Kit, pad: Group) {
  put(g.pad, m.pad, pad);
  const face = 0.036 + 0.03;
  for (const r of [0, Math.PI / 2]) {
    const b = put(g.dpadBar, m.padKey, pad);
    b.position.set(sx(91), sy(192) - sy(196), face);
    b.rotation.z = r;
  }
  const slot = put(g.padSlot, m.slot, pad);
  slot.position.set(0, sy(187) - sy(196), face - 0.008);
  return (
    [
      [148, 187, m.btnA],
      [156, 195, m.btnB],
      [140, 195, m.btnC],
    ] as const
  ).map(([x, y, mat]) => {
    const b = put(g.padBtn, mat, pad);
    b.position.set(sx(x), sy(y) - sy(196), face);
    return b;
  });
}

/* ── One mascot ──────────────────────────────────────────────────────────────────────────────────── */

type PropName = 'sparkles' | 'bowl' | 'pad' | 'xo' | 'phone' | 'signal' | 'stars' | 'pin' | 'coin' | 'tag' | 'cal';

interface PoseSpec {
  /** Arm angles about the shoulders, in the flat drawing's degrees (clockwise on screen). */
  l: number;
  r: number;
  /** How far forward each arm reaches, in degrees. */
  fl?: number;
  fr?: number;
  /** Holding something in front of the belly in both paws: where the right shoulder slides to, round the
      body, and how far the arm stretches. The stubby arms can't reach a bowl from the sides (the paws would
      end up inside the belly), so the shoulders come forward and the arms are aimed at a grip: see `hold`. */
  grip?: { shoulder: [number, number, number]; reach: number };
  /** Where the eyes look, in the flat drawing's pixels (right, down). */
  look?: [number, number];
  open?: boolean;
  happy?: boolean;
  brows?: boolean;
  blush?: boolean;
  props: PropName[];
  /** A prop held up in the right hand. */
  held?: PropName;
}
/** Both arms aimed from a shoulder (right side; the left mirrors it) at a paw position on the prop. The arm
    hangs along -y and turns about z, then x (Euler XYZ), so it points along (sin z, -cos z cos x, -cos z sin x);
    its paw sits 0.3 down it. */
function hold(shoulder: [number, number, number], paw: [number, number, number]) {
  const d = new Vector3(...paw).sub(new Vector3(...shoulder));
  const reach = d.length() / 0.3;
  d.normalize();
  const z = Math.asin(d.x) / DEG, x = Math.atan2(-d.z, -d.y) / DEG;
  return { l: z, r: -z, fl: x, fr: x, grip: { shoulder, reach } };
}
const POSES: Record<MascotPose, PoseSpec> = {
  hello: { l: 14, r: -150, fr: -8, props: ['sparkles'] },
  // Paws round the back of the bowl's sides, just under the rim; on the pad's grips.
  menu: { ...hold([0.56, 0.78, 0.44], [0.45, 0.58, 0.77]), look: [0, 3.6], open: true, props: ['bowl'] },
  games: { ...hold([0.56, 0.78, 0.44], [0.47, 0.6, 0.73]), look: [0, 1.6], brows: true, props: ['pad', 'xo'] },
  wifi: { l: 22, r: -128, fr: -14, look: [1.4, -3], props: ['phone', 'signal'], held: 'phone' },
  feedback: { l: 140, r: -140, open: true, happy: true, blush: true, props: ['stars'] },
  directions: { l: 14, r: -128, fr: -14, look: [3.4, -2.6], props: ['pin'], held: 'pin' },
  rewards: { l: 14, r: -128, fr: -14, look: [3.4, -2.6], blush: true, props: ['coin'], held: 'coin' },
  offers: { l: 14, r: -128, fr: -14, look: [3.4, -2.6], props: ['tag'], held: 'tag' },
  book: { l: 14, r: -128, fr: -14, look: [3.4, -2.6], props: ['cal'], held: 'cal' },
};
const PROPS: PropName[] = ['sparkles', 'bowl', 'pad', 'xo', 'phone', 'signal', 'stars', 'pin', 'coin', 'tag', 'cal'];

interface Eye {
  root: Group;
  look: Group;
  lid: Mesh;
  lash: Mesh;
  arc: Mesh;
  lidPlane: Plane;
  lashPlanes: [Plane, Plane];
  /** Clipping planes of what lies under the lid (iris, catchlights): kept below its edge. */
  under: Plane[][];
  side: 1 | -1;
}
interface Prop {
  g: Group;
  s: Spring;
  on: boolean;
  at: number;
  anim?: (since: number, now: number) => void;
}

/** Eyes: where they sit on the face, how big, how far they stand out of it. */
const EYE = { x: 0.29, y: 1.37, ax: 0.2455, ay: 0.2335, az: 0.11, cut: 0.55 };
const DIST = 6.8;
const ELEV = 7 * DEG;
/** The canvas reaches this far past its box on every side, so props held out past the edge still show. */
export const BLEED = 0.14;

/** What the frame loop draws: the mascots and the props drawn on their own (Icon). */
export interface Drawable {
  /** One frame; whether it wants another. */
  step(now: number): boolean;
  /** WebGL went away. */
  lost(): void;
}
export const live = new Set<Drawable>();
let raf = 0;
export const kick = () => {
  if (!raf && live.size) raf = requestAnimationFrame(frame);
};
function frame(now: number) {
  raf = 0;
  let again = false;
  for (const m of live) if (m.step(now)) again = true;
  if (again) kick();
}

/* ── Shaders, compiled ahead ─────────────────────────────────────────────────────────────────────── */
/* three.js compiles a material's shaders when a frame first shows it, and that frame waits for the GPU:
   with a mascot's thirty-odd materials, a stall of a second or more (on the welcome's jump, or in the middle
   of the handover to the cards). So the first mascot put on the page compiles every shader it or a card's
   icon can show before it draws: all at once, on the browser's own threads where it can do that
   (KHR_parallel_shader_compile), the page carrying on meanwhile. Every mascot after it is drawn with the same
   materials and lights, so its shaders are in already and it draws at once; the icons likewise. */
let mascotsWarm = false;
let iconsWarm = false;
/** The props whose shaders are in, in a cafe's colours: another like them is drawn at once. */
export const tintsWarm = new Set<string>();
let tintsWarming: Promise<void> | null = null;
let warming: Promise<void> | null = null;
let iconsWarming: Promise<void> | null = null;

/** Resolves once every shader the renderer has been given is compiled (at once where it can't tell). The
    typings leave out isReady(), which three.js has had since r158 (what compileAsync() waits on). */
export function shadersReady(r: WebGLRenderer) {
  const programs = () => (r.info.programs ?? []) as unknown as { isReady?: () => boolean }[];
  return new Promise<void>((done) => {
    const check = () => (programs().every((p) => p.isReady?.() !== false) ? done() : void window.setTimeout(check, 16));
    check();
  });
}

/**
 * Compiles, ahead, the shaders of `scene`'s materials cut by planes of their own (the eyelids, and the iris
 * and catchlights under them). compile() alone builds them uncut: it takes the count of planes from whatever
 * was drawn last. So each count is put in place first, as planes over everything drawing nothing, and the
 * count is put back to none after.
 */
function compileCut(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const byCount = new Map<number, Scene>();
  scene.traverse((o) => {
    const mat = (o as Mesh).material;
    const n = mat && !Array.isArray(mat) ? (mat.clippingPlanes?.length ?? 0) : 0;
    if (!n || !(o as Mesh).isMesh) return;
    let s = byCount.get(n);
    if (!s) byCount.set(n, (s = new Scene()));
    s.add(new Mesh((o as Mesh).geometry, mat));
  });
  if (!byCount.size) return;
  const empty = new Scene();
  const cuts = (n: number) => {
    renderer.clippingPlanes = Array.from({ length: n }, () => new Plane());
    renderer.setViewport(0, 0, 1, 1);
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    renderer.render(empty, camera);
  };
  try {
    byCount.forEach((meshes, n) => {
      cuts(n);
      // Lit and surrounded as `scene` is, so the shaders are the ones its frames will ask for.
      renderer.compile(meshes, camera, scene);
    });
  } finally {
    cuts(0);
  }
}

/**
 * Draws `scene` once with everything in it shown (every prop, face, heart and sparkle, whatever its size),
 * where no one sees it (the shared renderer's canvas isn't on the page). That's each shader's first use,
 * with the textures and shapes sent to the GPU, and it compiles the one compiling ahead can't: the shadow's.
 */
export function drawAll(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const shown: Object3D[] = [];
  const culled: Object3D[] = [];
  scene.traverse((o) => {
    if (!o.visible) shown.push(o);
    if (o.frustumCulled) culled.push(o);
    o.visible = true;
    o.frustumCulled = false;
  });
  renderer.setViewport(0, 0, 64, 64);
  renderer.setScissor(0, 0, 64, 64);
  renderer.setScissorTest(true);
  renderer.render(scene, camera);
  shown.forEach((o) => (o.visible = false));
  culled.forEach((o) => (o.frustumCulled = true));
}

/**
 * Settles once none of the page's view transitions is playing (html[data-rm-vt], set by runTransition in
 * ramyunKit), and the browser has had a moment to itself after it. Starting three.js, or drawing everything
 * once (drawAll), holds the page for a moment: in the middle of one, it would freeze it.
 */
export function pageStill(): Promise<void> {
  const html = document.documentElement;
  const idle = (done: () => void) =>
    typeof window.requestIdleCallback === 'function' ? void window.requestIdleCallback(done, { timeout: 1000 }) : done();
  if (!html.hasAttribute('data-rm-vt')) return Promise.resolve();
  return new Promise((done) => {
    const mo = new MutationObserver(() => {
      if (html.hasAttribute('data-rm-vt')) return;
      mo.disconnect();
      idle(done);
    });
    mo.observe(html, { attributes: true, attributeFilter: ['data-rm-vt'] });
  });
}

/**
 * Compiles and warms up the card icons separately so they never block the welcome screen's 3D bunny hop.
 */
function warmIcons() {
  iconsWarming ??= (async () => {
    await pageStill();
    const e = engine();
    if (!e) return;
    const { renderer } = e;
    const icons = iconScene();
    renderer.compile(icons.scene, icons.camera);
    await shadersReady(renderer);
    await pageStill();
    if (!E) return;
    drawAll(renderer, icons.scene, icons.camera);
    icons.scene.clear();
    iconsWarm = true;
  })().catch(() => undefined);
  return iconsWarming;
}

/**
 * Gets ready what props in a cafe's colours share, the page carrying on meanwhile: their shapes, made a little at a time,
 * and the studio they reflect (iconEnv), whose own shaders are compiled before it's baked.
 */
export function warmTints() {
  tintsWarming ??= (async () => {
    await pageStill();
    await inSlices(kitStep);
    const e = engine();
    if (!e || e.warm) return;
    const pm = new PMREMGenerator(e.renderer);
    // three.js has no way to ask for these shaders ahead, so it's done with its own parts (0.185). Should they ever change,
    // the shaders are compiled as they're used, and the page waits for them.
    const inside = pm as unknown as Partial<{
      _setSize(size: number): void;
      _allocateTargets(): ReturnType<PMREMGenerator['fromScene']>;
      _ggxMaterial: Material;
      _blurMaterial: Material;
    }>;
    if (inside._setSize && inside._allocateTargets) {
      inside._setSize(256);
      const target = inside._allocateTargets();
      // For drawing a shape with points into a texture, as they will be: both are part of which shader they are.
      const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
      const camera = new PerspectiveCamera();
      e.renderer.setRenderTarget(target);
      for (const m of [inside._ggxMaterial, inside._blurMaterial]) if (m) e.renderer.compile(new Mesh(shape, m), camera);
      e.renderer.setRenderTarget(null);
      shape.dispose();
      target.dispose();
      await shadersReady(e.renderer);
      await pageStill();
    }
    if (engine()) e.warm = iconEnv(e.renderer, pm);
  })().catch(() => undefined);
  return tintsWarming;
}

/** Compiles what's in `scene` and waits for it, the page carrying on: drawn after that, it holds nothing up. */
export async function compiled(scene: Scene, camera: PerspectiveCamera) {
  await pageStill();
  const r = engine()?.renderer;
  if (!r) return;
  r.compile(scene, camera);
  await shadersReady(r);
  await pageStill();
}

/**
 * Compiles only the first mascot's shaders (as its camera sees it), then draws it whole once (drawAll) so
 * the welcome 3D bunny hop starts as early as possible. Card icons warm up lazily in the background right after.
 */
function warmUp(first: Mascot) {
  warming ??= (async () => {
    const e = engine();
    if (!e) return;
    const { renderer } = e;
    renderer.compile(first.scene, first.camera);
    compileCut(renderer, first.scene, first.camera);
    await shadersReady(renderer);
    // Should the welcome have gone on without it (its wait ran out), not in the middle of its transition.
    await pageStill();
    if (!E) return;
    // That one may have gone meanwhile (the welcome's, in its transition): another drawn in its place.
    const m = first.gone ? [...live].find((d): d is Mascot => d instanceof Mascot && !d.gone) : first;
    if (m) drawAll(renderer, m.scene, m.camera);
    mascotsWarm = true;
    // Defer card icon warm-up until after the 3D bunny is already ready to hop.
    const schedule = typeof window.requestIdleCallback === 'function'
      ? (fn: () => void) => window.requestIdleCallback(fn, { timeout: 600 })
      : (fn: () => void) => window.setTimeout(fn, 120);
    schedule(() => void warmIcons());
  })().catch(() => undefined);
  return warming;
}

/* Where the pointer is: a mouse as it moves, a finger where it last touched (for a moment). */
export let pointer: { x: number; y: number; until: number } | null = null;
let listening = false;
/** A finger dragging a mascot, say: where it is now, for a moment. */
export const pointAt = (x: number, y: number) => (pointer = { x, y, until: performance.now() + 1500 });
export function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') pointer = { x: e.clientX, y: e.clientY, until: Infinity };
    },
    { passive: true },
  );
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'mouse') pointer = { x: e.clientX, y: e.clientY, until: performance.now() + 1500 };
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => (pointer = null));
}

export interface MascotView {
  /** Settles once its shaders are compiled (see warmUp) and it draws: at once for every mascot after the first. */
  ready: Promise<void>;
  setPose(pose: MascotPose, still: boolean): void;
  hop(size?: 'big' | 'small'): void;
  talk(ms: number): void;
  hearts(): void;
  look(target: Element | null | undefined, ms?: number): void;
  land(): void;
  /** Jumps for joy, turning right round in the air (joyFrame), the welcome's bunny popping up first (popFrame),
      in about 0.9s; settles once it has landed, by its own frames (at once with motion reduced). */
  joy(): Promise<void>;
  /** Reaches behind its back for its sunglasses and puts them on, then throws a peace sign; wearing them, the
      peace sign alone (a glint off the lenses first). `play` false: just wearing them, at once (so with motion
      reduced). It keeps them on. */
  shades(play?: boolean): void;
  dispose(): void;
}
export interface MountOptions {
  pose: MascotPose;
  still: boolean;
  /** When the mascot was put on the page (performance.now()), so the greeting stays in time with the page. */
  bornAt: number;
  /** The welcome's bunny, on a first visit: off stage till joy(), which pops it up to jump for joy. */
  intro: boolean;
  /** WebGL went away: show the flat drawing again. */
  onLost: () => void;
  /** It was picked up ('start'), put down ('end'), or flicked into a spin ('spin'). */
  onGrab?: (what: 'start' | 'end' | 'spin') => void;
  /** Wearing its sunglasses from its first frame (shades() put them on earlier, on this page). */
  shades?: boolean;
  /** The sunglasses' frame, #RRGGBB: the cafe's accent. Near-black without one. */
  tint?: string;
}

/** How far a pointer moves before a press is a grab rather than a tap, in px. */
export const SLOP = 6;
/** A flick this fast (px per ms) as it's let go spins it round once. */
export const FLICK = 0.55;

/* The welcome (joy()): the bunny pops up out of the floor, beaming, then jumps for joy: down into a crouch, up
   and right round in the air, and a squashy landing, all of it very quick. */
/** Popping up, in ms. Only the welcome's bunny (an intro view) does: it waits off stage for joy(). */
const POP_MS = 380;
/** From the crouch to the landing settled, in ms. */
const JOY_MS = 580;
/** Off the ground and back on it, as parts of the whole. */
const JOY_UP = 0.17;
const JOY_DOWN = 0.77;
/** How high it goes, in world units (it stands about 2 high, ears and all). */
const JOY_HIGH = 0.46;

/** Popping up out of the floor, `u` of the way (0 to 1): from nothing to its full size and a tenth over (at
    0.58) and back (an ease-out-back), stretched tall while it shoots up, its ears trailing and flopping. */
function popFrame(u: number) {
  const c1 = 1.70158, c3 = c1 + 1, x = u - 1;
  const s = 1 + c3 * x ** 3 + c1 * x ** 2;
  const v = 3 * c3 * x ** 2 + 2 * c1 * x;
  const st = clamp(1 + 0.045 * v, 0.95, 1.22);
  return { kx: s / Math.sqrt(st), ky: s * st, ear: kf([[0, 30], [0.4, -18], [0.65, 9], [0.85, -3], [1, 0]], u) };
}

/** The jump, `u` of the way through (0 to 1). */
function joyFrame(u: number) {
  // In the air it flies true: quickest leaving the ground and coming back to it, hanging at the top.
  const s = (u - JOY_UP) / (JOY_DOWN - JOY_UP);
  const y =
    s > 0 && s < 1
      ? JOY_HIGH * 4 * s * (1 - s)
      : u <= JOY_UP
        ? kf([[0, 0], [0.13, -0.03], [JOY_UP, 0]], u)
        : kf([[JOY_DOWN, 0], [0.81, -0.03], [0.9, 0.01], [1, 0]], u);
  const kx = kf([[0, 1], [0.13, 1.12], [0.19, 0.91], [0.47, 1], [0.72, 0.965], [0.81, 1.13], [0.9, 0.975], [1, 1]], u);
  const up = Math.max(0, y) / JOY_HIGH;
  return {
    y,
    kx,
    ky: kf([[0, 1], [0.13, 0.85], [0.19, 1.13], [0.47, 1], [0.72, 1.05], [0.81, 0.85], [0.9, 1.035], [1, 1]], u),
    // Round once, quickest at the top, done just after it lands, with a little twist past and back.
    turn: Math.PI * (1 - Math.cos(Math.PI * clamp((u - 0.15) / 0.67, 0, 1))) + 0.16 * kf([[0.7, 0], [0.86, 1], [1, 0]], u),
    shadow: (1 - 0.45 * up) * (0.4 + 0.6 * kx),
    shade: 1 - 0.55 * up,
    // The left ear's tilt (the right one's mirrors it): in on the crouch, flung out going round, flopping in
    // as it lands.
    ear: kf([[0, 0], [0.13, 7], [0.24, -12], [0.47, -24], [0.7, -16], [0.82, 14], [0.92, -5], [1, 0]], u),
  };
}

/* The sunglasses (shades()): it reaches behind its back, brings them round and up in front of its face, and
   they go on with a click; a glint sweeps the lenses and it nods; then a peace sign by its face (the pose Gen Z
   and Gen Alpha throw in photos), leaning into it with a grin. Wearing them already, it's the glint and the
   peace sign alone. Times in ms. */
const SH = {
  /** The pair comes out from behind its back (which hides it till then)… */
  out: 380,
  /** …is on the face… */
  on: 960,
  /** …and the peace sign starts; and it's all over. */
  peace: 1380,
  done: 2440,
};
/** The glint and the peace sign alone: when the peace sign starts, and when it's over. */
const SH_POSE = { peace: 200, done: 1260 };
/** Where the right paw goes, in the body's own space (the arms' parent): behind its back, out at its side, up in
    front of its cheek, up with the pair as it goes on, down by its side, up by its face for the peace sign. */
const PAW = {
  back: new Vector3(0.62, 0.74, -0.2),
  side: new Vector3(0.95, 0.97, 0.18),
  cheek: new Vector3(0.54, 1.14, 0.62),
  push: new Vector3(0.53, 1.24, 0.6),
  rest: new Vector3(0.79, 0.665, 0.17),
  peace: new Vector3(0.86, 1.2, 0.3),
};
/** Where the right shoulder slides to, round the body, to reach up in front (as for holding a bowl). */
const SH_SHOULDER = new Vector3(0.6, 0.98, 0.34);

/** The right arm aimed from `shoulder` at `paw` (the body's own space): its turn, Euler XYZ as `hold` works it
    out, but up over the shoulder rather than round in front when the paw is raised; and how far it stretches. */
function aimAt(shoulder: Vector3, paw: Vector3) {
  const d = paw.clone().sub(shoulder);
  const reach = d.length() / 0.3;
  d.normalize();
  let z = Math.asin(clamp(d.x, -1, 1));
  let x = Math.atan2(-d.z, -d.y);
  if (Math.abs(x) > Math.PI / 2) {
    x -= Math.sign(x) * Math.PI;
    z = Math.PI - z;
  }
  return { x, z, reach };
}

/** The sunglasses' run, `ms` in: `put` puts them on first, else it's the glint and the peace sign alone. How much
    the right arm is the run's (0: the pose's own), where its paw is aimed and how far its shoulder slides; the
    pair in the paw (0) or on the face (1), its size and turn in the paw; and the rest of the body and face. */
function shadesFrame(ms: number, put: boolean) {
  const p0 = put ? SH.peace : SH_POSE.peace;
  // The peace sign: up by its face, a little shake, down again.
  const up = kf([[p0, 0], [p0 + 170, 1], [p0 + 760, 1], [p0 + 1040, 0]], ms);
  const f = {
    arm: up,
    paw: PAW.peace.clone(),
    slide: 0.45,
    on: 1,
    size: 1,
    yaw: 0,
    roll: 0,
    turn: 0,
    lookX: 0,
    lookY: 0,
    nod: 0,
    squash: 0,
    lid: 1,
    /** How far the glint has swept the lenses (0 to 1; -1: it isn't). */
    glint: put ? (ms >= 1020 && ms < 1400 ? (ms - 1020) / 380 : -1) : ms < 380 ? ms / 380 : -1,
    spark: put ? kf([[1250, 0], [1350, 1.15], [1450, 0.9], [1560, 0]], ms) : kf([[220, 0], [320, 1.15], [420, 0.9], [540, 0]], ms),
    /** The fingers out. */
    peace: kf([[p0 + 110, 0], [p0 + 250, 1.18], [p0 + 330, 1], [p0 + 800, 1], [p0 + 960, 0]], ms),
    // Its head tips away from the V (the selfie's head tilt), which keeps the fingers in the host's frame too.
    tilt: 0.09 * up,
    grin: kf([[p0 + 80, 0], [p0 + 180, 1], [p0 + 820, 1], [p0 + 920, 0]], ms) > 0.5,
  };
  if (put) {
    // The arm is the run's from the start, along the paw's way to the peace sign.
    f.arm = kf([[0, 0], [300, 1], [p0 + 760, 1], [p0 + 1040, 0]], ms);
    const way: [number, Vector3][] = [
      [300, PAW.back], [470, PAW.back], [640, PAW.side], [840, PAW.cheek], [980, PAW.push], [1160, PAW.rest], [p0, PAW.rest], [p0 + 170, PAW.peace],
    ];
    for (const k of ['x', 'y', 'z'] as const) f.paw[k] = kf(way.map(([t, v]) => [t, v[k]] as const), ms);
    // Rummaging behind its back.
    if (ms > 300 && ms < 470) f.paw.y += 0.025 * Math.sin((ms - 300) / 26);
    f.slide = kf([[640, 0], [840, 1], [1000, 1], [1160, 0.2], [p0, 0.2], [p0 + 170, 0.45]], ms);
    f.on = kf([[860, 0], [960, 1]], ms);
    f.size = kf([[SH.out, 0.45], [840, 0.9], [960, 1]], ms);
    // Edge on in the paw, turning to face out as it comes up.
    f.yaw = kf([[SH.out, 1.35], [700, 0.55], [860, 0.12], [960, 0]], ms);
    f.roll = kf([[SH.out, -0.5], [760, 0.1], [960, 0]], ms);
    // Its right side round towards you as it reaches back; its eyes after its paw, then on the pair.
    f.turn = kf([[0, 0], [280, -0.3], [470, -0.3], [760, 0.05], [980, 0]], ms);
    f.lookX = kf([[0, 0], [200, 0.34], [470, 0.34], [640, 0.2], [840, 0.08], [960, 0]], ms);
    f.lookY = kf([[0, 0], [200, 0.12], [470, 0.12], [700, 0.24], [900, 0.1], [960, 0]], ms);
    f.squash = kf([[930, 0], [985, 1], [1070, -0.45], [1160, 0]], ms);
    f.nod = 0.06 * kf([[1000, 0], [1110, 1], [1240, -0.35], [1360, 0]], ms);
    // Its eyes shut under the lenses as they go on.
    f.lid = smooth(930, 990, ms);
  }
  // Peace, peace.
  if (ms > p0 + 380 && ms < p0 + 760) f.paw.y += 0.022 * Math.sin((ms - p0 - 380) / 55);
  return f;
}

/** The mascot in each box (.rm-m3). */
export const views = new WeakMap<Element, MascotView>();

class Mascot implements MascotView {
  scene = new Scene();
  camera = new PerspectiveCamera(26, 1, 1, 20);
  ctx: CanvasRenderingContext2D;
  pw = 0;
  ph = 0;
  visible = true;
  reduced: boolean;
  /** Its shaders still compiling (warmUp): nothing's drawn till they're in. */
  cold = false;
  gone = false;
  ready: Promise<void>;
  dirty = true;
  last = 0;
  ro: ResizeObserver;
  io: IntersectionObserver;

  /** Picked up and pulled about: the lean, the turn and the stretch, about the floor under it. */
  grabG = new Group();
  turn = new Group();
  hopG = new Group();
  breathe = new Group();
  ears: Group[] = [];
  eyes: Eye[] = [];
  arms: { pivot: Group; arm: Mesh; hand: Object3D }[] = [];
  grip = POSES.menu.grip!;
  smile = new Group();
  open: Mesh;
  talkM: Mesh;
  brows: Group[] = [];
  blush: Mesh[] = [];
  blushMat: MeshBasicMaterial;
  shadow: Mesh;
  shadowMat: MeshBasicMaterial;
  props = new Map<PropName, Prop>();
  heartsG: { g: Group; mat: MeshPhysicalMaterial }[] = [];
  /** Its sunglasses (shades()): on the face where they're worn, or in the right paw. */
  shadesG = new Group();
  lensMat: MeshPhysicalMaterial;
  frameMat: MeshPhysicalMaterial;
  sparkMat: MeshPhysicalMaterial;
  /** The glint's sparkle, off the right lens's top corner. */
  spark: Mesh;
  /** The peace sign's two fingers, out of the right paw. */
  vSign = new Group();
  /** Wearing them: from the start (MountOptions.shades), or since shades() put them on. */
  shadesOn: boolean;
  /** When shades() last started a run (performance.now()), and whether it puts them on (else: the pose alone). */
  shadesAt = -1e9;
  shadesPut = false;

  pose: MascotPose;
  still: boolean;
  poseAt: number;
  sp = {
    lz: new Spring(0), lx: new Spring(0), rz: new Spring(0), rx: new Spring(0), wave: new Spring(0), hug: new Spring(0),
    smile: new Spring(1), open: new Spring(0), talk: new Spring(0), happy: new Spring(0), brows: new Spring(0), blush: new Spring(0),
    gx: new Spring(0), gy: new Spring(0), turn: new Spring(0),
    px: new Spring(0), py: new Spring(0), spin: new Spring(0), held: new Spring(0),
  };
  /** The pointer holding it (id -1: none), where it went down and where it is, and how fast it was moving. */
  grab = { id: -1, x0: 0, y0: 0, x: 0, y: 0, moved: false, vx: 0, lx: 0, lt: 0 };
  /** Whole turns a flick has sent it round, in radians: it spins to this, then counts it off. */
  spinTo = 0;
  /** Giggling (eyes shut in a smile) after a spin, till then. */
  giggleUntil = 0;
  /** The click that comes at the end of a grab isn't a tap: ignored till then. */
  noClickUntil = 0;
  nextBlink = 0;
  blinkAt = -1e9;
  hopAt = -1e9;
  hopBig = true;
  landAt = -1e9;
  /** The jump for joy's own clock, in ms: it runs with the frames, a slow frame counting for no more than
      step's 50ms, so a stall (shaders compiling) holds the jump up rather than skipping some of it. */
  joyClock = 0;
  /** When it last jumped for joy (joy()), on joyClock. */
  joyAt = -1e9;
  /** When the welcome's bunny popped up (joy()), on joyClock; -1 till then, off stage. */
  popAt = -1;
  /** Hears that the jump for joy has landed. */
  joyDone: (() => void) | null = null;
  heartsAt = -1e9;
  talkUntil = 0;
  lookUntil = 0;
  lookAt: { x: number; y: number } | null = null;

  constructor(
    public cv: HTMLCanvasElement,
    public box: HTMLElement,
    public o: MountOptions,
  ) {
    this.ctx = cv.getContext('2d') as CanvasRenderingContext2D;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pose = o.pose;
    this.still = o.still;
    this.poseAt = o.bornAt;
    this.nextBlink = performance.now() + 1800 + Math.random() * 2000;
    const k = kit();
    this.blushMat = (k.mat.blush as MeshBasicMaterial).clone();
    this.shadowMat = new MeshBasicMaterial({ map: k.tex.shadow, color: '#0F2A66', transparent: true, opacity: 0.3, depthWrite: false });
    this.shadow = new Mesh(k.geo.shadow, this.shadowMat);
    this.open = new Mesh();
    this.talkM = new Mesh();
    this.shadesOn = !!o.shades;
    // Lenses with a glint of their own to slide along; the frame in the cafe's accent, a little under it as the
    // studio's light lifts it (as tintIcon does).
    this.lensMat = (k.mat.lens as MeshPhysicalMaterial).clone();
    this.lensMat.emissiveMap = k.tex.glint.clone();
    this.frameMat = phys({ color: '#15171F', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.08 });
    if (o.tint && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(o.tint)) {
      const { h, s, l } = new Color(o.tint).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
      this.frameMat.color.setHSL(h, s, l * 0.86, SRGBColorSpace);
    }
    this.sparkMat = phys({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.6, roughness: 0.2, clearcoat: 1, transparent: true });
    this.spark = new Mesh();
    this.build();
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(box);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) {
        this.dirty = true;
        kick();
      }
    }, { rootMargin: '80px' });
    this.io.observe(cv);
    this.measure();
    live.add(this);
    views.set(box, this);
    listen();
    box.addEventListener('pointerdown', this.onDown);
    box.addEventListener('pointermove', this.onMove);
    box.addEventListener('pointerup', this.onUp);
    box.addEventListener('pointercancel', this.onUp);
    box.addEventListener('lostpointercapture', this.onUp);
    box.addEventListener('click', this.onClick, true);
    this.last = performance.now();
    if (mascotsWarm) {
      // First frame now, before the browser paints, so the flat drawing never shows in between.
      this.ready = Promise.resolve();
      this.update(this.last, 0, true);
      this.draw();
    } else {
      // The first mascot on the page: its shaders (and the icons') compile first, the page carrying on; then
      // it draws.
      this.cold = true;
      this.update(this.last, 0, true);
      this.ready = warmUp(this).then(() => {
        if (this.gone) return;
        this.cold = false;
        this.last = performance.now();
        this.update(this.last, 0, true);
        this.draw();
        // The frame loop let it go while it was cold: with nothing else on the page moving, nothing would wake it.
        kick();
      });
    }
    kick();
  }

  /* ── Picking it up ── */
  /* A press that moves past SLOP picks it up (else it's a tap, which the page has: a hop). Held, it follows
     the finger or the mouse (update); let go, it springs back, or spins round once if it was flicked. The
     box captures the pointer, so the drag keeps coming wherever the finger goes. */

  private onDown = (e: PointerEvent) => {
    if (e.button > 0 || this.grab.id !== -1) return;
    this.grab = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false, vx: 0, lx: e.clientX, lt: e.timeStamp };
    try {
      this.box.setPointerCapture(e.pointerId);
    } catch {
      /* the drag still works while the pointer stays over it */
    }
  };

  private onMove = (e: PointerEvent) => {
    const g = this.grab;
    if (e.pointerId !== g.id) return;
    g.x = e.clientX;
    g.y = e.clientY;
    const dt = Math.max(1, e.timeStamp - g.lt);
    g.vx = lerp(g.vx, (e.clientX - g.lx) / dt, 0.6);
    g.lx = e.clientX;
    g.lt = e.timeStamp;
    if (!g.moved && Math.hypot(g.x - g.x0, g.y - g.y0) > SLOP) {
      g.moved = true;
      this.box.dataset.grab = '';
      this.o.onGrab?.('start');
    }
    // Its eyes stay on the finger.
    pointAt(e.clientX, e.clientY);
    this.dirty = true;
    kick();
  };

  private onUp = (e: PointerEvent) => {
    const g = this.grab;
    if (e.pointerId !== g.id) return;
    g.id = -1;
    if (g.moved) {
      const now = performance.now();
      delete this.box.dataset.grab;
      this.noClickUntil = now + 400;
      // A flick: still moving fast as it's let go, and far enough to mean it.
      const still = now - g.lt > 90;
      if (e.type === 'pointerup' && !still && Math.abs(g.vx) > FLICK && Math.abs(g.x - g.x0) > 24) {
        this.spinTo += Math.sign(g.vx) * TAU;
        this.giggleUntil = now + 1300;
        this.o.onGrab?.('spin');
      } else this.o.onGrab?.('end');
      // Lifted up and let go: it lands.
      if (g.y - g.y0 < -this.box.clientHeight * 0.18) this.landAt = now + 140;
    }
    g.moved = false;
    this.dirty = true;
    kick();
  };

  private onClick = (e: MouseEvent) => {
    if (performance.now() > this.noClickUntil) return;
    this.noClickUntil = 0;
    e.stopPropagation();
    e.preventDefault();
  };

  /* ── Building ── */

  private mesh(geo: BufferGeometry, mat: Material, parent: Object3D, cast = true) {
    const m = new Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  private build() {
    const { geo: g, mat: m, tex: t } = kit();
    const env = (engine() as Engine).env;
    this.scene.environment = env;
    this.scene.environmentIntensity = 1;
    this.camera.position.set(0, 1.18 + DIST * Math.sin(ELEV), DIST * Math.cos(ELEV));
    this.camera.lookAt(0, 1.18, 0);

    const key = new DirectionalLight('#FFFFFF', 1.5);
    key.position.set(2.6, 4.6, 5.2);
    key.target.position.set(0, 1, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -1.7;
    key.shadow.camera.right = 1.7;
    key.shadow.camera.top = 1.9;
    key.shadow.camera.bottom = -1.9;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 13;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.025;
    key.shadow.radius = 4;
    const rim = new DirectionalLight('#DCEBFF', 1.1);
    rim.position.set(3.5, 2.5, -4);
    this.scene.add(key, key.target, rim);

    this.shadow.scale.set(1.7, 1, 0.95);
    this.shadow.position.set(0, 0.002, 0.06);
    this.scene.add(this.shadow, this.grabG);
    this.grabG.add(this.turn);
    this.turn.add(this.hopG);
    this.hopG.add(this.breathe);

    // Body.
    this.mesh(g.body, m.skin, this.breathe);
    // Its tail, low on its back: turned round, it's still plainly a bunny.
    this.mesh(g.tail, m.skin, this.breathe).position.set(0, 0.66, -surfaceZ(0, 0.66) - 0.03);

    // Ears, on the crown's corners, tipped out a little. Each turns about its root.
    for (const s of [-1, 1] as const) {
      const pivot = new Group();
      pivot.position.set(s * 0.3, 1.73, 0.04);
      const ear = this.mesh(g.ear, m.skin, pivot);
      ear.position.set(s * 0.032, 0.1, 0);
      ear.rotation.z = -s * 0.32;
      this.breathe.add(pivot);
      this.ears.push(pivot);
    }

    // Feet: under the body, toes peeping out in front, turned out a touch.
    for (const s of [-1, 1]) {
      const f = this.mesh(g.foot, m.skin, this.hopG);
      f.position.set(s * 0.275, 0.12, 0.1);
      f.rotation.y = s * 0.14;
    }

    // Eyes.
    for (const s of [-1, 1] as const) this.eyes.push(this.eye(s));

    // Mouth: a small smile, carved in; open (eating, cheering) and talking are pictures on the skin.
    const sm = skinStroke(112.5, 125.6, 120, 132, 127.5, 125.6, 0.0135, 0.004);
    sm.parts.forEach((p) => this.mesh(p.translate(-sm.mid.x, -sm.mid.y, -sm.mid.z), m.ink, this.smile, false));
    this.smile.position.copy(sm.mid);
    this.breathe.add(this.smile);
    {
      const d = decal(0.26, 0.19, sx(120), sy(131.5), 0.003, sx(120), sy(125));
      this.open = this.mesh(d.geo, m.mouth, this.breathe, false);
      this.open.position.copy(d.at);
      const tk = decal(0.16, 0.14, sx(120), sy(130), 0.003, sx(120), sy(125));
      this.talkM = this.mesh(tk.geo, m.talk, this.breathe, false);
      this.talkM.position.copy(tk.at);
    }

    // Brows, for the game face: strokes on the skin over each eye.
    for (const [x0, y0, qx, qy, x1, y1, cx] of [
      [77, 88, 91, 82.5, 105, 86.5, 91],
      [135, 86.5, 149, 82.5, 163, 88, 149],
    ]) {
      const b = new Group();
      const st = skinStroke(x0, y0, qx, qy, x1, y1, 0.017, 0.006);
      const c = new Vector3(sx(cx), sy(85), surfaceZ(sx(cx), sy(85)));
      st.parts.forEach((p) => this.mesh(p.translate(-c.x, -c.y, -c.z), m.ink, b, false));
      b.position.copy(c);
      this.breathe.add(b);
      this.brows.push(b);
    }

    // A blush under each eye, when it's delighted (cheering, a reward).
    for (const cx of [68, 172]) {
      const d = decal(0.24, 0.15, sx(cx), sy(133), 0.002);
      const b = this.mesh(d.geo, this.blushMat, this.breathe, false);
      b.position.copy(d.at);
      this.blush.push(b);
    }

    // Arms: short mittens, each turning about its shoulder.
    for (const s of [-1, 1]) {
      const pivot = new Group();
      pivot.position.set(s * 0.68, 0.92, 0.05);
      pivot.rotation.order = 'XYZ';
      const arm = this.mesh(g.arm, m.skin, pivot);
      const hand = new Object3D();
      hand.position.set(0, -0.3, 0.03);
      pivot.add(hand);
      this.breathe.add(pivot);
      this.arms.push({ pivot, arm, hand });
    }

    this.buildProps(g, m, t);
    this.buildShades(g, m);

    // Hearts, when tapped.
    [
      [100, 74, '#5A98FA'],
      [122, 58, '#0055D4'],
      [146, 72, '#99BBFF'],
    ].forEach(([x, y, c]) => {
      const mat = phys({ color: c as string, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0 });
      const hg = new Group();
      hg.position.set(sx(x as number), sy(y as number), 0.32);
      this.mesh(g.heart, mat, hg, false);
      hg.visible = false;
      this.breathe.add(hg);
      this.heartsG.push({ g: hg, mat });
    });
  }

  private eye(side: 1 | -1): Eye {
    const { geo: g, mat: m } = kit();
    const x = side * EYE.x, y = EYE.y;
    const p = new Vector3(x, y, surfaceZ(x, y));
    const n = surfaceNormal(x, y).lerp(new Vector3(0, 0, 1), 0.35).normalize();
    const root = new Group();
    root.position.copy(p).addScaledVector(n, -EYE.az * EYE.cut);
    root.quaternion.setFromRotationMatrix(new Matrix4().lookAt(n, new Vector3(), new Vector3(0, 1, 0)));
    root.scale.set(EYE.ax, EYE.ay, EYE.az);
    this.breathe.add(root);

    // Eyelids: skin over the eyeball, cut off by a plane that moves down to close them, with a dark edge.
    const lidPlane = new Plane(new Vector3(0, 1, 0), -1.1);
    const lashPlanes: [Plane, Plane] = [new Plane(new Vector3(0, 1, 0), -1.1), new Plane(new Vector3(0, -1, 0), 1.2)];
    const lidMat = (m.skin as MeshPhysicalMaterial).clone();
    lidMat.clippingPlanes = [new Plane()];
    const lashMat = (m.ink as MeshPhysicalMaterial).clone();
    lashMat.clippingPlanes = [new Plane(), new Plane()];
    // The iris and catchlights stand a hair proud of the eyeball, so they'd show through a closing lid:
    // they're cut off at the lid's edge instead.
    const irisMat = (m.iris as MeshPhysicalMaterial).clone();
    irisMat.clippingPlanes = [new Plane()];
    const catchMat = (m.catch as MeshBasicMaterial).clone();
    catchMat.clippingPlanes = [new Plane()];
    this.mesh(g.sclera, m.sclera, root, false);
    const look = new Group();
    look.rotation.order = 'YXZ';
    root.add(look);
    this.mesh(g.iris, irisMat, look, false);
    // Catchlights: the studio's softbox, up and to the right, and a small bounce low on the other side.
    for (const [dx, dy, r] of [
      [0.34, 0.38, 0.17],
      [-0.24, -0.3, 0.07],
    ]) {
      const dir = new Vector3(dx, dy, 1).normalize();
      const c = this.mesh(g.catch, catchMat, root, false);
      c.position.copy(dir).multiplyScalar(1.014);
      c.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), dir);
      c.scale.setScalar(r);
    }
    const lid = this.mesh(g.lid, lidMat, root, false);
    const lash = this.mesh(g.lash, lashMat, root, false);
    const arc = this.mesh(g.arc, m.ink, root, false);
    arc.visible = false;
    return { root, look, lid, lash, arc, lidPlane, lashPlanes, under: [irisMat.clippingPlanes, catchMat.clippingPlanes], side };
  }

  private buildProps(g: Kit['geo'], m: Kit['mat'], t: Kit['tex']) {
    const add = (name: PropName, group: Group, parent: Object3D, anim?: Prop['anim']) => {
      group.visible = false;
      group.scale.setScalar(0.001);
      parent.add(group);
      this.props.set(name, { g: group, s: new Spring(0), on: false, at: 0, anim });
    };
    const put: Put = (geo, mat, parent, cast) => this.mesh(geo, mat, parent, cast);
    const k: Kit = { geo: g, mat: m, tex: t };

    // Sparkles by the waving hand.
    {
      const G = new Group();
      const parts = [
        [222, 100, 0.9, '#0055D4', 0],
        [232, 128, 0.55, '#5A98FA', 500],
        [204, 88, 0.55, '#99BBFF', 900],
        [26, 120, 0.6, '#99BBFF', 1300],
      ] as const;
      const items = parts.map(([x, y, s, c, delay]) => {
        const mat = phys({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 1, transparent: true });
        const holder = new Group();
        holder.position.set(sx(x), sy(y), 0.3);
        const sp = this.mesh(g.sparkle, mat, holder, false);
        G.add(holder);
        return { sp, mat, s, delay };
      });
      add('sparkles', G, this.turn, (_, now) => {
        items.forEach(({ sp, mat, s, delay }) => {
          const w = 0.5 - 0.5 * Math.cos(((now + 1800 - delay) / 1800) * TAU);
          sp.scale.setScalar(s * lerp(0.55, 1, w));
          mat.opacity = lerp(0.2, 1, w);
          sp.rotation.z = now / 2400;
          sp.rotation.y = Math.sin(now / 900 + delay) * 0.5;
        });
      });
    }

    // A bowl of ramen, held against the belly and tipped up to show what's in it: far enough out that its back
    // rim clears the belly (which would otherwise cut into it, right behind the broth).
    {
      const G = new Group();
      G.position.set(0, 0.57, 0.98);
      G.rotation.x = 0.58;
      const inner = new Group();
      inner.scale.setScalar(0.82);
      G.add(inner);
      this.mesh(g.bowl, m.ceramic, inner);
      this.mesh(g.band, m.band, inner);
      const broth = this.mesh(g.broth, m.broth, inner, false);
      broth.position.y = -0.045;
      this.mesh(g.noodles, m.noodle, inner);
      const egg = new Group();
      egg.position.set(0.16, -0.045, 0.1);
      egg.rotation.set(0.15, 0.5, 0);
      egg.scale.set(1, 0.9, 1.3);
      this.mesh(g.eggWhite, m.egg, egg);
      this.mesh(g.eggCut, m.egg, egg, false);
      const yolk = this.mesh(g.yolk, m.yolk, egg, false);
      yolk.position.y = 0.004;
      inner.add(egg);
      const naruto = this.mesh(g.naruto, [m.white, m.naruto, m.white] as unknown as Material, inner);
      naruto.position.set(-0.17, -0.036, 0.1);
      naruto.rotation.set(0.12, 0, -0.08);
      const nori = this.mesh(g.nori, m.nori, inner);
      nori.position.set(0.02, 0.05, -0.29);
      nori.rotation.set(-0.28, -0.3, 0.05);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.12 + (i % 3) * 0.08;
        const sc = this.mesh(g.scallion, m.scallion, inner, false);
        sc.position.set(Math.cos(a) * r, -0.04, Math.sin(a) * r);
        sc.rotation.set(Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4);
      }
      // Chopsticks, dipping in and out.
      const chop = new Group();
      chop.position.set(0.02, -0.03, 0.02);
      for (const dz of [-0.022, 0.022]) {
        const c = this.mesh(g.chopstick, m.wood, chop);
        c.position.z = dz;
        c.rotation.z = 0.86 + dz * 2;
      }
      inner.add(chop);
      // Steam.
      const wisps = [-0.19, 0.02, 0.19].map((x) => {
        const mat = new SpriteMaterial({ map: t.steam, transparent: true, opacity: 0, depthWrite: false });
        const s = new Sprite(mat);
        s.scale.set(0.12, 0.3, 1);
        s.position.set(x, 0.18, 0);
        inner.add(s);
        return { s, mat, x };
      });
      add('bowl', G, this.breathe, (since) => {
        const u = loop(since, 2200, 600);
        const a = u < 0 ? 0 : kf([[0, 0], [0.45, 1], [0.6, 0.85], [1, 0]], u);
        chop.position.y = -0.03 + 0.07 * a;
        chop.rotation.z = 5 * DEG * a;
        wisps.forEach(({ s, mat, x }, i) => {
          const w = loop(since, 2400, i * 800);
          if (w < 0) {
            mat.opacity = 0;
            return;
          }
          mat.opacity = 0.75 * kf([[0, 0], [0.4, 1], [1, 0]], w);
          s.position.y = 0.16 + 0.16 * w;
          s.position.x = x + Math.sin(w * 5 + i) * 0.02;
        });
      });
    }

    // A game pad in both hands, its buttons getting mashed.
    {
      const G = new Group();
      G.position.set(0, 0.6, 0.86);
      G.rotation.x = -0.22;
      // Its own group for its size: the prop's group scales as it pops in.
      const pad = new Group();
      pad.scale.setScalar(0.88);
      G.add(pad);
      const btns = padModel(put, k, pad).map((b, i) => ({ b, delay: 600 + [0, 230, 470][i] }));
      add('pad', G, this.breathe, (since) => {
        btns.forEach(({ b, delay }) => {
          const u = loop(since, 700, delay);
          b.scale.z = u < 0 ? 1 : kf([[0, 1], [0.5, 0.45], [1, 1]], u);
        });
      });
    }

    // An X and an O floating by.
    {
      const G = new Group();
      const X = new Group();
      X.position.set(sx(45), sy(65), 0.25);
      for (const r of [45, -45]) {
        const b = this.mesh(g.xBar, m.ink, X, false);
        b.rotation.z = r * DEG;
      }
      const O = new Group();
      O.position.set(sx(198), sy(60), 0.25);
      this.mesh(g.o, m.blue, O, false);
      G.add(X, O);
      add('xo', G, this.turn, (_, now) => {
        const a = 0.5 - 0.5 * Math.cos((now / 2600) * TAU);
        const b = 0.5 - 0.5 * Math.cos((now / 2600 + 0.5) * TAU);
        X.position.y = sy(65) + 0.05 * a;
        X.rotation.set(0, Math.sin(now / 1300) * 0.5, -6 * DEG * a);
        O.position.y = sy(60) + 0.05 * b;
        O.rotation.set(Math.sin(now / 1500) * 0.5, now / 1700, 0);
      });
    }

    // The Wi-Fi signal coming in between the ears, a bar at a time.
    {
      const G = new Group();
      G.position.set(0, sy(58), 0.12);
      const parts = ['signalDot', 'signal0', 'signal1', 'signal2'].map((k, i) => {
        const mat = phys({ color: '#0055D4', roughness: 0.24, clearcoat: 1, transparent: true, opacity: 0.22 });
        const p = this.mesh(g[k], mat, G, false);
        return { p, mat, i };
      });
      add('signal', G, this.breathe, (since) => {
        parts.forEach(({ mat, i }) => {
          const u = loop(since, 1900, 400 + i * 170);
          mat.opacity = u < 0 ? 0.22 : kf([[0, 0.22], [0.22, 1], [0.62, 1], [1, 0.22]], u);
        });
      });
    }

    // Three rating stars in the air above it, filling one by one.
    {
      const G = new Group();
      const stars = (
        [
          [56, 50, 0.1, 0],
          [120, 20, 0.15, 1],
          [184, 50, 0.1, 2],
        ] as const
      ).map(([x, y, r, i]) => {
        const h = new Group();
        h.position.set(sx(x), sy(y), 0.22);
        const e = this.mesh(g.star, m.starEmpty, h, false);
        e.scale.set(r, r, r * 0.6);
        const f = this.mesh(g.star, i === 1 ? m.starTop : m.starFill, h, false);
        f.scale.setScalar(0.0001);
        G.add(h);
        return { h, f, r, i };
      });
      add('stars', G, this.turn, (since, now) => {
        stars.forEach(({ h, f, r, i }) => {
          const u = clamp((since - 380 - i * 190) / 520, 0, 1);
          const k = kf([[0, 0], [0.6, 1.14], [1, 1.04]], u) * r;
          f.scale.set(Math.max(k, 0.0001), Math.max(k, 0.0001), Math.max(k * 0.62, 0.0001));
          const w = 0.5 - 0.5 * Math.cos(((now + i * 250) / 2800) * TAU);
          h.position.y = sy([50, 20, 50][i]) + 0.03 * w;
          h.rotation.set(0, Math.sin((now + i * 400) / 1100) * 0.35, 9 * DEG * w);
        });
      });
    }

    // Held up in the right hand: a map pin, a phone, a coin, a price tag, a calendar.
    {
      const G = new Group();
      const bob = pinModel(put, k);
      G.add(bob);
      add('pin', G, this.breathe, (since) => {
        const u = loop(since, 2200, 600);
        const a = u < 0 ? 0 : 0.5 - 0.5 * Math.cos(u * TAU);
        bob.position.y = 0.05 * a;
        bob.rotation.set(0, Math.sin(since / 1400) * 0.4, -6 * DEG * a);
      });
    }
    {
      const G = new Group();
      const tilt = new Group();
      this.mesh(g.phone, m.phone, tilt);
      this.mesh(g.screen, m.screen, tilt, false);
      this.mesh(g.notch, m.phone, tilt, false);
      G.add(tilt);
      add('phone', G, this.breathe, (since) => {
        const u = loop(since, 2600, 600);
        const a = u < 0 ? 0 : 0.5 - 0.5 * Math.cos(u * TAU);
        tilt.rotation.set(0, -0.18, -lerp(9, 3, a) * DEG);
        tilt.position.y = 0.03 * a;
      });
    }
    {
      const G = new Group();
      const flip = coinModel(put, k);
      G.add(flip);
      add('coin', G, this.breathe, (since) => {
        const u = loop(since, 3400, 900);
        flip.rotation.y = u < 0 ? 0 : kf([[0, 0], [0.72, 0], [0.9, TAU]], u);
      });
    }
    {
      const G = new Group();
      const sway = tagModel(put, k);
      G.add(sway);
      add('tag', G, this.breathe, (since) => {
        sway.rotation.z = -7 * DEG * Math.sin((since / 2600) * TAU);
        sway.rotation.y = Math.sin(since / 1700) * 0.25;
      });
    }
    {
      const G = new Group();
      const bob = new Group();
      this.mesh(g.cal, m.paper, bob);
      const top = this.mesh(g.calTop, m.blue, bob, false);
      top.position.z = 0.028;
      for (const x of [203, 221]) {
        const r = this.mesh(g.calRing, m.ink, bob);
        r.position.set(sx(x) - sx(212), sy(96) - sy(132), 0.03);
      }
      for (const [x, y] of [
        [203, 115],
        [212, 115],
        [221, 115],
        [203, 124],
        [221, 124],
      ]) {
        const d = this.mesh(g.calDot, m.pale, bob, false);
        d.position.set(sx(x) - sx(212), sy(y) - sy(132), 0.03);
      }
      const pick = this.mesh(g.calPick, m.blue, bob, false);
      pick.position.set(0, sy(124) - sy(132), 0.032);
      G.add(bob);
      add('cal', G, this.breathe, (since) => {
        const u = loop(since, 2200, 600);
        const a = u < 0 ? 0 : 0.5 - 0.5 * Math.cos(u * TAU);
        bob.position.y = 0.05 * a;
        bob.rotation.set(0, Math.sin(since / 1500) * 0.3, -6 * DEG * a);
        pick.scale.setScalar(1 + 0.12 * Math.max(0, Math.sin(since / 300)));
      });
    }
  }

  /** The sunglasses, on the face where they're worn, hidden till they're out (and casting their shade on it);
      the peace sign's two fingers on the right paw, folded away till then. */
  private buildShades(g: Kit['geo'], m: Kit['mat']) {
    const S = this.shadesG;
    S.visible = false;
    S.position.set(0, SHADES.y, SHADES.z);
    S.rotation.x = SHADES.tilt;
    this.breathe.add(S);
    for (const k of ['L', 'R']) {
      this.mesh(g[`lens${k}`], this.lensMat, S);
      this.mesh(g[`rim${k}`], this.frameMat, S);
    }
    this.mesh(g.bridge, this.frameMat, S);
    // The arms, from the rims' outer edges back into the head.
    for (const s of [-1, 1]) {
      const arm = this.mesh(g.temple, this.frameMat, S);
      arm.position.copy(onShades(s * (LENS.x + LENS.a + 0.024), 0.1)).add(new Vector3(s * 0.01, 0, -0.17));
    }
    this.spark = this.mesh(g.sparkle, this.sparkMat, S, false);
    this.spark.position.copy(onShades(LENS.x + 0.23, 0.25, 0.06));
    this.spark.visible = false;
    // Two fingers out of the right paw's tip in a V across the arm, so it shows from in front when it's raised.
    this.vSign.position.set(0, -0.045, -0.03);
    for (const s of [-1, 1]) {
      const f = this.mesh(g.finger, m.skin, this.vSign);
      f.position.x = s * 0.034;
      f.rotation.z = Math.PI + s * 0.27;
    }
    this.vSign.visible = false;
    this.arms[1].hand.add(this.vSign);
  }

  /* ── Size ── */

  measure() {
    const bw = this.box.clientWidth, bh = this.box.clientHeight;
    const s = Math.min(bw / 240, bh / 260);
    if (!s) {
      this.pw = this.ph = 0;
      return;
    }
    const cw = bw * (1 + 2 * BLEED), ch = bh * (1 + 2 * BLEED);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = Math.min(dpr, 1100 / Math.max(cw, ch));
    const pw = Math.round(cw * k), ph = Math.round(ch * k);
    if (pw !== this.pw || ph !== this.ph) {
      this.pw = this.cv.width = pw;
      this.ph = this.cv.height = ph;
    }
    const half = ch / 2 / (100 * s);
    this.camera.fov = (2 * Math.atan(half / DIST)) / DEG;
    this.camera.aspect = cw / ch;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
    kick();
  }

  /* ── Moving ── */

  /** Where the eyes are on the screen, and how big the drawing is. */
  private eyesOnScreen() {
    const r = this.box.getBoundingClientRect();
    const s = Math.min(r.width / 240, r.height / 260);
    return { x: r.left + (r.width - 240 * s) / 2 + 120 * s, y: r.top + (r.height - 260 * s) / 2 + 111 * s, w: 240 * s };
  }

  update(now: number, dt: number, snap = false) {
    const sp = this.sp;
    const S = (spring: Spring, target: number, k?: number, c?: number) => (snap || this.reduced ? spring.set(target) : spring.to(target, dt, k, c));
    const P = POSES[this.pose];
    const t = now - this.o.bornAt;
    const since = now - this.poseAt;
    const moving = !this.reduced;
    // Picked up (the Picking it up handlers): held by a finger or the mouse.
    const g = this.grab;
    const held = g.id !== -1 && g.moved;
    const holdK = S(sp.held, held ? 1 : 0, 220, 24);
    const giggling = now < this.giggleUntil;
    // Jumping for joy (joy()): how far through, 0 to 1 the jump itself (jf), on past it while the arms and
    // the smile come down after.
    this.joyClock += dt * 1000;
    const ju = (this.joyClock - this.joyAt) / JOY_MS;
    if (this.joyDone && ju >= 1) {
      const landed = this.joyDone;
      this.joyDone = null;
      landed();
    }
    const joying = moving && ju >= 0 && ju < 1.6;
    const jf = joying && ju < 1 ? joyFrame(ju) : null;
    // The welcome's bunny (an intro view) waits off stage for joy(), which pops it up (pf) before it jumps; it
    // beams from the moment it's there, eyes shut in a smile, so nothing but skin shows as it goes round.
    const welcome = this.o.intro && moving;
    const pu = !welcome ? 1 : this.popAt < 0 ? 0 : clamp((this.joyClock - this.popAt) / POP_MS, 0, 1);
    const pf = pu < 1 ? popFrame(pu) : null;
    const joyFace = welcome ? this.popAt >= 0 && ju < 1.35 : joying && ju > 0.1 && ju < 1.35;
    // Its sunglasses (shades()): how far through a run, in ms, and that moment of it (sh, null with none on).
    // Picked up before they're on, they're on at once.
    let sms = now - this.shadesAt;
    if (held && this.shadesPut && sms >= 0 && sms < SH.on) {
      this.shadesAt = now - SH.on;
      sms = SH.on;
    }
    if (this.shadesPut && sms >= SH.on) this.shadesOn = true;
    const shf = moving && sms >= 0 && sms < (this.shadesPut ? SH.done : SH_POSE.done) ? shadesFrame(sms, this.shadesPut) : null;
    const shShown = this.shadesOn || (!!shf && this.shadesPut && sms >= SH.out);

    // Arms.
    let r = P.r;
    if (this.pose === 'hello' && this.still) r = -14;
    const waveOn = this.pose === 'hello' && !this.still ? 1 : 0;
    const wave = S(sp.wave, waveOn, 90, 19);
    let rOsc = 0, lOsc = 0;
    if (moving) {
      const u = loop(now, 1150, 1750);
      if (u >= 0) rOsc += wave * kf([[0, 0], [0.25, 18], [0.75, -13], [1, 0]], u);
      if (this.pose === 'feedback') {
        const c = loop(since, 900, 700);
        if (c >= 0) {
          lOsc += kf([[0, 0], [0.5, 14], [1, 0]], c);
          rOsc -= kf([[0, 0], [0.5, 14], [1, 0]], c);
        }
      }
      if (this.pose === 'games') {
        lOsc += -1.5 * (0.5 - 0.5 * Math.cos((since / 680) * TAU));
        rOsc += -1.5 * (0.5 - 0.5 * Math.cos(((since - 170) / 680) * TAU));
      }
      // Picked up, the arms flap (not while they're holding something).
      if (holdK > 0.01 && !P.grip) {
        lOsc += holdK * (22 + 10 * Math.sin(now / 85));
        rOsc -= holdK * (22 + 10 * Math.sin(now / 85 + 1.7));
      }
    }
    const lz = S(sp.lz, P.l), rz = S(sp.rz, r);
    const lx = S(sp.lx, P.fl ?? 0), rx = S(sp.rx, P.fr ?? 0);
    let la = lz + lOsc, ra = rz + rOsc;
    if (welcome) {
      // Popping up, the paws are flung out wide, then settle a little in, ready to jump.
      const a = kf([[0, 10], [0.45, 64], [0.75, 40], [1, 46]], pu);
      la = a;
      ra = -a;
    }
    if (joying) {
      // Jumping for joy: a dip on the crouch, flung up as it leaves the ground, out as it goes round, up over
      // its head as it lands (ta-da), and down again after.
      const k = kf([[0, 0], [0.13, -0.15], [0.26, 1], [1.1, 1], [1.55, 0]], ju);
      const a = kf([[0, 120], [0.3, 120], [0.55, 98], [0.84, 152], [1, 146]], ju);
      la = lerp(la, a, k);
      ra = lerp(ra, -a, k);
    }
    this.arms[0].pivot.rotation.set(lx * DEG, 0, -la * DEG);
    this.arms[1].pivot.rotation.set(rx * DEG, 0, -ra * DEG);
    // Holding something: the shoulders slide forward round the body and the arms stretch to the grip (and
    // back, after: the last grip is kept to ease out of).
    const hug = S(sp.hug, P.grip ? 1 : 0, 170, 18);
    if (P.grip) this.grip = P.grip;
    const [shX, shY, shZ] = this.grip.shoulder;
    const reach = lerp(1, this.grip.reach, hug);
    this.arms.forEach((a, i) => {
      a.pivot.position.set((i ? 1 : -1) * lerp(0.68, shX, hug), lerp(0.92, shY, hug), lerp(0.05, shZ, hug));
      a.arm.scale.set(1, reach, 1);
      a.hand.position.y = -0.3 * reach;
    });
    // A run of the sunglasses has the right arm for a while: aimed from its shoulder (slid round the body to reach
    // up in front) at the run's mark for the paw, blended in from the pose's own.
    if (shf && shf.arm > 0.001) {
      const a = this.arms[1];
      const from = a.pivot.position.clone();
      const at = from.clone().lerp(SH_SHOULDER, shf.slide);
      const k = aimAt(at, shf.paw);
      a.pivot.position.lerpVectors(from, at, shf.arm);
      a.pivot.rotation.set(lerp(a.pivot.rotation.x, k.x, shf.arm), 0, lerp(a.pivot.rotation.z, k.z, shf.arm));
      const long = lerp(a.arm.scale.y, k.reach, shf.arm);
      a.arm.scale.set(1, long, 1);
      a.hand.position.y = -0.3 * long;
    }
    const peace = shf ? shf.peace : 0;
    this.vSign.visible = peace > 0.01;
    // A shade bigger than the paw would grow them: at a phone's 66px the V still reads.
    this.vSign.scale.setScalar(Math.max(peace, 0.001) * 1.2);

    // Face.
    const talking = now < this.talkUntil;
    // Held, it gasps and goes pink, its eyes on the finger; after a spin, and jumping for joy, it beams with
    // its eyes shut.
    // Throwing a peace sign (shades()), it grins.
    const grin = !!shf?.grin;
    const open = !talking && (P.open || held || giggling || joyFace || grin) ? 1 : 0;
    S(sp.talk, talking ? 1 : 0, 400, 40);
    S(sp.open, open, 400, 40);
    S(sp.smile, talking || open ? 0 : 1, 400, 40);
    const happy = S(sp.happy, P.happy || giggling || joyFace ? 1 : 0, 300, 35);
    const brows = S(sp.brows, P.brows ? 1 : 0, 260, 22);
    const blush = S(sp.blush, P.blush || held || giggling || joyFace || grin ? 1 : 0, 200, 22);
    const pop = (o: Object3D, a: number, sy_ = a) => {
      o.visible = a > 0.02;
      o.scale.set(Math.max(a, 0.001), Math.max(sy_, 0.001), 1);
    };
    pop(this.smile, sp.smile.x);
    this.smile.scale.z = 1;
    pop(this.open, sp.open.x);
    const talkK = moving && talking ? lerp(0.42, 1, 0.5 - 0.5 * Math.cos((now / 380) * TAU)) : 1;
    pop(this.talkM, sp.talk.x, sp.talk.x * talkK);
    this.brows.forEach((b, i) => {
      const s = i ? -1 : 1;
      b.visible = brows > 0.02;
      b.scale.setScalar(Math.max(brows, 0.001));
      b.rotation.z = s * -12 * DEG * brows;
      b.position.y = sy(85) - 0.01 * brows;
    });
    this.blushMat.opacity = 0.42 * blush;
    this.blush.forEach((b) => {
      b.visible = blush > 0.02;
      b.scale.setScalar(lerp(0.9, 1.1, blush));
    });

    // Where it looks: the pose, then a target it was asked to look at, then the pointer; now and then a glance.
    let gx = 0, gy = 0;
    const aim = (x: number, y: number) => {
      const e = this.eyesOnScreen();
      const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / (e.w * 0.9));
      gx = (dx / d) * k;
      gy = (dy / d) * k;
    };
    if (this.lookAt && now < this.lookUntil) aim(this.lookAt.x, this.lookAt.y);
    else if (pointer && now < pointer.until) aim(pointer.x, pointer.y);
    S(sp.gx, gx, 60, 15);
    S(sp.gy, gy, 60, 15);
    const [lookX, lookY] = P.look ?? [0, 0];
    let glance = 0;
    if (moving) {
      const u = loop(now, 10500, 6000);
      if (u >= 0) glance = kf([[0, 0], [0.7, 0], [0.73, -0.1], [0.8, -0.1], [0.84, 0.08], [0.9, 0.08], [0.93, 0], [1, 0]], u);
    }
    const yaw = lookX * 0.04 + sp.gx.x * 0.3 + glance + (shf ? shf.lookX : 0);
    const pitch = 0.04 + lookY * 0.042 + sp.gy.x * 0.24 + (shf ? shf.lookY : 0);
    // Blinks, at uneven times, now and then twice.
    if (moving && now >= this.nextBlink) {
      this.blinkAt = now;
      this.nextBlink = Math.random() < 0.28 ? now + 250 : now + 2300 + Math.random() * 3700;
    }
    const b = now - this.blinkAt;
    const blink = b < 55 ? b / 55 : b < 165 ? 1 - (b - 55) / 110 : 0;
    // The upper lid follows the eye down a little when it looks down, as real lids do.
    const hOpen = 1.1 - Math.max(0, pitch - 0.08) * 1.5;
    // Under its sunglasses its eyes are shut, so nothing white shows round the lenses (nor a lid's dark edge).
    const under = this.shadesOn ? 1 : shf && this.shadesPut ? shf.lid : 0;
    const closed = Math.max(blink, happy, under);
    const h = lerp(hOpen, -1.08, ease(closed));
    this.eyes.forEach((e) => {
      e.look.rotation.set(pitch, -e.side * 0.15 + yaw, 0);
      e.lidPlane.set(new Vector3(0, 1, 0), -h);
      e.lashPlanes[0].set(new Vector3(0, 1, 0), -h);
      e.lashPlanes[1].set(new Vector3(0, -1, 0), h + 0.1);
      e.lash.visible = h < 1 && happy < 0.5 && under < 0.5;
      e.arc.visible = happy > 0.02 && under < 0.5;
      e.arc.scale.set(1, Math.max(happy, 0.001), 1);
    });

    // Ears: twitches now and then, perked while talking, trailing jumps and landings, flopping in on a greeting.
    let earL = 0, earR = 0;
    if (moving) {
      const ul = loop(now, 7400, 3400), ur = loop(now, 9600, 5600);
      if (ul >= 0) earL += kf([[0, 0], [0.9, 0], [0.92, -9], [0.945, 5], [0.97, -2], [1, 0]], ul);
      if (ur >= 0) earR += kf([[0, 0], [0.88, 0], [0.9, 10], [0.925, -5], [0.95, 2], [1, 0]], ur);
      if (talking) {
        earL -= 4;
        earR += 4;
      }
      const dur = this.hopBig ? 640 : 460;
      const hu = (now - this.hopAt) / (dur + 160);
      if (hu >= 0 && hu < 1) {
        const v = kf([[0, 0], [0.2, 5], [0.52, -18], [0.8, 11], [0.92, -4], [1, 0]], hu);
        earL += v;
        earR -= v;
      }
      const lu = (now - this.landAt) / 720;
      if (lu >= 0 && lu < 1) {
        const v = kf([[0, 0], [0.3, -14], [0.6, 7], [0.85, -2], [1, 0]], lu);
        earL += v;
        earR -= v;
      }
      if (pf) {
        earL += pf.ear;
        earR -= pf.ear;
      }
      if (jf) {
        earL += jf.ear;
        earR -= jf.ear;
      }
      // Held: pricked up, and trailing behind as it's swung about.
      const trail = clamp(-(sp.px.v * 16 + sp.spin.v * 5), -30, 30);
      earL += trail - 10 * holdK;
      earR += trail + 10 * holdK;
    }
    this.ears[0].rotation.z = -earL * DEG;
    this.ears[1].rotation.z = -earR * DEG;

    // Held: it follows the finger a little, leaning and turning towards it, stretching up when pulled up and
    // squashing when pushed down; let go, it springs back with a wobble. A flick spins it round (spinTo).
    const bw = this.box.clientWidth || 1, bh = this.box.clientHeight || 1;
    const pullX = held ? Math.tanh((g.x - g.x0) / (bw * 0.7)) : 0;
    const pullY = held ? Math.tanh((g.y - g.y0) / (bh * 0.7)) : 0;
    const [pk, pc] = held ? [420, 30] : [130, 7];
    const px = S(sp.px, pullX, pk, pc), py = S(sp.py, pullY, pk, pc);
    const spin = S(sp.spin, this.spinTo + pullX * 1.15, held ? 300 : 70, held ? 30 : 11);
    if (!held && this.spinTo && Math.abs(spin - this.spinTo) < 0.02 && Math.abs(sp.spin.v) < 0.1) {
      sp.spin.x -= this.spinTo;
      this.spinTo = 0;
    }
    // A fidget now and then: a quick rock from foot to foot.
    let rock = 0;
    if (moving && !held) {
      const u = loop(now, 13500, 9000);
      if (u >= 0) rock = kf([[0, 0], [0.91, 0], [0.93, 4], [0.955, -3.5], [0.975, 1.5], [1, 0]], u);
    }
    const lift = Math.max(0, -py);
    const stretch = 1 - 0.18 * py;
    this.grabG.position.set(0.24 * px, 0.14 * lift, 0);
    // Jumping for joy, it turns right round in the air; in its sunglasses, it nods, and leans into a peace sign.
    this.grabG.rotation.set(0.24 * py + (shf ? shf.nod : 0), spin + (jf ? jf.turn : 0), -0.32 * px + rock * DEG + (shf ? shf.tilt : 0));
    this.grabG.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));

    // Jump, landing, breath, and a slow sway that shows it's round.
    let y = 0, kx = 1, ky = 1, sh = 1, shO = 1;
    if (moving) {
      const dur = this.hopBig ? 640 : 460;
      const hu = (now - this.hopAt) / dur;
      if (hu >= 0 && hu < 1) {
        const F = (a: number, b_: number, c: number, d: number) => kf([[0, a], [0.18, b_], [0.5, c], [0.8, d], [1, a]], hu);
        y = F(0, -0.03, this.hopBig ? 0.2 : 0.1, -0.02);
        kx = F(1, 1.08, 0.95, 1.06);
        ky = F(1, 0.9, 1.07, 0.93);
        sh = F(1, 1.06, this.hopBig ? 0.7 : 0.84, 1.05);
        shO = F(1, 1, 0.55, 1);
      }
      if (jf) {
        y = jf.y;
        kx = jf.kx;
        ky = jf.ky;
        sh = jf.shadow;
        shO = jf.shade;
      }
      const lu = (now - this.landAt) / 520;
      if (lu >= 0 && lu < 1) {
        y += kf([[0, 0], [0.28, -0.03], [0.58, 0.03], [0.8, 0.01], [1, 0]], lu);
        kx *= kf([[0, 1], [0.28, 1.09], [0.58, 0.97], [0.8, 1.015], [1, 1]], lu);
        ky *= kf([[0, 1], [0.28, 0.88], [0.58, 1.04], [0.8, 0.985], [1, 1]], lu);
      }
      // The click of its sunglasses going on.
      if (shf && shf.squash) {
        kx *= 1 + 0.05 * shf.squash;
        ky *= 1 - 0.07 * shf.squash;
      }
      // Popping up, it grows from the floor (hopG's origin), and its shadow with it.
      if (pf) {
        kx *= pf.kx;
        ky *= pf.ky;
        sh *= clamp(pf.kx, 0, 1.2);
        shO *= clamp(pu * 2.5, 0, 1);
      }
    }
    const there = kx > 0.004 && ky > 0.004;
    this.hopG.visible = there;
    this.hopG.position.y = Math.max(y, -0.03);
    this.hopG.scale.set(Math.max(kx, 0.004), Math.max(ky, 0.004), Math.max(kx, 0.004));
    // The shadow stays on the floor under it, smaller and fainter as it's lifted.
    this.shadow.visible = there;
    this.shadow.position.x = 0.24 * px;
    this.shadow.scale.set(Math.max(1.7 * sh * (1 - 0.3 * lift), 0.004), 1, Math.max(0.95 * sh * (1 - 0.3 * lift), 0.004));
    this.shadowMat.opacity = 0.3 * shO * (1 - 0.4 * lift);
    const br = moving ? 0.5 - 0.5 * Math.cos((t / 4200) * TAU) : 0;
    this.breathe.scale.set(1 + 0.012 * br, 1 - 0.01 * br, 1 + 0.012 * br);
    const turn = S(sp.turn, sp.gx.x * 0.24, 40, 13);
    this.turn.rotation.set(sp.gy.x * 0.05, (moving ? Math.sin(now / 1800) * 0.07 : 0) + turn + (shf ? shf.turn : 0), 0);

    // Props: out quickly, in on a spring once the jump has peaked.
    for (const name of PROPS) {
      const p = this.props.get(name) as Prop;
      let on = P.props.includes(name);
      // The welcome's sparkle as it comes down to land, ta-da; none while its paw is busy with its sunglasses.
      if (name === 'sparkles' && (this.still || shf || (welcome && (this.popAt < 0 || ju < 0.6)))) on = false;
      if (on !== p.on) {
        p.on = on;
        p.at = now;
      }
      const shown = on && now - p.at >= 170;
      const v = shown ? S(p.s, 1, 260, 17) : S(p.s, 0, 600, 50);
      p.g.visible = v > 0.01;
      p.g.scale.setScalar(Math.max(v, 0.001));
      if (p.g.visible && p.anim) p.anim(moving ? now - p.at : 2000, moving ? now : 0);
    }

    // Hearts float up off its head.
    this.heartsG.forEach(({ g, mat }, i) => {
      const u = (now - this.heartsAt - i * 110) / 1100;
      g.visible = u >= 0 && u < 1;
      if (!g.visible) return;
      mat.opacity = kf([[0, 0], [0.3, 1], [1, 0]], u);
      const s = kf([[0, 0.4], [0.3, 1.1], [1, 0.8]], u);
      g.scale.setScalar(s);
      g.position.set(sx([100, 122, 146][i]) + kf([[0, 0], [0.3, 0], [1, (i - 1) * 0.07]], u), sy([74, 58, 72][i]) + kf([[0, -0.06], [0.3, 0.06], [1, 0.32]], u), 0.32);
      g.rotation.y = Math.sin(u * 6 + i) * 0.6;
    });

    // Now that everything has moved: props held up go to the hand, and the eyelids' cuts follow the eyes.
    this.scene.updateMatrixWorld();
    if (P.held) {
      const p = this.props.get(P.held) as Prop;
      const hand = this.arms[1].hand.getWorldPosition(new Vector3());
      p.g.position.copy(this.breathe.worldToLocal(hand)).add(new Vector3(0, -0.03, 0.05));
    }
    // Its sunglasses: worn, or in the right paw (held by the right rim's outer edge) on their way to its face.
    const pair = this.shadesG;
    pair.visible = shShown;
    if (shShown) {
      const on = shf && this.shadesPut ? shf.on : 1;
      pair.position.set(0, SHADES.y, SHADES.z);
      pair.rotation.set(SHADES.tilt, 0, 0);
      pair.scale.setScalar(1);
      if (shf && on < 1) {
        const a = this.arms[1];
        const paw = this.breathe.worldToLocal(a.pivot.localToWorld(new Vector3(0, -0.3 * a.arm.scale.y, 0)));
        const inPaw = new Quaternion().setFromEuler(new Euler(SHADES.tilt * 0.5, shf.yaw, shf.roll));
        const inHand = paw.add(onShades(LENS.x + LENS.a + 0.02, 0.06).multiplyScalar(-shf.size).applyQuaternion(inPaw));
        pair.position.lerpVectors(inHand, pair.position.clone(), on);
        pair.quaternion.slerpQuaternions(inPaw, pair.quaternion.clone(), on);
        pair.scale.setScalar(lerp(shf.size, 1, on));
      }
      // The glint across the lenses (their emissive map, slid along), and its sparkle off the corner.
      const gl = shf ? shf.glint : -1;
      this.lensMat.emissiveIntensity = gl < 0 ? 0 : 1.7 * kf([[0, 0], [0.15, 1], [0.85, 1], [1, 0]], gl);
      if (gl >= 0) (this.lensMat.emissiveMap as Texture).offset.x = lerp(2.2, -1.2, gl);
      const sk = shf ? shf.spark : 0;
      this.spark.visible = sk > 0.01;
      this.spark.scale.setScalar(Math.max(sk, 0.001) * 1.45);
      this.spark.rotation.z = now / 700;
    }
    this.eyes.forEach((e) => {
      const lid = (e.lid.material as Material).clippingPlanes as Plane[];
      lid[0].copy(e.lidPlane).applyMatrix4(e.root.matrixWorld);
      for (const under of e.under) under[0].copy(lid[0]).negate();
      const lash = (e.lash.material as Material).clippingPlanes as Plane[];
      lash[0].copy(e.lashPlanes[0]).applyMatrix4(e.root.matrixWorld);
      lash[1].copy(e.lashPlanes[1]).applyMatrix4(e.root.matrixWorld);
    });
  }

  /** Renders a frame and shows it on the canvas (`show` false: renders it only, to ready what it uses). */
  draw(show = true) {
    const e = engine();
    if (!e || !this.pw || !this.ph) return;
    const { renderer } = e;
    const w = this.pw, h = this.ph;
    if (w > e.w || h > e.h) {
      e.w = Math.max(e.w, w);
      e.h = Math.max(e.h, h);
      renderer.setSize(e.w, e.h, false);
    }
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    renderer.render(this.scene, this.camera);
    if (!show) return;
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(renderer.domElement, 0, e.h - h, w, h, 0, 0, w, h);
  }

  /** One frame; whether it wants another. */
  step(now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.cold || !this.visible || !this.pw) return false;
    if (this.reduced && !this.dirty) return false;
    this.update(now, dt);
    this.draw();
    this.dirty = false;
    return !this.reduced;
  }

  lost() {
    this.dispose();
    this.o.onLost();
  }

  /* ── What the page asks of it ── */

  setPose(pose: MascotPose, still: boolean) {
    if (pose !== this.pose) this.poseAt = performance.now();
    this.pose = pose;
    this.still = still;
    this.dirty = true;
    kick();
  }
  hop(size: 'big' | 'small' = 'big') {
    this.hopAt = performance.now();
    this.hopBig = size === 'big';
    kick();
  }
  talk(ms: number) {
    this.talkUntil = performance.now() + ms;
    kick();
  }
  hearts() {
    if (this.reduced) return;
    this.heartsAt = performance.now();
    kick();
  }
  look(target: Element | null | undefined, ms = 1600) {
    const r = target?.getBoundingClientRect();
    if (!r) return;
    this.lookAt = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    this.lookUntil = performance.now() + ms;
    kick();
  }
  land() {
    this.landAt = performance.now();
    kick();
  }
  joy(): Promise<void> {
    if (this.reduced) return Promise.resolve();
    // Not before its shaders are in: the pop would stall in them.
    if (this.cold) return this.ready.then(() => (this.gone ? undefined : this.joy()));
    // The welcome's bunny pops up first, beaming from its first frame (no blink or glance to start with).
    let pop = 0;
    if (this.o.intro && this.popAt < 0) {
      this.popAt = this.joyClock;
      pop = POP_MS;
      const sp = this.sp;
      sp.happy.set(1);
      sp.open.set(1);
      sp.smile.set(0);
      sp.blush.set(1);
    }
    this.joyAt = this.joyClock + pop;
    this.joyDone?.();
    kick();
    return new Promise<void>((landed) => (this.joyDone = landed));
  }
  shades(play = true) {
    const now = performance.now();
    if (play && !this.reduced) {
      // Not over a run that's still going.
      if (now - this.shadesAt < (this.shadesPut ? SH.done : SH_POSE.done)) return;
      this.shadesPut = !this.shadesOn;
      this.shadesAt = now;
    } else this.shadesOn = true;
    this.dirty = true;
    kick();
  }
  dispose() {
    // Gone mid-jump: nothing's left to wait for.
    this.joyDone?.();
    this.joyDone = null;
    this.gone = true;
    live.delete(this);
    this.ro.disconnect();
    this.io.disconnect();
    const b = this.box;
    b.removeEventListener('pointerdown', this.onDown);
    b.removeEventListener('pointermove', this.onMove);
    b.removeEventListener('pointerup', this.onUp);
    b.removeEventListener('pointercancel', this.onUp);
    b.removeEventListener('lostpointercapture', this.onUp);
    b.removeEventListener('click', this.onClick, true);
    delete b.dataset.grab;
    views.delete(this.box);
    // Its materials of its own (the eyelids' cut copies, the blush, hearts, sparkles…) aren't disposed: three.js
    // would throw their shaders away with them, being their only users, and the next mascot (the host, taking
    // over from the welcome's mid-transition) would stall building the same ones again. They're the same few
    // for every mascot, kept for the page's life like the kit's; the materials go with the scene.
    this.scene.clear();
  }
}

/** Puts a 3D mascot on `cv`, sized to `box`. Null if 3D can't be drawn here. */
export function mount(cv: HTMLCanvasElement, box: HTMLElement, o: MountOptions): MascotView | null {
  if (!engine()) return null;
  try {
    return new Mascot(cv, box, o);
  } catch {
    return null;
  }
}

/** Makes each 3D mascot inside `host` squash down as if it had just landed. */
export function landWithin(host: Element) {
  host.querySelectorAll('.rm-m3').forEach((el) => views.get(el)?.land());
}

/* ── A prop on its own: a card's icon ────────────────────────────────────────────────────────────── */
/* The mascot's own coin, tag, pad, star and pin, lit by the same studio, in a canvas of the card's. It's
   drawn once and again only while it spins (a tap, the pointer coming over its card, the bunny pointing
   it out): its float at rest is the page's (CSS), so a card's icon costs nothing while it sits there. */

/** The props a card can wear as its icon. */
export type PropIcon = 'coin' | 'tag' | 'pad' | 'star' | 'pin';
const ICONS: PropIcon[] = ['coin', 'tag', 'pad', 'star', 'pin'];
export interface IconView {
  /** Settles once its shaders are compiled (see warmUp) and it draws. */
  ready: Promise<void>;
  /** Once round, with a little overshoot (a coin flips). */
  spin(): void;
  dispose(): void;
}

const putPlain: Put = (geo, mat, parent) => {
  const m = new Mesh(geo, mat);
  parent.add(m);
  return m;
};

/**
 * A star cut like a gem: each point a ridge rising to a raised middle, front and back, round a thin edge. Its
 * facets are flat (no shared vertices), so each catches the light on its own, as a polished badge's do.
 */
function facetStar(outer = 1, inner = 0.47, apex = 0.36, edge = 0.075, points = 5) {
  const ring: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / points;
    ring.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const pos: number[] = [];
  const tri = (a: number[], b: number[], c: number[]) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % ring.length];
    tri([0, 0, apex], [x0, y0, edge], [x1, y1, edge]);
    tri([0, 0, -apex], [x1, y1, -edge], [x0, y0, -edge]);
    tri([x0, y0, edge], [x0, y0, -edge], [x1, y1, -edge]);
    tri([x0, y0, edge], [x1, y1, -edge], [x1, y1, edge]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

/** An icon's prop, modelled. */
export function iconModel(name: PropIcon, k: Kit) {
  const model = new Group();
  if (name === 'coin') model.add(coinModel(putPlain, k));
  else if (name === 'tag') model.add(tagModel(putPlain, k));
  else if (name === 'pin') model.add(pinModel(putPlain, k));
  else if (name === 'pad') padModel(putPlain, k, model);
  else putPlain(k.geo.star, k.mat.starTop, model).scale.set(1, 1, 0.6);
  return model;
}

/**
 * An icon in a cafe's own colour (its palette's accent), made of what such a thing is made of, rather than one
 * glossy paint: the coin gold metal, brushed, with its star and ring polished; the price tag a satin lacquer
 * with its % in ink and a gold eyelet round the hole; the rating star a gold one cut like a gem; the pin
 * lacquered with a warm white dot; the game pad soft-touch graphite with keys in its shades and the colour.
 * Every gold is the accent as metal. They're copies of the kit's materials: the mascot and other icons keep theirs.
 */
function tintIcon(model: Object3D, { mat: m, geo: g, tex: t }: Kit, tint: string, name: PropIcon) {
  const { h, s, l } = new Color(tint).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
  const hsl = (c: Color, sat: number, light: number) => c.setHSL(h, clamp(sat, 0, 1), clamp(light, 0, 0.9), SRGBColorSpace);
  /** The accent as metal: brushed (rougher) or polished, a touch lighter or deeper. */
  const gold = (rough: number, lift = 0) => phys({ metalness: 1, roughness: rough, color: hsl(new Color(), s * 0.9, l * 0.94 + lift) });
  const swap = new Map<Material, Material>();
  if (name === 'coin') {
    const coin = (m.coin as MeshPhysicalMaterial).clone();
    hsl(coin.color, s * 0.9, l * 0.9);
    coin.metalness = 1;
    coin.roughness = 0.36;
    coin.clearcoat = 0;
    swap.set(m.coin, coin);
    swap.set(m.white, gold(0.14, 0.06));
    swap.set(m.pale, gold(0.18));
  } else if (name === 'tag' || name === 'pin') {
    const lacquer = (m.blue as MeshPhysicalMaterial).clone();
    hsl(lacquer.color, s, l * 0.84);
    lacquer.roughness = 0.42;
    lacquer.clearcoat = 0.55;
    lacquer.clearcoatRoughness = 0.24;
    swap.set(m.blue, lacquer);
    swap.set(m.white, name === 'tag'
      ? phys({ color: '#1B1A18', roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.2 })
      : phys({ color: '#FFFCF5', roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15 }));
  } else if (name === 'pad') {
    const pad = (m.pad as MeshPhysicalMaterial).clone();
    pad.color.set('#26272B');
    pad.roughness = 0.58;
    pad.clearcoat = 0.18;
    pad.clearcoatRoughness = 0.4;
    pad.bumpMap = t.grain;
    pad.bumpScale = 0.02;
    swap.set(m.pad, pad);
    swap.set(m.padKey, phys({ color: '#3B3D42', roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.2 }));
    swap.set(m.slot, phys({ color: '#141518', roughness: 0.6 }));
    const key = (light: number) => phys({ color: hsl(new Color(), s, light), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 });
    swap.set(m.btnA, key(l * 0.9));
    swap.set(m.btnB, phys({ color: '#D9D4CA', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 }));
    swap.set(m.btnC, key(l * 0.7));
  } else if (name === 'star') {
    swap.set(m.starTop, gold(0.2, 0.02));
  }
  model.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const was = mesh.material as Material;
    const to = swap.get(was);
    if (to) mesh.material = to;
    // The gem-cut star in place of the puffed one (built once, kept with the kit's shapes).
    if (name === 'star' && was === m.starTop) {
      g.facetStar ??= facetStar();
      mesh.geometry = g.facetStar;
      mesh.scale.set(1, 1, 1);
    }
  });
  if (name === 'tag') {
    // A gold eyelet round the hole, on both faces.
    const body = model.getObjectByProperty('material', swap.get(m.blue)) as Mesh | undefined;
    g.eyelet ??= new TorusGeometry(0.034, 0.0075, 12, 40);
    const ring = gold(0.16, 0.04);
    for (const z of [0.021, -0.021]) {
      const e = new Mesh(g.eyelet, ring);
      e.position.set(0, 0.305, z);
      body?.parent?.add(e);
    }
  }
}

/** Props in a cafe's colours, each made once: every copy shares its shapes and materials, so its shaders stay in for the next. */
const tinted = new Map<string, Object3D>();
/** A copy of the prop `name` in `tint`. The first time, `make` models it and it's coloured as `like` is. */
export function tintedProp(name: string, tint: string, like: PropIcon, make: () => Object3D) {
  let model = tinted.get(name + tint);
  if (!model) {
    model = make();
    tintIcon(model, kit(), tint, like);
    tinted.set(name + tint, model);
  }
  return model.clone();
}

/** An icon's studio: the mascot's surroundings, a key light and a rim light, and no shadow; in a cafe's own
    colours, the neutral one (iconEnv) and white light, so nothing picks up the mascot's blue. */
export function iconStudio(scene: Scene, tinted = false) {
  const e = engine() as Engine;
  if (tinted) e.warm ??= iconEnv(e.renderer);
  scene.environment = tinted ? (e.warm as Texture) : e.env;
  const key = new DirectionalLight(tinted ? '#FFF8EE' : '#FFFFFF', tinted ? 1.6 : 1.7);
  key.position.set(2.2, 3.4, 4.2);
  const rim = new DirectionalLight(tinted ? '#FFFFFF' : '#DCEBFF', tinted ? 0.9 : 1.2);
  rim.position.set(-3, 2, -3.5);
  scene.add(key, rim);
}

/** Every icon in one studio, for compiling their shaders ahead (warmUp). */
function iconScene() {
  const scene = new Scene();
  iconStudio(scene);
  const k = kit();
  ICONS.forEach((name, i) => scene.add(iconModel(name, k).translateX((i - 2) * 0.8)));
  const camera = new PerspectiveCamera(30, 1, 0.05, 40);
  camera.position.set(0, 0, 6);
  return { scene, camera };
}

/** Each icon at rest (x, y, z), turned to show it's solid: the coin's reeded edge, the pad from above. */
const ICON_REST: Record<PropIcon, [number, number, number]> = {
  coin: [0.1, -0.55, 0.08],
  tag: [0.05, -0.45, -0.22],
  pad: [-0.6, 0.2, -0.1],
  star: [0.18, -0.45, 0.14],
  pin: [0.14, -0.62, 0],
};
const SPIN_MS = 1100;

class Icon implements Drawable, IconView {
  scene = new Scene();
  camera = new PerspectiveCamera(22, 1, 0.05, 40);
  ctx: CanvasRenderingContext2D;
  turner = new Group();
  rest: [number, number, number];
  /** Half the size it needs to fit, whichever way it's turned. */
  fit = 1;
  pw = 0;
  ph = 0;
  visible = true;
  dirty = true;
  reduced: boolean;
  /** Its shaders still compiling (warmUp): nothing's drawn till they're in. */
  cold = false;
  ready: Promise<void>;
  spinAt = -1e9;
  wasSpinning = false;
  ro: ResizeObserver;
  io: IntersectionObserver;

  constructor(
    public cv: HTMLCanvasElement,
    public box: HTMLElement,
    private name: PropIcon,
    private onLost: () => void,
    private tint?: string,
  ) {
    this.ctx = cv.getContext('2d') as CanvasRenderingContext2D;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.rest = ICON_REST[name];
    const warm = tint ? tintsWarm.has(name) : iconsWarm;
    if (warm) this.build();
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(box);
    this.io = new IntersectionObserver(
      ([e]) => {
        this.visible = e.isIntersecting;
        if (this.visible) {
          this.dirty = true;
          kick();
        }
      },
      { rootMargin: '80px' },
    );
    this.io.observe(cv);
    this.measure();
    live.add(this);
    if (warm) {
      // Drawn now, before the browser paints.
      this.ready = Promise.resolve();
      this.step(performance.now());
    } else {
      this.cold = true;
      this.ready = this.start().catch(() => this.lost());
    }
  }

  /** Its model, in its studio. */
  private build() {
    const { name, tint } = this;
    iconStudio(this.scene, !!tint);
    const model = tint ? tintedProp(name, tint, name, () => iconModel(name, kit())) : iconModel(name, kit());
    // Centred on its middle, so it turns in place.
    const b = new Box3().setFromObject(model);
    model.position.sub(b.getCenter(new Vector3()));
    const h = b.getSize(new Vector3()).multiplyScalar(0.5);
    this.fit = 1.08 * Math.max(Math.hypot(h.x, h.z), Math.hypot(h.y, h.z));
    this.turner.add(model);
    this.turner.rotation.set(...this.rest);
    this.scene.add(this.turner);
  }

  /** The first like it: nothing's drawn till its shaders are in, and none of that holds up the page (the welcome's hop, a
      card opening): its flat icon shows meanwhile. */
  private async start() {
    const { name, tint } = this;
    await (tint ? warmTints() : warmIcons());
    await pageStill();
    if (!live.has(this) || !engine()) return;
    this.build();
    this.measure();
    if (tint && !tintsWarm.has(name)) {
      await compiled(this.scene, this.camera);
      if (!live.has(this) || !engine()) return;
      tintsWarm.add(name);
    }
    this.cold = false;
    this.dirty = true;
    this.step(performance.now());
  }

  measure() {
    const w = this.box.clientWidth, h = this.box.clientHeight;
    if (!w || !h) {
      this.pw = this.ph = 0;
      return;
    }
    const k = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * k), ph = Math.round(h * k);
    if (pw !== this.pw || ph !== this.ph) {
      this.pw = this.cv.width = pw;
      this.ph = this.cv.height = ph;
    }
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.position.set(0, 0, this.fit / (Math.tan((this.camera.fov / 2) * DEG) * Math.min(1, aspect)));
    this.camera.updateProjectionMatrix();
    this.dirty = true;
    kick();
  }

  step(now: number) {
    if (this.cold || !this.visible || !this.pw) return false;
    const u = (now - this.spinAt) / SPIN_MS;
    const spinning = !this.reduced && u >= 0 && u < 1;
    if (!spinning && !this.dirty && !this.wasSpinning) return false;
    this.wasSpinning = spinning;
    const [x, y, z] = this.rest;
    const turn = spinning ? kf([[0, 0], [0.62, TAU + 0.3], [0.8, TAU - 0.09], [0.92, TAU + 0.03], [1, TAU]], u) : 0;
    this.turner.rotation.set(x, y + turn, z);
    this.turner.position.y = spinning ? 0.1 * this.fit * Math.sin(Math.PI * Math.min(1, u / 0.62)) : 0;
    this.draw();
    this.dirty = false;
    return spinning;
  }

  draw() {
    const e = engine();
    if (!e || !this.pw || !this.ph) return;
    const { renderer } = e;
    const w = this.pw, h = this.ph;
    if (w > e.w || h > e.h) {
      e.w = Math.max(e.w, w);
      e.h = Math.max(e.h, h);
      renderer.setSize(e.w, e.h, false);
    }
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    renderer.render(this.scene, this.camera);
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(renderer.domElement, 0, e.h - h, w, h, 0, 0, w, h);
  }

  spin() {
    if (this.reduced || performance.now() - this.spinAt < SPIN_MS) return;
    this.spinAt = performance.now();
    kick();
  }

  lost() {
    this.dispose();
    this.onLost();
  }

  dispose() {
    live.delete(this);
    this.ro.disconnect();
    this.io.disconnect();
    this.scene.clear();
  }
}

/**
 * Draws the prop `name` on its own on `cv`, sized to `box`: a card's icon, in `tint` (a #RRGGBB colour) in place
 * of Grabbit's blue where it's given. Null if 3D can't be drawn here.
 */
export function mountProp(cv: HTMLCanvasElement, box: HTMLElement, name: PropIcon, onLost: () => void, tint?: string): IconView | null {
  if (!engine()) return null;
  try {
    return new Icon(cv, box, name, onLost, tint);
  } catch {
    return null;
  }
}
