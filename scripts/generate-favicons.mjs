// Génère les icônes raster à partir de src/app/icon.svg :
// - src/app/favicon.ico (48x48, PNG dans un conteneur ICO), servi à /favicon.ico
// - src/app/icon1.png (192x192), multiple de 48 px comme le demande Google
// Usage : node scripts/generate-favicons.mjs
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const svg = await readFile('src/app/icon.svg')

const render = (size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer()

function pngToIco(png, size) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // réservé
  header.writeUInt16LE(1, 2) // type : icône
  header.writeUInt16LE(1, 4) // une image

  const entry = Buffer.alloc(16)
  entry.writeUInt8(size >= 256 ? 0 : size, 0) // largeur
  entry.writeUInt8(size >= 256 ? 0 : size, 1) // hauteur
  entry.writeUInt8(0, 2) // pas de palette
  entry.writeUInt8(0, 3) // réservé
  entry.writeUInt16LE(1, 4) // plans de couleur
  entry.writeUInt16LE(32, 6) // bits par pixel
  entry.writeUInt32LE(png.length, 8) // taille des données
  entry.writeUInt32LE(6 + 16, 12) // position des données

  return Buffer.concat([header, entry, png])
}

await writeFile('src/app/favicon.ico', pngToIco(await render(48), 48))
await writeFile('src/app/icon1.png', await render(192))
console.log('favicon.ico (48x48) et icon1.png (192x192) générés dans src/app/')
