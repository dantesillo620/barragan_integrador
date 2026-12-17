"use client";

import { useEffect, useRef } from "react";

export type Mood = "idle" | "thinking" | "happy" | "unsure";

/** Servo, la cara del asistente: placa con remaches, ojos de pad y antena de pista, como el logo. */
export function Servo({ mood = "idle", className = "" }: { mood?: Mood; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const look = useRef<SVGGElement>(null);

  // Los ojos siguen al cursor.
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = svg.current?.getBoundingClientRect();
        if (!box?.width || !look.current) return;
        const dx = e.clientX - (box.left + box.width / 2);
        const dy = e.clientY - (box.top + box.height / 2);
        const reach = Math.min(1, Math.hypot(dx, dy) / 160) * 2.2;
        const angle = Math.atan2(dy, dx);
        look.current.style.transform = `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px)`;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <svg ref={svg} className={`servo ${className}`} data-mood={mood} viewBox="0 0 64 64" aria-hidden="true">
      <path className="servo-wire" d="M32 19V14L39 7H45" />
      <path className="servo-signal" d="M32 19V14L39 7H45" pathLength={20} />
      <circle className="servo-pad" cx="48.5" cy="7" r="3.4" />
      <path className="servo-shaft" d="M2 33h6v12H2zM56 33h6v12h-6z" />
      <rect className="servo-plate" x="7" y="19" width="50" height="41" rx="8" />
      <path className="servo-rivets" d="M12.5 24.5h0M51.5 24.5h0M12.5 54.5h0M51.5 54.5h0" />
      <rect className="servo-screen" x="13" y="28" width="38" height="23" rx="5" />
      <g className="servo-eyes">
        <circle cx="23.5" cy="37" r="5" />
        <circle cx="40.5" cy="37" r="5" />
        <g ref={look} className="servo-look">
          <path d="M23.5 37h0M40.5 37h0" />
        </g>
      </g>
      <path className="servo-joy" d="M18.5 39q5-7 10 0M35.5 39q5-7 10 0" />
      <path className="servo-mouth smile" d="M28 45.5q4 3 8 0" />
      <path className="servo-mouth flat" d="M29 46.5h6" />
      <path className="servo-mouth wavy" d="M27 46.5q2.5-2.5 5 0t5 0" />
    </svg>
  );
}
