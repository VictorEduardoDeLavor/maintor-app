// Aceite do MODO LISTA, da PÁGINA 404 e da PÁGINA DE PRIVACIDADE (30/11/2026).
//   1. modo lista: no tour, a Ala 01 oferece "ver tudo em lista"; o clique recarrega a página sem o 3D (classe sem-3d
//      desde o primeiro quadro, nenhum canvas, nenhum arquivo da exposição baixado), com os projetos, as portas, as
//      perguntas e o formulário no lugar; a escolha vale na visita seguinte e "voltar ao tour 3D" desfaz
//   2. quem pede movimento reduzido já vê a página sem 3D e não recebe o botão de troca (não há tour para voltar)
//   3. 404.html: página leve (sem canvas, sem o JS da home), fora do índice, com o menu do site e caminhos que existem
//   4. /privacidade/: existe, está no mapa do site, e a home aponta para ela no rodapé e na nota do formulário; todas
//      as páginas internas com rodapé apontam também
// Uso (na pasta site/, depois de `npm run build`, com o dist servido em :4175): node testes/aceite-lista-404-privacidade.mjs
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
import { readFileSync, existsSync } from 'node:fs'
import { TRILHAS } from '../src/menu.js'

const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const BASE = process.env.BASE || 'http://localhost:4175'
const R = []; let falhas = 0
const ok = (c, m) => { R.push((c ? 'OK  ' : 'FALHA ') + m); if (!c) falhas++ }
const b = await chromium.launch(PW ? { args: ['--ignore-gpu-blocklist'] } : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const DO_3D = /Exposicao-|\/three-|galeria-(1k|512)\.hdr|taco-/ // o que só o tour baixa
const BOTAO = '#trabalhos .modo-troca button' // 03/12: a troca também está no menu e na abertura (lista); esta é a da Ala 01

/* ---------- 1. modo lista ---------- */
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const p = await c.newPage(); const erros = []
  p.on('pageerror', (e) => erros.push(String(e)))
  await p.goto(BASE + '/#trabalhos', { waitUntil: 'networkidle' }) // link de seção: sem a abertura
  await p.waitForFunction(() => document.documentElement.classList.contains('expo-pronta'), null, { timeout: 60000 }).catch(() => {})
  const tour = await p.evaluate((sel) => ({ sem3d: document.documentElement.classList.contains('sem-3d'), botao: document.querySelector(sel)?.textContent || '', alvo: document.querySelector(sel)?.getBoundingClientRect().height || 0 }), BOTAO)
  ok(!tour.sem3d && /em lista/.test(tour.botao), `no tour, a Ala 01 oferece a página em lista ("${tour.botao.trim()}")`)
  ok(tour.alvo >= 44, `o botão de troca tem alvo de toque de 44 px (${Math.round(tour.alvo)})`)

  const baixados = []; p.on('request', (r) => baixados.push(r.url()))
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle' }), p.click(BOTAO)])
  await p.waitForTimeout(800)
  const lista = await p.evaluate((sel) => ({
    sem3d: document.documentElement.classList.contains('sem-3d'), abertura: document.documentElement.classList.contains('com-abertura'),
    canvas: document.querySelectorAll('canvas').length, hash: location.hash, modo: localStorage.getItem('flow.modo'),
    obras: document.querySelectorAll('article.obra').length, portas: document.querySelectorAll('.capitulos-lista a.porta-btn:not(.porta-outro)').length,
    perguntas: document.querySelectorAll('#perguntas details, #perguntas .pergunta').length, form: !!document.querySelector('.form-flow'),
    imagens: [...document.querySelectorAll('article.obra img')].length, botao: document.querySelector(sel)?.textContent || '',
    largura: document.documentElement.scrollWidth, topo: document.getElementById('trabalhos')?.getBoundingClientRect().top,
  }), BOTAO)
  ok(lista.sem3d && !lista.abertura && lista.canvas === 0 && lista.modo === 'lista', `o clique leva à página em lista: sem canvas, sem abertura, escolha guardada (${lista.canvas} canvas)`)
  ok(!baixados.some((u) => DO_3D.test(u)), `em lista nenhum arquivo do tour é baixado (${baixados.filter((u) => DO_3D.test(u)).map((u) => u.split('/').pop()).join(', ') || 'nenhum'})`)
  // 03/12: a home em capítulos — os projetos da seleção e o índice dos 6 capítulos (as portas viraram capítulos)
  const nObras = (await import('../src/obras.js')).ALAS.reduce((n, a) => n + a.obras.length, 0)
  ok(lista.obras === nObras && lista.portas === 6 && lista.form && lista.imagens >= nObras, `em lista está tudo lá: ${lista.obras} obras com imagem (de ${nObras}), o índice com ${lista.portas} capítulos, formulário`)
  ok(lista.hash === '#trabalhos' && Math.abs(lista.topo) < 400, `a pessoa continua nos projetos (${lista.hash}, topo da ala a ${Math.round(lista.topo)} px)`)
  ok(lista.largura <= 390, `em lista não há rolagem lateral (${lista.largura})`)
  ok(/Voltar ao tour 3D/.test(lista.botao), `em lista o botão oferece a volta ("${lista.botao.trim()}")`)

  // a escolha vale na visita seguinte, desde o primeiro quadro (o index.html põe a classe antes do JS da página)
  const p2 = await c.newPage()
  await p2.addInitScript(() => { window.__antes = null; document.addEventListener('readystatechange', () => { if (window.__antes === null) window.__antes = document.documentElement.className }) })
  await p2.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
  const cedo = await p2.evaluate(() => window.__antes)
  ok(/sem-3d/.test(cedo || '') && !/com-abertura/.test(cedo || ''), `na visita seguinte a página já nasce em lista, sem a capa da abertura (classes: "${cedo}")`)
  await p2.close()

  await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click(BOTAO)])
  await p.waitForTimeout(600)
  const volta = await p.evaluate(() => ({ sem3d: document.documentElement.classList.contains('sem-3d'), modo: localStorage.getItem('flow.modo'), hash: location.hash }))
  ok(!volta.sem3d && volta.modo === null && volta.hash === '', 'voltar ao tour 3D desfaz a escolha e recomeça do topo')
  ok(erros.length === 0, `modo lista sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

/* ---------- 2. movimento reduzido: sem 3D e sem botão de troca ---------- */
{
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const p = await c.newPage()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  const d = await p.evaluate((sel) => ({ sem3d: document.documentElement.classList.contains('sem-3d'), botao: !!document.querySelector(sel) }), BOTAO)
  ok(d.sem3d && !d.botao, 'com movimento reduzido: página sem 3D e sem o botão de troca')
  await c.close()
}

/* ---------- 3. a página 404 ---------- */
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 } })
  const p = await c.newPage(); const baixados = []; const erros = []
  p.on('request', (r) => baixados.push(r.url())); p.on('pageerror', (e) => erros.push(String(e)))
  await p.goto(BASE + '/404.html', { waitUntil: 'networkidle' })
  const d = await p.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent || '', canvas: document.querySelectorAll('canvas').length, root: !!document.getElementById('root'),
    robots: document.querySelector('meta[name="robots"]')?.content || '', menu: !!document.getElementById('menu-secoes'),
    links: [...document.querySelectorAll('main a[href^="/"]')].map((a) => a.getAttribute('href')), largura: document.documentElement.scrollWidth,
    relativos: [...document.querySelectorAll('link[href], script[src], img[src]')].map((e) => e.getAttribute('href') || e.getAttribute('src')).filter((u) => !/^(\/|https?:|data:)/.test(u)),
  }))
  ok(/não existe/.test(d.h1) && d.canvas === 0 && !d.root, `404: página própria, sem a home por trás ("${d.h1}")`)
  ok(!baixados.some((u) => /assets\/(home|vendor|three|Exposicao)-/.test(u) || DO_3D.test(u)), '404: não baixa o JS da home nem o tour')
  ok(/noindex/.test(d.robots), '404: fora do índice (noindex)')
  ok(d.menu && d.links.length >= 6, `404: tem o menu do site e ${d.links.length} caminhos`)
  // a 404 é servida em QUALQUER profundidade de endereço: nada nela pode ser relativo
  ok(d.relativos.length === 0, `404: nenhum endereço relativo (${d.relativos.join(', ') || 'nenhum'})`)
  ok(d.largura <= 390, `404: sem rolagem lateral (${d.largura})`)
  let quebrados = []
  for (const h of [...new Set(d.links.map((l) => l.split('#')[0]))]) { const r = await p.request.get(BASE + h); if (r.status() !== 200) quebrados.push(h) }
  ok(quebrados.length === 0, `404: todo caminho existe (${quebrados.join(', ') || 'ok'})`)
  ok(erros.length === 0, `404 sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

/* ---------- 4. privacidade ---------- */
{
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const p = await c.newPage()
  const r = await p.goto(BASE + '/privacidade/', { waitUntil: 'networkidle' })
  const d = await p.evaluate(() => ({ h1: document.querySelector('h1')?.textContent || '', texto: document.querySelector('main').innerText, canonical: document.querySelector('link[rel="canonical"]')?.href || '' }))
  ok(r.status() === 200 && /guarda/.test(d.h1) && d.canonical === 'https://maintorflow.com.br/privacidade/', `/privacidade/ no ar ("${d.h1}")`)
  ok(/66\.511\.174\/0001-27/.test(d.texto) && /victor@maintor\.com\.br/.test(d.texto) && /LGPD|Lei Geral de Proteção de Dados/.test(d.texto), 'privacidade: diz quem responde, o canal e a lei')
  ok(!/base44/i.test(d.texto), 'privacidade: sem o nome da plataforma dos apps')
  // o site continua sem cookie: se um dia passar a gravar, esta página precisa mudar junto
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  ok((await c.cookies()).length === 0, 'o site não grava cookie (o que a página de privacidade afirma)')
  const home = await p.evaluate(() => ({ rodape: !!document.querySelector('footer a[href="/privacidade/"]'), form: !!document.querySelector('.form-obs a[href="/privacidade/"]') }))
  // "quem atende" (src/dados.js): só aparece preenchido — vazio, não deixa bloco nem link morto na página
  const { quemAtende } = await import('../src/dados.js')
  const quem = await p.evaluate(() => ({ bloco: !!document.querySelector('.quem-atende'), link: document.querySelector('.quem-atende a')?.href || '' }))
  ok(quemAtende.texto || quemAtende.linkedin ? quem.bloco && (!quemAtende.linkedin || quem.link === quemAtende.linkedin) : !quem.bloco, `quem atende: ${quem.bloco ? 'no ar, com o LinkedIn cadastrado' : 'ainda sem dados, o bloco não aparece'}`)
  ok(home.rodape && home.form, 'home: rodapé e nota do formulário apontam para a privacidade')
  const semLink = []
  for (const rota of Object.keys(TRILHAS)) { const html = await (await p.request.get(BASE + rota)).text(); if (!/<footer[\s\S]*href="\/privacidade\/"/.test(html)) semLink.push(rota) }
  ok(semLink.length === 0, `as ${Object.keys(TRILHAS).length} páginas internas apontam para a privacidade no rodapé (${semLink.join(', ') || 'todas'})`)
  const mapa = await (await p.request.get(BASE + '/sitemap.xml')).text()
  ok(mapa.includes('https://maintorflow.com.br/privacidade/'), 'privacidade no mapa do site')
  await c.close()
}

/* ---------- o publicar.mjs não cobre mais a 404 com a home ---------- */
{
  const pub = readFileSync(new URL('../publicar.mjs', import.meta.url), 'utf8')
  ok(!/cpSync\([^)]*index\.html[^)]*404\.html/.test(pub) && existsSync(new URL('../404.html', import.meta.url)), 'publicar.mjs não copia mais a home por cima da 404')
}

await b.close()
console.log(R.join('\n'))
console.log(`\nRESUMO: ${R.length - falhas} ok · ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
