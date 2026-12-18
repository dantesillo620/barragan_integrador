// Fondos por seccion. Todo se mueve con transform, que el navegador anima sin
// repintar, asi que no necesitan JavaScript.

// Cada mitad del trazo es identica: al recorrer el 50% el ciclo empata sin salto.
const sine = `M0 30Q25 6 50 30${Array.from({ length: 39 }, (_, i) => `T${(i + 2) * 50} 30`).join("")}`;
const DUTY = [0.3, 0.55, 0.75, 0.45];
const square = `M0 52${Array.from({ length: 16 }, (_, i) => {
  const x = i * 125;
  return `H${x}V8H${x + DUTY[i % 4] * 125}V52`;
}).join("")}H2000`;

function Wave({ d, className }: { d: string; className: string }) {
  return (
    <div className={`scope-band ${className}`}>
      <svg viewBox="0 0 2000 60" preserveAspectRatio="none">
        <path d={d} />
      </svg>
    </div>
  );
}

// Osciloscopio: reticula y dos senales, la de control (PWM) y la del motor.
export function Scope() {
  return (
    <div className="backdrop scope" aria-hidden="true">
      <Wave d={sine} className="scope-top" />
      <Wave d={square} className="scope-bottom" />
    </div>
  );
}

// Disco de encoder, el que le dice al servomotor en que posicion va.
function Disc({ className }: { className: string }) {
  return (
    <svg className={`encoder ${className}`} viewBox="-100 -100 200 200">
      <circle r="97" />
      <circle className="encoder-slots" r="85" pathLength={240} />
      <circle r="74" />
      <circle className="encoder-index" r="64" pathLength={64} />
      <circle r="54" />
      <path d="M-46 0H46M0-46V46" />
      <circle r="20" />
      {[0, 120, 240].map((a) => (
        <circle
          key={a}
          r="4"
          cx={Math.round(Math.cos((a * Math.PI) / 180) * 34)}
          cy={Math.round(Math.sin((a * Math.PI) / 180) * 34)}
        />
      ))}
    </svg>
  );
}

export function Encoders() {
  return (
    <div className="backdrop" aria-hidden="true">
      <Disc className="encoder-big" />
      <Disc className="encoder-small" />
    </div>
  );
}

// Plano tecnico: puntos de dibujo, marcas de registro y una linea que escanea.
export function Blueprint() {
  return (
    <div className="backdrop blueprint" aria-hidden="true">
      <span className="mark mark-tl" />
      <span className="mark mark-tr" />
      <span className="mark mark-bl" />
      <span className="mark mark-br" />
      <span className="scan" />
    </div>
  );
}

// Analizador logico: cada canal se enciende en su paso, como el proceso de
// trabajo; el ultimo (soporte) se queda encendido.
const CHANNELS = 5;
const timing = Array.from({ length: CHANNELS }, (_, i) => {
  const y = 6 + i * 38;
  const on = 60 + i * 100;
  return i === CHANNELS - 1 ? `M0 ${y + 24}H${on}V${y}H600` : `M0 ${y + 24}H${on}V${y}H${on + 100}V${y + 24}H600`;
}).join("");

export function Timing() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="timing">
        <svg viewBox="0 0 600 196" preserveAspectRatio="none">
          <path d={timing} />
        </svg>
        <span className="timing-cursor" />
      </div>
    </div>
  );
}
