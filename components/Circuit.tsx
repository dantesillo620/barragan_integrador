"use client";

import { useEffect, useRef, useState } from "react";
import { layout, type Board } from "@/lib/circuit";

// Se dibuja al tamano real de la seccion para que las pistas midan lo mismo en
// cualquier pantalla. Los pulsos solo corren mientras la seccion esta a la vista.
export function Circuit({ seed, density = 1 }: { seed: number; density?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [board, setBoard] = useState<Board | null>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    let size = "";
    const resize = new ResizeObserver(([entry]) => {
      // en pasos de 48 px para no redibujar con cada cambio pequeno
      const w = Math.ceil(entry.contentRect.width / 48) * 48;
      const h = Math.ceil(entry.contentRect.height / 48) * 48;
      if (!w || !h || `${w}x${h}` === size) return;
      size = `${w}x${h}`;
      setBoard(layout(w, h, seed, density));
    });
    const view = new IntersectionObserver(([entry]) => {
      svg.toggleAttribute("data-run", entry.isIntersecting);
    });
    resize.observe(svg);
    view.observe(svg);
    return () => {
      resize.disconnect();
      view.disconnect();
    };
  }, [seed, density]);

  return (
    <svg
      ref={ref}
      className="circuit"
      aria-hidden="true"
      focusable="false"
      viewBox={board ? `0 0 ${board.w} ${board.h}` : undefined}
      preserveAspectRatio="xMinYMin slice"
      data-ready={board ? "" : undefined}
    >
      {board ? (
        <>
          <g className="circuit-traces">
            {board.traces.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <g className="circuit-pulses">
            {board.pulses.map((p, i) => (
              <path
                key={i}
                d={p.d}
                pathLength={100}
                style={{ animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s` }}
              />
            ))}
          </g>
          <g className="circuit-pads">
            {board.pads.map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={4.5} />
            ))}
            {board.vias.map(([cx, cy], i) => (
              <circle key={i} className="via" cx={cx} cy={cy} r={3} />
            ))}
          </g>
        </>
      ) : null}
    </svg>
  );
}
