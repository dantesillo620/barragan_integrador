// Fondo de circuito impreso: grupos de pistas paralelas que entran desde los
// bordes, doblan a 45° como la pista del logo y terminan en un pad.

export type Point = [number, number];
export type Pulse = { d: string; duration: number; delay: number };
export type Board = { w: number; h: number; traces: string[]; pulses: Pulse[]; pads: Point[]; vias: Point[] };

const GAP = 14; // separacion entre pistas de un mismo grupo
const BEND = Math.SQRT2 - 1; // corrimiento por pista para que las diagonales queden paralelas

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

export function layout(w: number, h: number, seed: number, density = 1): Board {
  const rand = random(seed);
  const between = (min: number, max: number) => min + rand() * (max - min);
  const reach = Math.min(Math.max(w * 0.3, 130), 520);
  const board: Board = { w, h, traces: [], pulses: [], pads: [], vias: [] };

  for (const side of [0, 1]) {
    const x = (n: number) => round(side ? w - n : n);
    let top = between(16, 80);

    while (true) {
      const lines = 2 + Math.floor(rand() * 4);
      const drop = GAP * (2 + Math.floor(rand() * Math.min(4, reach / 50)));
      const down = rand() < 0.5 ? 1 : -1;
      const height = (lines - 1) * GAP + drop;
      if (top + height > h - 16) break;

      const start = down === 1 ? top : top + drop;
      const bend = between(reach * 0.08, reach * 0.4);
      const run = between(reach * 0.12, reach * 0.4);
      const signal = Math.floor(rand() * lines);

      for (let i = 0; i < lines; i++) {
        const y = round(start + i * GAP);
        const b = bend - down * i * GAP * BEND;
        const y2 = round(y + down * drop);
        const end = b + drop + run + (i % 2) * 18;
        const d = `M${x(-4)} ${y}H${x(b)}L${x(b + drop)} ${y2}H${x(end)}`;
        board.traces.push(d);
        board.pads.push([x(end), y2]);
        if (i === signal || (lines > 3 && i === (signal + 2) % lines)) {
          const duration = between(3.2, 6.5);
          board.pulses.push({ d, duration: round(duration), delay: round(-rand() * duration) });
        }
      }

      if (rand() < 0.6) board.vias.push([x(between(reach * 0.15, reach * 0.8)), round(top + between(0, height))]);
      top += height + between(40, 120) / density;
    }
  }
  return board;
}
