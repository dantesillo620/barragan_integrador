"use client";

import { useState } from "react";

/*
 * Vista lateral de una FlowPack. Un ciclo de animacion = un empaque (PITCH):
 * banda, pelicula y mordazas comparten duracion, asi la mordaza siempre cierra
 * en el hueco entre dos productos.
 */
const PITCH = 120;
const LINE_Y = 217;
const CUT_X = 700;
const JAW_R = 38;
const AXES = [
  { x: 310, y: 246, name: "Alimentación" },
  { x: 525, y: 254, name: "Película" },
  { x: CUT_X, y: LINE_Y + JAW_R, name: "Mordazas" },
];
const SHAFT_Y = 432;

const products = Array.from({ length: 9 }, (_, k) => 40 + PITCH * (k - 1));

function packPath(cx: number) {
  const l = cx - 58;
  const r = cx + 58;
  const top = LINE_Y - 17;
  let d = `M${l} ${top}H${r}`;
  for (let i = 0; i < 4; i++) d += `l-5 4.25l5 4.25`;
  d += `H${l}`;
  for (let i = 0; i < 4; i++) d += `l5 -4.25l-5 -4.25`;
  return `${d}Z`;
}

function Wheel({ x, y, r, reverse }: { x: number; y: number; r: number; reverse?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={reverse ? "fp-wheel fp-reverse" : "fp-wheel"}>
        <circle r={r} className="fp-metal" />
        {[0, 60, 120].map((a) => (
          <path key={a} d={`M${-r + 3} 0H${r - 3}`} transform={`rotate(${a})`} className="fp-spoke" />
        ))}
        <circle r={3.5} className="fp-ink" />
      </g>
    </g>
  );
}

function Jaw({ y, dir }: { y: number; dir: "up" | "down" }) {
  return (
    <g transform={`translate(${CUT_X} ${y})`}>
      <g className={`fp-jaw-${dir}`}>
        <rect x="-7" y={-JAW_R} width="14" height={JAW_R * 2} rx="2" className="fp-jaw" />
        <circle r="15" className="fp-metal" />
        <circle r="4" className="fp-ink" />
      </g>
    </g>
  );
}

const MODES = {
  antiguo: {
    label: "Sistema antiguo",
    text: "Un solo motor mueve toda la máquina con flecha, cadenas y engranes. Todo queda amarrado: cambiar el largo del empaque obliga a ajustar la mecánica.",
  },
  servo: {
    label: "Con servomotores",
    text: "Cada movimiento tiene su propio servomotor y el control los mantiene sincronizados. El largo del empaque se ajusta en el control, sin cambiar engranes.",
  },
} as const;
type Mode = keyof typeof MODES;

export function FlowPack() {
  const [mode, setMode] = useState<Mode>("servo");
  const [paused, setPaused] = useState(false);

  return (
    <div className="fp" data-mode={mode} data-paused={paused}>
      <div className="fp-bar">
        <div className="speeds" role="group" aria-label="Comparar sistemas">
          {(Object.keys(MODES) as Mode[]).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {MODES[m].label}
            </button>
          ))}
        </div>
        <button type="button" className="fp-pause" onClick={() => setPaused(!paused)}>
          {paused ? "Reanudar" : "Pausar"}
        </button>
      </div>

      <svg viewBox="14 10 936 484" role="img" aria-label={`Diagrama de una máquina FlowPack. ${MODES[mode].label}.`}>
        <defs>
          <clipPath id="fp-before">
            <rect x="0" y="0" width={CUT_X} height="300" />
          </clipPath>
          <clipPath id="fp-after">
            <rect x={CUT_X} y="0" width="240" height="300" />
          </clipPath>
        </defs>

        {/* bandas */}
        <rect x="24" y="230" width="304" height="32" rx="16" className="fp-belt" />
        <rect x="748" y="236" width="196" height="28" rx="14" className="fp-belt" />
        <Wheel x={42} y={246} r={13} />
        <Wheel x={310} y={246} r={13} />
        <Wheel x={764} y={250} r={11} />
        <Wheel x={928} y={250} r={11} />

        {/* bobina y formador */}
        <path d="M472 62L392 128L400 200" className="fp-film" />
        <g transform="translate(440 62)">
          <g className="fp-reel">
            <circle r="44" className="fp-roll" />
            <circle r="14" className="fp-metal" />
            <path d="M-10 0H10M0 -10V10" className="fp-spoke" />
          </g>
        </g>
        <Wheel x={400} y={132} r={9} reverse />

        {/* producto suelto, dentro del tubo de pelicula y ya empacado */}
        <g clipPath="url(#fp-before)">
          <g className="fp-move">
            {products.map((x) => (
              <rect key={x} x={x - 32} y={LINE_Y - 12} width="64" height="25" rx="7" className="fp-product" />
            ))}
          </g>
        </g>
        <rect x="396" y={LINE_Y - 17} width={CUT_X - 396} height="34" className="fp-tube" />
        <path d="M372 190H436L424 238H384Z" className="fp-former" />
        <g clipPath="url(#fp-after)">
          <g className="fp-move">
            {products.map((x) => (
              <rect key={x} x={x - 32} y={LINE_Y - 12} width="64" height="25" rx="7" className="fp-product" />
            ))}
            {products.map((x) => (
              <path key={x} d={packPath(x)} className="fp-pack" />
            ))}
          </g>
        </g>
        <Wheel x={502} y={254} r={17} />
        <Wheel x={548} y={254} r={17} />
        <Jaw y={LINE_Y - JAW_R} dir="up" />
        <Jaw y={LINE_Y + JAW_R} dir="down" />

        {/* antes: un motor, flecha y cadenas */}
        <g className="fp-old">
          {AXES.map((a) => (
            <path
              key={a.name}
              d={`M${a.x - 11} ${a.y + 22}V${SHAFT_Y}M${a.x + 11} ${SHAFT_Y}V${a.y + 22}`}
              className="fp-chain"
            />
          ))}
          <rect x="150" y={SHAFT_Y - 5} width="600" height="10" rx="3" className="fp-shaft" />
          {AXES.map((a) => (
            <Wheel key={a.name} x={a.x} y={SHAFT_Y} r={19} />
          ))}
          <rect x="52" y={SHAFT_Y - 32} width="98" height="64" rx="8" className="fp-motor" />
          <path d={`M72 ${SHAFT_Y - 32}v64M88 ${SHAFT_Y - 32}v64M104 ${SHAFT_Y - 32}v64M120 ${SHAFT_Y - 32}v64`} className="fp-fins" />
          <text x="101" y={SHAFT_Y + 56} textAnchor="middle">Un solo motor</text>
          <text x="617" y={SHAFT_Y + 56} textAnchor="middle">Flecha, cadenas y engranes</text>
        </g>

        {/* despues: un servo por eje, unidos por la pista del logo */}
        <g className="fp-new">
          <path d="M470 452H340L310 422V384M525 426V384M580 452H670L700 422V384" className="fp-trace" />
          <path d="M470 452H340L310 422V384M525 426V384M580 452H670L700 422V384" className="fp-signal" />
          {AXES.map((a) => (
            <g key={a.name}>
              <path d={`M${a.x} ${a.y + 20}V322`} className="fp-coupling" />
              <rect x={a.x - 25} y="318" width="50" height="52" rx="5" className="fp-servo" />
              <rect x={a.x - 18} y="308" width="36" height="12" rx="2" className="fp-metal" />
              <circle cx={a.x} cy="384" r="8" className="fp-pad" />
              <text x={a.x + 38} y="350">{a.name}</text>
            </g>
          ))}
          <rect x="470" y="426" width="110" height="52" rx="6" className="fp-control" />
          <text x="525" y="458" textAnchor="middle" className="fp-control-text">Control</text>
        </g>
      </svg>

      <p className="fp-text" aria-live="polite">
        {MODES[mode].text}
      </p>
    </div>
  );
}
