export const site = {
  name: "Barragán Integrador",
  engineer: "Ing. Daniel Barragán",
  city: "Guadalajara",
  state: "Jalisco",
  phone: "33 3190 6359",
  phoneIntl: "523331906359",
  email: "elingebarragan@gmail.com",
  url: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
};

/** Opciones del formulario y del asistente. */
export const NEEDS = [
  "Envasadora de paletas",
  "Migración de FlowPack a servomotores",
  "Otra máquina a la medida",
  "Automatizar un proceso",
  "Integración electrónica",
  "Maquinado de precisión",
] as const;
export type Need = (typeof NEEDS)[number];

export const telHref = `tel:+${site.phoneIntl}`;
export const whatsappHref = (text: string) =>
  `https://wa.me/${site.phoneIntl}?text=${encodeURIComponent(text)}`;
export const mailHref = (subject: string, body: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
