"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { BrandStudio } from "@/components/BrandStudio";
import { Circuit } from "@/components/Circuit";
import type { Brand } from "@/lib/brand";
import type { Machine } from "@/lib/machine";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STATIONS = [
  {
    id: "carga",
    name: "Carga",
    text: "El operador coloca cada paleta en un portador, con el palito hacia abajo. La cadena las lleva siempre a la misma distancia una de otra.",
  },
  {
    id: "pelicula",
    name: "Película",
    text: "La película impresa baja de la bobina por rodillos que la mantienen tensa. Un par de rodillos de arrastre la jala al mismo ritmo que la cadena.",
  },
  {
    id: "doblado",
    name: "Doblado",
    text: "El formador dobla la película a lo largo y la deja caer a los dos lados de la paleta. Un solo rollo cubre el frente y el reverso.",
  },
  {
    id: "sellado",
    name: "Sellado",
    text: "Dos rodillos estriados giran en sentidos contrarios. Cada paleta entra en su cavidad y las estrías cierran la película a su alrededor. El del frente se ve translúcido para mostrarte el interior.",
  },
  {
    id: "corte",
    name: "Corte",
    text: "Dentro de la guarda de acrílico, las cuchillas rotativas separan la tira justo entre paleta y paleta, sin detener la cadena.",
  },
  {
    id: "salida",
    name: "Salida",
    text: "Cada paleta sale en su propio empaque, con la impresión centrada, y cae en la charola lista para encajarse.",
  },
];

/** Paradas despues de la portada: las estaciones y la prueba de logo. */
const STOPS = [...STATIONS.map(({ id, name }) => ({ id, name })), { id: "tu-logo", name: "Pruébala con tu logo" }];

const SPEEDS = [
  { label: "Lento", value: 0.25 },
  { label: "Normal", value: 0.8 },
  { label: "Rápido", value: 1.6 },
];

export function MachineTour({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<Machine | null>(null);
  const progress = useRef(0);
  const brand = useRef<Brand | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(SPEEDS[1].value);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cancelled = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) setPaused(true);

    import("@/lib/machine")
      .then(({ createMachine }) => {
        if (cancelled) return;
        const m = createMachine(el, reduced);
        m.setProgress(progress.current);
        if (brand.current) m.setBrand(brand.current);
        machine.current = m;
        setStatus("ready");
      })
      .catch((error) => {
        // Sin WebGL queda la imagen fija; el recorrido en texto sigue completo.
        console.error("No se pudo iniciar el modelo 3D", error);
        if (!cancelled) setStatus("failed");
      });

    const io = new IntersectionObserver(([entry]) => machine.current?.setVisible(entry.isIntersecting));
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      machine.current?.dispose();
      machine.current = null;
    };
  }, []);

  useGSAP(
    () => {
      const fill = gsap.quickSetter(".rail-fill", "scaleY");
      ScrollTrigger.create({
        trigger: ".steps",
        start: "top top",
        end: "bottom bottom",
        onUpdate: ({ progress: p }) => {
          progress.current = p;
          machine.current?.setProgress(p);
          const at = p * STOPS.length;
          fill(gsap.utils.clamp(0, 1, (at - 1) / (STOPS.length - 1)));
          setActive(Math.round(at));
        },
      });
    },
    { scope: root },
  );

  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    machine.current?.drag(e.clientX - d.x, e.pointerType === "mouse" ? e.clientY - d.y : 0);
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const endDrag = () => {
    drag.current = null;
  };

  return (
    <section ref={root} id="maquina" className="tour" data-status={status}>
      <div className="stage">
        <Circuit seed={1} />
        <canvas
          ref={canvas}
          role="img"
          aria-label="Modelo 3D de la envasadora de paletas en funcionamiento"
          onPointerDown={(e) => {
            if (drag.current) return;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        {status === "failed" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="fallback" src="/envasadora.jpg" alt="" width={1440} height={860} />
        ) : null}
        {status !== "failed" ? (
          <div className="controls" role="group" aria-label="Controles del modelo">
            <button
              type="button"
              className="play"
              onClick={() => {
                machine.current?.setPaused(!paused);
                setPaused(!paused);
              }}
            >
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d={paused ? "M4 2l10 6-10 6z" : "M3 2h4v12H3zM9 2h4v12H9z"} fill="currentColor" />
              </svg>
              {paused ? "Arrancar" : "Pausar"}
            </button>
            <div className="speeds">
              {SPEEDS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  aria-pressed={speed === s.value}
                  onClick={() => {
                    machine.current?.setSpeed(s.value);
                    setSpeed(s.value);
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <span className="hint">Arrastra para girarla</span>
          </div>
        ) : null}
        <nav className="rail" aria-label="Recorrido de la máquina" data-on={active > 0}>
          <span className="rail-line">
            <span className="rail-fill" />
          </span>
          {STOPS.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} data-done={active > i} aria-current={active === i + 1 ? "step" : undefined}>
              <span className="rail-name">{s.name}</span>
            </a>
          ))}
        </nav>
      </div>

      <div className="steps">
        <div className="step hero">{children}</div>
        {STATIONS.map((s, i) => (
          <article key={s.id} id={s.id} className="step">
            <div className="card">
              <h2>
                <span className="num">{i + 1}</span>
                {s.name}
              </h2>
              <p>{s.text}</p>
            </div>
          </article>
        ))}
        {status !== "failed" ? (
          <div id="tu-logo" className="step">
            <BrandStudio
              onChange={(next) => {
                brand.current = next;
                machine.current?.setBrand(next);
              }}
              onSnapshot={async () => machine.current?.snapshot() ?? null}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
