// Builds the home-screen icons from one SVG: warm headphones on night blue.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const art = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#161A2E"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
    <circle cx="372" cy="128" r="34" fill="#F4EFE6" opacity="0.9"/>
    <circle cx="390" cy="116" r="30" fill="#161A2E"/>
    <path d="M136 300v-40a120 120 0 0 1 240 0v40" fill="none" stroke="#FFB347" stroke-width="34" stroke-linecap="round"/>
    <rect x="104" y="280" width="84" height="130" rx="38" fill="#FFB347"/>
    <rect x="324" y="280" width="84" height="130" rx="38" fill="#FFB347"/>
  </g>
</svg>`;

mkdirSync("public/icons", { recursive: true });
const out = [
  ["icon-192.png", 192, 24],
  ["icon-512.png", 512, 24],
  ["icon-maskable-512.png", 512, 80],
  ["apple-touch-icon.png", 180, 40],
];
for (const [name, size, pad] of out) {
  await sharp(Buffer.from(art(pad))).resize(size, size).png().toFile(`public/icons/${name}`);
  console.log("wrote", name);
}
await sharp(Buffer.from(art(24))).resize(48, 48).png().toFile("app/icon.png");
