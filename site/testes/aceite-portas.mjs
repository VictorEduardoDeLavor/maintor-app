// Aceite das PORTAS DOS CAPÍTULOS (03/12/2026). Até 03/12 as seis portas ficavam juntas num saguão, na Ala 02; com a
// home em capítulos (pedido do Victor: os clientes aparecem só dentro da narrativa), cada porta abre o capítulo dela —
// sobe no corredor depois que a cabeça do capítulo foi lida (Exposicao.jsx, montarPorta). Para cada tela e cada capítulo:
//   · no palco do capítulo, a porta dele está de pé, inteira na tela, abaixo do cabeçalho — e só ela (nenhuma outra)
//   · tocar (celular) ou clicar (computador) na porta abre a sala certa, com o objetivo e o WhatsApp com o assunto dela
//   · sai da sala por "Voltar ao corredor" e pela tecla Esc; as setas trocam de sala sem voltar ao corredor
//   · sem erro de JavaScript
// Uso (na pasta site/): node testes/aceite-portas.mjs      (ou BASE=http://localhost:4175 para rodar contra o build)
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { CAPITULOS, PORTAS, msgWhats } from '../src/obras.js'

const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SITE = path.resolve(AQUI, '..')
const R = []; let falhas = 0
const ok = (c, m) => { R.push((c ? 'OK  ' : 'FALHA ') + m); if (!c) falhas++ }

let BASE = process.env.BASE, servidor = null
if (!BASE) {
  const { createServer } = await import(pathToFileURL(path.join(SITE, 'node_modules/vite/dist/node/index.js')).href)
  servidor = await createServer({ root: SITE, configFile: path.join(SITE, 'vite.config.js'), logLevel: 'error', server: { port: 4395, host: '127.0.0.1' } })
  await servidor.listen(); BASE = servidor.resolvedUrls.local[0].replace(/\/$/, '')
}
const b = await chromium.launch(PW ? { args: ['--ignore-gpu-blocklist'] } : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const ESPERA = Number(process.env.ESPERA || 60000) // ms para a porta subir (sem placa de vídeo a cena anda devagar)

async function abrir(tela) {
  const ctx = await b.newContext({ viewport: { width: tela.w, height: tela.h }, deviceScaleFactor: 1, isMobile: tela.celular, hasTouch: tela.celular })
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message))
  await p.goto(`${BASE}/?qualidade=${tela.celular ? 'media' : 'alta'}`, { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.documentElement.classList.contains('expo-pronta') && window.__expoSonda, null, { timeout: 90000 })
  return { ctx, p, erros }
}
// o palco da porta: a base do bloco de texto da cabeça do capítulo 20% acima do topo da tela
const irAoPalco = (p, id) => p.evaluate((i) => { const cab = document.querySelector(`#${i} .ala-cabeca`), f = [...cab.children], u = f[f.length - 1]; window.scrollTo(0, scrollY + u.getBoundingClientRect().bottom + innerHeight * 0.2) }, id)
// a porta na tela: o retângulo projetado da moldura e da placa, e quantas portas estão de pé
const naTela = (p, k) => p.evaluate((k) => {
  const s = window.__expoSonda(), q = s.portas3d[k], caixa = new s.T.Box3().setFromObject(q.g), v = new s.T.Vector3()
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? caixa.max.x : caixa.min.x, i & 2 ? caixa.max.y : caixa.min.y, i & 4 ? caixa.max.z : caixa.min.z).project(s.cam); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const c = new s.T.Vector3(); q.vao.getWorldPosition(c); c.project(s.cam)
  return { x0, y0, x1, y1, cx: (c.x + 1) / 2 * innerWidth, cy: (1 - c.y) / 2 * innerHeight, cab: document.querySelector('header').getBoundingClientRect().bottom, dePe: s.portas3d.filter((x) => x.g.visible && x.g.position.y > -0.5).length }
}, k)
const sala = (p) => p.evaluate(() => { const a = document.querySelector('aside.sala-painel'); return a ? { rotulo: a.getAttribute('aria-label'), zap: decodeURIComponent(a.querySelector('a.btn')?.href || '') } : null })
const esperarSala = (p, k) => p.waitForFunction((r) => document.querySelector('aside.sala-painel')?.getAttribute('aria-label')?.startsWith(r), `Porta ${k + 1}:`, { timeout: 8000 }).catch(() => {})
const esperarFechar = async (p) => { await p.waitForFunction(() => !document.querySelector('aside.sala-painel'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(2200) }

for (const tela of [{ nome: 'celular', w: 390, h: 844, celular: true }, { nome: 'computador', w: 1440, h: 900, celular: false }]) {
  const { ctx, p, erros } = await abrir(tela)
  for (const [k, c] of CAPITULOS.entries()) {
    await irAoPalco(p, c.id)
    // a porta de pé e a câmera já perto dela (sem placa de vídeo, a câmera leva alguns segundos para chegar depois de um salto de rolagem)
    await p.waitForFunction((k) => { const q = window.__expoSonda().portas3d[k]; return q.g.visible && Math.abs(q.g.position.y) < 0.05 && q.g.position.distanceTo(window.__expoSonda().cam.position) < 16 && window.__expoSonda().cam.position.z - q.g.position.z > 4 }, k, { timeout: ESPERA }).catch(() => {})
    const r = await naTela(p, k)
    ok(r.x0 >= 0 && r.x1 <= tela.w && r.y0 >= r.cab - 4 && r.y1 <= tela.h && r.dePe === 1, `${tela.nome} · ${c.objetivo}: a porta dele está de pé, inteira na tela e sozinha (${Math.round(r.x0)}–${Math.round(r.x1)} × ${Math.round(r.y0)}–${Math.round(r.y1)} px; portas de pé: ${r.dePe})`)
    if (tela.celular) await p.touchscreen.tap(r.cx, r.cy); else await p.mouse.click(r.cx, r.cy)
    await esperarSala(p, k)
    const s = await sala(p)
    ok(s?.rotulo === `Porta ${k + 1}: ${PORTAS[k].objetivo}` && s.zap.includes(msgWhats(PORTAS[k].assunto)), `${tela.nome} · ${c.objetivo}: a porta abre a sala dela, com o WhatsApp do assunto (${s?.rotulo || 'nenhuma sala'})`)
    // sair: pelo botão (celular) ou pelo Esc (computador)
    if (tela.celular) await p.locator('.sala-voltar').tap(); else await p.keyboard.press('Escape')
    await esperarFechar(p)
    if (await sala(p)) { ok(false, `${tela.nome} · ${c.objetivo}: a sala não fechou`); await p.keyboard.press('Escape'); await esperarFechar(p) }
  }
  // as setas trocam de sala sem voltar ao corredor
  await irAoPalco(p, CAPITULOS[0].id)
  await p.waitForFunction(() => { const q = window.__expoSonda().portas3d[0]; return q.g.visible && Math.abs(q.g.position.y) < 0.05 && q.g.position.distanceTo(window.__expoSonda().cam.position) < 16 && window.__expoSonda().cam.position.z - q.g.position.z > 4 }, null, { timeout: ESPERA }).catch(() => {})
  const r0 = await naTela(p, 0)
  if (tela.celular) await p.touchscreen.tap(r0.cx, r0.cy); else await p.mouse.click(r0.cx, r0.cy)
  await esperarSala(p, 0)
  await p.keyboard.press('ArrowRight'); await esperarSala(p, 1)
  ok((await sala(p))?.rotulo?.startsWith('Porta 2:'), `${tela.nome}: a seta → passa para a sala seguinte`)
  await p.keyboard.press('Escape'); await esperarFechar(p)
  ok(!(await sala(p)), `${tela.nome}: Esc volta ao corredor`)
  ok(erros.length === 0, `${tela.nome}: sem erro de JavaScript (${erros.join(' | ')})`)
  await ctx.close()
}

await b.close(); if (servidor) await servidor.close()
console.log(R.join('\n'))
console.log(`\nRESUMO: ${R.length - falhas} ok · ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
