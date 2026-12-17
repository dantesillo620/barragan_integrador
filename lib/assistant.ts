import { cleanName, quoteMessage, type Row } from "./message";
import { NEEDS, site } from "./site";

/**
 * Respuestas del asistente. Todo corre en la pagina: sin IA, sin servidor y sin costo.
 * Solo contesta lo que la pagina ya dice; lo demas (precios, tiempos, garantia) se lo deja al ingeniero.
 */
export type Action =
  | { label: string; ask: Topic }
  | { label: string; need: string }
  | { label: string; say: string }
  | { label: string; href: string }
  | { label: string; back: true }
  | { label: string; send: "whatsapp" | "correo" };
export type Reply = { text: string; actions: Action[]; mood?: "happy" | "unsure"; card?: Draft };

/** Cotizacion a medio llenar: una respuesta por pregunta, null si falta. */
export type Draft = { need: string; answers: (string | null)[]; before?: string };

type Topic = "menu" | "cotizar" | "flowpack" | "envasadora" | "servicios" | "precio" | "ubicacion";

const FLOWPACK = NEEDS[1];
const PART = NEEDS[5];

const QUOTE: Action = { label: "Armar mi cotización", ask: "cotizar" };
const WHATSAPP: Action = { label: "Preguntar por WhatsApp", send: "whatsapp" };
const MIGRATE: Action = { label: "Cotizar mi FlowPack", need: FLOWPACK };
const MENU: Action[] = [
  QUOTE,
  { label: "Migrar una FlowPack", ask: "flowpack" },
  { label: "Envasadora de paletas", ask: "envasadora" },
  { label: "Servicios", ask: "servicios" },
  { label: "Precios", ask: "precio" },
  { label: "Ubicación", ask: "ubicacion" },
];

const TOPICS: Record<Topic, Reply> = {
  menu: {
    text: "¡Hola! Soy Servo, el asistente automático de Barragán Integrador. Te ayudo con tus dudas o armamos juntos tu cotización. ¿Por dónde empezamos?",
    actions: MENU,
  },
  cotizar: { text: "Con gusto. Son cinco preguntas rápidas. ¿Qué necesitas?", actions: NEEDS.map((need) => ({ label: need, need })) },
  flowpack: {
    text: "Migramos máquinas FlowPack antiguas a servomotores. Conservas tu máquina y actualizamos todo lo que la mueve y la controla.",
    actions: [MIGRATE, { label: "Ver la comparación", href: "#flowpack" }],
  },
  envasadora: {
    text: "La envasadora de paletas alimenta, envuelve, sella y corta en un solo recorrido. Puedes verla en 3D, en video y con tu propio logo impreso en el empaque.",
    actions: [
      { label: "Cotizar la envasadora", need: NEEDS[0] },
      { label: "Verla en 3D", href: "#carga" },
      { label: "Probarla con mi logo", href: "#tu-logo" },
      { label: "Ver videos", href: "#planta" },
    ],
  },
  servicios: {
    text: "Hacemos:\n• Diseño y fabricación de máquinas\n• Migración de FlowPack a servomotores\n• Automatización de procesos\n• Integración electrónica\n• Maquinado de precisión, piezas y refacciones a la medida",
    actions: [QUOTE, { label: "Ver servicios", href: "#servicios" }],
  },
  precio: {
    text: "Cada máquina se cotiza según tu producto y tu ritmo de producción, por eso aquí no hay precios fijos. Contesta unas preguntas y te dejo listo el mensaje para el ingeniero.",
    actions: [QUOTE, WHATSAPP],
  },
  ubicacion: {
    text: `El taller está en ${site.city}, ${site.state}. Si tu planta está en otra ciudad, escríbele al ingeniero para ver cómo atenderte.`,
    actions: [WHATSAPP, QUOTE],
  },
};

const CONTACT: Reply = {
  text: `Puedes hablar directo con el ${site.engineer}:\nTeléfono: ${site.phone}\nCorreo: ${site.email}`,
  actions: [WHATSAPP],
};
const LOGO: Reply = {
  text: "Sí, puedes subir tu logo o etiqueta y verlo impreso en la película y en cada empaque. Tu archivo no sale de tu equipo.",
  actions: [{ label: "Probar mi logo", href: "#tu-logo" }],
};
const CUSTOM: Reply = {
  text: "Diseñamos y fabricamos máquinas para cada producto, y también automatizamos pasos que hoy haces a mano.",
  actions: [
    { label: "Cotizar una máquina", need: NEEDS[2] },
    { label: "Automatizar un proceso", need: NEEDS[3] },
  ],
};
const PARTS: Reply = {
  text: "Sí, maquinamos piezas y refacciones a la medida.",
  actions: [{ label: "Cotizar una pieza", need: PART }],
};
const ASK_ENGINEER: Reply = {
  text: "Eso te lo confirma directamente el ingeniero. Te dejo tu pregunta lista para mandársela.",
  actions: [WHATSAPP, QUOTE],
};
const UNKNOWN: Reply = {
  text: "Esa no me la sé. Puedes mandarle tu pregunta al ingeniero o elegir un tema.",
  mood: "unsure",
  actions: [WHATSAPP, ...MENU.slice(0, 4)],
};

/** Va de lo especifico a lo general: gana la primera que coincide. */
const RULES: [RegExp, Reply][] = [
  [/robot|\bbot\b|inteligencia artificial|\bia\b|eres (una )?(persona|real|humano)/, {
    text: "Sí, soy Servo, un asistente automático con respuestas preparadas. Si prefieres hablar con una persona, escríbele al ingeniero.",
    actions: [WHATSAPP, ...MENU.slice(0, 2)],
  }],
  [/garanti|cuanto (se )?(tarda|tiempo|demora)|tiempo de entrega|tiempos|\bplazo|factura|anticipo|financia|credito|meses|formas? de pago|como (se )?paga|repara|descomp|falla|no (sirve|funciona|jala|prende)|mantenimiento|visita|instala|capacita|\bexporta/, ASK_ENGINEER],
  [/precio|cuest|costo|cuanto (vale|sale|cobra|seria)|cobra|presupuesto|\bcaro|barat/, TOPICS.precio],
  [/telefono|correo|e-?mail|whats|contact|llamar|hablar con|asesor|persona|ingeniero/, CONTACT],
  [/donde|ubica|direccion|taller|guadalajara|\bgdl\b|ciudad|estado|fuera de|foraneo|envian|envio/, TOPICS.ubicacion],
  [/logo|etiqueta|marca en|impres/, LOGO],
  [/flow ?-?pack|servo|moderniz|migra|maquina (vieja|antigua)|envolvedora/, TOPICS.flowpack],
  [/refaccion|\bpiezas?\b|maquinado|\btorno|fresa|engrane|rodillo/, PARTS],
  [/paleta|envasadora|caramelo|como funciona/, TOPICS.envasadora],
  [/cotiz|comprar|me interesa/, TOPICS.cotizar],
  [/servicio|que hacen|que ofrecen|a que se dedican/, TOPICS.servicios],
  [/automati|maquina|empac|empaqu|envas|sella|linea|produccion|producto/, CUSTOM],
  [/^(muchas )?gracias|^(ok|perfecto|excelente|vale|sale)\b/, { text: "¡Con gusto! ¿Te ayudo con algo más?", mood: "happy", actions: MENU.slice(0, 3) }],
  [/^(hola|buen|que tal|saludos|menu|ayuda|info)/, TOPICS.menu],
];

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[¿?¡!.,;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const match = (text: string) => {
  const n = normalize(text);
  return RULES.find(([re]) => re.test(n))?.[1];
};

export const WELCOME = TOPICS.menu;
export const topic = (t: Topic) => TOPICS[t];
export const answer = (text: string) => match(text) ?? UNKNOWN;

type Question = { label: string; text: string; quick?: string[] };

const SKIP = "No lo sé";
const NAME: Question = { label: "Nombre", text: "Por último, ¿cómo te llamas o de qué empresa eres?" };
const CITY = (text: string): Question => ({ label: "Ciudad", text, quick: ["Guadalajara", "Zapopan", "Tlaquepaque"] });
const PRODUCT = (text: string): Question => ({ label: "Producto", text, quick: ["Dulces", "Galletas", "Pan", "Chocolates"] });

/** El nombre va siempre al final. */
function questions(need: string): Question[] {
  if (need === FLOWPACK)
    return [
      { label: "Máquina", text: "Va. ¿Qué marca o modelo es tu FlowPack?", quick: [SKIP] },
      PRODUCT("¿Qué producto empacas en ella?"),
      {
        label: "Quiero mejorar",
        text: "¿Qué es lo que más te urge mejorar?",
        quick: ["Velocidad", "Cambios de medida", "Fallas seguidas", "Refacciones difíciles"],
      },
      CITY("¿En qué ciudad está la máquina?"),
      NAME,
    ];
  if (need === PART)
    return [
      { label: "Pieza", text: "Va. ¿Qué pieza necesitas?" },
      { label: "Máquina", text: "¿Para qué máquina es?", quick: [SKIP] },
      { label: "Cantidad", text: "¿Cuántas necesitas?", quick: ["1", "2 a 10", "Más de 10", SKIP] },
      CITY("¿En qué ciudad estás?"),
      NAME,
    ];
  return [
    PRODUCT("Va. ¿Qué producto haces o empacas?"),
    { label: "Hoy lo hago", text: "¿Cómo lo haces hoy?", quick: ["A mano", "Con una máquina", "Todavía no empiezo"] },
    {
      label: "Piezas por minuto",
      text: "¿Cuántas piezas por minuto necesitas?",
      quick: ["Menos de 50", "50 a 100", "Más de 100", SKIP],
    },
    CITY("¿En qué ciudad está tu planta?"),
    NAME,
  ];
}

export const start = (need: string): Draft => ({ need, answers: questions(need).map(() => null) });
export const pending = (draft: Draft) => draft.answers.indexOf(null);
export const isComplete = (draft: Draft) => pending(draft) < 0;

const put = (draft: Draft, i: number, value: string | null): Draft => ({
  need: draft.need,
  answers: draft.answers.map((a, j) => (j === i ? value : a)),
});

/** Vuelve a preguntar un dato ya contestado y recuerda lo que decia. */
export const change = (draft: Draft, i: number): Draft => ({ ...put(draft, i, null), before: draft.answers[i] ?? undefined });
export const back = (draft: Draft) => put(draft, pending(draft) - 1, null);

/** Datos de la cotizacion, para la ficha del chat y para el mensaje. */
export const fields = (draft: Draft): Row[] =>
  questions(draft.need).map((q, i) => {
    const value = draft.answers[i] ?? "";
    return [q.label, value === SKIP ? "Por confirmar" : q === NAME ? cleanName(value) : value];
  });

export function draftMessage(draft: Draft) {
  const all = fields(draft);
  return quoteMessage({ need: draft.need, name: all[all.length - 1][1], details: all.slice(0, -1) });
}

/** Lo que sigue en la cotizacion: la siguiente pregunta o la ficha completa. */
export function step(draft: Draft): Reply {
  const i = pending(draft);
  if (i < 0)
    return {
      text: "¡Quedó! Revisa tus datos y mándaselos al ingeniero. Si tienes fotos o video, adjúntalos en WhatsApp.",
      mood: "happy",
      card: draft,
      actions: [
        { label: "Enviar por WhatsApp", send: "whatsapp" },
        { label: "Enviar por correo", send: "correo" },
        { label: "Empezar de nuevo", ask: "cotizar" },
      ],
    };
  const q = questions(draft.need)[i];
  const exit: Action[] = draft.before
    ? [{ label: "Dejarlo como estaba", say: draft.before }]
    : [...(i ? [{ label: "Regresar", back: true } as const] : []), { label: "Cancelar", ask: "menu" }];
  return { text: q.text, actions: [...(q.quick ?? []).map((say) => ({ label: say, say })), ...exit] };
}

/** Texto libre. A media cotizacion cuenta como respuesta, salvo que sea una pregunta que sabemos contestar. */
export function respond(text: string, draft: Draft | null): { reply: Reply; draft: Draft | null } {
  if (!draft || isComplete(draft)) return { reply: answer(text), draft: null };
  const aside = /[¿?]/.test(text) ? match(text) : undefined;
  if (aside) {
    const next = step(draft);
    return { reply: { text: `${aside.text}\n\nSigamos: ${next.text}`, actions: next.actions }, draft };
  }
  const next = put(draft, pending(draft), text);
  return { reply: step(next), draft: next };
}
