// Genera los iconos de la app a partir del símbolo del logo.
// Uso: node scripts/generar-iconos.mjs
import sharp from "sharp";

const simbolo = (escala, fondo, color) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">
  <rect width="100" height="100" fill="${fondo}"/>
  <g transform="translate(50 50) scale(${escala}) translate(-50 -50)">
    <path d="M60.4 11.4 A40 40 0 1 0 63.7 87.6" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="80" cy="20" r="4.2" fill="${color}"/>
  </g>
</svg>`;

const salidas = [
  ["public/icons/icon-512.png", 512, 0.72],
  ["public/icons/icon-192.png", 192, 0.72],
  ["public/icons/apple-touch-icon.png", 180, 0.7],
  ["public/icons/icon-maskable-512.png", 512, 0.56],
];
for (const [ruta, tam, escala] of salidas) {
  await sharp(Buffer.from(simbolo(escala, "#8b7b68", "#e9d3a8")))
    .resize(tam, tam)
    .png()
    .toFile(ruta);
}
await sharp(Buffer.from(simbolo(0.8, "#8b7b68", "#e9d3a8"))).resize(48, 48).toFile("src/app/icon.png");
console.log("Iconos generados");
