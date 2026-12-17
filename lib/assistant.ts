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
  | { label: string; send: "whatsapp" | "correo" };
export type Reply = { text: string; actions: Action[] };

/** Cotizacion a medio llenar: una respuesta por pregunta. */
export type Draft = { need: string; answers: string[] };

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
    text: "Hola. Soy el asistente automático de Barragán Integrador. Elige un tema o escribe tu pregunta.",
    actions: MENU,
  },
  cotizar: { text: "¿Qué necesitas?", actions: NEEDS.map((need) => ({ label: need, need })) },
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
  text: "No tengo esa respuesta. Puedes mandarle tu pregunta al ingeniero o elegir un tema.",
  actions: [WHATSAPP, ...MENU.slice(0, 4)],
};

/** Va de lo especifico a lo general: gana la primera que coincide. */
const RULES: [RegExp, Reply][] = [
  [/robot|\bbot\b|inteligencia artificial|\bia\b|eres (una )?(persona|real|humano)/, {
    text: "Soy un asistente automático con respuestas preparadas. Si prefieres hablar con una persona, escríbele al ingeniero.",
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
  [/^(muchas )?gracias|^(ok|perfecto|excelente|vale|sale)\b/, { text: "Con gusto. ¿Te ayudo con algo más?", actions: MENU.slice(0, 3) }],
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

type Question = { label: string; text: string; quick?: string };

function questions(need: string): Question[] {
  if (need === FLOWPACK)
    return [
      { label: "Máquina", text: "¿Qué marca o modelo es tu FlowPack?", quick: "No lo sé" },
      { label: "Producto", text: "¿Qué producto empacas?" },
      { label: "Ciudad", text: "¿En qué ciudad está la máquina?" },
    ];
  if (need === PART)
    return [
      { label: "Pieza", text: "¿Qué pieza necesitas y para qué máquina es?" },
      { label: "Cantidad", text: "¿Cuántas piezas necesitas?", quick: "No lo sé" },
      { label: "Ciudad", text: "¿En qué ciudad estás?" },
    ];
  return [
    { label: "Producto", text: "¿Qué producto haces o empacas?" },
    { label: "Ritmo", text: "¿Cuántas piezas por minuto necesitas?", quick: "No lo sé" },
    { label: "Ciudad", text: "¿En qué ciudad está tu planta?" },
  ];
}

export const isComplete = (draft: Draft) => draft.answers.length >= questions(draft.need).length;

export const summary = (draft: Draft) =>
  [
    `Me interesa: ${draft.need}`,
    ...questions(draft.need)
      .slice(0, draft.answers.length)
      .map((q, i) => `${q.label}: ${draft.answers[i]}`),
  ].join("\n");

/** Lo que sigue en la cotizacion: la siguiente pregunta o el resumen. */
export function step(draft: Draft): Reply {
  if (isComplete(draft))
    return {
      text: `Listo, este es tu mensaje:\n\n${summary(draft)}`,
      actions: [
        { label: "Enviar por WhatsApp", send: "whatsapp" },
        { label: "Enviar por correo", send: "correo" },
        { label: "Empezar de nuevo", ask: "cotizar" },
      ],
    };
  const all = questions(draft.need);
  const q = all[draft.answers.length];
  return {
    text: `${q.text} (${draft.answers.length + 1} de ${all.length})`,
    actions: [...(q.quick ? [{ label: q.quick, say: q.quick }] : []), { label: "Cancelar", ask: "menu" }],
  };
}

/** Texto libre. A media cotizacion cuenta como respuesta, salvo que sea una pregunta que sabemos contestar. */
export function respond(text: string, draft: Draft | null): { reply: Reply; draft: Draft | null } {
  if (!draft || isComplete(draft)) return { reply: answer(text), draft: null };
  const aside = /[¿?]/.test(text) ? match(text) : undefined;
  if (aside) {
    const next = step(draft);
    return { reply: { text: `${aside.text}\n\nSigamos: ${next.text}`, actions: next.actions }, draft };
  }
  const next = { ...draft, answers: [...draft.answers, text] };
  return { reply: step(next), draft: next };
}
