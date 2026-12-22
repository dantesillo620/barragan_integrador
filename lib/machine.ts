import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { DEFAULT_FILM, type Brand } from "./brand";
import {
  LOGO_BLUE,
  LOGO_GREEN,
  LOGO_NAME,
  LOGO_PADS,
  LOGO_RED,
  LOGO_TAG,
  LOGO_TRACE,
  LOGO_VIEWBOX,
} from "./logo";

/*
 * Envasadora de paletas, reconstruida a partir del video de planta.
 *
 * Toda la maquina depende de una sola variable, `phase`: los pasos de cadena
 * avanzados. 1 unidad = 1 paso = 1 paleta. Cadena, pelicula, rodillos, cavidades
 * y cuchillas se calculan desde ella, asi que nunca se desfasan entre si.
 *
 * x: avance de la linea, y: altura, z: hacia el operador.
 */

const CHAIN_START = -9;
const CHAIN_END = 8;
const CHAIN_RUN = CHAIN_END - CHAIN_START;
const HOLDERS = 40;
const SPROCKET_R = (HOLDERS - 2 * CHAIN_RUN) / (2 * Math.PI);
const CHAIN_Y = -0.03;

const BAG_H = 1.1;
const BAG_BOTTOM = 0.72;
const BAG_TOP = BAG_BOTTOM + BAG_H;
const CANDY_Y = 1.27;
const CANDY_R = 0.27;
const CANDY_T = 0.165;

const POCKETS = 8;
const DRUM_R = POCKETS / (2 * Math.PI);
const NIP_X = 2;

const BLADES = 3;
const KNIFE_R = BLADES / (2 * Math.PI);
const CUT_X = 4.5;

const RELEASE_ANGLE = 0.85;
const FLOOR_Y = -3.4;

type View = {
  target: [number, number, number];
  az: number;
  el: number;
  dist: number;
  /** desplazamiento de la escena en pantalla, fraccion del ancho/alto */
  shift: [number, number];
};

const VIEWS: View[] = [
  { target: [0.6, 1.0, 0], az: -0.42, el: 0.24, dist: 36, shift: [-0.02, 0.16] },
  { target: [-6.3, 0.7, 0], az: -0.5, el: 0.55, dist: 13, shift: [-0.17, 0] },
  { target: [-4.1, 3.1, 0], az: 0.42, el: 0.14, dist: 16, shift: [-0.17, 0] },
  { target: [-0.5, 1.6, 0], az: -0.5, el: 0.3, dist: 10.5, shift: [-0.17, 0] },
  { target: [2.0, 1.1, 0], az: -0.12, el: 0.42, dist: 9.5, shift: [-0.17, 0] },
  { target: [4.7, 1.2, 0], az: 0.5, el: 0.36, dist: 9.5, shift: [-0.17, 0] },
  { target: [7.7, 0.1, 0], az: 0.5, el: 0.34, dist: 13, shift: [-0.17, 0] },
  { target: [6.5, 1.15, 0], az: 0.3, el: 0.14, dist: 7.6, shift: [-0.17, 0] },
];
const SEAL_VIEW = 4;

export type Machine = {
  setProgress(p: number): void;
  setSpeed(pitchesPerSecond: number): void;
  setPaused(paused: boolean): void;
  setVisible(visible: boolean): void;
  drag(dx: number, dy: number): void;
  /** Imprime el diseño del cliente en toda la pelicula. */
  setBrand(brand: Brand): void;
  /** Imagen cuadrada de los empaques terminados. */
  snapshot(): Promise<Blob | null>;
  dispose(): void;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mod = (v: number, n: number) => ((v % n) + n) % n;

/** Aleatorio determinista: la escena sale igual en cada carga. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/* ---------- texturas ---------- */

function drawLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, width: number) {
  const k = width / LOGO_VIEWBOX.w;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.translate(-(LOGO_VIEWBOX.x + LOGO_VIEWBOX.w / 2), -(LOGO_VIEWBOX.y + LOGO_VIEWBOX.h / 2));
  ctx.strokeStyle = LOGO_GREEN;
  ctx.lineWidth = 24;
  ctx.stroke(new Path2D(LOGO_TRACE));
  for (const [x, y] of LOGO_PADS) {
    ctx.beginPath();
    ctx.arc(x, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.stroke();
  }
  ctx.fillStyle = LOGO_RED;
  ctx.fill(new Path2D(LOGO_NAME));
  ctx.fillStyle = LOGO_BLUE;
  ctx.fill(new Path2D(LOGO_TAG));
  ctx.restore();
}

function canvas2d(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d")! };
}

/**
 * Pelicula impresa, un paso de largo por dos caras de ancho. El doblez va al
 * centro: la mitad inferior es el frente; la superior, el reverso girado 180.
 */
function printFilm(ctx: CanvasRenderingContext2D, brand: Brand) {
  const { width: w, height: h } = ctx.canvas;
  const faceH = h / 2;
  ctx.fillStyle = brand.film;
  ctx.fillRect(0, 0, w, h);
  const face = () => {
    const { art, fit } = brand;
    if (!art) drawLogo(ctx, w / 2, faceH / 2, w * 0.66);
    else {
      const img = fit === "cover" ? art.full : art.logo;
      const k =
        fit === "cover"
          ? Math.max(w / img.width, faceH / img.height)
          : Math.min((w * 0.72) / img.width, (faceH * 0.5) / img.height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, faceH);
      ctx.clip();
      ctx.drawImage(img, (w - img.width * k) / 2, (faceH - img.height * k) / 2, img.width * k, img.height * k);
      ctx.restore();
    }
    ctx.fillStyle = "#15201b"; // marca de registro para la fotocelda
    ctx.fillRect(w * 0.95, faceH - w * 0.09, w * 0.02, w * 0.066);
  };
  ctx.save();
  ctx.translate(0, h / 2);
  face();
  ctx.restore();
  ctx.save();
  ctx.translate(w, h / 2);
  ctx.rotate(Math.PI);
  face();
  ctx.restore();
}

/** Relieve del empaque sellado: estrias horizontales y arrugas radiales en la paleta. */
function sealBump() {
  const w = 512;
  const h = Math.round(w * 2 * BAG_H);
  const { canvas, ctx } = canvas2d(w, h);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 14) {
    ctx.fillStyle = "#b8b8b8";
    ctx.fillRect(0, y, w, 6);
    ctx.fillStyle = "#4c4c4c";
    ctx.fillRect(0, y + 8, w, 4);
  }
  for (const cy of [h / 4, (h * 3) / 4]) {
    const r = 178;
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, cy - r, w, r * 2);
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      ctx.strokeStyle = i % 2 ? "#5a5a5a" : "#a8a8a8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 118, cy + Math.sin(a) * 118);
      ctx.lineTo(w / 2 + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
  }
  return new THREE.CanvasTexture(canvas);
}

function grooveBump() {
  const { canvas, ctx } = canvas2d(4, 32);
  const g = ctx.createLinearGradient(0, 0, 0, 32);
  g.addColorStop(0, "#000");
  g.addColorStop(0.5, "#fff");
  g.addColorStop(1, "#000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  return tex;
}

/* ---------- recorrido de la pelicula ---------- */

/** dir: +1 la pelicula rodea el rodillo en sentido antihorario, -1 horario. */
type Wheel = { x: number; y: number; r: number; dir: 1 | -1 };
type PathPoint = { x: number; y: number; s: number };

const REEL: Wheel = { x: -6.3, y: 5.5, r: 0.82, dir: -1 };
const WHEELS: Wheel[] = [
  REEL,
  { x: -5.45, y: 3.2, r: 0.16, dir: 1 },
  { x: -4.05, y: 4.95, r: 0.16, dir: -1 },
  { x: -4.9, y: 2.7, r: 0.16, dir: 1 },
  { x: -3.15, y: 4.4, r: 0.5, dir: -1 },
  { x: -3.15, y: 3.48, r: 0.4, dir: 1 },
  { x: -2.15, y: 2.6, r: 0.17, dir: 1 },
];
const FOLD_START = { x: -1.6, y: 2.3 };

function beltPath(wheels: Wheel[], end: { x: number; y: number }) {
  const all = [...wheels, { ...end, r: 0, dir: 1 as const }];
  const angles: number[] = [];
  for (let i = 0; i < all.length - 1; i++) {
    const a = all[i];
    const b = all[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const k = b.dir * b.r - a.dir * a.r;
    angles.push(Math.atan2(dy, dx) - Math.asin(clamp(k / Math.hypot(dx, dy), -1, 1)));
  }
  const pts: PathPoint[] = [];
  const push = (x: number, y: number) => {
    const last = pts[pts.length - 1];
    const d = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (!last || d > 1e-4) pts.push({ x, y, s: last ? last.s + d : 0 });
  };
  const contact = (w: Wheel, th: number) =>
    push(w.x + Math.sin(th) * w.r * w.dir, w.y - Math.cos(th) * w.r * w.dir);

  contact(all[0], angles[0]);
  for (let i = 1; i < all.length - 1; i++) {
    const w = all[i];
    let sweep = mod((angles[i] - angles[i - 1]) * w.dir, Math.PI * 2);
    if (sweep > Math.PI * 2 - 0.05) sweep = 0;
    const steps = Math.max(1, Math.ceil(sweep / 0.12));
    for (let j = 0; j <= steps; j++) contact(w, angles[i - 1] + (sweep * w.dir * j) / steps);
  }
  push(end.x, end.y);
  return { pts, exitAngle: angles[angles.length - 1] };
}

/** Abultamiento de la pelicula alrededor de la paleta. */
function bulge(dx: number, y: number) {
  const d2 = (dx * dx + (y - CANDY_Y) ** 2) / (0.37 * 0.37);
  return d2 >= 1 ? 0 : 0.19 * Math.pow(1 - d2, 0.75);
}

/* ---------- geometrias ---------- */

function bagGeometry() {
  const nx = 24;
  const ny = 26;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const x = i / nx - 0.5;
        const t = j / ny;
        const y = BAG_BOTTOM + t * BAG_H;
        pos.push(x, y, side * (0.008 + bulge(x, y)));
        uv.push(i / nx, side > 0 ? t / 2 : 1 - t / 2);
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = base + j * (nx + 1) + i;
        const b = a + 1;
        const c = a + nx + 1;
        const d = c + 1;
        if (side > 0) idx.push(a, b, d, a, d, c);
        else idx.push(a, d, b, a, c, d);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Cuerpo del rodillo sellador: cilindro con POCKETS huecos circulares, y sus cavidades. */
function drumGeometries() {
  const R = DRUM_R - 0.012;
  const y0 = 0.66;
  const y1 = 1.9;
  const rp = 0.37;
  const half = (Math.PI * R) / POCKETS;
  const angles: number[] = [];
  for (let i = 0; i < 72; i++) angles.push((i / 72) * Math.PI * 2);
  for (const cx of [half, -half])
    for (const cy of [y1 - CANDY_Y, y0 - CANDY_Y]) angles.push(mod(Math.atan2(cy, cx), Math.PI * 2));
  angles.sort((a, b) => a - b);
  const M = angles.length;

  const shell = { pos: [] as number[], nor: [] as number[], uv: [] as number[], idx: [] as number[] };
  const bowl = { pos: [] as number[], idx: [] as number[] };
  const K = 6;
  const B = 10;
  for (let p = 0; p < POCKETS; p++) {
    const a0 = (p / POCKETS) * Math.PI * 2;
    const sBase = shell.pos.length / 3;
    for (let k = 0; k <= K; k++)
      for (const th of angles) {
        const c = Math.cos(th);
        const s = Math.sin(th);
        const edge = Math.min(
          Math.abs(c) > 1e-6 ? half / Math.abs(c) : Infinity,
          s > 1e-6 ? (y1 - CANDY_Y) / s : s < -1e-6 ? (y0 - CANDY_Y) / s : Infinity,
        );
        const rho = rp + ((edge - rp) * k) / K;
        const a = a0 + (c * rho) / R;
        const y = CANDY_Y + s * rho;
        shell.pos.push(Math.sin(a) * R, y, Math.cos(a) * R);
        shell.nor.push(Math.sin(a), 0, Math.cos(a));
        shell.uv.push(a, y);
      }
    const bBase = bowl.pos.length / 3;
    for (let k = 0; k <= B; k++)
      for (const th of angles) {
        const q = 1 - k / B;
        const depth = 0.235 * Math.sqrt(Math.max(0, 1 - q ** 4));
        const a = a0 + (Math.cos(th) * rp * q) / R;
        bowl.pos.push(Math.sin(a) * (R - depth), CANDY_Y + Math.sin(th) * rp * q, Math.cos(a) * (R - depth));
      }
    const grid = (base: number, rows: number, idx: number[], flip: boolean) => {
      for (let k = 0; k < rows; k++)
        for (let m = 0; m < M; m++) {
          const n = (m + 1) % M;
          const a = base + k * M + m;
          const b = base + k * M + n;
          const c = base + (k + 1) * M + m;
          const d = base + (k + 1) * M + n;
          if (flip) idx.push(a, b, d, a, d, c);
          else idx.push(a, d, b, a, c, d);
        }
    };
    grid(sBase, K, shell.idx, false);
    grid(bBase, B, bowl.idx, true);
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute("position", new THREE.Float32BufferAttribute(shell.pos, 3));
  body.setAttribute("normal", new THREE.Float32BufferAttribute(shell.nor, 3));
  body.setAttribute("uv", new THREE.Float32BufferAttribute(shell.uv, 2));
  body.setIndex(shell.idx);
  const pockets = new THREE.BufferGeometry();
  pockets.setAttribute("position", new THREE.Float32BufferAttribute(bowl.pos, 3));
  pockets.setIndex(bowl.idx);
  pockets.computeVertexNormals();
  return { body, pockets, y0, y1, slotH: CANDY_Y - rp - y0 };
}

/* ---------- escena ---------- */

export function createMachine(canvas: HTMLCanvasElement, reducedMotion: boolean): Machine {
  const compact = window.matchMedia("(max-width: 820px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true;
  let pixelRatio = Math.min(window.devicePixelRatio, compact ? 1.5 : 1.75);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.82;
  room.dispose();
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(-5, 15, 11);
  key.target.position.set(1, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 10, bottom: -9, near: 2, far: 36 });
  key.shadow.normalBias = 0.03;
  key.shadow.bias = -0.0003;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const std = (color: string, metalness: number, roughness: number, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const steel = std("#eef1f2", 1, 0.34);
  const polished = std("#dde2e4", 1, 0.16);
  const tableMat = std("#e4e8e9", 1, 0.42);
  const dark = std("#3b4246", 0.8, 0.5);
  const black = std("#14181a", 0.3, 0.7);
  const painted = std("#8b9794", 0.05, 0.6);
  const uhmw = std("#f1efe8", 0, 0.6);
  const former = std("#9c7350", 0.35, 0.45, { side: THREE.DoubleSide });
  const stickMat = std("#fbfbf8", 0, 0.55);
  const acrylic = new THREE.MeshPhysicalMaterial({
    color: "#dfe9f2",
    roughness: 0.06,
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const filmCtx = canvas2d(768, Math.round(768 * 2 * BAG_H)).ctx;
  printFilm(filmCtx, { art: null, fit: "logo", film: DEFAULT_FILM });
  const printTex = new THREE.CanvasTexture(filmCtx.canvas);
  printTex.colorSpace = THREE.SRGBColorSpace;
  printTex.wrapS = THREE.RepeatWrapping;
  printTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const movingTex = printTex.clone(); // comparte imagen; solo cambia el offset
  const filmMat = std("#e6e9ea", 0, 0.34, { map: movingTex, side: THREE.DoubleSide });
  const bump = sealBump();
  const bagMat = std("#e6e9ea", 0, 0.36, {
    map: printTex,
    bumpMap: bump,
    bumpScale: 2.2,
    side: THREE.DoubleSide,
    // El empaque existe solo a partir del punto de sellado.
    clippingPlanes: [new THREE.Plane(new THREE.Vector3(1, 0, 0), -NIP_X)],
    clipShadows: true,
  });

  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = scene,
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== acrylic;
    mesh.receiveShadow = mat !== acrylic;
    parent.add(mesh);
    return mesh;
  };
  const box = (
    w: number, h: number, d: number, mat: THREE.Material,
    x: number, y: number, z: number, parent?: THREE.Object3D,
  ) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const cyl = (
    r: number, h: number, mat: THREE.Material,
    x: number, y: number, z: number, parent?: THREE.Object3D, seg = 40,
  ) => add(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, parent);

  /* bancada */
  const deckStart = -4.7;
  const deckEnd = 8.25;
  const deckLen = deckEnd - deckStart;
  const deckX = (deckStart + deckEnd) / 2;
  for (const s of [1, -1]) {
    box(deckLen, 0.1, 1.76, tableMat, deckX, -0.05, s * 1.05);
    box(17.6, 2.55, 0.06, steel, -0.55, -1.375, s * 1.88);
    for (const x of [-9, -3.3, 2.4, 7.9]) {
      box(0.22, 0.7, 0.22, dark, x, -2.95, s * 1.7);
      cyl(0.24, 0.1, dark, x, FLOOR_Y + 0.05, s * 1.7);
    }
    // placas atornilladas bajo los rodillos
    box(2.3, 0.03, 1.5, steel, NIP_X, 0.012, s * 1.1);
    for (const bx of [-1.02, 1.02])
      for (const bz of [0.45, 1.75]) cyl(0.05, 0.03, dark, NIP_X + bx, 0.03, s * bz, undefined, 12);
    // tolva de carga
    const hx = -6.95;
    box(4.5, 0.05, 1.6, steel, hx, -0.62, s * 1.1);
    box(4.5, 0.75, 0.06, steel, hx, -0.28, s * 0.3);
    box(4.5, 0.75, 0.06, steel, hx, -0.28, s * 1.87);
    box(0.06, 0.75, 1.6, steel, hx - 2.25, -0.28, s * 1.1);
    box(0.06, 0.75, 1.6, steel, hx + 2.25, -0.28, s * 1.1);
    // guias de la cadena
    box(5.2, 0.16, 0.14, uhmw, -2, 0.09, s * 0.27);
    box(3.5, 0.34, 0.025, former, -2.75, 0.78, s * 0.34);
    for (const gx of [-4.2, -2.7, -1.25]) cyl(0.03, 0.62, polished, gx, 0.31, s * 0.4, undefined, 12);
    // costados del piñon de salida
    box(1.1, 1.5, 0.05, steel, 8.3, -0.9, s * 0.42);
  }
  const axle = new THREE.CylinderGeometry(0.16, 0.16, 1.5, 24).rotateX(Math.PI / 2);
  const gearGeo = new THREE.CylinderGeometry(SPROCKET_R - 0.07, SPROCKET_R - 0.07, 0.12, 12).rotateX(Math.PI / 2);
  const sprockets = [CHAIN_START, CHAIN_END].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, CHAIN_Y - SPROCKET_R, 0);
    add(axle, polished, 0, 0, 0, g);
    add(gearGeo, dark, 0, 0, 0, g);
    scene.add(g);
    return g;
  });

  /* logo en el costado */
  {
    const { canvas: c, ctx } = canvas2d(1024, 400);
    ctx.fillStyle = "#f7f8f7";
    ctx.fillRect(0, 0, 1024, 400);
    drawLogo(ctx, 512, 200, 900);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mesh = add(
      new THREE.PlaneGeometry(4.2, (4.2 * 400) / 1024),
      std("#e2e5e5", 0, 0.5, { map: tex }),
      1.2, -1.35, 1.925,
    );
    mesh.castShadow = false;
  }

  /* torre de pelicula: placa trasera y rodillos en voladizo */
  box(5.9, 6.9, 0.14, painted, -4.45, 3.35, -2.05);
  for (const x of [-7.4, -1.5]) box(0.2, 7, 0.2, steel, x, 3.4, -2.05);
  box(6.1, 0.2, 0.2, steel, -4.45, 6.85, -2.05);

  const rollMat = std(DEFAULT_FILM, 0, 0.5);
  const spinners: { obj: THREE.Object3D; rate: number }[] = [];
  const along = (r: number, len: number, seg = 40) =>
    new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
  WHEELS.forEach((w, i) => {
    const g = new THREE.Group();
    g.position.set(w.x, w.y, 0);
    scene.add(g);
    const rr = w.r - 0.008;
    if (i === 0) {
      add(along(rr, 2.2, 64), rollMat, 0, 0, 0, g);
      for (const z of [1.104, -1.104]) {
        const ring = add(new THREE.RingGeometry(0.3, rr, 48), std("#e3e0d8", 0, 0.8), 0, 0, z, g);
        if (z < 0) ring.rotation.y = Math.PI;
      }
      add(along(0.3, 2.9), steel, 0, 0, -0.05, g);
      add(along(0.42, 0.14, 10), dark, 0, 0, 1.2, g);
      add(along(0.14, 4), polished, 0, 0, -0.1, g);
      add(new THREE.BoxGeometry(0.5, 0.06, 0.04), polished, 0, 0, 1.3, g);
    } else {
      const isDrive = i === 4;
      add(along(rr, 2.5, 48), isDrive ? dark : polished, 0, 0, 0, g);
      add(along(Math.min(0.12, rr * 0.8), 3.5), steel, 0, 0, -0.35, g);
      add(along(rr * 0.62, 0.04, 6), dark, 0, 0, 1.27, g);
      if (w.r > 0.3) add(along(rr * 0.55, 0.75), dark, 0, 0, -1.6, g);
    }
    spinners.push({ obj: g, rate: w.dir / w.r });
  });
  // brazo de apriete del rodillo de arrastre
  box(0.1, 0.62, 0.08, polished, -3.28, 3.2, 1.42).rotation.z = -0.35;

  /* pelicula: tramo de rodillos (estatico, la impresion corre por offset) */
  const { pts, exitAngle } = beltPath(WHEELS, FOLD_START);
  const foldN = 72;
  const foldM = 44;
  const ridge: PathPoint[] = [];
  {
    const x0 = FOLD_START.x;
    const x1 = 0.6;
    const span = x1 - x0;
    const m0 = Math.tan(exitAngle) * span;
    let s = pts[pts.length - 1].s;
    for (let i = 0; i <= foldN; i++) {
      const x = x0 + ((NIP_X - x0) * i) / foldN;
      const t = clamp((x - x0) / span, 0, 1);
      const h = 2 * t ** 3 - 3 * t ** 2 + 1;
      const y = h * FOLD_START.y + (t ** 3 - 2 * t ** 2 + t) * m0 + (1 - h) * BAG_TOP;
      const p = ridge[i - 1];
      if (p) s += Math.hypot(x - p.x, y - p.y);
      ridge.push({ x, y, s });
    }
  }
  const nipS = ridge[foldN].s;
  const filmU = (s: number) => s - nipS + 0.5;
  {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    pts.forEach((p, i) => {
      for (const z of [-BAG_H, BAG_H]) {
        pos.push(p.x, p.y, z);
        uv.push(filmU(p.s), 0.5 - z / (2 * BAG_H));
      }
      if (i) {
        const a = (i - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, filmMat, 0, 0, 0);
  }

  /* pelicula: tramo de doblado, se recalcula en cada cuadro */
  const fold = new THREE.BufferGeometry();
  const foldPos = new Float32Array((foldN + 1) * (foldM + 1) * 3);
  {
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= foldN; i++)
      for (let j = 0; j <= foldM; j++) {
        uv.push(filmU(ridge[i].s), 1 - j / foldM);
        if (i < foldN && j < foldM) {
          const a = i * (foldM + 1) + j;
          const c = a + foldM + 1;
          idx.push(a, a + 1, c, a + 1, c + 1, c);
        }
      }
    fold.setAttribute("position", new THREE.BufferAttribute(foldPos, 3).setUsage(THREE.DynamicDrawUsage));
    fold.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    fold.setIndex(idx);
  }
  const foldAngle = (x: number) => smooth(-1.6, 0.45, x) * (Math.PI / 2);
  const foldPoint = (x: number, yTop: number, w: number, g: number): [number, number] => {
    const a = Math.abs(w);
    const phi = foldAngle(x);
    // ya doblada, y = yTop - |w|: la impresion empalma exacta con la del empaque
    if (a <= g) return [yTop - a * Math.sin(phi), w];
    return [yTop - a * Math.sin(phi), Math.sign(w) * (g + (a - g) * Math.cos(phi))];
  };
  const updateFold = (phase: number) => {
    const frac = mod(phase, 1);
    let k = 0;
    for (let i = 0; i <= foldN; i++) {
      const { x, y: yTop } = ridge[i];
      const gap = 0.2 - 0.185 * smooth(0.9, NIP_X, x);
      let dx = mod(x - frac, 1); // las paletas estan en x entero + frac
      if (dx > 0.5) dx -= 1;
      for (let j = 0; j <= foldM; j++) {
        const w = (j / foldM) * 2 * BAG_H - BAG_H;
        let [y, z] = foldPoint(x, yTop, w, gap);
        if (x > 0.7) z = Math.sign(z) * Math.max(Math.abs(z), bulge(dx, y));
        foldPos[k++] = x;
        foldPos[k++] = y;
        foldPos[k++] = z;
      }
    }
    fold.attributes.position.needsUpdate = true;
    fold.computeVertexNormals();
  };
  add(fold, filmMat, 0, 0, 0).frustumCulled = false;

  /* formador: dos alas que acompañan el doblez por fuera */
  for (const s of [1, -1]) {
    const pos: number[] = [];
    const idx: number[] = [];
    const n = 24;
    const m = 8;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const x = -0.75 + (1.2 * i) / n;
        const r = ridge[Math.round(((x - FOLD_START.x) / (NIP_X - FOLD_START.x)) * foldN)];
        const inner = 0.95 - 0.5 * (i / n);
        const w = inner + ((1.2 - inner) * j) / m;
        const [y, z] = foldPoint(x, r.y, w, 0.2);
        const phi = foldAngle(x);
        pos.push(x, y + Math.cos(phi) * 0.035, s * (z + Math.sin(phi) * 0.035));
        if (i < n && j < m) {
          const a = i * (m + 1) + j;
          const c = a + m + 1;
          idx.push(a, a + 1, c, a + 1, c + 1, c);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, former, 0, 0, 0);
    // soporte ajustable
    box(0.07, 1.75, 0.2, steel, 0.42, 0.87, s * 0.62);
    box(0.42, 0.14, 0.4, steel, 0.42, 0.1, s * 0.62);
    cyl(0.07, 0.12, dark, 0.48, 1.35, s * 0.62, undefined, 6).rotation.z = Math.PI / 2;
    box(0.05, 0.06, 0.34, steel, 0.42, 1.15, s * 0.42);
  }

  /* rodillos selladores */
  const groove = grooveBump();
  const knurl = std("#c2c8ca", 1, 0.3, { bumpMap: groove, bumpScale: 3 });
  const cavity = std("#9aa1a4", 1, 0.26, { side: THREE.DoubleSide });
  const drumGeo = drumGeometries();
  // El rodillo del frente se vuelve translucido en el paso de sellado (ver placeCamera).
  const ghostMats: THREE.MeshStandardMaterial[] = [];
  const drums = [1, -1].map((s) => {
    const skin = (m: THREE.MeshStandardMaterial) => {
      if (s < 0) return m;
      const ghost = m.clone();
      ghost.transparent = true;
      ghostMats.push(ghost);
      return ghost;
    };
    const [knurlMat, cavityMat, capMat, baseMat, boltMat, slotMat] = [knurl, cavity, steel, dark, polished, black].map(skin);
    const g = new THREE.Group();
    g.position.set(NIP_X, 0, s * DRUM_R);
    add(drumGeo.body, knurlMat, 0, 0, 0, g);
    add(drumGeo.pockets, cavityMat, 0, 0, 0, g);
    const R = DRUM_R - 0.012;
    add(new THREE.CylinderGeometry(1.17, 1.19, 0.28, 72), capMat, 0, drumGeo.y1 + 0.14, 0, g);
    add(new THREE.RingGeometry(0.4, R, 72).rotateX(-Math.PI / 2), capMat, 0, drumGeo.y1, 0, g);
    add(new THREE.RingGeometry(0.4, R, 72).rotateX(Math.PI / 2), baseMat, 0, drumGeo.y0, 0, g);
    cyl(0.46, 0.66, boltMat, 0, 0.33, 0, g);
    cyl(0.2, 0.04, boltMat, 0, drumGeo.y1 + 0.3, 0, g);
    cyl(0.13, 0.1, capMat, 0, drumGeo.y1 + 0.36, 0, g, 6);
    for (let p = 0; p < POCKETS; p++) {
      const a = (p / POCKETS) * Math.PI * 2;
      const slot = box(0.1, drumGeo.slotH + 0.03, 0.03, slotMat, Math.sin(a) * (R - 0.011), drumGeo.y0 + drumGeo.slotH / 2, Math.cos(a) * (R - 0.011), g);
      slot.rotation.y = a;
      slot.castShadow = false;
    }
    scene.add(g);
    return { g, s };
  });

  /* estacion de corte: dos ejes con cuchillas, guarda de acrilico */
  const knives = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.position.set(CUT_X, 0, s * KNIFE_R);
    cyl(0.27, 1.5, steel, 0, 1.27, 0, g);
    cyl(0.34, 0.5, polished, 0, 0.25, 0, g);
    cyl(0.2, 0.75, polished, 0, 2.3, 0, g);
    for (let b = 0; b < BLADES; b++) {
      const arm = new THREE.Group();
      arm.rotation.y = (b / BLADES) * Math.PI * 2 + (s > 0 ? Math.PI : 0);
      box(0.16, 1.3, 0.14, dark, 0, 1.27, 0.3, arm);
      box(0.035, 1.22, KNIFE_R - 0.3, polished, 0, 1.27, (KNIFE_R + 0.3) / 2, arm);
      g.add(arm);
    }
    scene.add(g);
    return { g, s };
  });
  {
    const hw = 0.98;
    const hd = 1.12;
    for (const x of [-hw, hw])
      for (const z of [-hd, hd]) {
        cyl(0.14, 2.5, polished, CUT_X + x, 1.25, z);
        cyl(0.2, 0.06, dark, CUT_X + x, 0.03, z);
        cyl(0.1, 0.14, dark, CUT_X + x, 2.68, z, undefined, 12);
      }
    const plate = new THREE.Shape();
    plate.moveTo(-1.18, -1.32).lineTo(1.18, -1.32).lineTo(1.18, 1.32).lineTo(-1.18, 1.32).closePath();
    for (const z of [KNIFE_R, -KNIFE_R]) plate.holes.push(new THREE.Path().absarc(0, z, 0.36, 0, Math.PI * 2, true));
    add(
      new THREE.ExtrudeGeometry(plate, { depth: 0.12, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2),
      steel, CUT_X, 2.5, 0,
    );
    for (const z of [KNIFE_R, -KNIFE_R]) {
      const bearing = add(new THREE.TorusGeometry(0.3, 0.05, 10, 40).rotateX(Math.PI / 2), dark, CUT_X, 2.6, z);
      bearing.castShadow = false;
    }
    for (const s of [1, -1]) {
      box(hw * 2 - 0.1, 2.3, 0.04, acrylic, CUT_X, 1.3, s * (hd + 0.02));
      for (const x of [-hw - 0.02, hw + 0.02]) box(0.04, 2.3, 0.62, acrylic, CUT_X + x, 1.3, s * 0.72);
    }
  }

  /* tablero electrico */
  box(2.1, 1.9, 0.8, painted, 7.1, 1.75, -2.5);
  box(1.94, 1.74, 0.03, painted, 7.1, 1.75, -2.09);
  cyl(0.06, 0.05, dark, 7.9, 1.7, -2.06, undefined, 16).rotation.x = Math.PI / 2;
  box(0.24, 4.2, 0.24, dark, 7.1, -1.3, -2.5);

  /* charola de salida */
  const bin = { x: 10.8, y: -1.75, w: 2.2, d: 2.6, h: 1.0 };
  box(bin.w, 0.05, bin.d, steel, bin.x, bin.y - bin.h, 0);
  for (const s of [1, -1]) {
    box(bin.w, bin.h, 0.05, steel, bin.x, bin.y - bin.h / 2, (s * bin.d) / 2);
    box(0.05, bin.h, bin.d, steel, bin.x + (s * bin.w) / 2, bin.y - bin.h / 2, 0);
    for (const x of [-0.95, 0.95]) box(0.12, 0.7, 0.12, dark, bin.x + x, -3.05, s * 1.15);
  }

  /* producto y portadores */
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const tubeGeo = new THREE.LatheGeometry(
    [[0.055, 0.1], [0.055, 0.6], [0.1, 0.6], [0.105, 0.58], [0.105, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)),
    24,
  );
  const holeGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.222, 14).rotateX(Math.PI / 2).translate(0, 0.2, 0);
  const tubes = instanced(tubeGeo, std("#d3d8da", 1, 0.2, { side: THREE.DoubleSide }), HOLDERS);
  const holes = instanced(holeGeo, black, HOLDERS);
  const links = instanced(new THREE.BoxGeometry(0.86, 0.05, 0.2), dark, HOLDERS);
  const pins = instanced(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 12).rotateX(Math.PI / 2).translate(0.5, 0, 0), polished, HOLDERS);

  const candyGeo = new THREE.SphereGeometry(1, 28, 18).scale(CANDY_R, CANDY_R, CANDY_T).translate(0, CANDY_Y, 0);
  const candyMat = new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const stickGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 10).translate(0, 0.66, 0);
  const candies = instanced(candyGeo, candyMat, HOLDERS);
  const sticks = instanced(stickGeo, stickMat, HOLDERS);
  const bagGeo = bagGeometry();
  const bags = instanced(bagGeo, bagMat, HOLDERS);

  const rand = rng(7);
  const flavours = ["#f0561a", "#dc1f27", "#f4a40c", "#2f9a3e", "#c8141d"].map((c) => new THREE.Color(c));
  const holderData = Array.from({ length: HOLDERS }, (_, i) => {
    candies.setColorAt(i, flavours[Math.floor(rand() * flavours.length)]);
    return { load: 0.9 + rand() * 2.4, yaw: (rand() * 2 - 1) ** 3 * 0.75 };
  });

  // montones: paletas sueltas en las tolvas y empaques en la charola
  {
    const n = compact ? 170 : 260;
    const heap = instanced(candyGeo.clone().translate(0, -CANDY_Y, 0), candyMat, n * 2);
    const heapSticks = instanced(stickGeo.clone().translate(0, -CANDY_Y, 0), stickMat, n * 2);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const one = new THREE.Vector3(1, 1, 1);
    const at = new THREE.Vector3();
    const tip = new THREE.Vector3();
    /** Reintenta hasta que la punta del palito quede dentro del recipiente. */
    const settle = (place: () => void, inside: (p: THREE.Vector3) => boolean) => {
      for (let k = 0; k < 40; k++) {
        place();
        q.setFromEuler(e);
        tip.set(0, 0.16 - CANDY_Y, 0).applyQuaternion(q).add(at);
        if (inside(tip)) break;
      }
      m.compose(at, q, one);
    };
    for (let i = 0; i < n * 2; i++) {
      const s = i % 2 ? 1 : -1;
      settle(
        () => {
          const u = rand();
          const v = rand();
          const mound = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
          e.set(Math.PI / 2 + (rand() - 0.5) * 0.9, rand() * Math.PI * 2, (rand() - 0.5) * 0.9, "YXZ");
          at.set(-8.9 + u * 3.9, -0.45 + rand() * (0.2 + 0.5 * mound), s * (0.64 + v * 0.9));
        },
        (p) => p.x > -9.12 && p.x < -4.8 && p.z * s > 0.38 && p.z * s < 1.8 && p.y > -0.58,
      );
      heap.setMatrixAt(i, m);
      heap.setColorAt(i, flavours[Math.floor(rand() * flavours.length)]);
      heapSticks.setMatrixAt(i, m);
    }
    const packs = 46;
    const c = new THREE.Vector3(0, -CANDY_Y, 0);
    const done = instanced(bagGeo.clone().translate(c.x, c.y, c.z), bagMat, packs);
    const doneSticks = instanced(stickGeo.clone().translate(c.x, c.y, c.z), stickMat, packs);
    for (let i = 0; i < packs; i++) {
      settle(
        () => {
          e.set(-Math.PI / 2 + (rand() - 0.5) * 0.7, (rand() - 0.5) * 0.7, rand() * Math.PI * 2);
          at.set(bin.x + (rand() - 0.5) * 1.1, bin.y - 0.85 + (i / packs) * 0.75, (rand() - 0.5) * 1.5);
        },
        (p) => Math.abs(p.x - bin.x) < bin.w / 2 - 0.06 && Math.abs(p.z) < bin.d / 2 - 0.06 && p.y > bin.y - bin.h,
      );
      done.setMatrixAt(i, m);
      doneSticks.setMatrixAt(i, m);
    }
  }

  /* piso: solo recibe sombra, el fondo es el de la pagina */
  const floor = add(new THREE.PlaneGeometry(120, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.16 }), 0, FLOOR_Y, 0);
  floor.castShadow = false;

  /* ---------- cinematica ---------- */

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const QY = new THREE.Quaternion();
  const Pos = new THREE.Vector3();
  const Scl = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const Y = new THREE.Vector3(0, 1, 0);
  const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
  const halfTurn = Math.PI * SPROCKET_R;
  const releaseD = CHAIN_RUN + RELEASE_ANGLE * SPROCKET_R;

  /** Posicion y giro del portador a una distancia d sobre la cadena. */
  const onChain = (d: number, out: THREE.Vector3) => {
    const yc = CHAIN_Y - SPROCKET_R;
    if (d < CHAIN_RUN) {
      out.set(CHAIN_START + d, CHAIN_Y, 0);
      return 0;
    }
    if (d < CHAIN_RUN + halfTurn) {
      const a = (d - CHAIN_RUN) / SPROCKET_R;
      out.set(CHAIN_END + Math.sin(a) * SPROCKET_R, yc + Math.cos(a) * SPROCKET_R, 0);
      return -a;
    }
    if (d < 2 * CHAIN_RUN + halfTurn) {
      out.set(CHAIN_END - (d - CHAIN_RUN - halfTurn), yc - SPROCKET_R, 0);
      return Math.PI;
    }
    const a = (d - 2 * CHAIN_RUN - halfTurn) / SPROCKET_R;
    out.set(CHAIN_START - Math.sin(a) * SPROCKET_R, yc - Math.cos(a) * SPROCKET_R, 0);
    return Math.PI - a;
  };

  const pose = (phase: number) => {
    for (let i = 0; i < HOLDERS; i++) {
      const d = mod(i + phase, HOLDERS);
      const rot = onChain(d, Pos);
      M.compose(Pos, Q.setFromAxisAngle(Z, rot), Scl.setScalar(1));
      tubes.setMatrixAt(i, M);
      holes.setMatrixAt(i, M);
      links.setMatrixAt(i, M);
      pins.setMatrixAt(i, M);

      const { load, yaw } = holderData[i];
      const x = CHAIN_START + d;
      const fall = d - releaseD;
      if (d < load || fall > 1.45) {
        candies.setMatrixAt(i, HIDDEN);
        sticks.setMatrixAt(i, HIDDEN);
        bags.setMatrixAt(i, HIDDEN);
        continue;
      }
      let grow = 1;
      if (fall > 0) {
        // se suelta del tubo, sale por inercia y cae a la charola
        const rot0 = onChain(releaseD, Pos);
        Pos.x += 0.95 * fall;
        Pos.y += 0.5 * fall - 1.75 * fall * fall;
        Q.setFromAxisAngle(Z, rot0 - 0.55 * fall);
      } else if (d < load + 0.7) {
        // el operador la inserta desde arriba
        const t = (d - load) / 0.7;
        Pos.y += 0.95 * (1 - t) ** 2;
        grow = smooth(0, 0.35, t);
      }
      const free = smooth(CUT_X + 0.5, CUT_X + 1.3, x);
      Q.multiply(QY.setFromAxisAngle(Y, yaw * free));
      M.compose(Pos, Q, Scl.setScalar(grow));
      sticks.setMatrixAt(i, M);
      candies.setMatrixAt(i, x > NIP_X + 0.4 ? HIDDEN : M);
      if (x > NIP_X - 0.5) {
        M.compose(Pos, Q, Scl.set(x > CUT_X + 0.5 ? 0.965 : 1, 1, 1));
        bags.setMatrixAt(i, M);
      } else bags.setMatrixAt(i, HIDDEN);
    }
    for (const mesh of [tubes, holes, links, pins, candies, sticks, bags]) mesh.instanceMatrix.needsUpdate = true;

    // el lado interno de cada rodillo avanza con el producto
    for (const { g, s } of drums) g.rotation.y = -s * phase * ((Math.PI * 2) / POCKETS) + (s > 0 ? Math.PI : 0);
    for (const { g, s } of knives) g.rotation.y = -s * phase * ((Math.PI * 2) / BLADES);
    for (const { obj, rate } of spinners) obj.rotation.z = phase * rate;
    for (const g of sprockets) g.rotation.z = -phase / SPROCKET_R;
    movingTex.offset.x = -mod(phase, 1);
    updateFold(phase);
  };

  /* ---------- camara ---------- */

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 120);
  let width = 1;
  let height = 1;
  const cam = { p: 0, yaw: 0, pitch: 0 };
  const goal = { p: 0, yaw: 0, pitch: 0 };
  const tgt = new THREE.Vector3();

  const placeCamera = () => {
    const i = clamp(Math.floor(cam.p), 0, VIEWS.length - 2);
    const a = VIEWS[i];
    const b = VIEWS[i + 1];
    const t = smooth(0.12, 0.88, cam.p - i);
    const mix = (u: number, v: number) => u + (v - u) * t;
    const narrow = width < 820;
    // en vertical el texto va abajo: la escena sube y se aleja segun el ancho
    const fit = narrow ? Math.max(1, (1.05 * height) / width) : Math.max(1, (1.5 * height) / width);
    const heroFit = narrow ? 1.12 : 1;
    const dist = mix(a.dist * (i === 0 ? heroFit : 1), b.dist) * fit;
    const az = mix(a.az, b.az) + cam.yaw;
    const el = clamp(mix(a.el, b.el) + cam.pitch, 0.04, 1.35);
    tgt.set(mix(a.target[0], b.target[0]), mix(a.target[1], b.target[1]), mix(a.target[2], b.target[2]));
    camera.position.set(
      tgt.x + Math.sin(az) * Math.cos(el) * dist,
      tgt.y + Math.sin(el) * dist,
      tgt.z + Math.cos(az) * Math.cos(el) * dist,
    );
    camera.lookAt(tgt);
    const sx = narrow ? 0 : mix(a.shift[0], b.shift[0]);
    const sy = narrow ? -0.17 : mix(a.shift[1], b.shift[1]);
    const ghost = 1 - 0.76 * (1 - smooth(0.25, 0.7, Math.abs(cam.p - SEAL_VIEW)));
    for (const m of ghostMats) m.opacity = ghost;
    camera.setViewOffset(width, height, -sx * width, -sy * height, width, height);
  };

  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    dirty = true;
  };

  /* ---------- ciclo ---------- */

  let phase = 0.35;
  let speed = 0.8;
  let rate = reducedMotion ? 0 : speed; // velocidad actual, con arranque y paro suaves
  let paused = reducedMotion;
  let visible = true;
  let dirty = true;
  let last = 0;
  let slow = 0;

  const tick = (now: number) => {
    const raw = (now - last) / 1000;
    // la marca de tiempo del cuadro puede llegar un poco antes que la ultima medida:
    // un dt negativo empujaria la camara fuera de las vistas
    const dt = Math.min(0.05, Math.max(0, raw));
    last = now;
    const k = 1 - Math.exp(-dt * 6);
    rate += ((paused ? 0 : speed) - rate) * (1 - Math.exp(-dt * 5));
    if (paused && rate < 0.004) rate = 0;
    phase += rate * dt;

    let moving = false;
    for (const key of ["p", "yaw", "pitch"] as const) {
      const delta = goal[key] - cam[key];
      if (Math.abs(delta) > 1e-4) {
        cam[key] += reducedMotion ? delta : delta * k;
        moving = true;
      }
    }
    if (!dirty && !moving && rate === 0) return;
    dirty = false;

    pose(phase);
    placeCamera();
    renderer.render(scene, camera);

    // si el equipo no alcanza, baja la resolucion antes que la fluidez
    slow = raw > 0.03 && raw < 0.2 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && pixelRatio > 0.8) {
      pixelRatio = Math.max(0.8, pixelRatio * 0.8);
      slow = 0;
      resize();
    }
  };

  const sync = () => {
    const run = visible && !document.hidden;
    last = performance.now();
    renderer.setAnimationLoop(run ? tick : null);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  resize();
  sync();

  return {
    setProgress(p) {
      // ScrollTrigger puede mandar NaN al recargar, antes de medir la seccion
      if (!Number.isFinite(p)) return;
      const next = clamp(p, 0, 1) * (VIEWS.length - 1);
      const target = reducedMotion ? Math.round(next) : next;
      if (Math.round(target) !== Math.round(goal.p)) goal.yaw = goal.pitch = 0;
      goal.p = target;
    },
    setSpeed(v) {
      speed = v;
    },
    setPaused(v) {
      paused = v;
    },
    setVisible(v) {
      if (v === visible) return;
      visible = v;
      sync();
    },
    drag(dx, dy) {
      goal.yaw = clamp(goal.yaw - dx * 0.005, -1.3, 1.3);
      goal.pitch = clamp(goal.pitch + dy * 0.004, -0.4, 0.7);
    },
    setBrand(brand) {
      printFilm(filmCtx, brand);
      // comparten imagen, pero cada textura lleva su propia version
      printTex.needsUpdate = true;
      movingTex.needsUpdate = true;
      rollMat.color.set(brand.film);
      dirty = true;
    },
    snapshot() {
      const side = 1200;
      const view = VIEWS[VIEWS.length - 1];
      renderer.setPixelRatio(1);
      renderer.setSize(side, side, false);
      camera.clearViewOffset();
      camera.aspect = 1;
      camera.updateProjectionMatrix();
      tgt.set(...view.target);
      camera.position.setFromSphericalCoords(view.dist * 1.12, Math.PI / 2 - view.el, view.az).add(tgt);
      camera.lookAt(tgt);
      renderer.render(scene, camera);

      const { canvas: out, ctx } = canvas2d(side, side);
      ctx.fillStyle = "#eef1f1";
      ctx.fillRect(0, 0, side, side);
      ctx.drawImage(canvas, 0, 0, side, side);
      ctx.fillStyle = "#fbfcfc";
      ctx.fillRect(0, side - 130, side, 130);
      drawLogo(ctx, 190, side - 65, 260);

      // deja la vista en pantalla como estaba, antes del siguiente cuadro
      resize();
      placeCamera();
      renderer.render(scene, camera);
      return new Promise((done) => out.toBlob(done, "image/png"));
    },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.bumpMap?.dispose();
        m.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      key.shadow.map?.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
