import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createInstruments } from './instruments';
import { SPORTS_WRITING } from './content';
// @ts-ignore the decoder ships with three; its type stub points at a package this project does not install
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/*
  The live desk. Geometry and baked light come from public/hangar/hangar-baked.glb, which is produced in Blender
  by art-source/night-shift.py and art-source/bake-night.py. Nothing is lit at runtime: every surface carries its
  Cycles bake, so this file is about the camera, the moving objects, the monitor and the lens.

  Coordinates here are three.js (Y up). Blender (x, y, z) arrives as (x, z, -y).
*/

export type Section = 'about' | 'experience' | 'clients' | 'projects' | 'fitness' | 'hobbies' | 'contact';
export type HoverHint = { kind: string; label: string; x: number; y: number } | null;
export type SceneEvents = {
  select: (id: Section) => void;           // an object was clicked
  opened: (id: Section) => void;           // its animation finished, the section can be read
  hover: (hint: HoverHint) => void;
  /** Something on the desk leads off the site: open this address in a new tab. */
  link: (href: string) => void;
  /** The loaded cartridge was clicked on its label: put it back in the rack. */
  putBack: () => void;
  progress: (fraction: number) => void;    // real download progress of the scene file, 0..1
  cue: (name: 'tick' | 'slide' | 'whirr' | 'clunk' | 'static' | 'tap') => void;   // moments worth a sound
};

const TITLES: Record<Section, string> = {
  about: 'ABOUT ME', experience: 'WORK EXPERIENCE', clients: 'CLIENT ENGAGEMENTS', projects: 'PERSONAL PROJECTS',
  fitness: 'FITNESS JOURNEY', hobbies: 'HOBBIES', contact: "LET'S TALK",
};
const CODES: Record<Section, string> = { about: '01', experience: '02', clients: '03', projects: '04', fitness: '05', hobbies: '06', contact: '07' };
const CARTRIDGES: Section[] = ['about', 'experience', 'clients', 'projects'];
const KINDS: Record<string, string> = {
  terminal_screen: 'TERMINAL', photo_badge: 'PHOTO ID', fitness_shaker: 'SHAKER',
  contact_phone: 'TELEPHONE', hobbies_robot: 'ROBOT',
};
// How each object answers the pointer: a small lift (x, y, z), a tilt (radians about x, y, z) and a little life.
// `part` names a child that moves instead of the whole object (the phone's handset lifts, the phone stays put).
const HOVER: Record<string, { lift: [number, number, number]; tilt?: [number, number, number]; wobble?: number; part?: string }> = {
  cartridge: { lift: [0, 0, 0.2] },
  photo_badge: { lift: [0, 0.05, 0.06], tilt: [-0.07, 0.05, 0] },
  fitness_shaker: { lift: [0, 0.09, 0], tilt: [0, 0, 0.06], wobble: 0.05 },
  contact_phone: { lift: [0, 0.16, 0.02], tilt: [-0.1, 0, 0.05], part: 'phone_handset' },
  hobbies_robot: { lift: [0, 0.1, 0], wobble: 0.09 },
};

// Clickable things away from the lamp are lifted a little so their labels stay legible in the dark half of the desk.
const LIFT: Record<string, number> = { photo_badge: 1.1, contact_phone: 1.15, fitness_shaker: 1.4 };
const HOME = { pos: new T.Vector3(0, 4.0, 9.6), look: new T.Vector3(0, 3.3, -0.3) };
const FOV = 42;
const READER = new T.Vector3(2.47, 1.66, 0.89);     // centre of the slot on the reader's face
// Where the camera settles while a section is being read: what to look at, from how far, from which side.
const SHOTS: Record<Section, { target: [number, number, number]; dist: number; yaw: number; pitch: number }> = {
  about: { target: [-2.75, 2.25, 0.9], dist: 6.9, yaw: -9, pitch: 11 },
  experience: { target: [1.0, 2.3, 0.4], dist: 9.0, yaw: 5, pitch: 9 },
  clients: { target: [1.0, 2.3, 0.4], dist: 9.0, yaw: 5, pitch: 9 },
  projects: { target: [1.0, 2.3, 0.4], dist: 9.0, yaw: 5, pitch: 9 },
  fitness: { target: [-2.45, 2.95, 0.3], dist: 5.9, yaw: -8, pitch: 7 },
  hobbies: { target: [3.0, 2.5, 0.4], dist: 6.2, yaw: 4, pitch: 9 },
  contact: { target: [4.05, 1.7, 1.2], dist: 5.2, yaw: -12, pitch: 20 },
};

// Window blinds. The curtains are modelled fully lowered (night-shift.py); these are the same measurements.
const BLIND = { z: -2.12, top: 6.02, sill: 1.8, slats: 38, pitch: 0.108, stack: 0.016, full: 0.07 + 38 * 0.108 + 0.01, up: 0.78, rest: 1.12 };      // rest: nine tenths open
const CARTRIDGE_BUTTON_X = -0.6;      // left of this, in the cartridge's own space, is its square button
const PLANE = typeof Path2D === 'undefined' ? (null as unknown as Path2D) : new Path2D('M46 20c0 1.4-1.6 2.5-4 2.5H28L15 38h-5l9-15.5H9L5 29H1.5L4.2 21.5 3 20l1.2-1.5L1.5 11H5l4 6.5h10L10 2h5l13 15.5h14c2.4 0 4 1.1 4 2.5z');
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));

export function createScene(host: HTMLElement, events: SceneEvents) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ?still freezes the lens and the pointer for rendering the loading still; ?steady keeps full quality on slow machines (used by the checks)
  const params = new URLSearchParams(location.search), STILL = params.has('still'), STEADY = STILL || params.has('steady');
  const renderer = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.setClearColor('#07080a');
  host.appendChild(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'pan-y';

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 0.4, 1400);
  const disposables: { dispose(): void }[] = [];
  let disposed = false, raf = 0;

  // ---------------------------------------------------------------- lens: bloom, grain, vignette, grade
  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.2, 0.5, 0.95);
  composer.addPass(bloom);
  const lens = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: reduced ? 0.01 : 0.02 }, uFade: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uTime; uniform float uGrain; uniform float uFade; varying vec2 vUv;
      float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void main(){
        vec2 d = vUv - .5; float r2 = dot(d, d);
        // a breath of lateral colour toward the corners, as a real lens has
        vec3 c = vec3(texture2D(tDiffuse, vUv - d * r2 * .007).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + d * r2 * .007).b);
        c = max(c, 0.);
        c = pow(c, vec3(1.05)) * 1.04;                                  // a little contrast
        float l = dot(c, vec3(.2126, .7152, .0722));
        c = mix(c, c * vec3(1.012, 1.0, .975), smoothstep(.1, .7, l));  // warm the lights
        c += vec3(.0015, .0035, .008) * (1. - smoothstep(0., .25, l));  // cool the deepest shadows
        c = c / (1. + max(c - .85, 0.) * .55);                          // roll the highlights off
        float v = smoothstep(.98, .22, length(d * vec2(1.0, 1.12)));
        c *= mix(.5, 1., v);
        float n = hash(gl_FragCoord.xy + fract(uTime) * 517.) - .5;
        c += n * uGrain * (1. - l * .6);
        c *= uFade;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  composer.addPass(lens);

  // ---------------------------------------------------------------- the monitor
  const SW = 1024, SH = 652;
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = SW; screenCanvas.height = SH;
  const ctx = screenCanvas.getContext('2d')!;
  const screenTexture = new T.CanvasTexture(screenCanvas); screenTexture.colorSpace = T.SRGBColorSpace; screenTexture.anisotropy = 8;
  disposables.push(screenTexture);
  const screenMaterial = new T.ShaderMaterial({
    uniforms: { map: { value: screenTexture }, uTime: { value: 0 }, uStatic: { value: 0 }, uPower: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D map; uniform float uTime; uniform float uStatic; uniform float uPower; varying vec2 vUv;
      float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void main(){
        vec2 uv = vUv;
        float tear = step(.985, hash(vec2(floor(uv.y * 40.), floor(uTime * 14.)))) * uStatic;
        uv.x += (hash(vec2(floor(uv.y * 90.), floor(uTime * 30.))) - .5) * .05 * uStatic + tear * .04;
        vec3 c = texture2D(map, uv).rgb;
        float n = hash(floor(uv * vec2(260., 170.)) + floor(uTime * 24.) * 7.);
        c = mix(c, vec3(n) * vec3(.62, .72, .9), clamp(uStatic * 1.15, 0., 1.));
        float line = .9 + .1 * sin(uv.y * 652. * 3.14159);              // scanlines
        float roll = 1. + .035 * smoothstep(.0, .08, fract(uv.y * .5 - uTime * .11)) * smoothstep(.2, .08, fract(uv.y * .5 - uTime * .11));
        vec2 e = uv - .5; float vig = 1. - dot(e, e) * .55;
        float flicker = .985 + .015 * sin(uTime * 53.);
        c *= line * roll * vig * flicker;
        c += vec3(.012, .02, .035);                                     // glass never goes fully black
        c *= 1.55 * uPower;                                             // an emitter: let it bloom a touch
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  disposables.push(screenMaterial);
  let fontsReady = false;
  const F_TERM = 'HangarTerminal, "VT323", monospace', F_HEAD = 'HangarArchivo, "Arial Black", Arial, sans-serif';
  type ScreenState = { mode: 'standby' | 'reading' | 'section'; id?: Section; lines?: string[]; progress?: number };
  let screenState: ScreenState = { mode: 'standby' }, screenDirty = true, lastScreenDraw = 0;
  function setScreen(next: ScreenState) { screenState = next; screenDirty = true; }
  function drawScreen(now: number) {
    const s = screenState, blink = Math.floor(now / 530) % 2 === 0;
    const g = ctx.createRadialGradient(SW * .48, SH * .42, 40, SW * .5, SH * .5, SW * .75);
    g.addColorStop(0, '#1d4a66'); g.addColorStop(.6, '#143850'); g.addColorStop(1, '#0c2538');
    ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    const term = (px: number) => `${px}px ${F_TERM}`;
    const clock = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    ctx.fillStyle = '#9fc0cf'; ctx.font = term(30);
    ctx.fillText(s.mode === 'standby' ? 'RE / PERSONAL TERMINAL' : `RE / ${CARTRIDGES.includes(s.id!) ? 'CARTRIDGE' : 'DESK ITEM'} ${CODES[s.id!]}`, 56, 70);
    ctx.textAlign = 'right'; ctx.fillText(`BAY 04   ${clock}`, SW - 56, 70); ctx.textAlign = 'left';
    ctx.strokeStyle = '#6f97aa66'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(56, 92); ctx.lineTo(SW - 56, 92); ctx.stroke();
    if (s.mode === 'standby') {
      ctx.fillStyle = '#f1ecdc'; ctx.font = `900 78px ${F_HEAD}`; ctx.fillText('ROHITH', 56, 200); ctx.fillText('EJJAPARAPU', 56, 280);
      ctx.fillStyle = '#e7d9b4'; ctx.font = term(54); ctx.fillText('Welcome aboard.', 56, 350);
      ctx.fillStyle = '#b9d2dc'; ctx.font = term(36);
      ctx.fillText('A few things I have worked on.', 56, 400); ctx.fillText('A few things that make me, me.', 56, 440);
      // a small aircraft orbit mark, as a station ident
      ctx.strokeStyle = '#8fb3c2'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(SW - 170, 420, 110, 40, -.32, 0, Math.PI * 2); ctx.stroke();
      const a = now / 2600; const px = SW - 170 + Math.cos(a) * 110 * Math.cos(-.32) - Math.sin(a) * 40 * Math.sin(-.32), py = 420 + Math.cos(a) * 110 * Math.sin(-.32) + Math.sin(a) * 40 * Math.cos(-.32);
      ctx.fillStyle = '#f1ecdc'; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e7d9b4'; ctx.fillRect(56, 492, 470, 68); ctx.fillStyle = '#173245'; ctx.font = term(40);
      ctx.fillText('START WITH ABOUT ME', 78, 539); if (blink) ctx.fillRect(418, 508, 20, 36);
      ctx.fillStyle = '#9fc0cf'; ctx.font = term(28); ctx.fillText('OR PICK A CARTRIDGE FROM THE RACK', 56, 606);
    } else {
      const title = TITLES[s.id!];
      ctx.fillStyle = '#f1ecdc'; let size = 70; ctx.font = `900 ${size}px ${F_HEAD}`;
      while (ctx.measureText(title).width > SW - 112 && size > 36) { size -= 2; ctx.font = `900 ${size}px ${F_HEAD}`; }
      ctx.fillText(title, 56, 196);
      if (s.mode === 'reading') {
        // a small aircraft flies a dashed track, the same readout as the page's first loading screen
        const p = clamp01(s.progress ?? 0), x0 = 86, x1 = 790, y = 392, x = x0 + (x1 - x0) * p;
        ctx.fillStyle = '#b9d2dc'; ctx.font = term(40); ctx.fillText('\u25B6 READING CARTRIDGE', 56, 330);
        ctx.strokeStyle = '#f1ecdc55'; ctx.lineWidth = 4; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = '#f1ecdc'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = '#f1ecdc'; ctx.fillRect(x1 + 22, y - 24, 5, 48);
        ctx.save(); ctx.translate(x - 30 * 1.9, y - 20 * 1.9); ctx.scale(1.9, 1.9); ctx.fill(PLANE); ctx.restore();
        ctx.font = term(40); ctx.fillText(`${String(Math.round(p * 100)).padStart(3, ' ')}%`, x1 + 48, y + 13);
      } else {
        ctx.fillStyle = '#b9d2dc'; ctx.font = term(42);
        (s.lines ?? []).slice(0, 4).forEach((line, i) => {
          const more = line.startsWith('+');      // a closing "and more" line carries no number
          ctx.fillStyle = '#7fa3b3'; ctx.fillText(more ? '' : String(i + 1).padStart(2, '0'), 56, 284 + i * 58);
          ctx.fillStyle = more ? '#7fa3b3' : '#d5e4ea'; ctx.fillText(more ? line.slice(2) : line, 118, 284 + i * 58);
        });
        ctx.fillStyle = '#e7d9b4'; ctx.font = term(32); ctx.fillText('▶ PLAYING', 56, 560);
        ctx.fillStyle = '#9fc0cf'; ctx.font = term(28); ctx.fillText('CLICK THE SCREEN TO READ', 56, 606); if (blink) ctx.fillRect(366, 582, 16, 26);
      }
    }
    screenTexture.needsUpdate = true; screenDirty = false; lastScreenDraw = now;
  }
  drawScreen(0);
  (document as any).fonts?.load?.('40px HangarTerminal').then(() => (document as any).fonts.load('900 40px HangarArchivo')).then(() => { fontsReady = true; screenDirty = true; }).catch(() => { fontsReady = true; });

  // ---------------------------------------------------------------- scene state
  type Actor = { root: T.Object3D; mover: T.Object3D; key: string; id: Section; home: T.Vector3; homeQuat: T.Quaternion; hover: number; materials: T.MeshBasicMaterial[]; tint: number; u: number };
  const actors: Actor[] = []; const hits: T.Object3D[] = [];
  const cartridges: Partial<Record<Section, Actor>> = {};
  let screen: T.Mesh | null = null;
  // Things to play with that are not sections: the window blinds and the flight instruments on the wall.
  type Blind = { blind: true; x0: number; x1: number; drop: { value: number }; target: number; ticked: number };
  type Pick = Actor | 'screen' | 'panel' | 'notes' | Blind | null;
  const isActor = (r: Pick): r is Actor => !!r && typeof r === 'object' && 'key' in r;
  const isBlind = (r: Pick): r is Blind => !!r && typeof r === 'object' && 'blind' in r;
  const blinds: Blind[] = []; const occluders: T.Object3D[] = [];
  const instruments = createInstruments(); disposables.push(instruments);
  let panel: T.Mesh | null = null; let onButton = false;
  let notes: T.Mesh | null = null, notesGlow: T.Mesh | null = null;      // the notepad and pen: a link to the sports writing
  const fly = { x: 0, y: 0, on: false, touch: false };      // where on the instrument panel the pointer is, -1..1 each way
  let hovered: Pick = null;
  let active: Section | null = null;       // what the monitor is playing
  let inReader: Section | null = null;     // which cartridge sits in the reader
  let focus: Section | null = null;        // camera shot while a section is being read
  let led: T.Sprite | null = null, ledBusy = 0, ledSeat = 0;
  let spill: T.Mesh | null = null;
  type Trip = { actor: Actor; start: number; duration: number; from: number; to: number; done?: () => void };   // u: 0 in the rack, 1 seated in the reader
  const trips: Trip[] = [];
  let staticUntil = 0, power = 0;
  let nudge: { actor: Actor; start: number } | null = null;
  let pendingOpen: { id: Section; at: number } | null = null;
  let lastPicked: Actor | null = null;

  function summaryLines(id: Section): string[] {
    return ({
      about: ['Account management', 'Consulting', 'Product'], experience: ['Ramco Systems', 'Tech Mahindra'],
      clients: ['MRO ERP implementation', 'eVTOL operations', 'AI in automotive aftersales', '+ And more'],
      projects: ['MRO Shift Handover', 'PlaneSight Tracker', 'Parts & Tools Calibration Tracker', '+ And more'],
      fitness: ['89 kg to 60 kg', 'Building consistency', 'Preparing for ICN in 2027'], hobbies: ['LEGO builds', 'A different kind of assembly'],
      contact: ['WhatsApp', 'Email', 'LinkedIn'],
    } as Record<Section, string[]>)[id];
  }

  // Cartridge travel: out of the rack, across the desk in a shallow arc, then into the reader.
  const tmp = new T.Vector3(), tmp2 = new T.Vector3();
  function cartridgePose(actor: Actor, t: number, out: { pos: T.Vector3; scale: number; yaw: number; tint: number }) {
    // It comes down in front of the reader from above, clear of the keyboard, the mouse and the phone's cord.
    const h = actor.home, clear = tmp.copy(h).setZ(h.z + 0.95), front = tmp2.set(READER.x, READER.y, READER.z + 0.36), seated = READER.z - 0.2;
    if (t < 0.16) { const k = smooth(t / 0.16); out.pos.copy(h).lerp(clear, k); out.scale = 1; out.yaw = 0; out.tint = 1; }
    else if (t < 0.74) {
      const k = smooth((t - 0.16) / 0.58), arc = Math.sin(k * Math.PI);
      out.pos.copy(clear).lerp(front, k); out.pos.y += arc * 0.95 + (1 - k) * k * 0.6; out.pos.z += arc * 0.3;
      out.scale = 1 - 0.08 * k; out.yaw = arc * 0.2; out.tint = 1 - 0.3 * k;
    } else { const k = smooth((t - 0.74) / 0.26); out.pos.copy(front).setZ(front.z + (seated - front.z) * k); out.scale = 0.92; out.yaw = 0; out.tint = 0.7 - 0.12 * k; }
  }
  const pose = { pos: new T.Vector3(), scale: 1, yaw: 0, tint: 1 };
  function place(actor: Actor, t: number) {
    actor.u = t; cartridgePose(actor, t, pose); actor.root.position.copy(pose.pos); actor.root.scale.setScalar(pose.scale);
    actor.root.quaternion.copy(actor.homeQuat); actor.root.rotateY(pose.yaw); actor.tint = pose.tint;
  }
  function startTrip(actor: Actor, mode: 'load' | 'eject', now: number, done?: () => void) {
    for (let i = trips.length - 1; i >= 0; i--) if (trips[i].actor === actor) trips.splice(i, 1);
    const to = mode === 'load' ? 1 : 0;
    if (reduced || actor.u === to) { place(actor, to); done?.(); return; }
    // a cartridge that is recalled mid-flight turns round from wherever it is
    trips.push({ actor, start: now, from: actor.u, to, duration: (mode === 'load' ? 1750 : 1100) * Math.max(0.25, Math.abs(to - actor.u)), done });
  }

  function load(id: Section) {
    const now = performance.now();
    if (!gltfReady) return;
    pendingOpen = null;
    if (active === id && (!CARTRIDGES.includes(id) || inReader === id) && !trips.length) { events.opened(id); return; }
    active = id;
    const cart = cartridges[id];
    if (cart) {
      if (inReader && inReader !== id) startTrip(cartridges[inReader]!, 'eject', now);
      inReader = id; ledBusy = now + 2300; staticUntil = now + 380;
      setScreen({ mode: 'reading', id, progress: 0 }); events.cue('slide'); events.cue('static');
      startTrip(cart, 'load', now, () => { staticUntil = performance.now() + 260; setScreen({ mode: 'section', id, lines: summaryLines(id) }); events.cue('clunk'); events.cue('whirr'); events.opened(id); });
    } else {
      const props = actors.filter(a => a.id === id && !a.key.startsWith('cartridge') && a.key !== 'photo_badge');
      const actor = props.find(a => a === lastPicked) ?? props[0] ?? null;
      if (actor) nudge = { actor, start: now };
      events.cue('tap'); events.cue('static');
      staticUntil = now + 300; setScreen({ mode: 'section', id, lines: summaryLines(id) });
      pendingOpen = { id, at: now + (reduced ? 0 : 420) };
    }
  }
  function eject() {
    const now = performance.now();
    if (inReader) { startTrip(cartridges[inReader]!, 'eject', now); events.cue('slide'); }
    inReader = null; active = null; focus = null; pendingOpen = null; staticUntil = now + 300; setScreen({ mode: 'standby' });
  }
  function setFocus(id: Section | null) { focus = id; }

  // ---------------------------------------------------------------- camera
  const view = { w: 1, h: 1, aspect: 1.78, narrow: false, panel: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false };
  let pan = 0, panTarget = 0;
  const goal = { pos: HOME.pos.clone(), look: HOME.look.clone() }, mid = { pos: HOME.pos.clone(), look: HOME.look.clone() }, cur = { pos: HOME.pos.clone(), look: HOME.look.clone() };
  const right = new T.Vector3(), up = new T.Vector3(0, 1, 0), fwd = new T.Vector3();
  function homeDistance() {
    // keep the whole desk in frame down to roughly 4:3, then let narrow screens crop and pan instead
    // (tall screens stay close enough that the top of the frame remains under the office ceiling)
    const need = view.narrow ? 1.75 : 5.25, half = Math.tan(T.MathUtils.degToRad(FOV / 2)) * view.aspect;
    return Math.max(9.6, 1.6 + need / half);
  }
  function computeGoal() {
    const shot = focus ? SHOTS[focus] : null;
    if (shot && !view.narrow) {
      const t = tmp.fromArray(shot.target), yaw = T.MathUtils.degToRad(shot.yaw), pitch = T.MathUtils.degToRad(shot.pitch);
      const dist = shot.dist * Math.max(1, 1.62 / view.aspect);
      goal.pos.set(t.x + Math.sin(yaw) * Math.cos(pitch) * dist, t.y + Math.sin(pitch) * dist, t.z + Math.cos(yaw) * Math.cos(pitch) * dist);
      // slide the subject into the part of the frame the job card leaves free
      fwd.copy(t).sub(goal.pos).normalize(); right.crossVectors(fwd, up).normalize();
      const visible = 2 * dist * Math.tan(T.MathUtils.degToRad(FOV / 2)) * view.aspect;
      goal.look.copy(t).addScaledVector(right, visible * view.panel * 0.5);
    } else {
      const d = homeDistance();
      goal.pos.set(pan, HOME.pos.y + (d - 9.6) * 0.06, d); goal.look.set(pan * 0.9, HOME.look.y, HOME.look.z);
      if (trips.some(t => t.to === 1) && !view.narrow) { goal.pos.set(0.5, 3.75, d - 1.1); goal.look.set(0.75, 2.7, 0); }
    }
  }
  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    view.w = w; view.h = h; view.aspect = w / h; view.narrow = view.aspect < 1.05;
    const panelWidth = Math.min(660, w * 0.47) + 40; view.panel = w > 900 ? panelWidth / w : 0;
    if (STILL) { view.w = 2400; view.h = 1000; view.aspect = 2.4; view.narrow = false; renderer.setPixelRatio(1); }
    renderer.setSize(view.w, view.h, !STILL); composer.setSize(view.w, view.h); bloom.resolution.set(view.w / 2, view.h / 2);
    camera.aspect = view.aspect; camera.fov = view.narrow ? 50 : FOV; camera.updateProjectionMatrix();
    events.hover(null);
  }

  // ---------------------------------------------------------------- pointer
  const ray = new T.Raycaster(), ndc = new T.Vector2(), box = new T.Box3(), corner = new T.Vector3();
  const blindPlane = new T.Plane(new T.Vector3(0, 0, 1), BLIND.z), onPlane = new T.Vector3(), local = new T.Vector3();
  /** Height on the window plane under the pointer, for dragging a blind. */
  function windowY(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect();
    ndc.set((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(blindPlane, onPlane) ? onPlane.y : null;
  }
  function pick(clientX: number, clientY: number): Pick {
    const r = canvas.getBoundingClientRect(), px = clientX - r.left, py = clientY - r.top;
    ndc.set(px / r.width * 2 - 1, -py / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(hits, true)[0]; let obj: T.Object3D | null = hit?.object ?? null;
    onButton = false;
    fly.on = false;
    if (obj && obj === notes) return 'notes';
    if (obj && obj === panel) {
      const b = panel.geometry.boundingBox!, q = panel.worldToLocal(local.copy(hit.point));
      fly.x = T.MathUtils.clamp((q.x - (b.min.x + b.max.x) / 2) / ((b.max.x - b.min.x) / 2), -1, 1); fly.y = T.MathUtils.clamp((q.y - (b.min.y + b.max.y) / 2) / ((b.max.y - b.min.y) / 2), -1, 1); fly.on = true;
      return 'panel';
    }
    while (obj && !obj.userData.section) obj = obj.parent;
    if (obj) {
      if (obj === screen) return 'screen';
      const actor = actors.find(a => a.root === obj) ?? null;
      // a cartridge sitting in the reader has two targets: its square button plays it, its label puts it back
      if (actor && actor.u > 0.99) onButton = actor.root.worldToLocal(local.copy(hit.point)).x < CARTRIDGE_BUTTON_X;
      return actor;
    }
    // forgiving edges: small objects accept a near miss
    let best: Actor | null = null, distance = 20;
    for (const a of actors) {
      box.setFromObject(a.root); let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
        const sx = (corner.x + 1) * r.width / 2, sy = (1 - corner.y) * r.height / 2; l = Math.min(l, sx); rr = Math.max(rr, sx); t = Math.min(t, sy); b = Math.max(b, sy);
      }
      const d = Math.hypot(Math.max(l - px, 0, px - rr), Math.max(t - py, 0, py - b)); if (d < distance) { distance = d; best = a; }
    }
    if (best) { onButton = true; return best; }
    // the window: anywhere in a window light takes hold of that light's blind, unless something on the desk is in the way
    if (!focus && ray.ray.intersectPlane(blindPlane, onPlane) && onPlane.y > BLIND.sill && onPlane.y < BLIND.top + 0.15) {
      const blind = blinds.find(b => onPlane.x > b.x0 && onPlane.x < b.x1);
      if (blind) {
        const reach = onPlane.distanceTo(ray.ray.origin), front = ray.intersectObjects(occluders, false)[0];
        if (!front || front.distance > reach - 0.05) return blind;
      }
    }
    return null;
  }
  function hint(result: Pick, x: number, y: number) {
    if (result && result !== hovered) events.cue('tick');
    hovered = result; canvas.style.cursor = !result ? 'default' : isBlind(result) ? 'ns-resize' : 'pointer';
    if (!result) { events.hover(null); return; }
    if (result === 'notes') events.hover({ kind: 'NOTEPAD', label: 'READ MY SPORTS WRITING', x, y });
    else if (result === 'screen') events.hover({ kind: 'TERMINAL', label: active ? TITLES[active] : 'START HERE', x, y });
    else if (result === 'panel') {
      if (!panel) return;
      // the label sits under the panel, clear of the dials
      const r = canvas.getBoundingClientRect(), b = panel.geometry.boundingBox!, c = panel.localToWorld(corner.set(b.max.x, b.min.y, 0)).project(camera);
      events.hover({ kind: 'INSTRUMENTS', label: 'MOVE TO FLY, CLICK TO LEVEL OFF', x: r.left + (c.x + 1) * r.width / 2 + 14, y: r.top + (1 - c.y) * r.height / 2 - 4 });
    }
    else if (isBlind(result)) events.hover({ kind: 'BLINDS', label: 'DRAG UP OR DOWN', x, y });
    else if (result.u > 0.99) events.hover({ kind: onButton ? 'PLAY' : 'PUT BACK', label: TITLES[result.id], x, y });
    else events.hover({ kind: result.key.startsWith('cartridge') ? 'CARTRIDGE' : KINDS[result.key] ?? 'OBJECT', label: TITLES[result.id], x, y });
  }
  let pull: { blind: Blind; y: number; drop: number; held?: boolean } | null = null;
  let down: { x: number; y: number; pan: number; touch: boolean; moved: boolean } | null = null;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1; pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1; pointer.inside = true;
    if (down) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) down.moved = true;
      // On a phone the window fills much of the screen. A sideways swipe that starts on it pans the desk;
      // only an up-and-down one takes hold of the blind.
      if (pull && down.touch && down.moved && !pull.held) { if (Math.abs(e.clientX - down.x) > Math.abs(e.clientY - down.y)) pull = null; else pull.held = true; }
      if (down.touch && view.narrow && down.moved && !pull && !fly.touch) panTarget = T.MathUtils.clamp(down.pan - (e.clientX - down.x) / r.width * 6.2, -3.9, 3.9);
    }
    if (pull) {
      const y = windowY(e.clientX, e.clientY);
      if (y !== null && down?.moved) { pull.blind.target = T.MathUtils.clamp(pull.drop - (y - pull.y), BLIND.up, BLIND.full); events.hover(null); }
      return;
    }
    if (e.pointerType !== 'touch') hint(pick(e.clientX, e.clientY), e.clientX, e.clientY);
    else if (fly.touch) pick(e.clientX, e.clientY);      // a finger held on the panel flies it
  };
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, pan: panTarget, touch: e.pointerType === 'touch', moved: false };
    const result = pick(e.clientX, e.clientY), y = windowY(e.clientX, e.clientY);
    fly.touch = result === 'panel' && e.pointerType === 'touch';
    if (isBlind(result) && y !== null) { pull = { blind: result, y, drop: result.target }; try { canvas.setPointerCapture(e.pointerId); } catch { /* not essential */ } }
  };
  const onUp = (e: PointerEvent) => {
    const wasDrag = down?.moved, pulled = pull; down = null; pull = null;
    if (fly.touch) { fly.touch = false; fly.on = false; if (wasDrag) return; }
    if (pulled) {
      // a click, not a drag: raise the blind, or lower it if it is already up
      if (!wasDrag) { pulled.blind.target = pulled.blind.target > BLIND.up + 0.15 ? BLIND.up : BLIND.full; events.cue('slide'); }
      return;
    }
    if (wasDrag) return;
    const result = pick(e.clientX, e.clientY); if (!result || isBlind(result)) return;
    if (result === 'panel') { instruments.level(performance.now()); events.cue('tap'); return; }
    if (result === 'notes') { events.cue('tap'); events.hover(null); events.link(SPORTS_WRITING); return; }
    lastPicked = result === 'screen' ? null : result;
    events.hover(null);
    if (result !== 'screen' && result.u > 0.99 && !onButton) { events.putBack(); return; }
    events.select(result === 'screen' ? (active ?? 'about') : result.id);
  };
  const onLeave = () => { if (pull) return; fly.on = false; pointer.inside = false; hovered = null; events.hover(null); canvas.style.cursor = 'default'; };
  const onCancel = () => { pull = null; down = null; onLeave(); };
  canvas.style.touchAction = 'pinch-zoom';
  canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointerleave', onLeave); canvas.addEventListener('pointercancel', onCancel);

  // ---------------------------------------------------------------- load the baked scene
  let gltfReady = false;
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const ready: Promise<void> = new Promise((resolve, reject) => {
    loader.load('/hangar/hangar-baked.glb?v=night-6', gltf => {
      if (disposed) return;
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      // Phones only: the desk's light map is 4096 pixels square, more than a phone screen can show and a lot of
      // graphics memory for one. Hand the phone a 2048 copy. Desktops and laptops get every pixel, as before.
      const phone = matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) <= 820, shrunk = new Set<T.Texture>();
      const fitPhone = (tex: T.Texture) => {
        const img = tex.image as (ImageBitmap | HTMLImageElement | HTMLCanvasElement) | undefined;
        if (!phone || !img || shrunk.has(tex) || Math.max(img.width, img.height) <= 2048) return;
        shrunk.add(tex);
        const k = 2048 / Math.max(img.width, img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d'); if (!g) return;
        g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
        if ('close' in img) img.close();
        tex.image = c; tex.needsUpdate = true;
      };
      gltf.scene.traverse(o => {
        if (!(o instanceof T.Mesh)) return;
        const m = o.material as T.MeshStandardMaterial; let next: T.Material | null = null;
        const map = m.emissiveMap || m.map;
        if (m.name.startsWith('Baked ') && map) {
          map.anisotropy = Math.min(maxAniso, 8); fitPhone(map);
          next = new T.MeshBasicMaterial({ map }); next.name = m.name;
          // side walls, ceiling and floor sit back so the eye stays on the desk and the window
          if (m.name === 'Baked shell') (next as T.MeshBasicMaterial).color.setScalar(0.5);
          // the fan sits in the shade of its own intake; a little lift so the blades read from across the bay
          if (m.name === 'Baked fans') (next as T.MeshBasicMaterial).color.setScalar(1.35);
        } else if (o.name !== 'terminal_screen') {
          // light sources stay as plain emitters; anything brighter than white feeds the bloom
          const e = m.emissive ?? new T.Color(1, 1, 1), k = Math.min(m.emissiveIntensity ?? 1, 2.4);
          next = new T.MeshBasicMaterial({ color: new T.Color(e.r * k, e.g * k, e.b * k) }); next.name = m.name;
        }
        if (next) { m.dispose(); o.material = next; disposables.push(next); if (map) disposables.push(map); }
        o.matrixAutoUpdate = true; disposables.push(o.geometry);
      });
      scene.add(gltf.scene);
      screen = gltf.scene.getObjectByName('terminal_screen') as T.Mesh;
      if (screen) { (screen.material as T.Material).dispose(); screen.material = screenMaterial; screen.userData.section = 'about'; hits.push(screen); }
      gltf.scene.traverse(o => {
        if (!o.userData.section || o === screen) return;
        const key = o.name, id = o.userData.section as Section, materials: T.MeshBasicMaterial[] = [];
        o.traverse(c => { if (c instanceof T.Mesh && c.material instanceof T.MeshBasicMaterial) { c.material = c.material.clone(); disposables.push(c.material); materials.push(c.material); } });
        const mover = (HOVER[key]?.part && o.getObjectByName(HOVER[key].part!)) || o;
        const actor: Actor = { root: o, mover, key, id, home: mover.position.clone(), homeQuat: mover.quaternion.clone(), hover: 0, materials, tint: 1, u: 0 };
        actors.push(actor); hits.push(o);
        if (key.startsWith('cartridge_')) cartridges[id] = actor;
      });
      // The notepad and pen in front of the keyboard are part of the baked desk, so they cannot lift like the other
      // objects. An unseen box over them takes the pointer, and a soft warm patch brightens them while it is there.
      notes = new T.Mesh(new T.BoxGeometry(1.36, 0.14, 0.86), new T.MeshBasicMaterial()); notes.position.set(-1.12, 1.41, 1.7); notes.visible = false;
      disposables.push(notes.geometry, notes.material as T.Material); scene.add(notes); hits.push(notes);
      const patch = document.createElement('canvas'); patch.width = patch.height = 64; const pc = patch.getContext('2d')!;
      const pg = pc.createRadialGradient(32, 32, 4, 32, 32, 32); pg.addColorStop(0, 'rgba(255,236,196,1)'); pg.addColorStop(1, 'rgba(255,236,196,0)'); pc.fillStyle = pg; pc.fillRect(0, 0, 64, 64);
      const patchTex = new T.CanvasTexture(patch); patchTex.colorSpace = T.SRGBColorSpace;
      const patchMat = new T.MeshBasicMaterial({ map: patchTex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
      notesGlow = new T.Mesh(new T.PlaneGeometry(1.9, 1.3), patchMat); notesGlow.rotation.x = -Math.PI / 2; notesGlow.position.set(-1.12, 1.47, 1.7); notesGlow.renderOrder = 2;
      disposables.push(patchTex, patchMat, notesGlow.geometry); scene.add(notesGlow);
      // flight instruments: the dial faces are drawn live on a transparent sheet over the baked plate
      panel = (gltf.scene.getObjectByName('instrument_panel') as T.Mesh) ?? null;
      if (panel) {
        (panel.material as T.Material).dispose();
        const faces = new T.MeshBasicMaterial({ map: instruments.texture, transparent: true, depthWrite: false }); faces.color.setScalar(0.82); disposables.push(faces);
        panel.material = faces; panel.renderOrder = 3; panel.geometry.computeBoundingBox(); hits.push(panel);
      }
      // window blinds: each curtain is modelled fully lowered. The shader lifts the bottom rail to uDrop below the
      // headrail; slats hang at their own spacing until the rail reaches them, then ride up stacked on it.
      for (const name of ['window_blind_left', 'window_blind_right']) {
        const hang = gltf.scene.getObjectByName(name); if (!hang) continue;
        const blind: Blind = { blind: true, x0: 0, x1: 0, drop: { value: BLIND.rest }, target: BLIND.rest, ticked: BLIND.rest };
        hang.traverse(c => {
          if (!(c instanceof T.Mesh) || !(c.material instanceof T.MeshBasicMaterial)) return;
          c.updateMatrix(); c.geometry.computeBoundingBox(); c.frustumCulled = false;
          const sy = c.matrix.elements[5], ty = c.matrix.elements[13], sx = c.matrix.elements[0], tx = c.matrix.elements[12], bb = c.geometry.boundingBox!;
          blind.x0 = hang.position.x + tx + sx * bb.min.x; blind.x1 = hang.position.x + tx + sx * bb.max.x;
          const n = BLIND.slats.toFixed(1), f = (v: number) => v.toFixed(5);
          c.material.onBeforeCompile = shader => {
            shader.uniforms.uDrop = blind.drop;
            shader.vertexShader = 'uniform float uDrop;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
              float hangY = position.y * ${f(sy)} + ${f(ty)};                       // height below the headrail, in scene units
              float slat = floor((-hangY - 0.07) / ${f(BLIND.pitch)} + 0.5);
              if (slat >= 0.0) {
                float rest = slat >= ${n} ? -${f(BLIND.full)} : -(0.07 + slat * ${f(BLIND.pitch)});
                float held = slat >= ${n} ? -uDrop : max(rest, -uDrop + 0.045 + (${n} - 1.0 - slat) * ${f(BLIND.stack)});
                transformed.y += (held - rest) / ${f(sy)};
              }`);
          };
          c.material.needsUpdate = true;
        });
        blinds.push(blind);
      }
      const deskMesh = gltf.scene.getObjectByName('baked_desk'); if (deskMesh) occluders.push(deskMesh);
      // reader status light: with the monitor, the only thing that moves on its own
      const glow = document.createElement('canvas'); glow.width = glow.height = 64; const gc = glow.getContext('2d')!;
      const gg = gc.createRadialGradient(32, 32, 0, 32, 32, 32); gg.addColorStop(0, 'rgba(200,255,150,1)'); gg.addColorStop(.25, 'rgba(120,255,80,.55)'); gg.addColorStop(1, 'rgba(60,255,40,0)');
      gc.fillStyle = gg; gc.fillRect(0, 0, 64, 64);
      const glowTex = new T.CanvasTexture(glow); glowTex.colorSpace = T.SRGBColorSpace; disposables.push(glowTex);
      const ledMat = new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true }); disposables.push(ledMat);
      led = new T.Sprite(ledMat); led.position.set(3.18, 1.99, 0.96); led.scale.setScalar(0.24); ledMat.opacity = 0; scene.add(led);      // all of the lamp's light: nothing green is baked
      // the monitor's light on the desk is baked; this thin layer lets it breathe with the picture
      const spillTex = new T.CanvasTexture(glow); spillTex.colorSpace = T.SRGBColorSpace; disposables.push(spillTex);
      const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d')!;
      const sg = sx.createRadialGradient(32, 20, 0, 32, 26, 34); sg.addColorStop(0, 'rgba(120,170,255,1)'); sg.addColorStop(.5, 'rgba(90,140,255,.35)'); sg.addColorStop(1, 'rgba(60,110,255,0)');
      sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64); spillTex.image = sc; spillTex.needsUpdate = true;
      const spillMat = new T.MeshBasicMaterial({ map: spillTex, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }); disposables.push(spillMat);
      const spillGeo = new T.PlaneGeometry(4.6, 2.6); disposables.push(spillGeo);
      spill = new T.Mesh(spillGeo, spillMat); spill.rotation.x = -Math.PI / 2; spill.position.set(0, 1.352, 1.0); spill.renderOrder = 4; scene.add(spill);
      scene.updateMatrixWorld(true);
      gltfReady = true; readyAt = performance.now(); resolve();
    }, e => { if (e.lengthComputable && e.total) events.progress(Math.min(e.loaded / e.total, 1)); }, reject);
  });

  // ---------------------------------------------------------------- frame
  let last = performance.now(), fade = 0, readyAt = 0, stillDone = false;
  // If the first seconds run slowly, give up resolution first and the bloom second rather than stutter.
  const pace = { frames: 0, time: 0, level: 0 };
  function frame(now: number) {
    if (disposed) return;
    const dt = Math.min((now - last) / 1000, STEADY ? 2 : 0.05); last = now;
    // cartridges in flight
    for (let i = trips.length - 1; i >= 0; i--) {
      const trip = trips[i], t = clamp01((now - trip.start) / trip.duration);
      place(trip.actor, trip.from + (trip.to - trip.from) * t);
      if (trip.to === 1 && screenState.mode === 'reading' && trip.actor.id === screenState.id) { screenState.progress = trip.actor.u; screenDirty = true; }
      if (t >= 1) { trips.splice(i, 1); trip.done?.(); }
    }
    if (pendingOpen && now >= pendingOpen.at) { const id = pendingOpen.id; pendingOpen = null; events.opened(id); }
    // objects answering the pointer
    for (const a of actors) {
      const moving = trips.some(t => t.actor === a), parked = a.u > 0;
      const want = hovered === a && !moving ? 1 : 0;
      a.hover = reduced ? want : damp(a.hover, want, 11, dt);
      const spec = HOVER[a.key.startsWith('cartridge_') ? 'cartridge' : a.key];
      if (!moving && !parked && spec) {
        let k = a.hover, bounce = 0;
        if (nudge && nudge.actor === a) { const t = (now - nudge.start) / 620; if (t >= 1) nudge = null; else { bounce = Math.sin(t * Math.PI) * (1 - t); k = Math.max(k, bounce * 1.6); } }
        const m = a.mover;
        m.position.set(a.home.x + spec.lift[0] * k, a.home.y + spec.lift[1] * k, a.home.z + spec.lift[2] * k);
        m.quaternion.copy(a.homeQuat);
        if (spec.tilt) { m.rotateX(spec.tilt[0] * k); m.rotateY(spec.tilt[1] * k); m.rotateZ(spec.tilt[2] * k); }
        if (spec.wobble && !reduced) m.rotateY(Math.sin(now / 130) * spec.wobble * k);
        a.tint = LIFT[a.key] ?? 1;
      }
      const shade = a.tint * (1 + 0.2 * a.hover);
      for (const m of a.materials) m.color.setScalar(shade);
    }
    if (notesGlow) { const m = notesGlow.material as T.MeshBasicMaterial; m.opacity = damp(m.opacity, hovered === 'notes' ? 0.3 : 0, 9, dt); }
    // blinds follow the hand, and the instruments follow the pointer
    for (const b of blinds) {
      b.drop.value = reduced ? b.target : damp(b.drop.value, b.target, 10, dt);
      if (Math.abs(b.drop.value - b.ticked) > BLIND.pitch * 3) { b.ticked = b.drop.value; events.cue('tick'); }
    }
    instruments.update(now, dt, fly.on ? fly.x : 0, fly.on ? -fly.y : 0, reduced || STILL);
    // monitor
    power = damp(power, 1, 2.2, dt);
    screenMaterial.uniforms.uTime.value = now / 1000; screenMaterial.uniforms.uPower.value = STILL ? 0.02 : power;
    screenMaterial.uniforms.uStatic.value = reduced ? 0 : damp(screenMaterial.uniforms.uStatic.value, now < staticUntil ? 1 : 0, now < staticUntil ? 40 : 9, dt);
    if (fontsReady && (screenDirty || now - lastScreenDraw > (screenState.mode === 'standby' ? 66 : 260))) drawScreen(now);
    if (spill) (spill.material as T.MeshBasicMaterial).opacity = STILL ? 0 : power * (0.05 + 0.012 * Math.sin(now / 47) + 0.16 * screenMaterial.uniforms.uStatic.value);
    // reader lamp: dark with the slot empty, flickering while a cartridge is read, steady green while one is in
    if (led) {
      const cart = inReader ? cartridges[inReader] : null, seated = !!cart && cart.u > 0.97;
      if (seated && !ledSeat) ledSeat = now; else if (!seated) ledSeat = 0;
      (led.material as T.SpriteMaterial).opacity = !seated ? 0 : now - ledSeat < 900 ? (Math.floor(now / 90) % 2 ? 0.95 : 0.2) : 0.8 + 0.06 * Math.sin(now / 900);
    }
    // camera: two filters in series give an eased start and a soft landing
    pan = damp(pan, view.narrow && !focus ? panTarget : 0, 8, dt);
    computeGoal();
    const rate = reduced ? 1000 : focus || trips.length ? 3.3 : 3.0;
    mid.pos.lerp(goal.pos, 1 - Math.exp(-rate * dt)); mid.look.lerp(goal.look, 1 - Math.exp(-rate * dt));
    cur.pos.lerp(mid.pos, 1 - Math.exp(-rate * 1.25 * dt)); cur.look.lerp(mid.look, 1 - Math.exp(-rate * 1.25 * dt));
    camera.position.copy(cur.pos); camera.lookAt(cur.look);
    // The frame holds still. It used to lean with the pointer and drift a little; on a wide screen that made the whole room swim.
    fade = gltfReady ? damp(fade, 1, 2.4, dt) : 0;
    lens.uniforms.uFade.value = (reduced || STILL) && gltfReady ? 1 : fade; lens.uniforms.uTime.value = STILL ? 0 : now / 1000;
    composer.render(dt);
    if (STILL && gltfReady && !stillDone && now - readyAt > 2500) {
      // The loading still: the home view exactly as the lens draws it, with the monitor dark (the page lays the readout over it).
      stillDone = true;
      const corners = [[-1.235, 3.475], [1.235, 1.905]].map(([x, y]) => new T.Vector3(x, y, 0.04).project(camera));
      const rect = { x: Math.round(corners[0].x * 500 * view.aspect), y: Math.round(-corners[0].y * 500), w: Math.round((corners[1].x - corners[0].x) * 500 * view.aspect), h: Math.round((corners[0].y - corners[1].y) * 500) };
      const url = canvas.toDataURL('image/jpeg', 0.86); (window as any).__hangarStill = { url, rect };
      console.log('HANGAR_STILL_RECT ' + JSON.stringify(rect));
      const a = document.createElement('a'); a.href = url; a.download = 'desk-loading.jpg'; a.click();
    }
    if (gltfReady && fade > 0.98 && pace.level < 2 && !document.hidden && !STEADY) {
      pace.frames++; pace.time += dt;
      if (pace.frames === 90) {
        if (pace.time / pace.frames > 1 / 34) { pace.level++; if (pace.level === 1) renderer.setPixelRatio(1); else bloom.enabled = false; resize(); }
        pace.frames = 0; pace.time = 0;
      }
    }
    raf = requestAnimationFrame(frame);
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  cur.pos.copy(goal.pos); cur.look.copy(goal.look); computeGoal(); mid.pos.copy(goal.pos); mid.look.copy(goal.look); cur.pos.copy(goal.pos); cur.look.copy(goal.look);
  raf = requestAnimationFrame(frame);

  return {
    ready, load, eject, focus: setFocus,
    /** Keyboard alternative to dragging: raise both blinds, or lower them if they are up. */
    blinds() { const up = blinds.every(b => b.target <= BLIND.up + 0.15); for (const b of blinds) b.target = up ? BLIND.full : BLIND.up; events.cue('slide'); },
    /** Screen position of the paperwork on the desk, where the job card lifts from. */
    paperAnchor() { const v = new T.Vector3(-0.9, 1.4, 1.85).project(camera); return { x: (v.x + 1) * view.w / 2, y: (1 - v.y) * view.h / 2 }; },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); observer.disconnect();
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointerleave', onLeave); canvas.removeEventListener('pointercancel', onCancel);
      disposables.forEach(d => d.dispose()); composer.dispose(); target.dispose(); renderer.dispose(); canvas.remove();
    },
  };
}
