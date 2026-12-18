import Link from "next/link";
import { Circuit } from "@/components/Circuit";
import { Logo } from "@/components/Logo";
import { HELLO } from "@/lib/message";
import { whatsappHref } from "@/lib/site";

// Pagina para direcciones que no existen: un circuito abierto.
export default function NotFound() {
  return (
    <main className="lost">
      <Circuit seed={9} />
      <div className="wrap">
        <Link href="/" aria-label="Barragán Integrador, inicio">
          <Logo className="logo" />
        </Link>
        <svg className="lost-trace" viewBox="0 0 320 40" aria-hidden="true">
          <path d="M0 20H112" />
          <circle cx="124" cy="20" r="10" />
          <circle cx="196" cy="20" r="10" />
          <path d="M208 20H320" />
        </svg>
        <p className="tag">Error 404 · Circuito abierto</p>
        <h1>Esta página no existe</h1>
        <p className="lead">La pista se corta aquí. Regresa al inicio o escríbenos si buscabas algo en particular.</p>
        <div className="actions">
          <Link className="btn" href="/">
            Volver al inicio
          </Link>
          <a className="btn ghost" href={whatsappHref(HELLO)} target="_blank" rel="noopener">
            Escribir por WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}
