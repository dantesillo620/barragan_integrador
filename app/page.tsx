import { Assistant } from "@/components/Assistant";
import { Blueprint, Encoders, Scope, Timing } from "@/components/Backdrops";
import { Circuit } from "@/components/Circuit";
import { Clip } from "@/components/Clip";
import { FlowPack } from "@/components/FlowPack";
import { Formato } from "@/components/Formato";
import { Logo } from "@/components/Logo";
import { MachineTour } from "@/components/MachineTour";
import { MobileMenu } from "@/components/MobileMenu";
import { QuoteForm } from "@/components/QuoteForm";
import { ServoNudge } from "@/components/ServoNudge";
import { blankMessage, HELLO } from "@/lib/message";
import { mailHref, site, telHref, whatsappHref } from "@/lib/site";

const SERVICES = [
  ["Diseño y fabricación", "Máquinas hechas para tu producto, desde el primer plano hasta dejarlas trabajando."],
  ["Migración de FlowPack", "Modernizamos máquinas antiguas: servomotores y control nuevos en toda la máquina."],
  ["Automatización", "Convertimos pasos manuales en procesos continuos, con sensores, motores y control coordinados."],
  ["Integración electrónica", "Tableros, control y potencia que se entienden entre sí y con los equipos que ya tienes."],
  ["Maquinado de precisión", "Piezas y refacciones a la medida, como los rodillos con cavidades de la envasadora."],
  ["Envasado industrial", "Líneas que alimentan, envuelven, sellan y cortan al ritmo de tu producción."],
];

/** Enlaces del menú de celular y del pie. */
const LINKS = [
  ["Recorrido 3D", "#carga"],
  ["Prueba tu logo", "#tu-logo"],
  ["FlowPack", "#flowpack"],
  ["Servicios", "#servicios"],
  ["Cómo trabajamos", "#proceso"],
  ["En planta", "#planta"],
  ["Cotización", "#contacto"],
];

const STEPS = [
  ["Diagnóstico", "Vemos tu producto, tu línea o tu máquina, en planta o por video, y medimos qué necesita."],
  ["Propuesta", "Te mandamos la cotización por escrito: qué se hace, qué se cambia y en cuánto tiempo."],
  ["Fabricación", "Diseño, maquinado y control en nuestro taller. En una migración aprovechamos la mecánica que sigue sirviendo."],
  ["Arranque", "Instalamos, ajustamos con tu producto y enseñamos a tus operadores a usar la máquina."],
  ["Soporte", "Seguimos a la mano para ajustes, refacciones y cambios de formato."],
];

const DESCRIPTION =
  "Diseño, fabricación y automatización de maquinaria industrial en Guadalajara. Migración de máquinas FlowPack antiguas a servomotores.";

// Ficha que leen Google y otros buscadores. Solo datos confirmados: sin calle,
// horario ni reseñas hasta tenerlos.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${site.url}/#negocio`,
  name: site.name,
  description: DESCRIPTION,
  url: site.url,
  image: `${site.url}/envasadora.jpg`,
  email: site.email,
  telephone: `+${site.phoneIntl}`,
  address: {
    "@type": "PostalAddress",
    addressLocality: site.city,
    addressRegion: site.state,
    addressCountry: "MX",
  },
  areaServed: { "@type": "State", name: site.state },
  founder: { "@type": "Person", name: "Daniel Barragán", jobTitle: "Ingeniero en electrónica" },
  knowsAbout: [
    "Migración de máquinas FlowPack a servomotores",
    "Modernización de maquinaria de empaque",
    "Diseño y fabricación de maquinaria industrial",
    "Automatización industrial",
    "Envasadoras de paletas",
    "Maquinado de precisión",
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Servicios",
    itemListElement: SERVICES.map(([name, description]) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name, description },
    })),
  },
};

const FLOWPACK = blankMessage("Hola, tengo una máquina FlowPack y quiero modernizarla con servomotores.", [
  "Nombre o empresa",
  "Marca o modelo",
  "Producto que empaco",
  "Ciudad",
]);

const DIAGNOSIS = blankMessage("Hola, quiero pedir un diagnóstico para mi máquina o mi línea.", [
  "Nombre o empresa",
  "Qué máquina o proceso",
  "Ciudad",
]);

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
          <a className="nav-extra" href="#proceso">
            Cómo trabajamos
          </a>
          <a className="nav-extra" href="#planta">
            En planta
          </a>
          <a href="#contacto">Contacto</a>
        </nav>
        <a className="btn small" href={whatsappHref(HELLO)} target="_blank" rel="noopener">
          Cotizar
        </a>
        <button type="button" className="btn ghost small mob-btn" popoverTarget="menu" aria-label="Menú">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path className="mob-bars" d="M3 6h18M3 12h18M3 18h18" />
            <path className="mob-x" d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </header>
      <MobileMenu links={LINKS} />

      <main id="contenido">
        <MachineTour>
          <div className="hero-copy">
            <p className="tag">Ingeniería electrónica · Guadalajara</p>
            <h1>Fabricamos la máquina que tu línea necesita</h1>
            <p>
              Diseño, electrónica y maquinado con un mismo equipo, en Guadalajara. Esta es nuestra envasadora de paletas:
              recórrela por estaciones o <a href="#tu-logo">pruébala con tu logo</a>.
            </p>
            <div className="actions">
              <a className="btn" href={whatsappHref(HELLO)} target="_blank" rel="noopener">
                Cotizar por WhatsApp
              </a>
              <a className="btn ghost" href="#carga">
                Ver cómo funciona
              </a>
            </div>
            <a className="hero-fp" href="#flowpack">
              <b>¿Tienes una FlowPack antigua?</b> <span>Modernízala</span>
            </a>
          </div>
        </MachineTour>

        <section id="planta" className="plant">
          <Scope />
          <div className="wrap">
            <p className="tag">02 · Video en planta</p>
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
          <Encoders />
          <div className="wrap">
            <div className="fp-head">
              <div>
                <p className="tag">03 · Modernización</p>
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
            <Formato />
          </div>
        </section>

        <section id="servicios" className="services">
          <Blueprint />
          <div className="wrap">
            <p className="tag">04 · Servicios</p>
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

        <section id="proceso" className="process">
          <Timing />
          <div className="wrap">
            <p className="tag">05 · Proceso</p>
            <h2>Cómo trabajamos</h2>
            <p className="lead">Sabes qué sigue en cada paso, desde la primera visita hasta que la máquina produce en tu planta.</p>
            <ol className="process-steps">
              {STEPS.map(([title, text], i) => (
                <li key={title}>
                  <span className="step-pad" aria-hidden="true" />
                  <span className="step-wire" aria-hidden="true">
                    <b />
                  </span>
                  <p className="step-n" aria-hidden="true">
                    Paso {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
            <a className="btn process-cta" href={whatsappHref(DIAGNOSIS)} target="_blank" rel="noopener">
              Pedir un diagnóstico
            </a>
          </div>
        </section>

        <section id="contacto" className="contact">
          <Circuit seed={5} />
          <div className="wrap split">
            <div>
              <p className="tag">06 · Cotización</p>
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
        <div className="foot-edge" aria-hidden="true">
          <span />
        </div>
        <div className="wrap foot-grid">
          <div className="foot-brand">
            <a className="foot-badge" href="#maquina" aria-label="Barragán Integrador, volver al inicio">
              <Logo className="foot-logo" />
            </a>
            <p>Diseño, fabricación y automatización de maquinaria industrial. Taller en {site.city}, {site.state}.</p>
            <a className="btn small" href={whatsappHref(HELLO)} target="_blank" rel="noopener">
              Cotizar por WhatsApp
            </a>
          </div>
          <nav className="foot-col" aria-labelledby="pie-sitio">
            <h2 id="pie-sitio">Sitio</h2>
            <ul>
              {LINKS.map(([label, href]) => (
                <li key={href}>
                  <a href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="foot-col">
            <h2>Servicios</h2>
            <ul>
              {SERVICES.map(([title]) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
          </div>
          <div className="foot-col">
            <h2>Contacto</h2>
            <ul>
              <li>
                <a href={whatsappHref(HELLO)} target="_blank" rel="noopener">
                  WhatsApp {site.phone}
                </a>
              </li>
              <li>
                <a href={telHref}>Llamar al {site.phone}</a>
              </li>
              <li>
                <a href={mailHref("Cotización", HELLO)}>{site.email}</a>
              </li>
              <li>
                {site.engineer}, {site.city}
              </li>
            </ul>
          </div>
        </div>
        <div className="wrap foot-base">
          <p>
            © {new Date().getFullYear()} {site.name} · Hecho en {site.city}
          </p>
          <p>El modelo 3D es ilustrativo.</p>
          <p className="foot-silk" aria-hidden="true">
            BI-01 · REV {new Date().getFullYear()}
          </p>
        </div>
      </footer>
      <ServoNudge />
      <Assistant />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
