"use client";

import { useEffect, useRef, useState } from "react";

type Props = { src: string; title: string; text: string };

export function Clip({ src, title, text }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false); // el usuario lo detuvo a proposito
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) stopped.current = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) el.pause();
        else if (!stopped.current) el.play().catch(() => {});
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    stopped.current = !el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <figure className="clip">
      <div className="clip-frame">
        <video
          ref={video}
          src={`/video/${src}.mp4`}
          poster={`/video/${src}.jpg`}
          width={540}
          height={960}
          muted
          loop
          playsInline
          preload="none"
          aria-label={`Video: ${title}`}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        <button type="button" onClick={toggle} aria-label={`${playing ? "Pausar" : "Reproducir"} video: ${title}`}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d={playing ? "M3 2h4v12H3zM9 2h4v12H9z" : "M4 2l10 6-10 6z"} fill="currentColor" />
          </svg>
        </button>
      </div>
      <figcaption>
        <h3>{title}</h3>
        <p>{text}</p>
      </figcaption>
    </figure>
  );
}
