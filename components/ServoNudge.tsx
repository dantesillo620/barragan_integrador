"use client";

import { useEffect, useRef, useState } from "react";
import { type Mood, Servo } from "@/components/Servo";

// Servo se asoma por la izquierda para recordar que se le puede preguntar.
// Sale como mucho dos veces por visita, en secciones distintas, y no vuelve a
// salir si lo cierran o si ya abrieron el chat.

const SPOTS: Record<string, string> = {
  planta: "¿Te quedó alguna duda de la máquina? Pregúntame.",
  flowpack: "¿Tienes una FlowPack vieja? Te ayudo a cotizar su migración.",
  servicios: "¿No ves lo que necesitas? Cuéntame y armamos tu cotización.",
  proceso: "¿Dudas sobre cómo trabajamos? Pregúntame.",
};
const MAX = 2;
const GAP_MS = 40_000;
const WAIT_MS = 1_200;
const SHOW_MS = 9_000;
const KEY = "servo-aviso";

type Memory = { count: number; last: number; off: boolean };
const read = (): Memory => {
  try {
    return { count: 0, last: 0, off: false, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { count: 0, last: 0, off: false };
  }
};
const save = (m: Memory) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(m));
  } catch {}
};

export function ServoNudge() {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState<Mood>("happy");
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const chat = document.getElementById("asistente");
    const first = document.getElementById("planta");
    const used = new Set<string>();
    const waits = new Map<string, ReturnType<typeof setTimeout>>();
    let moodTimer: ReturnType<typeof setTimeout>;
    let quoting = false; // el formulario esta a la vista

    const hide = () => {
      clearTimeout(hideTimer.current);
      setOpen(false);
    };
    const stop = () => {
      save({ ...read(), off: true });
      hide();
    };

    const show = (id: string) => {
      const m = read();
      const now = Date.now();
      if (m.off || m.count >= MAX || now - m.last < GAP_MS || used.has(id)) return;
      if (quoting || chat?.matches(":popover-open")) return;
      if (document.activeElement?.matches("input, textarea, select")) return;
      used.add(id);
      save({ ...m, count: m.count + 1, last: now });
      setMood("happy");
      setText(SPOTS[id]);
      setOpen(true);
      clearTimeout(moodTimer);
      moodTimer = setTimeout(() => setMood("idle"), 1_400);
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(hide, SHOW_MS);
    };

    // Espera un momento dentro de la seccion: si sigue de largo, no interrumpe.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id;
          clearTimeout(waits.get(id));
          if (e.isIntersecting) waits.set(id, setTimeout(() => show(id), WAIT_MS));
        }
      },
      { threshold: 0.35 },
    );
    for (const id of Object.keys(SPOTS)) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }

    // En el formulario se quita: taparia el boton de enviar.
    const formIo = new IntersectionObserver(([e]) => {
      quoting = e.isIntersecting;
      if (quoting) hide();
    });
    const form = document.querySelector(".quote");
    if (form) formIo.observe(form);

    // De regreso en el recorrido 3D se esconde para no tapar sus controles.
    const onScroll = () => {
      if (first && window.scrollY < first.offsetTop - window.innerHeight * 0.5) hide();
    };
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") stop();
    };
    const onFocus = (e: FocusEvent) => {
      if ((e.target as Element)?.matches?.("input, textarea, select")) hide();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    chat?.addEventListener("toggle", onToggle);
    document.addEventListener("focusin", onFocus);

    return () => {
      io.disconnect();
      formIo.disconnect();
      waits.forEach(clearTimeout);
      clearTimeout(moodTimer);
      clearTimeout(hideTimer.current);
      window.removeEventListener("scroll", onScroll);
      chat?.removeEventListener("toggle", onToggle);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  const close = () => {
    save({ ...read(), off: true });
    clearTimeout(hideTimer.current);
    setOpen(false);
  };

  return (
    <div className="nudge" data-show={open ? "" : undefined} inert={!open}>
      <button type="button" className="nudge-open" popoverTarget="asistente">
        <span className="nudge-bot">
          <Servo mood={mood} />
        </span>
        <span className="nudge-bubble">
          {text}
          <b>Pregúntale a Servo</b>
        </span>
      </button>
      <button type="button" className="nudge-close" aria-label="Ocultar aviso de Servo" onClick={close}>
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
