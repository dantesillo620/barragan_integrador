import { Clip } from "@/components/Clip";
import { FlowPack } from "@/components/FlowPack";
import { Logo } from "@/components/Logo";
import { MachineTour } from "@/components/MachineTour";
import { QuoteForm } from "@/components/QuoteForm";
import { mailHref, site, telHref, whatsappHref } from "@/lib/site";

const SERVICES = [
  ["Diseño y fabricación", "Máquinas hechas para tu producto, desde el primer plano hasta dejarlas trabajando."],
  ["Migración de FlowPack", "Modernizamos máquinas antiguas: servomotores y control nuevos en toda la máquina."],
  ["Automatización", "Convertimos pasos manuales en procesos continuos, con sensores, motores y control coordinados."],
  ["Integración electrónica", "Tableros, control y potencia que se entienden entre sí y con los equipos que ya tienes."],
  ["Maquinado de precisión", "Piezas y refacciones a la medida, como los rodillos con cavidades de la envasadora."],
  ["Envasado industrial", "Líneas que alimentan, envuelven, sellan y cortan al ritmo de tu producción."],
];

const CLIENTS = ["Dulces Vero", "De la Rosa", "Una fábrica de palanquetas"];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.url,
  email: site.email,
  telephone: `+${site.phoneIntl}`,
  address: {
    "@type": "PostalAddress",
    addressLocality: site.city,
    addressRegion: site.state,
    addressCountry: "MX",
  },
  founder: { "@type": "Person", name: "Daniel Barragán", jobTitle: "Ingeniero en electrónica" },
};

const FLOWPACK = "Hola, tengo una máquina FlowPack y quiero modernizarla con servomotores.";
const HELLO = "Hola, vi la página de Barragán Integrador y quiero una cotización.";

export default function Page() {
  return (
    <>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <header className="top">
        <a href="#maquina" aria-label="Barragán Integrador, inicio">
          <Logo className="logo" />
        </a>
        <nav aria-label="Principal">
          <a href="#tu-logo">Prueba tu logo</a>
          <a href="#flowpack">FlowPack</a>
          <a href="#servicios">Servicios</a>
          <a href="#planta">En planta</a>
          <a href="#contacto">Contacto</a>
        </nav>
        <a className="btn small" href={whatsappHref(HELLO)} target="_blank" rel="noopener">
          Cotizar
        </a>
      </header>

      <main id="contenido">
        <MachineTour>
          <div className="hero-copy">
            <h1>Fabricamos la máquina que tu línea necesita</h1>
            <p>
              Diseño, electrónica y maquinado con un mismo equipo, en Guadalajara. Esta es nuestra envasadora de paletas:
              baja para recorrerla por estaciones o <a href="#tu-logo">pruébala con tu logo</a>.
            </p>
            <div className="actions">
              <a className="btn" href={whatsappHref(HELLO)} target="_blank" rel="noopener">
                Cotizar por WhatsApp
              </a>
              <a className="btn ghost" href="#carga">
                Ver cómo funciona
              </a>
            </div>
          </div>
        </MachineTour>

        <section id="planta" className="plant">
          <div className="wrap">
            <h2>Así trabaja en planta</h2>
            <p className="lead">Lo que acabas de recorrer en 3D, en video y a su velocidad real.</p>
            <div className="clips">
              <Clip src="sellado" title="Sellado" text="Los rodillos cierran la película y cada paleta cae en su cavidad." />
              <Clip src="corte" title="Corte" text="Las cuchillas giran dentro de la guarda y separan cada empaque." />
              <Clip src="salida" title="Salida" text="Las paletas terminadas avanzan en sus portadores hasta la charola." />
            </div>
          </div>
        </section>

        <section id="flowpack" className="flowpack">
          <div className="wrap">
            <div className="fp-head">
              <div>
                <h2>Tu FlowPack antigua, con servomotores</h2>
                <p className="lead">
                  Migramos máquinas FlowPack de sistemas viejos a servomotores. Conservas tu máquina y
                  actualizamos todo lo que la mueve y la controla.
                </p>
              </div>
              <a className="btn" href={whatsappHref(FLOWPACK)} target="_blank" rel="noopener">
                Cotizar mi migración
              </a>
            </div>
            <FlowPack />
          </div>
        </section>

        <section id="servicios" className="services">
          <div className="wrap">
            <h2>Todo lo que integra tu máquina</h2>
            <ul>
              {SERVICES.map(([title, text]) => (
                <li key={title}>
                  <span className="trace" aria-hidden="true">
                    <i />
                    <b />
                    <svg viewBox="0 0 56 56" width="56" height="56">
                      <path d="M4 0L52 48V56" />
                    </svg>
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="experiencia" className="about">
          <div className="wrap split">
            <div>
              <h2>Experiencia en la industria del dulce</h2>
              <p className="lead">
                Daniel Barragán, ingeniero en electrónica, fabrica máquinas nuevas y actualiza las que ya están
                trabajando en fábricas de dulces. Conoce de cerca cómo operan sus líneas.
              </p>
              <p className="lead">
                Su taller está en {site.city}, {site.state}.
              </p>
            </div>
            <div>
              <h3 id="clientes">Ha hecho máquinas y actualizaciones para</h3>
              <ul aria-labelledby="clientes">
                {CLIENTS.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="contacto" className="contact">
          <div className="wrap split">
            <div>
              <h2>Cuéntanos qué quieres producir</h2>
              <p className="lead">Escribe lo básico y te abrimos el mensaje listo para enviar.</p>
              <QuoteForm />
            </div>
            <address className="plate">
              <Logo className="plate-logo" />
              <p className="plate-row">{site.engineer}</p>
              <p className="plate-row">
                {site.city}, {site.state}
              </p>
              <p className="plate-row">
                <a href={telHref}>{site.phone}</a>
              </p>
              <p className="plate-row">
                <a href={mailHref("Cotización", HELLO)}>{site.email}</a>
              </p>
            </address>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <p>© {new Date().getFullYear()} Barragán Integrador</p>
          <p>El modelo 3D es ilustrativo.</p>
        </div>
      </footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
