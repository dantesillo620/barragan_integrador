"use client";

import { useRef, useState } from "react";
import { ACCEPT, BrandError, DEFAULT_FILM, readBrandArt, type Brand } from "@/lib/brand";
import { blankMessage } from "@/lib/message";
import { whatsappHref } from "@/lib/site";

const FITS = [
  { value: "logo", label: "Logo al centro" },
  { value: "cover", label: "Cubrir empaque" },
] as const;

const EMPTY: Brand = { art: null, fit: "logo", film: DEFAULT_FILM };

type Props = {
  onChange: (brand: Brand) => void;
  onSnapshot: () => Promise<Blob | null>;
};

export function BrandStudio({ onChange, onSnapshot }: Props) {
  const [brand, setBrand] = useState<Brand>(EMPTY);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);

  const apply = (next: Brand) => {
    setBrand(next);
    onChange(next);
  };

  const load = async (file: File | undefined) => {
    if (!file) return;
    const id = ++request.current; // si eligen otro archivo mientras carga, gana el ultimo
    setError("");
    try {
      const art = await readBrandArt(file);
      if (id !== request.current) return;
      apply({ ...brand, art, film: art.film });
      setFileName(file.name);
    } catch (e) {
      if (id !== request.current) return;
      setError(e instanceof BrandError ? e.message : "No pudimos usar esa imagen. Prueba con otra.");
    }
  };

  const reset = () => {
    request.current++;
    setError("");
    setFileName("");
    if (input.current) input.current.value = "";
    apply(EMPTY);
  };

  const save = async () => {
    const blob = await onSnapshot();
    if (!blob) {
      setError("No pudimos crear la imagen. Intenta de nuevo.");
      return;
    }
    const file = new File([blob], "mi-empaque-barragan-integrador.png", { type: "image/png" });
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch(() => {}); // cancelar no es un error
      return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="card studio" data-ready={brand.art !== null}>
      <h2>Pruébala con tu logo</h2>
      <p className="intro">Sube tu logo o etiqueta y míralo impreso en la película y en cada empaque.</p>

      <label
        className="drop"
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          load(e.dataTransfer.files[0]);
        }}
      >
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          aria-describedby="studio-nota"
          onChange={(e) => load(e.target.files?.[0])}
        />
        <strong>{brand.art ? "Cambiar imagen" : "Elegir imagen"}</strong>
        <span>{fileName || "PNG, JPG, WebP o SVG"}</span>
      </label>
      <p className="error" role="alert">
        {error}
      </p>

      {brand.art ? (
        <>
          <div className="speeds" role="group" aria-label="Acomodo del diseño">
            {FITS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={brand.fit === f.value}
                onClick={() => apply({ ...brand, fit: f.value })}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="studio-row">
            <label className="swatch">
              <input type="color" value={brand.film} onChange={(e) => apply({ ...brand, film: e.target.value })} />
              Color de película
            </label>
            <button type="button" className="text-btn" onClick={reset}>
              Quitar
            </button>
          </div>
          <div className="studio-actions">
            <a
              className="btn"
              target="_blank"
              rel="noopener"
              href={whatsappHref(
                blankMessage(
                  "Hola, probé mi logo en la envasadora de paletas de su página y quiero una cotización. Adjunto la imagen.",
                  ["Nombre o empresa", "Piezas por minuto", "Ciudad"],
                ),
              )}
            >
              Cotizar así
            </a>
            <button type="button" className="btn ghost" onClick={save}>
              Guardar imagen
            </button>
          </div>
        </>
      ) : null}
      <p id="studio-nota" className="note">
        {brand.art
          ? "Guarda la imagen y adjúntala en el chat de WhatsApp."
          : "Tu archivo no se sube a internet: se queda en tu equipo."}
      </p>
    </div>
  );
}
