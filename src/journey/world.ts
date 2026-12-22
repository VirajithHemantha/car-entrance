import PLATE_DATA from './plates.json';

/**
 * The landscape: aerial plates stacked into one vertical world, driven bottom → top.
 * `road` is the traced road centre line ([y, x] fractions, bottom → top) from plates.json.
 */
export interface Plate {
  id: string;
  src: string;
  ar: number;
  road: [number, number][];
}

export const PLATES = PLATE_DATA as unknown as Plate[];
export const plateIndex = (id: string) => PLATES.findIndex((p) => p.id === id);

/** Crop the outer gardens to frame the road. */
export const SCALE = 1.12;

/** Overlap between neighbouring plates, × width (hidden under a mist band). */
export const OVERLAP = SCALE * 72 / 941;
/** Golden sky above the hotel, × width. */
export const SKY = 1.1;
/** The car stops here on the last plate (fraction of its height, from the top): the middle. */
export const END_YF = 0.5;

export interface Pt {
  x: number;
  y: number;
}

export interface WorldModel {
  W: number;
  vh: number;
  heights: number[];
  tops: number[];
  lefts: number[];
  pw: number;
  height: number;
  d: string;
  length: number;
  /** world point inside plate i at fractional (yf, xf) */
  at: (i: number, yf: number, xf: number) => Pt;
  /** journey progress (0–1) when the car reaches world y */
  pAtY: (y: number) => number;
  /** journey progress when the car reaches a plate's yf */
  pAt: (i: number, yf: number) => number;
  /** car point at progress p */
  pointAt: (p: number) => Pt;
}

function catmullRom(p: Pt[]): string {
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(p[0].x)},${f(p[0].y)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] || p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d;
}

export function buildWorld(W: number, vh: number): WorldModel {
  const pw = SCALE * W;
  const heights = PLATES.map((p) => p.ar * pw);
  // Each 941px image shares a centered 72px transition with its neighbour.
  const lefts = PLATES.map(() => (W - pw) / 2);
  const ov = OVERLAP * W;
  const tops: number[] = new Array(PLATES.length);
  let t = SKY * W;
  for (let i = PLATES.length - 1; i >= 0; i--) {
    tops[i] = t;
    t += heights[i] - ov;
  }
  const height = t + ov;
  const at = (i: number, yf: number, xf: number) => ({ x: lefts[i] + xf * pw, y: tops[i] + yf * heights[i] });
  const pts = PLATES.flatMap((p, i) => p.road
    .filter(([y]) => (i === PLATES.length - 1 ? y >= END_YF : y * heights[i] > ov) && (i === 0 || (1 - y) * heights[i] > ov))
    .map(([yf, xf]) => at(i, yf, xf)));
  const d = catmullRom(pts);

  // Measure the path once so chapters can be placed by progress
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d);
  svg.appendChild(path);
  document.body.appendChild(svg);
  const length = path.getTotalLength();
  const N = 1000;
  const samples: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const q = path.getPointAtLength((length * i) / N);
    samples.push({ x: q.x, y: q.y });
  }
  svg.remove();

  const pAtY = (y: number) => {
    for (let i = 0; i <= N; i++) if (samples[i].y <= y) return i / N;
    return 1;
  };
  const pointAt = (p: number) => samples[Math.max(0, Math.min(N, Math.round(p * N)))];

  return { W, vh, heights, tops, lefts, pw, height, d, length, at, pAtY, pAt: (i, yf) => pAtY(at(i, yf, 0).y), pointAt };
}
