/**
 * The Hims Cafe's yak, alive: the parts of it (yakModel.ts) put together, lit, and moved. YakMascot imports this
 * dynamically, so a page's first paint never waits for it; its picture stands in until then.
 *
 * It shares the bunny's engine (mascot3d.ts): one WebGL renderer and one frame loop for the page, however many mascots
 * and card icons are on it. Each frame is drawn into a corner of that renderer and copied onto the yak's own canvas.
 *
 * It's kept light, since it stands on a phone's menu. The model is built a few milliseconds at a time with the page let
 * in between, its shaders compile on the browser's own threads, its light is worked out rather than rendered, and at
 * rest it draws every other frame, none while the page scrolls or it's out of sight.
 *
 * Moving, it's one soft body: everything it does (a hop, a shake, being picked up) is a push on springs of its own in its
 * ears, its scarf and its coat, so they trail and settle after it. At rest it breathes, sways, blinks, flicks an ear,
 * swishes its tail and looks at you, or at the pointer. With motion reduced it holds still.
 */
import {
  BufferAttribute, BufferGeometry, CustomBlending, DirectionalLight, DstAlphaFactor, Group, InterleavedBuffer, InterleavedBufferAttribute, LightProbe,
  type Material, Mesh, MeshDepthMaterial, Object3D, OneFactor, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, SphericalHarmonics3, TorusGeometry,
  Vector3, ZeroFactor,
} from 'three';
import type { MascotPose } from './GrabbitMascot';
import {
  BLEED, compiled, type Drawable, drawAll, engine, FLICK, iconModel, iconStudio, inSlices, kf, kick, kit as iconKit, listen, live, type MascotView, type MountOptions,
  pageStill, pointAt, pointer, type PropIcon, SLOP, Spring, tintedProp, tintsWarm, turnOver, views, warmTints,
} from './mascot3d';
import { buildSteps, EYE, type Finish, type YakKit } from './yakModel';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: number, b: number) => a + Math.random() * (b - a);
const Y = new Vector3(0, 1, 0);

/* ── Its light ────────────────────────────────────────────────────────────────────────────────────── */

/** The studio it stands in: a broad warm softbox up to the left, a paler one to the right, a strip behind either shoulder,
    light from above and a cream floor sending some back up. Each a panel w by h at a place, turned to the yak. */
const PANELS: { at: [number, number, number]; w: number; h: number; c: [number, number, number] }[] = [
  { at: [-6, 6, 10], w: 11, h: 9, c: [4.6, 4.4, 4.1] },
  { at: [8, 2, 9], w: 10, h: 9, c: [2.4, 2.35, 2.3] },
  { at: [-9, 4, -7], w: 4, h: 10, c: [4.2, 3.9, 3.5] },
  { at: [9, 4, -7], w: 4, h: 10, c: [4.2, 3.9, 3.5] },
  { at: [0, 12, 0], w: 12, h: 12, c: [1.3, 1.27, 1.24] },
  { at: [0, -8, 3], w: 18, h: 18, c: [1.5, 1.38, 1.2] },
];
const ROOM: [number, number, number] = [0.8, 0.77, 0.73];

/** The light of all that from every side, as a light probe: looked up in a couple of thousand directions and summed. It's
    what an environment map would give something as soft as its coat, without one to render or its shaders to compile. */
function studioLight() {
  const sh = new SphericalHarmonics3(), basis = new Array<number>(9), N = 2400;
  const panels = PANELS.map(({ at, w, h, c }) => {
    const o = new Object3D();
    o.position.set(...at);
    o.lookAt(0, 1, 0);
    o.updateMatrixWorld();
    return { inv: o.matrixWorld.clone().invert(), w, h, c: new Vector3(...c) };
  });
  const d = new Vector3(), from = new Vector3(), to = new Vector3(), seen = new Vector3();
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    d.set(Math.cos(a) * r, y, Math.sin(a) * r);
    seen.set(...ROOM);
    let near = Infinity;
    for (const p of panels) {
      from.set(0, 0, 0).applyMatrix4(p.inv);
      to.copy(d).applyMatrix4(p.inv).sub(from);
      const t = -from.z / to.z;
      if (t > 0 && t < near && Math.abs(from.x + to.x * t) < p.w / 2 && Math.abs(from.y + to.y * t) < p.h / 2) {
        near = t;
        seen.copy(p.c);
      }
    }
    SphericalHarmonics3.getBasisAt(d, basis);
    sh.coefficients.forEach((k, j) => k.addScaledVector(seen, (basis[j] * 4 * Math.PI) / N));
  }
  return sh;
}
let probe: SphericalHarmonics3 | null = null;

/** Lights `scene`: the studio all round, a key light with soft shadows, and one behind either shoulder to edge its coat.
    Returns the key light. */
export function lights(scene: Scene) {
  probe ??= studioLight();
  const key = new DirectionalLight('#FFF6EA', 1.3);
  key.position.set(-2.8, 4.2, 6);
  key.target.position.set(0, 1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.9, bottom: -1.7, near: 3, far: 12 });
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  // Drawn again when it has moved enough to tell (Yak.draw).
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  const left = new DirectionalLight('#FFE2BE', 2.6);
  left.position.set(-4, 3, -4);
  const right = new DirectionalLight('#FFE9CF', 1.2);
  right.position.set(4.5, 3.4, -3.6);
  scene.add(new LightProbe(probe, 0.8), key, key.target, left, right);
  return key;
}

/* ── Its surfaces ─────────────────────────────────────────────────────────────────────────────────── */

/** What a surface does with the light besides being matt (Finish, in yakModel): down catching it along the edge, and polish,
    a soft highlight from the big softbox. And vertex colours come as square roots (yakModel): squared back. */
const FINISH = `{
  vec3 eye = normalize(vViewPosition);
  float edge = pow(1. - clamp(dot(normal, eye), 0., 1.), 3.);
  float box = pow(max(dot(reflect(-eye, normal), vec3(-.4575, .4575, .7625)), 0.), uFinish.z);
  outgoingLight += diffuseColor.rgb * (uFinish.x * edge) + vec3(1., .97, .93) * (uFinish.y * box * (.25 + .75 * edge));
}
#include <opaque_fragment>`;
const SQUARED = '#include <color_vertex>\nvColor.rgb *= vColor.rgb;';
const finishOf = (m: Material) => ({ value: new Vector3(...(m.userData.finish as Finish)) });
function finished(m: Material) {
  const uFinish = finishOf(m);
  m.onBeforeCompile = (s) => {
    s.uniforms.uFinish = uFinish;
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', SQUARED);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFinish;').replace('#include <opaque_fragment>', FINISH);
  };
  return m;
}
/** The coat's material, each part's locks swinging by a push of its own. Its map is the painted tufts (yakModel): red how
    light each hair is, green where there is one, blue the ones that catch the light. A lock is cut at
    its own edges (a dot half off one reads the next tuft's hair), and one seen edge on is left out: both would leave specks. */
function swaying(m: Material, push: { value: Vector3 }) {
  const own = m.clone(), uFinish = finishOf(m);
  own.onBeforeCompile = (s) => {
    s.uniforms.uPush = push;
    s.uniforms.uFinish = uFinish;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 lay;\nuniform vec3 uPush;\nvarying vec2 vLay;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += uPush * lay.z;\nvLay = lay.xy;')
      .replace('#include <color_vertex>', SQUARED);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uFinish;\nvarying vec2 vLay;')
      .replace('#include <map_fragment>', `vec4 tuft = texture2D(map, vMapUv);
diffuseColor.a = smoothstep(.16, .8, tuft.g);
if (diffuseColor.a < .2 || abs(vLay.x) > .985 || vLay.y > .995 || length(vec2(dFdx(vMapUv.x), dFdy(vMapUv.x))) > .07) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb = pow(diffuseColor.rgb * (.2 + 1.6 * tuft.r), vec3(1. - tuft.b * (.1 + .16 * vLay.y)));`)
      .replace('#include <opaque_fragment>', FINISH);
  };
  return own;
}

/** Over the whole picture once its solid parts are in: every sample a hair took, however thin the hair, made fully solid
    (its alpha doubled, four times over), so the page never shows through the coat. What fades (its shadow) comes after. */
export function solid() {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2]);
  const m = new Mesh(geo, new ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(1.); }',
    transparent: true, depthTest: false, depthWrite: false,
    blending: CustomBlending, blendSrc: ZeroFactor, blendDst: OneFactor, blendSrcAlpha: DstAlphaFactor, blendDstAlpha: OneFactor,
  }));
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

/* ── Its parts, in their places ───────────────────────────────────────────────────────────────────── */

let K: YakKit | null = null;
function finish(k: YakKit) {
  for (const name of ['face', 'skin', 'horn', 'hoof', 'wet', 'ink', 'eye', 'knit', 'yarn', 'heart'] as const) finished(k.mat[name]);
  return (K = k);
}
/** The parts, all at once (for the tools that draw its stills). */
export function kitNow() {
  if (K) return K;
  const steps = buildSteps();
  for (let s = steps.next(); ; s = steps.next()) if (s.done) return finish(s.value);
}

interface YakEye {
  side: 1 | -1;
  root: Group;
  look: Group;
  lid: Group;
  /** All of an open eye, and the arch it makes shut in a smile. */
  open: Object3D[];
  beam: Mesh;
  brow: Group;
}
/** Its turns at rest: the picture's own pose. Everything it does is added to these. */
const REST = { body: 42 * DEG, neck: 24 * DEG, endA: [-0.1, -0.1, -0.07], endB: [-0.08, 0.2, 0.3], ear: [0.1, -0.25, 0], look: [-0.09, -0.5], lid: -96 * DEG } as const;
/** How far down its chest the head turns from, and the scarf ends' fringes hang from. */
const NECK = new Vector3(0.085, 1.2, 0.12), HEM = { a: 0.35, b: 0.31 };

/** Everything in its place. */
export function rig() {
  const { geo: g, mat: m } = kitNow();
  const plain = new MeshDepthMaterial();
  const mesh = (geo: BufferGeometry, mat: Material, parent: Object3D, cast = true) => {
    const o = new Mesh(geo, mat);
    o.castShadow = cast;
    o.receiveShadow = true;
    // Its locks cast their shadows whole: no picture to look up.
    o.customDepthMaterial = plain;
    parent.add(o);
    return o;
  };
  const group = (parent: Object3D, x = 0, y = 0, z = 0) => {
    const o = new Group();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const root = new Group();
  root.position.set(0.04, 0, 0);
  const push = { body: { value: new Vector3() }, head: { value: new Vector3() }, tail: { value: new Vector3() }, ear: { value: new Vector3() } };

  const body = group(root, -0.125, 0, -0.03);
  body.rotation.y = REST.body;
  // What its breath fills: all but its hooves.
  const torso = group(body);
  const coat = swaying(m.fur, push.body), mane = swaying(m.fur, push.head), lug = swaying(m.fur, push.ear);
  mesh(g.under, coat, torso);
  mesh(g.coat, coat, torso);
  mesh(g.hooves, m.hoof, body);
  const tail = group(torso, 0, 0.88, -0.6);
  mesh(g.tail, swaying(m.fur, push.tail), tail);

  const neck = group(root, 0.085, 1.13, 0.2);
  neck.rotation.y = REST.neck;
  mesh(g.wraps, m.knit, neck);
  const ends = ([['endA', 'fringeA', [0.155, -0.14, 0.425], REST.endA, HEM.a], ['endB', 'fringeB', [0.4, -0.06, 0.3], REST.endB, HEM.b]] as const).map(
    ([cloth, tassels, at, turn, hem]) => {
      const end = group(neck, ...at);
      end.rotation.set(turn[0], turn[1], turn[2]);
      mesh(g[cloth], m.knit, end);
      // Its fringe swings on from the hem.
      const fringe = group(end, 0, -hem, 0);
      mesh(g[tassels], m.yarn, fringe).position.y = hem;
      return { end, fringe };
    },
  );

  // The head turns about the top of its neck.
  const nod = group(root, NECK.x, NECK.y, NECK.z);
  nod.rotation.order = 'YXZ';
  const head = group(nod, 0.137 - NECK.x, 1.665 - NECK.y, 0.32 - NECK.z);
  head.rotation.set(0.04, 0.12, 0.13, 'YXZ');
  mesh(g.scalp, mane, head);
  mesh(g.face, m.face, head);
  mesh(g.mop, mane, head);
  const mouth = mesh(mouthOf(g.mouthOpen), m.skin, head);
  const tongue = mesh(g.tongue, m.wet, head, false);
  tongue.position.set(0, -0.312, 0.535);
  mesh(g.ink, m.ink, head, false);
  mesh(g.horns, m.horn, head).rotation.z = -0.07;
  const ears = ([-1, 1] as const).map((s) => {
    const e = group(head, s * 0.5, -0.03, -0.03);
    e.rotation.set(REST.ear[0], s * REST.ear[1], REST.ear[2]);
    const side = group(e);
    side.scale.x = s;
    mesh(g.earSkin, m.skin, side);
    mesh(g.earFur, lug, side);
    return e;
  });
  const eyes: YakEye[] = ([-1, 1] as const).map((s) => {
    const brow = group(head);
    brow.scale.x = s;
    mesh(g.brow, m.ink, brow, false);
    const r = group(head, s * EYE.x, EYE.y, 0.368);
    r.rotation.set(0, s * 0.3, 0, 'YXZ');
    r.scale.set(EYE.rx, EYE.ry, EYE.rz);
    const ring = mesh(g.ring, m.ink, r, false);
    ring.scale.set(1.13, 1.12, 0.86);
    ring.position.set(s * 0.09, 0.12, -0.02);
    const look = group(r);
    look.rotation.order = 'YXZ';
    look.rotation.set(REST.look[0], s * REST.look[1], 0);
    mesh(g.eye, m.eye, look, false);
    const lid = group(r);
    mesh(g.lid, m.skin, lid, false);
    mesh(g.lash, m.ink, lid, false);
    lid.rotation.x = REST.lid;
    const beam = mesh(g.beam, m.ink, r, false);
    beam.visible = false;
    const shine = ([[0.4, 0.44, 0.2], [-0.1, -0.5, 0.05]] as const).map(([x, y, k]) => {
      const c = mesh(g.glint, m.glint, r, false);
      const d = new Vector3(s * -x, y, 1).normalize();
      c.position.copy(d).multiplyScalar(1.012);
      c.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), d);
      c.scale.setScalar(k);
      return c;
    });
    return { side: s, root: r, look, lid, open: [ring, look, ...shine], beam, brow };
  });
  return { root, body, torso, tail, neck, ends, nod, head, ears, eyes, mouth, tongue, push };
}

/** A mouth of a yak's own, to be opened and shut (mouthTo): its shape copied, the rest of it shared. */
function mouthOf(from: BufferGeometry) {
  const geo = new BufferGeometry();
  const nor = from.attributes.normal as InterleavedBufferAttribute;
  geo.setAttribute('position', new BufferAttribute((from.attributes.position.array as Float32Array).slice(), 3));
  geo.setAttribute('normal', new InterleavedBufferAttribute(new InterleavedBuffer((nor.data.array as Int8Array).slice(), 4), 3, 0, true));
  geo.setAttribute('color', from.attributes.color);
  geo.setAttribute('uv', from.attributes.uv);
  geo.setIndex(from.index);
  geo.boundingSphere = from.boundingSphere;
  return geo;
}
/** Puts `mouth` `k` of the way from its open smile (0) to shut (1). */
export function mouthTo(mouth: Mesh, k: number) {
  const { mouthOpen: a, mouthShut: b } = kitNow().geo;
  const mix = (to: ArrayLike<number>, x: ArrayLike<number>, y: ArrayLike<number>) => {
    for (let i = 0; i < to.length; i++) (to as Float32Array)[i] = x[i] + (y[i] - x[i]) * k;
  };
  const pos = mouth.geometry.attributes.position as BufferAttribute;
  mix(pos.array, a.attributes.position.array, b.attributes.position.array);
  pos.needsUpdate = true;
  const bytes = (g: BufferGeometry) => (g.attributes.normal as InterleavedBufferAttribute).data;
  mix(bytes(mouth.geometry).array, bytes(a).array, bytes(b).array);
  bytes(mouth.geometry).needsUpdate = true;
}

/* ── A stage for it: the yak, its light and its shadow on the floor ───────────────────────────────── */

/** Where it's seen from: a little above its eyes' height, and far off, as the picture is. */
const DIST = 11, ELEV = 2 * DEG, AIM = 1.18;

function makeStage() {
  const scene = new Scene();
  const y = rig();
  // Picked up and pulled about; turned; off the ground: about the floor under it.
  const grab = new Group(), turn = new Group(), hop = new Group();
  grab.add(turn);
  turn.add(hop);
  hop.add(y.root);
  const key = lights(scene);
  const { geo, mat } = kitNow();
  // Its shadow on the floor: a wide soft one, and a darker one close in under its hooves. Upright, behind it, as so low
  // down a floor is seen edge on; that far back, it's this low to meet the hooves.
  const floor = new PlaneGeometry(1, 1);
  const shade = ([[2.35, 0.34, 0.22], [1.75, 0.17, 0.3]] as const).map(([w, h, a]) => {
    const s = new Mesh(floor, mat.shadow.clone());
    s.scale.set(w, h, 1);
    s.position.set(-0.03, -0.125, -1.1);
    s.renderOrder = -5;
    s.userData = { w, h, a };
    (s.material as Material).opacity = a;
    return s;
  });
  const hearts = [0, 1, 2].map(() => {
    const h = new Mesh(geo.heart, mat.heart);
    h.visible = false;
    return h;
  });
  scene.add(grab, solid(), ...shade, ...hearts);
  const camera = new PerspectiveCamera(13, 240 / 260, 4, 20);
  camera.position.set(0, AIM + DIST * Math.sin(ELEV), DIST * Math.cos(ELEV));
  camera.lookAt(0, AIM, 0);
  return { scene, camera, y, grab, turn, hop, key, shade, hearts };
}
export type Stage = ReturnType<typeof makeStage>;
/** Stages no yak is on, kept for the next one: a page shows one or two at a time, and making one again would cost more. */
const spare: Stage[] = [];

/** Frames `camera` on a box `bw` by `bh`: the picture's 240 by 260 fitted into it, and the canvas reaching past it all round. */
function frameOn(camera: PerspectiveCamera, bw: number, bh: number) {
  const s = Math.min(bw / 240, bh / 260);
  camera.fov = (2 * Math.atan((bh * (1 + 2 * BLEED)) / 2 / (100 * s) / DIST)) / DEG;
  camera.aspect = bw / bh;
  camera.updateProjectionMatrix();
}

/* ── Getting it ready ─────────────────────────────────────────────────────────────────────────────── */

let warm = false;
let warming: Promise<void> | null = null;
/** Builds the yak, compiles its shaders and draws it once where no one sees it, the page carrying on meanwhile. Every yak
    after that is drawn at once. */
export function prepare() {
  return (warming ??= (async () => {
    const steps = buildSteps();
    await inSlices(() => {
      const s = steps.next();
      if (s.done) finish(s.value);
      return !!s.done;
    });
    await pageStill();
    const e = engine();
    if (!e) return;
    const st = makeStage();
    await turnOver();
    await compiled(st.scene, st.camera);
    if (!engine()) return;
    drawAll(e.renderer, st.scene, st.camera);
    spare.push(st);
    warm = true;
  })().catch(() => undefined));
}

/* ── What it stands beside, in some places ────────────────────────────────────────────────────────── */

/** What each place shows beside it: the same models as the cards' icons, in the cafe's own colour. */
type Prop = PropIcon | 'signal';
const BESIDE: Partial<Record<MascotPose, Prop>> = { games: 'pad', feedback: 'star', directions: 'pin', rewards: 'coin', offers: 'tag', wifi: 'signal' };
/** How each is turned (the coin to the big light, so it's bright), how tall it stands, and where. */
const TURNED: Record<Prop, [number, number, number]> = {
  coin: [-0.26, 0.24, 0.08], tag: [0.05, -0.4, -0.2], pad: [-0.75, 0.2, -0.12], star: [0.1, -0.4, 0.14], pin: [0.1, -0.5, 0], signal: [0, -0.35, 0.1],
};
const PROP = { tall: 0.5, x: 1.02, y: 0.86, z: 0.8 };
interface Beside {
  name: Prop;
  scene: Scene;
  turner: Group;
  size: number;
}
/** The Wi-Fi sign, which no card's icon is modelled for: three arcs over a dot, plump as the rest. */
function signalModel() {
  const model = new Group(), paint = iconKit().mat.blue;
  model.add(new Mesh(new SphereGeometry(0.075, 24, 18), paint));
  for (const r of [0.22, 0.38, 0.54]) {
    const arc = new Mesh(new TorusGeometry(r, 0.052, 14, 40, Math.PI / 2), paint);
    arc.rotation.z = Math.PI / 4;
    for (const a of [0, Math.PI / 2]) {
      const end = new Mesh(new SphereGeometry(0.052, 14, 10), paint);
      end.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      arc.add(end);
    }
    model.add(arc);
  }
  return model;
}
/** It's drawn on its own over the yak, in the icons' own studio, so it runs on the shaders the cards' icons already have. */
function makeBeside(name: Prop, tint: string): Beside {
  const scene = new Scene();
  iconStudio(scene, true);
  const model = name === 'signal' ? tintedProp(name, tint, 'pin', signalModel) : tintedProp(name, tint, name, () => iconModel(name, iconKit()));
  const turner = new Group();
  turner.add(model);
  scene.add(turner);
  // About its middle, whatever it is.
  const box = { lo: new Vector3(Infinity, Infinity, Infinity), hi: new Vector3(-Infinity, -Infinity, -Infinity) };
  model.updateMatrixWorld(true);
  const p = new Vector3();
  model.traverse((o) => {
    const at = ((o as Mesh).geometry as BufferGeometry | undefined)?.attributes.position;
    for (let i = 0; at && i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
      box.lo.min(p);
      box.hi.max(p);
    }
  });
  model.position.sub(box.lo.clone().add(box.hi).multiplyScalar(0.5));
  const d = box.hi.clone().sub(box.lo);
  return { name, scene, turner, size: PROP.tall / Math.max(d.y, d.x * 0.85) };
}

/* ── How it moves ─────────────────────────────────────────────────────────────────────────────────── */

/** A jump, `u` of the way through: how high (0 to 1), and how squashed (below 0) or stretched (above) it is on the way. */
function leap(u: number) {
  const s = clamp((u - 0.2) / 0.52);
  return { y: 4 * s * (1 - s), k: kf([[0, 0], [0.13, -1], [0.24, 0.8], [0.46, 0.05], [0.69, 0.5], [0.78, -1.1], [0.89, 0.35], [1, 0]], u) };
}
/** For joy: a big one, then a little one out of its landing. Down from the big one (joy() settles) by JOY_DOWN. */
const JOY_MS = 1120, JOY_TURN = 0.62, JOY_DOWN = JOY_TURN * 0.76;
function joyLeap(u: number) {
  if (u < JOY_TURN) {
    const a = leap(u / JOY_TURN);
    return { y: 0.33 * a.y, k: 1.3 * a.k };
  }
  const b = leap((u - JOY_TURN) / (1 - JOY_TURN));
  return { y: 0.1 * b.y, k: 0.7 * b.k };
}
const HOP = { big: { ms: 680, high: 0.3, give: 1 }, small: { ms: 500, high: 0.14, give: 0.75 } };
const HEART_MS = 1250, WINK_MS = 980, GREET_MS = 1700, FLICK_MS = 430;
/** How much sharper than the screen it's drawn when it's small (fine hair breaks up drawn dot for dot), and how much less it
    settles for on a phone that can't keep up. */
const FINE = 760, EASIER = [1, 0.78, 0.6];
let slow = 0;
/** When the page last scrolled: at rest it holds still for that. */
let scrolledAt = -1e9;
let hearing = false;
function hearScroll() {
  if (hearing) return;
  hearing = true;
  window.addEventListener('scroll', () => (scrolledAt = performance.now()), { passive: true, capture: true });
}

const NEVER = -1e9;
class Yak implements Drawable, MascotView {
  ctx: CanvasRenderingContext2D;
  /** Where it stands: none until it's ready. */
  st: Stage | null = null;
  ready: Promise<void>;
  /** Its canvas, in dots, and how much bigger than that it's drawn. */
  pw = 0;
  ph = 0;
  fine = 1;
  visible = true;
  dirty = true;
  gone = false;
  reduced: boolean;
  /** When it was last drawn; when the last frame was, and how many of late came slowly. */
  last = 0;
  tick = 0;
  late = 0;
  count = 0;
  /** Its own time, in ms: it runs with the frames it draws, a slow one counting for no more than 50, so that a stall holds
      a jump up rather than skipping some of it. Every `…At` and `…Until` below is on it. */
  clock = 0;

  pose: MascotPose;
  still: boolean;
  sp = {
    gx: new Spring(0), gy: new Spring(0), hx: new Spring(0), hy: new Spring(0),
    px: new Spring(0), py: new Spring(0), spin: new Spring(0), held: new Spring(0),
    perk: new Spring(0), happy: new Spring(0), shut: new Spring(0), brow: new Spring(0), tilt: new Spring(0), wag: new Spring(0),
    earL: new Spring(0), earR: new Spring(0), lag: new Spring(0), side: new Spring(0),
    aX: new Spring(0), aZ: new Spring(0), bX: new Spring(0), bZ: new Spring(0), aF: new Spring(0), bF: new Spring(0),
    beside: new Spring(0),
  };
  grab = { id: -1, x0: 0, y0: 0, x: 0, y: 0, moved: false, vx: 0, lx: 0, lt: 0 };
  spinTo = 0;
  noClickUntil = 0;
  hover = false;
  hopAt = NEVER;
  hopKind: keyof typeof HOP = 'small';
  joyAt = NEVER;
  joyDone: (() => void) | null = null;
  landAt = NEVER;
  heartsAt = NEVER;
  winkAt = NEVER;
  greetAt = NEVER;
  blinkAt = NEVER;
  nextBlink = between(1500, 3200);
  flickAt: [number, number] = [NEVER, NEVER];
  nextFlick = between(2200, 5000);
  beamUntil = 0;
  talkUntil = 0;
  busyUntil = 0;
  lookUntil = 0;
  lookAt: { x: number; y: number } | null = null;
  glance = { x: 0, y: 0, until: 0, next: between(3500, 7000) };
  /** How high it was last frame, and where: what moves pushes on its ears, scarf and coat. */
  was = { y: 0, x: 0 };
  mouthNow = 0;
  beside: Beside | null = null;
  breeze = new Vector3();

  constructor(
    public cv: HTMLCanvasElement,
    public box: HTMLElement,
    public o: MountOptions,
  ) {
    this.ctx = cv.getContext('2d') as CanvasRenderingContext2D;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pose = o.pose;
    this.still = o.still;
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(box);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    }, { rootMargin: '60px' });
    this.io.observe(cv);
    live.add(this);
    views.set(box, this);
    listen();
    hearScroll();
    box.addEventListener('pointerdown', this.onDown);
    box.addEventListener('pointermove', this.onMove);
    box.addEventListener('pointerup', this.onUp);
    box.addEventListener('pointercancel', this.onUp);
    box.addEventListener('lostpointercapture', this.onUp);
    box.addEventListener('click', this.onClick, true);
    box.addEventListener('pointerenter', this.onOver);
    box.addEventListener('pointerleave', this.onOut);
    if (warm) {
      // Its first frame now, before the browser paints.
      this.take();
      this.ready = Promise.resolve();
    } else {
      this.measure();
      this.ready = prepare().then(() => {
        if (this.gone) return;
        if (!warm) throw new Error('no 3D here');
        this.take();
      });
    }
  }
  ro: ResizeObserver;
  io: IntersectionObserver;

  /** Takes a stage, and draws its first frame: the pose its picture shows, so that one gives way to the other unseen. */
  private take() {
    this.st = spare.pop() ?? makeStage();
    this.measure();
    this.setBeside();
    this.last = this.tick = performance.now();
    this.move(0, true);
    this.draw();
    if (this.pose === 'hello' && !this.still) this.greetAt = this.clock + 350;
    if (this.pose === 'feedback') this.beamUntil = this.clock + 1800;
    this.wake();
  }
  private wake() {
    this.dirty = true;
    kick();
  }
  /** Something's going on for `ms`: every frame is drawn till then, not every other. */
  private busy(ms: number) {
    this.busyUntil = Math.max(this.busyUntil, this.clock + ms);
    this.wake();
  }

  /* ── Picking it up ── */
  /* As the bunny is (mascot3d): a press that moves picks it up, and it follows the finger; let go, it springs back, or
     spins round once if it was flicked. A press that doesn't is a tap, which the page has. */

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
    pointAt(e.clientX, e.clientY);
    this.busy(300);
  };
  private onUp = (e: PointerEvent) => {
    const g = this.grab;
    if (e.pointerId !== g.id) return;
    g.id = -1;
    if (g.moved) {
      const now = performance.now();
      delete this.box.dataset.grab;
      // The click that comes at the end of this isn't a tap.
      this.noClickUntil = now + 400;
      const stopped = now - g.lt > 90;
      if (e.type === 'pointerup' && !stopped && Math.abs(g.vx) > FLICK && Math.abs(g.x - g.x0) > 24) {
        this.spinTo += Math.sign(g.vx) * TAU;
        this.beamUntil = this.clock + 1500;
        this.o.onGrab?.('spin');
      } else this.o.onGrab?.('end');
      if (g.y - g.y0 < -this.box.clientHeight * 0.18) this.landAt = this.clock + 140;
    }
    g.moved = false;
    this.busy(1900);
  };
  private onClick = (e: MouseEvent) => {
    if (performance.now() > this.noClickUntil) return;
    this.noClickUntil = 0;
    e.stopPropagation();
    e.preventDefault();
  };
  /** A mouse over it: its ears come up, it tips its head and wags its tail. */
  private onOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    this.hover = true;
    this.busy(1200);
  };
  private onOut = () => {
    this.hover = false;
    this.busy(900);
  };

  /* ── Size ── */

  measure() {
    const bw = this.box.clientWidth, bh = this.box.clientHeight;
    if (!bw || !bh) {
      this.pw = this.ph = 0;
      return;
    }
    const cw = bw * (1 + 2 * BLEED), ch = bh * (1 + 2 * BLEED);
    const k = Math.min(window.devicePixelRatio || 1, 2, 1100 / Math.max(cw, ch));
    const pw = Math.round(cw * k), ph = Math.round(ch * k);
    if (pw !== this.pw || ph !== this.ph) {
      this.pw = this.cv.width = pw;
      this.ph = this.cv.height = ph;
    }
    this.fine = clamp(FINE / Math.max(pw, ph), 1, 2) * EASIER[slow];
    if (this.st) frameOn(this.st.camera, bw, bh);
    this.wake();
  }

  /* ── Moving ── */

  /** Where on the page its eyes are, and how wide it's drawn. */
  private face() {
    const r = this.box.getBoundingClientRect(), s = Math.min(r.width / 240, r.height / 260);
    return { x: r.left + r.width / 2 + 16 * s, y: r.top + r.height / 2 - 49 * s, w: 240 * s };
  }

  /** Moves it on by `dt` seconds (`snap`: everything where it's going, at once). */
  private move(dt: number, snap = false) {
    const st = this.st as Stage, { y } = st, sp = this.sp;
    const still = this.reduced, now = (this.clock += dt * 1000), t = now / 1000;
    const S = (s: Spring, to: number, k?: number, c?: number) => (snap || still ? s.set(to) : s.to(to, dt, k, c));
    const P = (from: number, ms: number) => (now - from) / ms;
    const wave = (hz: number, phase = 0) => (still ? 0 : Math.sin(t * hz + phase));

    /* What's going on. */
    const g = this.grab, held = g.id !== -1 && g.moved;
    const talking = now < this.talkUntil && !still;
    const joyU = P(this.joyAt, JOY_MS), joying = joyU >= 0 && joyU < 1;
    if (this.joyDone && joyU >= JOY_DOWN) {
      this.joyDone();
      this.joyDone = null;
    }
    const greetU = P(this.greetAt, GREET_MS), greeting = greetU >= 0 && greetU < 1 && !still;
    const winkU = P(this.winkAt, WINK_MS), winking = winkU >= 0 && winkU < 1 && !still;
    const beaming = now < this.beamUntil || (joying && joyU > 0.1 && joyU < 0.9);

    /* Off the ground. */
    let up = 0, give = 0, twist = 0;
    const hop = HOP[this.hopKind], hopU = P(this.hopAt, hop.ms);
    if (hopU >= 0 && hopU < 1) {
      const l = leap(hopU);
      up = hop.high * l.y;
      give = hop.give * l.k;
    }
    if (joying) {
      const l = joyLeap(joyU);
      up = l.y;
      give = l.k;
      twist = kf([[0.12, 0], [0.3, 0.3], [0.52, -0.05], [0.76, -0.12], [0.95, 0]], joyU);
    }
    const landU = P(this.landAt, 560);
    if (landU >= 0 && landU < 1) give += kf([[0, 0], [0.26, -1.15], [0.56, 0.45], [0.8, -0.14], [1, 0]], landU);
    const tall = 1 + 0.085 * give, wide = 1 / Math.sqrt(tall);
    st.hop.position.y = up;
    st.hop.scale.set(wide, tall, wide);

    /* Picked up: it leans and turns to the finger, stretches up when pulled up and squashes when pushed down. */
    const bw = this.box.clientWidth || 1, bh = this.box.clientHeight || 1;
    const pullX = held ? Math.tanh((g.x - g.x0) / (bw * 0.7)) : 0, pullY = held ? Math.tanh((g.y - g.y0) / (bh * 0.7)) : 0;
    const [pk, pc] = held ? [420, 30] : [130, 8];
    const px = S(sp.px, pullX, pk, pc), py = S(sp.py, pullY, pk, pc), hold = S(sp.held, held ? 1 : 0, 220, 24);
    const spin = S(sp.spin, this.spinTo + pullX * 0.6, held ? 300 : 64, held ? 30 : 11);
    if (!held && this.spinTo && Math.abs(spin - this.spinTo) < 0.02 && Math.abs(sp.spin.v) < 0.1) {
      sp.spin.x -= this.spinTo;
      this.spinTo = 0;
    }
    const lift = Math.max(0, -py), long = 1 - 0.15 * py;
    st.grab.position.set(0.22 * px, 0.14 * lift, 0);
    st.grab.rotation.set(0.14 * py, sp.spin.x, -0.24 * px + 0.006 * wave(0.52));
    st.grab.scale.set(1 / Math.sqrt(long), long, 1 / Math.sqrt(long));

    /* What that does to its loose parts: they trail what it does, and swing past it. */
    const height = up + 0.14 * lift, across = 0.22 * px - 0.9 * 0.24 * px;
    const vy = dt ? clamp((height - this.was.y) / dt, -4, 4) : 0, vx = dt ? clamp((across - this.was.x) / dt, -4, 4) : 0;
    this.was.y = height;
    this.was.x = across;
    const lag = S(sp.lag, vy, 260, 15), side = S(sp.side, vx, 200, 13);
    const whirl = Math.min(1, Math.abs(sp.spin.v) / 9);

    /* Where it looks: what it's asked to, then the pointer, then you, with a glance about now and then. */
    let gx = 0, gy = 0;
    const aim = (x: number, v: number) => {
      const f = this.face(), dx = x - f.x, dy = v - f.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (f.w * 0.9));
      gx = (dx / d) * k;
      gy = (dy / d) * k;
    };
    if (this.lookAt && now < this.lookUntil) aim(this.lookAt.x, this.lookAt.y);
    else if (pointer && performance.now() < pointer.until && !still) aim(pointer.x, pointer.y);
    else if (!still) {
      const a = this.glance;
      if (now > a.next) {
        a.until = now + between(900, 1700);
        a.next = a.until + between(4200, 8500);
        // To its prop, if it has one; else anywhere about.
        if (this.beside && Math.random() < 0.6) Object.assign(a, { x: 0.85, y: 0.6 });
        else Object.assign(a, { x: between(-0.65, 0.65), y: between(-0.35, 0.3) });
      }
      if (now < a.until) {
        gx = a.x;
        gy = a.y;
      }
    }
    // The eyes get there first, the head after.
    S(sp.gx, gx, 150, 23);
    S(sp.gy, gy, 150, 23);
    S(sp.hx, gx, 34, 11.5);
    S(sp.hy, gy, 34, 11.5);

    /* Its mood. */
    const perk = S(sp.perk, this.hover || greeting || winking ? 1 : talking || hold > 0.5 ? 0.5 : 0, 150, 15);
    const tilt = S(sp.tilt, winking ? 1 : this.hover ? -0.8 : greeting ? 0.55 : 0, 70, 12);
    const happy = S(sp.happy, beaming ? 1 : 0, 420, 40);
    const wag = S(sp.wag, this.hover || greeting || beaming || winking ? 1 : 0, 40, 11);
    const brow = S(sp.brow, hold > 0.5 ? 1 : perk * 0.55 + 0.3 * happy, 220, 22);

    /* Breathing, and a slow sway from side to side. */
    const br = still ? 0 : 0.5 - 0.5 * Math.cos((t * TAU) / 3.7);
    y.torso.scale.set(1 + 0.013 * br, 1 + 0.007 * br, 1 + 0.015 * br);
    st.turn.rotation.y = 0.022 * wave(0.41) + 0.07 * sp.hx.x + twist;

    /* Its head. */
    let noddy = 0;
    if (greeting) noddy = kf([[0, 0], [0.16, 0.13], [0.32, -0.05], [0.48, 0.1], [0.66, -0.02], [1, 0]], greetU);
    if (talking) noddy += 0.022 * wave(9.5) * (0.6 + 0.4 * wave(2.3));
    const dizzy = whirl * 0.05 * wave(13);
    y.nod.position.y = NECK.y + 0.012 * br;
    y.nod.rotation.set(
      0.13 * sp.hy.x + 0.02 * wave(0.83, 0.5) - 0.012 * br + noddy - 0.075 * give - 0.022 * lag - 0.05 * hold,
      0.23 * sp.hx.x + 0.042 * wave(0.62) + 0.02 * wave(1.37, 1),
      -0.05 * sp.hx.x + 0.026 * wave(0.47, 2) + 0.01 * wave(1.1) + 0.13 * tilt + 0.05 * side + dizzy,
    );
    // The scarf goes with it, a little.
    y.neck.position.y = 1.13 + 0.01 * br - 0.012 * give;
    y.neck.rotation.set(0.25 * y.nod.rotation.x, REST.neck + 0.3 * y.nod.rotation.y, 0.35 * y.nod.rotation.z);

    /* Its eyes. */
    if (!still && now >= this.nextBlink) {
      this.blinkAt = now;
      this.nextBlink = Math.random() < 0.22 ? now + 260 : now + between(2300, 6000);
      this.busy(260);
    }
    const b = now - this.blinkAt, blink = b < 0 ? 0 : b < 70 ? b / 70 : b < 95 ? 1 : b < 220 ? 1 - (b - 95) / 125 : 0;
    const wink = winking ? kf([[0, 0], [0.12, 1], [0.62, 1], [0.76, 0]], winkU) : 0;
    const yaw = 0.32 * sp.gx.x, pitch = 0.25 * sp.gy.x;
    for (const e of y.eyes) {
      const smiling = Math.max(happy, e.side > 0 ? wink : 0);
      const arch = smiling > 0.55;
      e.look.rotation.set(REST.look[0] + pitch, e.side * REST.look[1] + yaw, 0);
      // Shut in a smile, it's an arch: the lid comes down, and the arch takes over.
      const shut = Math.max(blink, clamp(smiling / 0.55));
      e.lid.rotation.x = lerp(REST.lid + Math.max(0, pitch) * 0.5, LID_SHUT, shut * shut * (3 - 2 * shut));
      e.lid.visible = !arch;
      e.beam.visible = arch;
      for (const o of e.open) o.visible = !arch && shut < 0.86;
      e.brow.position.set(0, 0.028 * brow + 0.012 * (e.side > 0 ? -wink : 0) - 0.01 * blink, 0);
    }

    /* Its mouth: open in a smile, moving as it talks. */
    const say = talking ? clamp(0.44 + 0.34 * wave(27) * (0.65 + 0.35 * wave(7.3, 1)) + 0.14 * wave(11.7, 2)) : hold > 0.5 ? 0.3 : 0.035 - 0.035 * (1 - br);
    const shut = clamp(S(sp.shut, still ? 0 : say, 900, 52));
    if (Math.abs(shut - this.mouthNow) > 0.004) {
      mouthTo(y.mouth, shut);
      this.mouthNow = shut;
      y.tongue.scale.set(1 - 0.35 * shut, 1 - 0.8 * shut, 1 - 0.4 * shut);
      y.tongue.position.set(0, -0.312 + 0.05 * shut, 0.535 - 0.1 * shut);
    }

    /* Its ears: up when it's pleased, trailing what it does, a flick now and then. */
    if (!still && now >= this.nextFlick) {
      this.flickAt[Math.random() < 0.5 ? 0 : 1] = now;
      this.nextFlick = now + between(2600, 7200);
      this.busy(FLICK_MS + 100);
    }
    y.ears.forEach((e, i) => {
      const s = i ? 1 : -1, u = P(this.flickAt[i], FLICK_MS);
      const flick = u >= 0 && u < 1 ? kf([[0, 0], [0.2, -1], [0.42, 0.7], [0.66, -0.3], [1, 0]], u) : 0;
      const to = 0.17 * perk - 0.1 * lag - 0.09 * give + 0.12 * happy - 0.12 * hold + 0.2 * whirl + s * 0.1 * side + 0.014 * wave(0.9, i * 2);
      const a = S(i ? sp.earR : sp.earL, to, 210, 13);
      e.rotation.set(REST.ear[0] - 0.12 * perk, s * (REST.ear[1] + 0.1 * perk + 0.2 * flick), s * (a + 0.16 * flick));
    });

    /* Its scarf: each end swings from the wrap, its fringe from the hem. Falling, they fly up; spinning, they fly out. */
    const out = clamp(-0.17 * lag, -0.1, 0.75) + 0.55 * whirl + 0.012 * (1 + wave(1.25));
    const over = -0.22 * side + 0.03 * wave(0.9, 1) - 0.5 * st.grab.rotation.z;
    const [A, B] = y.ends;
    const aX = S(sp.aX, out, 120, 8), aZ = S(sp.aZ, over, 90, 7.5), bX = S(sp.bX, out * 1.15, 145, 9), bZ = S(sp.bZ, over * 1.1 + 0.02 * wave(1.1, 3), 110, 8);
    A.end.rotation.set(REST.endA[0] - aX, REST.endA[1], REST.endA[2] + aZ);
    B.end.rotation.set(REST.endB[0] - bX, REST.endB[1], REST.endB[2] + bZ);
    A.fringe.rotation.set(-clamp(S(sp.aF, aX, 90, 7) - aX, -0.6, 0.6) * 1.2, 0, clamp(-sp.aZ.v * 0.05, -0.4, 0.4));
    B.fringe.rotation.set(-clamp(S(sp.bF, bX, 105, 7) - bX, -0.6, 0.6) * 1.2, 0, clamp(-sp.bZ.v * 0.05, -0.4, 0.4));

    /* Its tail, and the coat: a breath of air in it, and everything else it does. */
    const swish = 0.1 * wave(1.15) + 0.34 * wag * wave(16);
    y.tail.rotation.set(-0.05 * lag, swish, 0.35 * swish);
    const air = this.breeze.set(-0.03 * side + 0.009 * wave(0.95) + 0.004 * wave(2.3, 1), -0.019 * lag - 0.012 * give, 0.006 * wave(0.7, 2));
    y.push.head.value.copy(air).multiplyScalar(1.15);
    y.push.ear.value.set(0, air.y, 0);
    y.push.body.value.copy(air).applyAxisAngle(Y, -REST.body);
    y.push.tail.value.copy(y.push.body.value).multiplyScalar(1.4);

    /* Its shadow on the floor: smaller and fainter the higher it goes. */
    const off = clamp((up + 0.14 * lift) / 0.5);
    for (const s of st.shade) {
      const { w, h, a } = s.userData as { w: number; h: number; a: number };
      s.position.x = -0.03 + 0.2 * px;
      s.scale.set(w * wide * (1 - 0.28 * off), h * (1 - 0.2 * off), 1);
      (s.material as Material).opacity = a * (1 - 0.6 * off);
    }

    /* Hearts, up past its horns. */
    st.hearts.forEach((h, i) => {
      const u = P(this.heartsAt + i * 130, HEART_MS);
      h.visible = u > 0 && u < 1 && !still;
      if (!h.visible) return;
      const [x0, y0, size] = ([[-0.5, 1.95, 1.25], [0.85, 1.85, 1.5], [0.2, 2.1, 1.05]] as const)[i];
      h.position.set(x0 + 0.05 * Math.sin(u * 7 + i * 2), y0 + 0.5 * (1 - (1 - u) ** 2), 1.15);
      h.rotation.set(0, 0.5 * Math.sin(u * 5 + i), -0.18 * Math.sin(u * 6 + i));
      h.scale.setScalar(size * kf([[0, 0], [0.16, 1.15], [0.28, 1], [0.72, 1], [1, 0]], u));
    });

    /* What stands beside it. */
    if (this.beside) {
      const k = S(sp.beside, 1, 190, 15), { turner, name, size } = this.beside, [rx, ry, rz] = TURNED[name];
      turner.visible = k > 0.01;
      turner.scale.setScalar(Math.max(0.01, k) * size);
      turner.position.set(PROP.x, PROP.y + 0.035 * wave(1.7), PROP.z);
      turner.rotation.set(rx, ry + 0.3 * wave(0.8), rz + 0.05 * wave(1.1, 1));
    }
  }

  /** Draws it, and shows it on its canvas. */
  draw() {
    const e = engine(), { st, pw, ph } = this;
    if (!e || !st || !pw || !ph) return;
    const { renderer } = e, w = Math.round(pw * this.fine), h = Math.round(ph * this.fine);
    if (w > e.w || h > e.h) {
      e.w = Math.max(e.w, w);
      e.h = Math.max(e.h, h);
      renderer.setSize(e.w, e.h, false);
    }
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    // At rest it hardly moves against its light: its own shadows are good for a few frames.
    if (this.count++ % 3 === 0 || this.clock < this.busyUntil || this.dirty) st.key.shadow.needsUpdate = true;
    renderer.render(st.scene, st.camera);
    if (this.beside) {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(this.beside.scene, st.camera);
      renderer.autoClear = true;
    }
    this.ctx.clearRect(0, 0, pw, ph);
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(renderer.domElement, 0, e.h - h, w, h, 0, 0, pw, ph);
  }

  /** One frame; whether it wants another. */
  step(now: number) {
    const gap = now - this.tick;
    this.tick = now;
    if (!this.st || !this.visible || !this.pw) return false;
    if (this.reduced) {
      if (!this.dirty) return false;
    } else {
      const sp = this.sp, moving = this.clock < this.busyUntil || this.grab.moved || this.spinTo !== 0 || Math.abs(sp.gx.v) + Math.abs(sp.gy.v) > 0.25;
      if (!moving && performance.now() - scrolledAt < 150) return true;
      // At rest, about thirty a second; otherwise all of them, up to what it needs.
      if (now - this.last < (moving ? 10 : 29)) return true;
      // Frames coming late, one after another: drawn a little less finely from now on.
      if (gap > 26 && gap < 200) this.late++;
      else if (this.late) this.late -= 0.5;
      if (this.late > 14 && slow < EASIER.length - 1) {
        slow++;
        this.late = 0;
        this.measure();
      }
    }
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    this.move(dt);
    this.draw();
    this.dirty = false;
    return !this.reduced;
  }

  lost() {
    this.dispose();
    this.o.onLost();
  }

  /* ── What the page asks of it ── */

  private setBeside() {
    const name = BESIDE[this.pose];
    if (name === this.beside?.name) return;
    this.beside = null;
    if (!name || !engine()) return;
    const tint = this.o.tint ?? '#FFA53C';
    const put = (made: Beside) => {
      this.beside = made;
      this.sp.beside.set(this.reduced ? 1 : 0);
      // It looks it over, then back at you.
      if (!this.reduced) Object.assign(this.glance, { x: 0.85, y: 0.6, until: this.clock + 1900, next: this.clock + 7000 });
      this.busy(900);
    };
    if (tintsWarm.has(name)) return put(makeBeside(name, tint));
    // The first like it on the page: once its shaders are in, if it's still wanted.
    const wanted = () => !this.gone && !!engine() && BESIDE[this.pose] === name && !this.beside;
    void warmTints()
      .then(async () => {
        if (!wanted() || !this.st) return;
        const made = makeBeside(name, tint);
        await compiled(made.scene, this.st.camera);
        tintsWarm.add(name);
        if (wanted()) put(made);
      })
      .catch(() => undefined);
  }
  setPose(pose: MascotPose, still: boolean) {
    const greet = pose === 'hello' && !still && (this.still || this.pose !== 'hello');
    this.pose = pose;
    this.still = still;
    if (!this.st) return;
    this.setBeside();
    if (pose === 'feedback') this.beamUntil = this.clock + 1500;
    if (greet) this.greetAt = this.clock;
    this.busy(greet ? GREET_MS : 900);
  }
  hop(size: 'big' | 'small' = 'big') {
    this.hopAt = this.clock;
    this.hopKind = size;
    this.busy(HOP[size].ms + 700);
  }
  talk(ms: number) {
    this.talkUntil = this.clock + ms;
    this.busy(ms + 200);
  }
  hearts() {
    if (this.reduced) return;
    this.heartsAt = this.clock;
    this.beamUntil = Math.max(this.beamUntil, this.clock + 900);
    this.busy(HEART_MS + 400);
  }
  look(target: Element | null | undefined, ms = 1600) {
    const r = target?.getBoundingClientRect();
    if (!r) return;
    this.lookAt = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    this.lookUntil = this.clock + ms;
    this.busy(500);
  }
  land() {
    this.landAt = this.clock;
    this.busy(1200);
  }
  joy(): Promise<void> {
    if (this.reduced) return Promise.resolve();
    if (!this.st) return this.ready.then(() => (this.gone ? undefined : this.joy()));
    this.joyDone?.();
    this.joyAt = this.clock;
    this.busy(JOY_MS + 900);
    return new Promise<void>((down) => (this.joyDone = down));
  }
  /** Where the bunny puts its sunglasses on, the yak winks. */
  shades(play = true) {
    if (!play || this.reduced || this.clock - this.winkAt < WINK_MS) return;
    this.winkAt = this.clock;
    this.busy(WINK_MS + 700);
  }
  dispose() {
    this.joyDone?.();
    this.joyDone = null;
    if (this.gone) return;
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
    b.removeEventListener('pointerenter', this.onOver);
    b.removeEventListener('pointerleave', this.onOut);
    delete b.dataset.grab;
    views.delete(b);
    this.beside = null;
    // Its stage is left as it found it, for the next yak.
    const st = this.st;
    this.st = null;
    if (!st || !engine()) return;
    if (this.mouthNow) mouthTo(st.y.mouth, 0);
    st.y.tongue.scale.setScalar(1);
    st.y.tongue.position.set(0, -0.312, 0.535);
    spare.push(st);
  }
}
/** How far its lids turn to meet under its eyes. */
const LID_SHUT = 27 * DEG;

/** Whether 3D can be drawn here at all. Finding out holds the page for a moment, so not while it's moving. */
export const supported = () => pageStill().then(() => !!engine());

/** Puts a yak on `cv`, sized to `box`. Null if 3D can't be drawn here. */
export function mount(cv: HTMLCanvasElement, box: HTMLElement, o: MountOptions): MascotView | null {
  if (!engine()) return null;
  try {
    return new Yak(cv, box, o);
  } catch {
    return null;
  }
}
