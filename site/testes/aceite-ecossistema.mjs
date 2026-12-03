// Aceite do ECOSSISTEMA dos projetos "Site com gestão" (01/12/2026) — pedido do Victor: Matuura, TRDD e Besten "não foram
// simples sites, foram um ecossistema criado a partir da necessidade do cliente"; as ferramentas de gestão precisam aparecer.
//   1. os três continuam abrindo o tour, nesta ordem, e a frase do grupo diz que nenhum é só um site
//   2. a legenda de cada um destaca as ferramentas: a contagem ("N ferramentas sob medida"), o que o cliente precisava
//      e o NOME de todas elas (não só três); o botão abre a janela com as N ferramentas descritas
//   3. na janela, toda tela de gestão carrega (nenhuma imagem quebrada, em tela comum e em tela de alta densidade)
//   4. a faixa que rola no quadro é a do ecossistema (site + telas de gestão): as quatro imagens existem, no tamanho
//      que o celular aguenta (960×4096 e 640×2731)
//   5. nas lojas (VOKE, Bendita) o bloco segue como era: o resumo de três e "Ver as N ferramentas"
//   6. nada de preço e nada do nome da plataforma dos apps nos textos novos; sem erro de JavaScript
// As verificações de texto usam a página sem 3D (movimento reduzido): o conteúdo é o mesmo e não depende da cena.
// Uso (na pasta site/, depois de `npm run build`, com o dist servido em :4175): node testes/aceite-ecossistema.mjs
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
import { ALAS, GRUPOS } from '../src/obras.js'

const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const BASE = process.env.BASE || 'http://localhost:4175'
const R = []; let falhas = 0
const ok = (c, m) => { R.push((c ? 'OK  ' : 'FALHA ') + m); if (!c) falhas++ }
const b = await chromium.launch(PW ? {} : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe' })
const obras = ALAS.flatMap((a) => a.obras), eco = obras.filter((o) => o.grupo === 'gestao'), lojas = obras.filter((o) => o.grupo === 'lojas' && o.gestao)

// 1. ordem e frase do grupo (direto da fonte: é o que a página desenha)
ok(JSON.stringify(obras.slice(0, 3).map((o) => o.id)) === JSON.stringify(['matuura', 'trdd', 'besten']), `Matuura, TRDD e Besten abrem o tour (${obras.slice(0, 3).map((o) => o.id).join(', ')})`)
ok(/só um site/.test(GRUPOS.gestao.lead) && /ecossistema/.test(GRUPOS.gestao.lead), 'a frase do grupo diz que nenhum é só um site: é um ecossistema')
// 02/12 (regra do Victor): o site mostra só ALGUNS projetos — a frase da Ala 01 não conta projetos, só as ferramentas à vista
ok(/alguns dos projetos/.test(ALAS[0].lead) && !/\d+\s+projetos/.test(ALAS[0].lead), `a abertura dos capítulos diz que é uma seleção e não conta quantos projetos existem ("${ALAS[0].lead.slice(0, 60)}…")`)
ok(new RegExp(`${obras.reduce((n, o) => n + (o.gestao?.itens.length || 0), 0)} ferramentas`).test(ALAS[0].lead), 'o número de ferramentas da frase é a soma das que estão na seleção')
ok(eco.every((o) => o.gestao?.necessidade && o.gestao.itens.length >= 6 && o.gestao.telas.length >= 3), `os três têm a necessidade, as ferramentas e as telas (${eco.map((o) => `${o.id}: ${o.gestao.itens.length}`).join(', ')})`)

for (const [nome, dsf] of [['tela comum', 1], ['alta densidade', 2]]) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dsf, reducedMotion: 'reduce' })
  const p = await c.newPage(), erros = [], quebradas = []
  p.on('pageerror', (e) => erros.push(e.message))
  p.on('response', (r) => { if (r.status() >= 400 && /\.(webp|png|jpg)$/.test(r.url())) quebradas.push(r.url().split('/').pop()) })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  for (const o of eco) {
    const sel = `#obra-${o.id}`
    const d = await p.evaluate((s) => {
      const e = document.querySelector(s), g = e.querySelector('.obra-gestao')
      return { eco: g?.classList.contains('obra-eco'), rotulo: g?.querySelector('.micro')?.innerText || '', precisa: g?.querySelector('.gestao-precisa')?.innerText || '', chips: [...(g?.querySelectorAll('li') || [])].map((x) => x.innerText.trim()), botao: g?.querySelector('.gestao-abrir')?.innerText || '', rolagem: e.dataset.rolagem, texto: g?.innerText || '' }
    }, sel)
    if (dsf === 1) {
      const n = o.gestao.itens.length
      ok(d.eco && new RegExp(`${n} ferramentas sob medida`, 'i').test(d.rotulo), `${o.id}: a legenda destaca "${n} ferramentas sob medida" (${d.rotulo.replace(/\s+/g, ' ')})`)
      ok(d.precisa.includes(o.gestao.necessidade), `${o.id}: diz o que o cliente precisava`)
      ok(JSON.stringify(d.chips) === JSON.stringify(o.gestao.itens.map((i) => i.t)), `${o.id}: lista o nome das ${n} ferramentas (${d.chips.length} na legenda)`)
      ok(!/R\$|a partir de|base44/i.test(d.texto), `${o.id}: sem preço e sem o nome da plataforma no bloco`)
      // 4. a faixa do ecossistema
      ok(d.rolagem === `/midia/rolagem/${o.id}-ecossistema`, `${o.id}: o quadro rola a faixa do ecossistema (${d.rolagem})`)
      const tam = await p.evaluate(async (base) => { const m = async (u) => { const r = await fetch(u); if (!r.ok) return null; const bm = await createImageBitmap(await r.blob()); return [bm.width, bm.height] }; return { r960: await m(base + '-r960.webp'), r640: await m(base + '-r640.webp'), p720: await m(base + '-720.webp'), p1280: await m(base + '-1280.webp') } }, d.rolagem)
      ok(tam.r960?.[0] === 960 && tam.r960[1] === 4096 && tam.r640?.[0] === 640 && tam.r640[1] === 2731 && tam.p720 && tam.p1280, `${o.id}: as quatro imagens da faixa existem, no tamanho do celular (${JSON.stringify(tam.r960)}, ${JSON.stringify(tam.r640)})`)
    }
    // 2 e 3. a janela
    await p.click(`${sel} .gestao-abrir`)
    await p.waitForSelector('.gestao-dialogo[open]')
    await p.evaluate(async () => { for (const i of document.querySelectorAll('.gestao-dialogo img')) { i.loading = 'eager'; try { await i.decode() } catch {} } })
    const j = await p.evaluate(() => ({ itens: document.querySelectorAll('.gestao-dialogo .gestao-itens li').length, imgs: [...document.querySelectorAll('.gestao-dialogo .gestao-telas img')].map((i) => ({ src: i.currentSrc.split('/').pop(), ok: i.complete && i.naturalWidth > 0 })), precisa: document.querySelector('.gestao-dialogo .gestao-precisa')?.innerText || '' }))
    if (dsf === 1) ok(j.itens === o.gestao.itens.length && j.precisa.includes(o.gestao.necessidade), `${o.id}: a janela descreve as ${j.itens} ferramentas e repete a necessidade`)
    ok(j.imgs.length === o.gestao.telas.length && j.imgs.every((i) => i.ok), `${o.id}, ${nome}: as ${j.imgs.length} telas de gestão carregam na janela (${j.imgs.filter((i) => !i.ok).map((i) => i.src).join(', ') || 'todas'})`)
    await p.keyboard.press('Escape'); await p.waitForTimeout(250)
  }
  if (dsf === 1) for (const o of lojas) {
    const d = await p.evaluate((s) => { const g = document.querySelector(s + ' .obra-gestao'); return { eco: g.classList.contains('obra-eco'), chips: g.querySelectorAll('li').length, botao: g.querySelector('.gestao-abrir').innerText } }, `#obra-${o.id}`)
    ok(!d.eco && d.chips === o.gestao.resumo.length && new RegExp(`Ver as ${o.gestao.itens.length} ferramentas`).test(d.botao), `${o.id} (loja): o bloco segue com o resumo de ${d.chips} e "Ver as ${o.gestao.itens.length} ferramentas"`)
  }
  ok(quebradas.length === 0, `${nome}: nenhuma imagem quebrada na página (${[...new Set(quebradas)].join(', ') || 'nenhuma'})`)
  ok(erros.length === 0, `${nome}: sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

await b.close()
console.log(R.join('\n'))
console.log(`\nRESUMO: ${R.length - falhas} ok · ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
