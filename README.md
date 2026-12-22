# Barragán Integrador

Plataforma web de Barragán Integrador, especializada en el diseño, fabricación y automatización de maquinaria industrial, integración de sistemas electrónicos y servicios de maquinado de precisión, con enfoque en soluciones personalizadas para procesos productivos y envasado industrial.

Sitio: https://barragan-integrador.vercel.app

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

## Dónde está cada cosa

| Qué quieres cambiar | Archivo |
| --- | --- |
| Teléfono, correo y nombre | `lib/site.ts` |
| Textos de servicios y secciones | `app/page.tsx` |
| Menú de celular | `components/MobileMenu.tsx`; los enlaces son `LINKS` en `app/page.tsx` |
| Formulario de cotización (preguntas según lo que piden) | `components/QuoteForm.tsx`; las opciones son `NEEDS` en `lib/site.ts` |
| Textos de las seis estaciones | `components/MachineTour.tsx` |
| Prueba de logo (panel y lectura de la imagen) | `components/BrandStudio.tsx`, `lib/brand.ts` |
| Servo, el asistente (respuestas, cara y mensajes) | `lib/assistant.ts`, `components/Servo.tsx`, `lib/message.ts` |
| Aviso de Servo que se asoma al hacer scroll (textos y cuántas veces sale) | `components/ServoNudge.tsx` |
| Dibujo del cambio de formato (textos) | `components/Formato.tsx`; el dibujo es `public/hairline/formato.js` sobre el motor Hairline (MIT, `public/hairline/LICENSE.txt`) |
| Modelo 3D de la envasadora | `lib/machine.ts` |
| Fondos animados (circuito, osciloscopio, encoder, plano, analizador lógico) | `lib/circuit.ts`, `components/Circuit.tsx`, `components/Backdrops.tsx` |
| Colores y diseño | `app/globals.css` |
| Videos de planta | `public/video/` |

En el modelo 3D todo depende de una sola variable, `phase` (pasos de cadena avanzados). Las medidas
principales están al inicio de `lib/machine.ts`: número de cavidades (`POCKETS`), cuchillas (`BLADES`)
y posición del sellado y del corte.
