import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const BRAND_SVG = (size, padding = 0) => {
  const inner = size - padding * 2
  const scale = inner / 512
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="${size}" y2="${size}" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0B1511"/>
      <stop offset="1" stop-color="#07100C"/>
    </linearGradient>
    <linearGradient id="mark" x1="${padding}" y1="${padding}" x2="${padding + inner}" y2="${padding + inner}" gradientUnits="userSpaceOnUse">
      <stop stop-color="#6EE7B7"/>
      <stop offset="0.55" stop-color="#10B981"/>
      <stop offset="1" stop-color="#059669"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#bg)"/>
  <g transform="translate(${padding} ${padding}) scale(${scale})">
    <rect x="76" y="76" width="360" height="360" rx="104" fill="url(#mark)"/>
    <rect x="76.5" y="76.5" width="359" height="359" rx="103.5" fill="none" stroke="white" stroke-opacity="0.25"/>
    <path d="M188 370V184C188 172 197.6 162.4 209.6 162.4H342" stroke="#052E22" stroke-width="62" stroke-linecap="round"/>
    <path d="M188 264H300" stroke="#052E22" stroke-width="62" stroke-linecap="round"/>
    <circle cx="352" cy="356" r="27" fill="#052E22" fill-opacity="0.7"/>
  </g>
</svg>`
}

const FAVICON = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <defs>
    <linearGradient id="g" x1="4" y1="0" x2="44" y2="48" gradientUnits="userSpaceOnUse">
      <stop stop-color="#6EE7B7"/><stop offset=".55" stop-color="#10B981"/><stop offset="1" stop-color="#059669"/>
    </linearGradient>
  </defs>
  <rect width="48" height="48" rx="14" fill="url(#g)"/>
  <path d="M15 35V15.8C15 14.8 15.8 14 16.8 14H33" stroke="#052E22" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M15 24H28.5" stroke="#052E22" stroke-width="6.5" stroke-linecap="round"/>
  <circle cx="35" cy="33.5" r="3" fill="#052E22" fill-opacity=".72"/>
</svg>`

await mkdir('public', { recursive: true })

await sharp(Buffer.from(FAVICON)).resize(64, 64).png().toFile('public/favicon-64.png')
await sharp(Buffer.from(BRAND_SVG(192))).png().toFile('public/pwa-192x192.png')
await sharp(Buffer.from(BRAND_SVG(512))).png().toFile('public/pwa-512x512.png')
await sharp(Buffer.from(BRAND_SVG(512, 64))).png().toFile('public/pwa-maskable-512x512.png')
await sharp(Buffer.from(BRAND_SVG(180))).png().toFile('public/apple-touch-icon.png')
await sharp(Buffer.from(BRAND_SVG(32))).png().toFile('public/favicon-32.png')

console.log('Generated PWA icons in public/')
