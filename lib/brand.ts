/** Diseño del cliente para la pelicula. Todo se procesa en su navegador; nada se sube. */
export type BrandArt = {
  /** recortado a su contenido, para usarlo como logo */
  logo: HTMLCanvasElement;
  /** completo, para cubrir el empaque */
  full: HTMLCanvasElement;
  /** color de pelicula que mejor le queda */
  film: string;
};
export type Brand = { art: BrandArt | null; fit: "logo" | "cover"; film: string };

export const DEFAULT_FILM = "#f8f9f9";
const DARK_FILM = "#14211c";
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
export const ACCEPT = TYPES.join(",");
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_SIDE = 1024;

export class BrandError extends Error {}

export async function readBrandArt(file: File): Promise<BrandArt> {
  if (!TYPES.includes(file.type)) throw new BrandError("Ese archivo no es una imagen compatible. Usa PNG, JPG, WebP o SVG.");
  if (file.size > MAX_BYTES) throw new BrandError("La imagen pesa más de 15 MB. Prueba con una versión más ligera.");

  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new BrandError("No pudimos abrir la imagen. Puede estar dañada; prueba con otra.");
    });
    // Un SVG sin medidas no reporta tamaño en todos los navegadores.
    const w = img.naturalWidth || 512;
    const h = img.naturalHeight || 512;
    const vector = file.type === "image/svg+xml";
    const k = vector ? MAX_SIDE / Math.max(w, h) : Math.min(1, MAX_SIDE / Math.max(w, h));
    const full = document.createElement("canvas");
    full.width = Math.max(1, Math.round(w * k));
    full.height = Math.max(1, Math.round(h * k));
    const ctx = full.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, full.width, full.height);
    return analyze(full, ctx);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Quita el margen vacio y elige la pelicula: el fondo del logo, u oscura si el logo es claro. */
function analyze(full: HTMLCanvasElement, ctx: CanvasRenderingContext2D): BrandArt {
  const { width: w, height: h } = full;
  const { data } = ctx.getImageData(0, 0, w, h);
  const at = (x: number, y: number) => (y * w + x) * 4;
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)];
  const bg = corners[0];
  const differs = (i: number, j: number) =>
    Math.abs(data[i + 3] - data[j + 3]) > 24 ||
    (data[i + 3] > 24 &&
      Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]) > 48);
  const flat = corners.every((c) => !differs(c, bg));
  if (!flat) return { logo: full, full, film: DEFAULT_FILM };

  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  let light = 0;
  let count = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (!differs(i, bg)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      light += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      count++;
    }
  if (!count) throw new BrandError("La imagen se ve vacía. Revisa que tu logo tenga contenido visible.");

  const logo = document.createElement("canvas");
  logo.width = x1 - x0 + 1;
  logo.height = y1 - y0 + 1;
  logo.getContext("2d")!.drawImage(full, -x0, -y0);

  const opaque = data[bg + 3] > 230;
  const hex = [0, 1, 2].map((c) => data[bg + c].toString(16).padStart(2, "0")).join("");
  const film = opaque ? `#${hex}` : light / count > 215 ? DARK_FILM : DEFAULT_FILM;
  return { logo, full, film };
}
