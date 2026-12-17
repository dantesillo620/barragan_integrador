/** Mensajes que le llegan al ingeniero. Los *asteriscos* son negritas en WhatsApp. */
export type Row = [label: string, value: string];

const rows = (list: Row[]) => list.map(([label, value]) => `• ${label}: ${value}`.trimEnd()).join("\n");

/** "Soy Ana" y "me llamo Ana" quedan en "Ana". */
export const cleanName = (name: string) => name.replace(/^(hola,?\s+)?(soy|me llamo|mi nombre es|somos)\s+/i, "").trim();

export function quoteMessage({ name, need, details, note }: { name: string; need: string; details?: Row[]; note?: string }) {
  return [
    "*Solicitud de cotización*",
    `Hola, soy ${cleanName(name)}. Vi la página de Barragán Integrador y me interesa:\n*${need}*`,
    details?.length ? rows(details) : "",
    note ? `*Detalles*\n${note}` : "",
    "¿Qué más necesitan para cotizar?",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const questionMessage = (question: string) =>
  `*Pregunta desde la página web*\n\nHola, vi la página de Barragán Integrador y tengo una duda:\n\n${question}`;

/** Para los botones directos: deja los datos listos para llenar. */
export const blankMessage = (intro: string, fields: string[]) => `${intro}\n\n${rows(fields.map((f) => [f, ""]))}`;

/** El correo no entiende las negritas de WhatsApp. */
export const forMail = (text: string) => text.replace(/^\*(.+)\*$/gm, "$1");

export const HELLO = blankMessage("Hola, vi la página de Barragán Integrador y quiero una cotización.", [
  "Nombre o empresa",
  "Qué necesito",
  "Producto",
  "Ciudad",
]);
