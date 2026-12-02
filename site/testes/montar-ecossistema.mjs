// MONTA A FAIXA "SITE + ECOSSISTEMA" dos projetos do grupo "Site com gestão" (01/12/2026).
//
// Pedido do Victor: Matuura, TRDD e Besten "não foram simples sites, foram um ecossistema criado a partir da
// necessidade do cliente" — as ferramentas de gestão de cada um precisam aparecer. A faixa que rola dentro do quadro
// (public/midia/rolagem/<nome>-r960.webp e -r640.webp) passa a ter duas partes:
//   1. o começo do site (o topo da faixa que o capturar-rolagem.mjs gravou: <nome>-home-r960/r640)
//   2. "Por trás do site": uma faixa de título e, em seguida, cada tela de gestão do projeto com a sua legenda
// O tamanho total é o mesmo de antes (960×4096 e 640×2731: o limite de textura do celular), então o site ocupa o que
// sobra depois das telas de gestão.
//
// Tudo sai de src/obras.js (campo `gestao` de cada obra): as telas, as legendas, o número de ferramentas e a nota
// de "dados de demonstração". Nenhum texto é inventado aqui.
//
// Uso (na pasta site/): node testes/montar-ecossistema.mjs
//   grava public/midia/rolagem/<id>-ecossistema-r960.webp e -r640.webp para cada obra do grupo `gestao`, e copia a
//   primeira tela do site (<id>-home-720/-1280.webp) para <id>-ecossistema-720/-1280.webp (o quadro parado)
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { writeFileSync, existsSync, copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { ALAS } from '../src/obras.js'

const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const AQUI = path.dirname(fileURLToPath(import.meta.url)), PUB = path.resolve(AQUI, '..', 'public')
const TIPOS = { html: 'text/html; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' }
const PORTA = 4390

const servidor = createServer(async (req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0])
  if (u === '/') { res.writeHead(200, { 'content-type': TIPOS.html }); res.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/fontes/fontes.css"><body></body>'); return }
  try { const d = await readFile(path.join(PUB, u)); res.writeHead(200, { 'content-type': TIPOS[path.extname(u).slice(1)] || 'application/octet-stream' }); res.end(d) }
  catch { res.writeHead(404); res.end() }
})
await new Promise((ok) => servidor.listen(PORTA, ok))

const obras = ALAS.flatMap((a) => a.obras).filter((o) => o.grupo === 'gestao' && o.gestao?.telas?.length && o.rolagem)
const b = await chromium.launch(PW ? {} : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe' })
const p = await b.newPage({ viewport: { width: 1000, height: 800 } })
await p.goto(`http://localhost:${PORTA}/`)

const saltos = {}, paradas = {}
for (const o of obras) {
  const dados = {
    titulo: o.titulo, rotulo: o.gestao.rotulo, n: o.gestao.itens.length, nota: o.gestao.nota || '',
    site: `/midia/rolagem/${o.id}-home`, // a faixa do site, gravada pelo capturar-rolagem.mjs
    // a tela de gestão em 1280 px (as do portfólio da Besten não têm versão de 640: a de 1280 serve às duas faixas)
    telas: o.gestao.telas.map((t) => ({ src: `${t.img}-1280.webp`, legenda: t.legenda })),
  }
  for (const t of dados.telas) if (!existsSync(path.join(PUB, t.src))) throw new Error(`tela de gestão não encontrada: ${t.src}`)
  const saida = await p.evaluate(async (d) => {
    const img = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error('não carregou: ' + src)); i.src = src })
    await Promise.all([document.fonts.load('italic 40px "DM Serif Display"'), document.fonts.load('700 13px Inter'), document.fonts.load('600 20px Inter'), document.fonts.load('400 16px Inter')])
    const telas = await Promise.all(d.telas.map((t) => img(t.src)))
    const COR = { abismo: '#0D2626', profundo: '#143535', mostarda: '#D4A574', creme: '#FAF7F2', cinza: '#A9BCB8', fio: 'rgba(212,165,116,.55)' }
    const res = {}
    for (const [suf, W, H] of [['r960', 960, 4096], ['r640', 640, 2731]]) {
      const k0 = W / 960                                 // tudo é desenhado na escala de 960 px…
      // …menos as letras da faixa do celular: lá o quadro aparece bem menor na tela, então título e legendas são
      // 45% maiores (e as duas faixas de texto crescem junto); as telas mantêm a proporção
      const k = suf === 'r640' ? k0 * 1.45 : k0
      const FAIXA = Math.round(176 * k), LEG = Math.round(64 * k), TELA = Math.round(W / 1.6)
      const gestao = FAIXA + telas.length * (LEG + TELA)
      const altSite = H - gestao
      if (altSite < TELA) throw new Error(`${d.titulo}: sobra menos de uma tela para o site (${altSite} px)`)
      const site = await img(`${d.site}-${suf}.webp`)
      const c = document.createElement('canvas'); c.width = W; c.height = H
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'
      g.fillStyle = COR.abismo; g.fillRect(0, 0, W, H)
      // 1. o site: o topo da faixa capturada, na largura inteira
      g.drawImage(site, 0, 0, site.naturalWidth, Math.round(altSite * site.naturalWidth / W), 0, 0, W, altSite)
      // 2. a faixa de título
      let y = altSite
      g.fillStyle = COR.profundo; g.fillRect(0, y, W, FAIXA)
      g.fillStyle = COR.mostarda; g.fillRect(0, y, W, Math.max(2, Math.round(3 * k)))
      const espacado = (texto, x, yy, px, esp) => { g.font = `700 ${px}px Inter`; let cx = x; for (const ch of texto) { g.fillText(ch, cx, yy); cx += g.measureText(ch).width + esp } return cx }
      const mg = Math.round(44 * k)
      g.textBaseline = 'alphabetic'
      g.fillStyle = COR.mostarda; espacado(`${d.rotulo} · ${d.titulo}`.toUpperCase(), mg, y + Math.round(50 * k), Math.round(15 * k), 3.2 * k)
      // o título cabe na largura: a letra diminui até caber (na faixa do celular ela é maior e passaria da borda)
      const tit = `${d.n} ferramentas feitas sob medida`
      let pxTit = Math.round(50 * k)
      g.fillStyle = COR.creme; g.font = `italic ${pxTit}px "DM Serif Display"`
      while (g.measureText(tit).width > W - 2 * mg && pxTit > 12) { pxTit -= 1; g.font = `italic ${pxTit}px "DM Serif Display"` }
      g.fillText(tit, mg, y + Math.round(108 * k))
      g.fillStyle = COR.cinza; g.font = `400 ${Math.round(18 * k)}px Inter`
      const nota = d.nota || 'O que a empresa usa no dia a dia.'
      let pxNota = Math.round(18 * k)
      while (g.measureText(nota).width > W - 2 * mg && pxNota > 9) { pxNota -= 1; g.font = `400 ${pxNota}px Inter` }
      g.fillText(nota, mg, y + Math.round(146 * k))
      y += FAIXA
      // 3. cada tela de gestão, com a legenda em cima
      telas.forEach((t, i) => {
        g.fillStyle = COR.abismo; g.fillRect(0, y, W, LEG)
        g.fillStyle = COR.fio; g.fillRect(0, y, W, 1)
        g.fillStyle = COR.mostarda; const fim = espacado(`${String(i + 1).padStart(2, '0')} / ${String(telas.length).padStart(2, '0')}`, mg, y + Math.round(41 * k), Math.round(14 * k), 2.6 * k)
        g.fillStyle = COR.creme; g.font = `600 ${Math.round(22 * k)}px Inter`
        if (fim + Math.round(18 * k) + g.measureText(d.telas[i].legenda).width > W - mg / 2) throw new Error(`${d.titulo}: a legenda "${d.telas[i].legenda}" não cabe na faixa ${suf}`)
        g.fillText(d.telas[i].legenda, fim + Math.round(18 * k), y + Math.round(42 * k))
        y += LEG
        // a tela "cobre" o retângulo 16:10 (as capturas já são 1280×800 ou 1920×1200)
        const a = t.naturalWidth / t.naturalHeight, alvo = W / TELA
        const sw = a > alvo ? t.naturalHeight * alvo : t.naturalWidth, sh = a > alvo ? t.naturalHeight : t.naturalWidth / alvo
        g.drawImage(t, (t.naturalWidth - sw) / 2, 0, sw, sh, 0, y, W, TELA)
        y += TELA
      })
      // salto = a posição da faixa (0 = topo, 1 = fim) em que "Por trás do site" encosta no alto do quadro
      // paradas = as posições (0 a 1) em que o quadro PARA quando mostra o verso: o título "Por trás do site" e, depois,
      // cada tela de gestão com a legenda no alto (02/12: o verso passa de tela em tela, segurando cada uma)
      const paradas = [altSite, ...telas.map((_, i) => altSite + FAIXA + i * (LEG + TELA))].map((y) => Math.min(1, y / (H - TELA)))
      res[suf] = { url: c.toDataURL('image/webp', 0.86), altSite, gestao, salto: altSite / (H - TELA), paradas }
    }
    return res
  }, dados)
  for (const suf of ['720', '1280']) copyFileSync(path.join(PUB, 'midia', 'rolagem', `${o.id}-home-${suf}.webp`), path.join(PUB, 'midia', 'rolagem', `${o.id}-ecossistema-${suf}.webp`))
  saltos[o.id] = [Number(saida.r960.salto.toFixed(4)), Number(saida.r640.salto.toFixed(4))]
  paradas[o.id] = [saida.r960.paradas.map((v) => Number(v.toFixed(4))), saida.r640.paradas.map((v) => Number(v.toFixed(4)))]
  for (const suf of ['r960', 'r640']) {
    const arq = path.join(PUB, 'midia', 'rolagem', `${o.id}-ecossistema-${suf}.webp`)
    writeFileSync(arq, Buffer.from(saida[suf].url.split(',')[1], 'base64'))
    console.log(`${o.id}-ecossistema-${suf}.webp · site ${saida[suf].altSite} px + gestão ${saida[suf].gestao} px (${dados.telas.length} telas, ${dados.n} ferramentas)`)
  }
}
/* Onde o ecossistema começa em cada faixa: o quadro usa para emendar o vídeo do site (testes/gravar-animacoes.mjs) com
   as telas de gestão — o vídeo mostra o site descendo e, quando acaba, a faixa entra direto em "Por trás do site". */
writeFileSync(path.resolve(AQUI, '..', 'src', 'ecossistema.js'), `// GERADO por testes/montar-ecossistema.mjs — não editar à mão.
// Para cada projeto do grupo "Site com gestão": a posição (0 a 1) da faixa que rola em que começam as telas de gestão,
// na faixa do computador (r960) e na do celular (r640).
export const SALTOS = ${JSON.stringify(saltos, null, 2)}
// 02/12 — as paradas do VERSO do quadro (0 a 1), na faixa do computador e na do celular: a primeira é o título
// "Por trás do site"; as seguintes, cada tela de gestão com a sua legenda no alto.
export const PARADAS = ${JSON.stringify(paradas)}
`)
await b.close(); servidor.close()
