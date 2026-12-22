"use client";

import { useState } from "react";
import { forMail, quoteMessage, type Row } from "@/lib/message";
import { type Need, NEEDS, mailHref, whatsappHref } from "@/lib/site";

/** `row` es el nombre del dato en el mensaje; usa los mismos que Servo. */
type Field = { row: string; label: string; optional?: boolean };
type Ask = { fields: Field[]; detail: string; help: string; photo: string };

const PRODUCT: Field = { row: "Producto", label: "¿Qué producto haces o empacas?" };

const ASKS: Record<Need, Ask> = {
  "Envasadora de paletas": {
    fields: [],
    detail: "Cuéntanos de tu paleta",
    help: "Tamaño, piezas por minuto y cómo la empacas hoy.",
    photo: "una foto de tu paleta",
  },
  "Migración de FlowPack a servomotores": {
    fields: [
      { row: "Máquina", label: "Marca y modelo de la máquina, si los sabes", optional: true },
      { row: "Producto", label: "¿Qué producto empacas en ella?" },
    ],
    detail: "¿Qué quieres mejorar?",
    help: "Velocidad, cambios de medida, fallas seguidas o refacciones difíciles.",
    photo: "una foto de la placa y un video de la máquina",
  },
  "Otra máquina a la medida": {
    fields: [PRODUCT],
    detail: "¿Qué debe hacer la máquina?",
    help: "Cómo lo haces hoy y cuántas piezas por minuto necesitas.",
    photo: "fotos de tu producto",
  },
  "Automatizar un proceso": {
    fields: [PRODUCT],
    detail: "¿Qué paso quieres automatizar?",
    help: "Cómo lo haces hoy y cuántas piezas por minuto necesitas.",
    photo: "un video del proceso",
  },
  "Integración electrónica": {
    fields: [{ row: "Máquina", label: "¿Para qué máquina o equipo es?" }],
    detail: "¿Qué necesitas que haga?",
    help: "Qué control o tablero tiene hoy y qué quieres agregar o cambiar.",
    photo: "fotos del tablero",
  },
  "Maquinado de precisión": {
    fields: [
      { row: "Máquina", label: "¿Para qué máquina es?" },
      { row: "Cantidad", label: "¿Cuántas piezas necesitas?" },
    ],
    detail: "¿Qué pieza necesitas?",
    help: "Medidas y material, si los sabes.",
    photo: "fotos de la pieza o su plano",
  },
};

const ANY: Ask = {
  fields: [],
  detail: "Cuéntanos qué necesitas",
  help: "Qué producto haces y cómo lo haces hoy.",
  photo: "fotos o un video",
};

/** No guarda nada: arma el mensaje y lo abre en WhatsApp o en el correo del cliente. */
export function QuoteForm() {
  const [need, setNeed] = useState<Need | "">("");
  const ask = need ? ASKS[need] : ANY;

  const onSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const details = [...ask.fields.map((f) => f.row), "Ciudad"]
      .map((row): Row => [row, value(row)])
      .filter(([, answer]) => answer);
    const text = quoteMessage({ name: value("nombre"), need, details, note: value("detalle") });
    const via = (e.nativeEvent.submitter as HTMLButtonElement | null)?.value;
    if (via === "correo") window.location.href = mailHref(`Cotización: ${need}`, forMail(text));
    else window.open(whatsappHref(text), "_blank", "noopener");
  };

  return (
    <form className="quote" onSubmit={onSubmit}>
      <label>
        Tu nombre o empresa
        <input name="nombre" autoComplete="name" required maxLength={80} />
      </label>
      <label>
        ¿Qué necesitas?
        <select name="necesidad" required value={need} onChange={(e) => setNeed(e.target.value as Need)}>
          <option value="" disabled>
            Elige una opción
          </option>
          {NEEDS.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {ask.fields.map((f) => (
        <label key={f.row}>
          {f.label}
          <input name={f.row} required={!f.optional} maxLength={80} />
        </label>
      ))}
      <label>
        Ciudad
        <input name="Ciudad" autoComplete="address-level2" required maxLength={60} />
      </label>
      <label>
        {ask.detail}
        <textarea name="detalle" rows={4} required maxLength={800} aria-describedby="detalle-ayuda" />
        <span id="detalle-ayuda" className="help">
          {ask.help}
        </span>
      </label>
      <p className="help">Cuando se abra el mensaje, agrega {ask.photo}. Así te cotizamos mejor.</p>
      <div className="actions">
        <button type="submit" value="whatsapp" className="btn">
          Enviar por WhatsApp
        </button>
        <button type="submit" value="correo" className="btn ghost">
          Enviar por correo
        </button>
      </div>
    </form>
  );
}
