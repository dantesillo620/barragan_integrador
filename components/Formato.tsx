"use client";

import { useEffect, useRef, useState } from "react";

// Figura de Hairline (public/hairline): la salida de una FlowPack donde el
// cursor cambia el largo de bolsa. El motor y la figura son scripts clasicos;
// se cargan una sola vez, cuando la seccion esta por verse.

type Read = { textContent: string };
type Figure = {
  name: string;
  range: [number, number, number];
  tour: ([number, number] | null)[] | null;
  mount: (ctx: { stage: HTMLElement; svg: SVGSVGElement; read: Read }, value: number) => { set(v: number): void; destroy(): void };
};
type Kernel = {
  inject(root: Document): void;
  mk(tag: string, attrs: Record<string, string>, parent: Element): SVGSVGElement;
  tour(stage: HTMLElement, stops: Figure["tour"], onStop?: (i: number) => void): { stop(): void };
  reducedMotion(): boolean;
};
type HairlineWindow = Window & { HL?: Kernel; hairline?: (f: Figure) => void };

const REST_MM = 120;
let loading: Promise<Figure> | null = null;

function loadFigure() {
  loading ??= new Promise<Figure>((resolve, reject) => {
    const w = window as HairlineWindow;
    w.hairline = resolve;
    for (const src of ["/hairline/kernel.js", "/hairline/formato.js"]) {
      const s = document.createElement("script");
      s.src = src;
      s.async = false; // en orden: primero el motor
      s.onerror = () => {
        loading = null;
        reject(new Error(`No cargó ${src}`));
      };
      document.head.append(s);
    }
  });
  return loading;
}

export function Formato() {
  const stage = useRef<HTMLDivElement>(null);
  const [mm, setMm] = useState(REST_MM);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let off = false;
    let stop = () => {};

    const start = async () => {
      let figure: Figure;
      try {
        figure = await loadFigure();
      } catch {
        return;
      }
      const HL = (window as HairlineWindow).HL;
      if (off || !HL) return;
      HL.inject(document);
      el.setAttribute("data-hairline", figure.name);
      // recorta el margen vertical del cuadro: la figura solo lee la x del cursor, que no cambia
      const svg = HL.mk("svg", { viewBox: "0 0 400 320", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" }, el);
      let text = "";
      const read: Read = {
        get textContent() {
          return text;
        },
        set textContent(v) {
          text = String(v ?? "");
          const n = parseInt(text, 10);
          setMm(Number.isFinite(n) ? n : REST_MM);
        },
      };
      const handle = figure.mount({ stage: el, svg, read }, figure.range[1]);

      // una vuelta de muestra la primera vez que se ve; una mano real la interrumpe
      let lap: { stop(): void } | null = null;
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting || HL.reducedMotion() || !figure.tour) return;
          io.disconnect();
          const last = figure.tour.length - 1;
          lap = HL.tour(el, figure.tour, (i) => {
            if (i === last) lap?.stop();
          });
        },
        { threshold: 0.6 },
      );
      io.observe(el);

      stop = () => {
        io.disconnect();
        lap?.stop();
        handle.destroy();
        svg.remove();
      };
    };

    // se carga hasta que la seccion esta cerca
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        start();
      },
      { rootMargin: "400px 0px" },
    );
    near.observe(el);

    return () => {
      off = true;
      near.disconnect();
      stop();
    };
  }, []);

  return (
    <div className="formato">
      <div className="formato-copy">
        <p className="tag">Cambio de formato</p>
        <h3>El largo de bolsa se cambia en el control</h3>
        <p>
          Con servomotores, las mordazas cambian su ritmo y la siguiente bolsa ya sale con la medida nueva, sin parar a
          cambiar engranes.
        </p>
        <p className="formato-read">
          Largo de bolsa <b>{mm} mm</b>
        </p>
        <p className="formato-hint">
          <span className="hint-fine">Mueve el cursor sobre el dibujo, de izquierda a derecha.</span>
          <span className="hint-touch">Desliza el dedo de lado sobre el dibujo.</span>
          {" "}Medidas ilustrativas.
        </p>
      </div>
      <div
        ref={stage}
        className="formato-stage"
        role="img"
        aria-label="Dibujo de la salida de una FlowPack: las mordazas sellan y cortan, y tres bolsas avanzan por la banda. Al mover el cursor cambia el largo de las bolsas."
      />
    </div>
  );
}
