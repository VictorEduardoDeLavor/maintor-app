// Aceite dos DIAGNÓSTICOS (22/12/2026). Nada sai para o CRM nem para o WhatsApp: as duas saídas são interceptadas.
//   1. a conta (sem navegador): todo caminho possível chega ao fim, com leitura, três passos e mensagem; os três
//      níveis de resultado existem em cada questionário; todo link do caminho aponta para página do site
//   2. a escolha: seis dores, uma por capítulo da home
//   3. cada questionário, no celular: um toque avança, a sequência muda com a resposta, o voltar do celular volta uma
//      pergunta, recarregar não perde nada, o resultado aparece sem pedir telefone, a mensagem leva tudo
//   4. o contato: sem telefone nada é registrado; com telefone registra uma vez, com a origem e o código da publicação
//   5. ?r= (a pergunta que está nas páginas de serviço) começa na segunda pergunta
//   6. teclado: as setas escolhem sem avançar, o Enter avança
//   7. sem JavaScript: as perguntas e o WhatsApp continuam na página
// Uso (na pasta site/, com o dist em :4175): PRERENDER_PLAYWRIGHT=… node testes/aceite-diagnostico.mjs
import { existsSync, readFileSync } from 'node:fs'
import { DIAGNOSTICOS, DIAGNOSTICO_DA_PAGINA, avaliar, caminhoDe, mensagem, linkDiagnostico } from '../src/diagnosticos.js'
import { CAPITULOS } from '../src/obras.js'
import { TRILHAS } from '../src/menu.js'
const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const BASE = process.env.BASE || 'http://localhost:4175'
const R = []; let falhas = 0
const ok = (c, m) => { R.push((c ? 'OK  ' : 'FALHA ') + m); if (!c) falhas++ }
const existe = (href) => { const h = href.split('#')[0].split('?')[0]; return !h || h === '/' || existsSync('dist' + h + 'index.html') }

/* ---------- 1. a conta ---------- */
const FIM = ['ramo', 'equipe', 'quando', 'tarefa']
for (const d of DIAGNOSTICOS) {
  const niveis = new Set(); let n = 0, ruim = ''
  const opcoes = (p) => p.varias ? [...p.ops.map((o) => [o.id]), p.ops.map((o) => o.id)] : p.ops.map((o) => o.id)
  const andar = (r) => {
    const p = caminhoDe(d, r).find((x) => !(x.id in r) && !FIM.includes(x.id))
    if (p) { for (const v of opcoes(p)) andar({ ...r, [p.id]: v }); return }
    n++; const cheio = { ...r, ramo: 'comercio', equipe: 'ate7', quando: 'agora', tarefa: 'teste' }, a = avaliar(d, cheio), m = mensagem(d, cheio)
    niveis.add(a.nivel)
    if (!a.leituras.length || a.hoje.length !== 3 || new Set(a.hoje.map((h) => h.t)).size !== 3) ruim = JSON.stringify(r) + ' leituras/passos'
    if (/undefined|\?:|::/.test(m) || encodeURIComponent(m).length > 3500) ruim = JSON.stringify(r) + ' mensagem'
  }
  andar({})
  ok(!ruim, `${d.id}: ${n} caminhos, todos com leitura, três passos e mensagem ${ruim}`)
  ok(niveis.size === 3, `${d.id}: os três níveis de resultado são alcançáveis (${[...niveis].join(', ')})`)
  const links = [d.caminho.href, d.caminho.exemplo.href]
  ok(links.every(existe), `${d.id}: os links do resultado existem`)
  // nada morto: toda opção citada em `se` existe
  const cita = [...d.perguntas, ...d.hoje].flatMap((x) => Object.entries(x.se || {}).flatMap(([k, v]) => v.map((o) => [k, o])))
  ok(cita.every(([k, o]) => d.perguntas.find((p) => p.id === k)?.ops.some((x) => x.id === o)), `${d.id}: as condições apontam para respostas que existem`)
}
ok(CAPITULOS.every((c) => DIAGNOSTICOS.some((d) => d.capitulo === c.id)), 'todo capítulo da home tem um diagnóstico')
ok(Object.keys(DIAGNOSTICO_DA_PAGINA).every((p) => TRILHAS[p]), 'as páginas que convidam ao diagnóstico existem')
const mapa = readFileSync('dist/sitemap.xml', 'utf8')
ok(['', ...DIAGNOSTICOS.map((d) => d.id)].every((id) => mapa.includes(`https://maintorflow.com.br${linkDiagnostico(id)}<`)), 'os diagnósticos estão no mapa do site')

/* ---------- navegador ---------- */
const b = await chromium.launch(PW ? {} : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe' })
const CEL = { viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true }
async function abrir(caminho, op = CEL) {
  const c = await b.newContext(op), leads = [], erros = [], zaps = []
  await c.route(/base44\.app/, (r) => { if (r.request().method() === 'POST') leads.push(r.request().postDataJSON()); r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{}' }) })
  await c.route(/wa\.me|whatsapp\.com/, (r) => { zaps.push(r.request().url()); r.fulfill({ status: 200, body: 'ok' }) })
  const p = await c.newPage(); p.on('pageerror', (e) => erros.push(String(e))); await p.goto(BASE + caminho, { waitUntil: 'load' })
  return { c, p, leads, erros, zaps }
}
const visivel = (p) => p.evaluate(() => document.querySelector('.dg-p:not([hidden])')?.dataset.p)
const responder = async (p, opcao = 0) => {
  const id = await visivel(p), campo = p.locator(`[data-p="${id}"]`), tipo = await campo.getAttribute('data-tipo')
  if (tipo === 'texto') { await campo.locator('textarea').fill('Conferir comprovante & anotar'); await p.locator('.dg-seguir').tap() } else {
    await campo.locator('.dg-op').nth(opcao).tap(); if (tipo === 'checkbox') await p.locator('.dg-seguir').tap()
  }
  await p.waitForFunction((x) => document.querySelector('.dg-p:not([hidden])')?.dataset.p !== x || !document.querySelector('.dg-resultado').hidden, id)
  return id
}
await Promise.all([
  (async () => { // 2
    const { c, p, erros } = await abrir('/diagnostico/')
    const hrefs = await p.locator('.dg-dores a').evaluateAll((a) => a.map((x) => x.getAttribute('href')))
    ok(hrefs.length === DIAGNOSTICOS.length && hrefs.every(existe) && !erros.length, 'escolha: uma entrada para cada dor, todas existem')
    const y = await p.locator('.dg-dores a').first().evaluate((a) => a.getBoundingClientRect().bottom)
    ok(y <= 700, `escolha: a primeira dor aparece sem rolar no celular (${Math.round(y)} de 700)`); await c.close()
  })(),
  ...DIAGNOSTICOS.map(async (d) => { // 3 e 4
    const { c, p, leads, erros, zaps } = await abrir(linkDiagnostico(d.id) + '?utm_source=instagram&utm_campaign=TESTE-01')
    const t = await p.evaluate(() => { const o = [...document.querySelectorAll('.dg-p:not([hidden]) .dg-op')].map((x) => x.getBoundingClientRect()); return { dentro: o.filter((r) => r.bottom <= innerHeight).length, alvo: Math.min(...o.map((r) => r.height)), larg: document.documentElement.scrollWidth } })
    ok(t.dentro >= 2 && t.alvo >= 44 && t.larg <= 390, `${d.id}: abre já com respostas na tela (${t.dentro}), alvos de ${Math.round(t.alvo)} px, sem rolagem lateral`)
    const ordem = [await responder(p)]; const segunda = await visivel(p)
    await p.goBack(); ok(await visivel(p) === ordem[0], `${d.id}: o voltar do celular volta uma pergunta`)
    await p.goForward(); await p.reload(); ok(await visivel(p) === segunda, `${d.id}: recarregar continua de onde parou`)
    while (await p.locator('.dg-resultado').isHidden()) ordem.push(await responder(p))
    ok(ordem.length === caminhoDe(d, { [d.perguntas[0].id]: d.perguntas[0].ops[0].id }).length, `${d.id}: seguiu o caminho certo (${ordem.length} perguntas)`)
    const v = await p.evaluate(() => ({ t: document.querySelector('.dg-r-titulo').textContent, l: document.querySelectorAll('.dg-lido li').length, h: document.querySelectorAll('.dg-hoje li').length, larg: document.documentElement.scrollWidth, foco: document.activeElement.className }))
    ok(v.t.length > 8 && v.l > 0 && v.h === 3 && v.larg <= 390 && /dg-r-titulo/.test(v.foco), `${d.id}: resultado na hora, sem pedir telefone ("${v.t}")`)
    await p.fill('#dg-nome', 'Ana'); await p.locator('.dg-mandar').tap(); await p.waitForTimeout(300)
    ok(leads.length === 0, `${d.id}: sem telefone, nada é registrado`)
    const msg = new URL(zaps[0] || 'http://x/?text=').searchParams.get('text')
    ok(/Ana/.test(msg) && /Vim pelo Instagram/.test(msg) && /Ramo/.test(msg) && /comprovante & anotar/.test(msg) && /teste-01/.test(msg), `${d.id}: a mensagem leva nome, origem, respostas e o código da publicação`)
    await p.fill('#dg-fone', '(11) 90000-0000'); await p.locator('.dg-mandar').tap(); await p.locator('.dg-mandar').tap(); await p.waitForTimeout(300)
    const l = leads[0] || {}
    ok(leads.length === 1 && l.frente === 'flow' && l.telefone === '11900000000' && l.utm_campaign === 'teste-01' && l.utm_source === 'instagram' && l.origem.includes(d.objetivo), `${d.id}: com telefone, registra uma vez só, com origem e publicação`)
    ok(!erros.length, `${d.id}: sem erro de script ${erros[0] || ''}`); await c.close()
  }),
  (async () => { // 5
    const { c, p } = await abrir('/diagnostico/vender/?r=market')
    ok(await visivel(p) === 'pesa' && !p.url().includes('r='), 'vindo de uma página de serviço, começa na segunda pergunta, no caminho da resposta'); await c.close()
  })(),
  (async () => { // 6
    const { c, p } = await abrir('/diagnostico/marketing/', { viewport: { width: 1280, height: 800 } })
    await p.locator('.dg-op input').first().focus(); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(500)
    const parado = await visivel(p); await p.keyboard.press('Enter'); await p.waitForTimeout(200)
    ok(parado === 'faz' && await visivel(p) === 'trava', 'teclado: a seta escolhe sem avançar e o Enter avança'); await c.close()
  })(),
  (async () => { // 7
    const { c, p } = await abrir('/diagnostico/operacao/', { ...CEL, javaScriptEnabled: false })
    ok(await p.locator('.dg-p:visible').count() > 5 && await p.locator('a[href*="wa.me"]').count() > 0, 'sem JavaScript: perguntas e WhatsApp na página'); await c.close()
  })(),
])
await b.close(); console.log(R.join('\n')); console.log(`\n${R.length - falhas} ok, ${falhas} falha(s)`); process.exit(falhas ? 1 : 0)
