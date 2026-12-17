"use client";

import { forMail, quoteMessage } from "@/lib/message";
import { NEEDS, mailHref, whatsappHref } from "@/lib/site";

/** No guarda nada: arma el mensaje y lo abre en WhatsApp o en el correo del cliente. */
export function QuoteForm() {
  const onSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("nombre")).trim();
    const need = String(data.get("necesidad"));
    const detail = String(data.get("detalle")).trim();
    const text = quoteMessage({ name, need, note: detail });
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
        <select name="necesidad">
          {NEEDS.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label>
        Cuéntanos de tu producto
        <textarea
          name="detalle"
          rows={4}
          required
          maxLength={800}
          aria-describedby="detalle-ayuda"
        />
        <span id="detalle-ayuda" className="help">
          Tamaño, piezas por minuto y cómo lo empacas hoy.
        </span>
      </label>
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
