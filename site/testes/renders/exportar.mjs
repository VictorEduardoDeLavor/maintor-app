// Exporta o personagem do tour em GLB, uma pose por arquivo, para o Blender (renderizar.py). 22/12/2026.
// Uso (na pasta site/): PRERENDER_PLAYWRIGHT=… node testes/renders/exportar.mjs <pasta de saída> [pose,pose]
import path from 'node:path'; import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url'
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SITE = path.resolve(AQUI, '../..')
const [saida, so] = process.argv.slice(2); mkdirSync(saida, { recursive: true })
const { chromium } = await import(process.env.PRERENDER_PLAYWRIGHT || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const { createServer } = await import(pathToFileURL(path.join(SITE, 'node_modules/vite/dist/node/index.js')).href)
const sv = await createServer({ root: SITE, configFile: path.join(SITE, 'vite.config.js'), logLevel: 'error', server: { port: 4397, host: '127.0.0.1' } }); await sv.listen()
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message))
await p.goto(sv.resolvedUrls.local[0] + 'testes/renders/exportar.html'); await p.waitForFunction(() => document.title === 'pronto')
const poses = JSON.parse(readFileSync(path.join(AQUI, 'poses.json'), 'utf8')), maos = {}
for (const [nome, pose] of Object.entries(poses)) {
  if (so && !so.split(',').includes(nome)) continue
  const r = await p.evaluate((x) => window.exportar(x), pose)
  writeFileSync(path.join(saida, nome + '.glb'), Buffer.from(r.glb, 'base64')); writeFileSync(path.join(saida, nome + '.json'), JSON.stringify({ maos: r.maos, palma: r.palma })); console.log(nome, r.maos.map((m) => m.map((v) => v.toFixed(2)).join(' ')).join(' | '))
}
await b.close(); await sv.close()
