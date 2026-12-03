// Aceite da CAPA DE CARREGAMENTO (03/12/2026) — print do Victor no iPhone: ao abrir o site, a capa escura com "Pular
// abertura" ficava para sempre, sem nada se mexer (a capa espera o 1º quadro da galeria 3D, que naquele aparelho não
// vinha). Pedido: "inclua uma animação de carregamento inicial". O que se confere, como visitante comum (a abertura não
// roda para robôs, então o teste se apresenta como navegador normal):
//   1. normal: a capa mostra a animação (o símbolo, a barra e a etapa por escrito) e sai quando o 3D fica pronto;
//      a memória flow.3d fica 'ok' e a visita seguinte tem abertura de novo
//   2. o 3D nunca chega: em 5 s aparece "Entrar no site"; em 12 s a capa sai sozinha e o site aparece; flow.3d = 'lento'
//      e a visita seguinte entra direto, sem capa
//   3. "Entrar no site" funciona na hora, mesmo sem o 3D
//   4. um erro de JavaScript do site durante a capa tira a capa na hora (flow.3d = 'falhou')
// Uso (na pasta site/, depois de `npm run build`, com o dist servido em :4175): node testes/aceite-carregando.mjs
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const BASE = process.env.BASE || 'http://localhost:4175'
const R = []; let falhas = 0
const ok = (c, m) => { R.push((c ? 'OK  ' : 'FALHA ') + m); if (!c) falhas++ }
const b = await chromium.launch(PW ? { args: ['--ignore-gpu-blocklist'] } : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: ['--ignore-gpu-blocklist'] })
const SEM_3D = /assets\/(Exposicao|three)-.*\.js/ // bloqueados: o pedido fica pendurado, como numa rede que não entrega

const abrir = async (bloquear3d) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await c.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }) }) // visitante comum
  if (bloquear3d) await c.route(SEM_3D, () => {})
  const p = await c.newPage()
  await p.goto(BASE + '/', { waitUntil: 'commit' })
  // os prazos da capa contam a partir do script dela, no topo da página: o relógio do teste começa quando ela existe
  await p.waitForSelector('#carregando', { state: 'attached', timeout: 30000 })
  return { c, p, t0: Date.now() }
}
const estado = (p) => p.evaluate(() => {
  const capa = document.getElementById('carregando'), cs = capa && getComputedStyle(capa), bt = capa?.querySelector('button')
  return {
    abertura: document.documentElement.classList.contains('com-abertura'), pronto: document.documentElement.classList.contains('expo-pronta'),
    capaVisivel: !!cs && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.5,
    temSimbolo: !!capa?.querySelector('svg .cm') && !!capa?.querySelector('.barra'), etapa: document.getElementById('carregando-etapa')?.textContent || '',
    botao: bt ? Number(getComputedStyle(bt).opacity) : 0, mem: localStorage.getItem('flow.3d'),
    conteudo: Number(getComputedStyle(document.querySelector('main#conteudo > section') || document.body).opacity),
  }
})
const ate = async (p, t0, ms) => { const f = ms - (Date.now() - t0); if (f > 0) await p.waitForTimeout(f) }
const seguinte = async (c) => { const p2 = await c.newPage(); await p2.goto(BASE + '/', { waitUntil: 'commit' }); await p2.waitForTimeout(1200); const d = await p2.evaluate(() => document.documentElement.classList.contains('com-abertura')); await p2.close(); return d }

/* 1. normal */
{
  const { c, p, t0 } = await abrir(false)
  await ate(p, t0, 400)
  const d0 = await estado(p)
  ok(d0.abertura && d0.temSimbolo, `normal: a capa de carregamento aparece com o símbolo e a barra ("${d0.etapa}")`)
  await p.waitForFunction(() => document.documentElement.classList.contains('expo-pronta'), null, { timeout: 60000 }).catch(() => {})
  await p.waitForTimeout(1200)
  const d1 = await estado(p)
  ok(d1.pronto && !d1.capaVisivel && d1.mem === 'ok', `normal: com o 3D pronto a capa sai (pronto ${d1.pronto}, capa visível ${d1.capaVisivel}, memória ${d1.mem}, abertura ${d1.abertura})`)
  ok(await seguinte(c), 'normal: a visita seguinte tem a abertura de novo')
  await c.close()
}

/* 2. o 3D nunca chega */
{
  const { c, p, t0 } = await abrir(true)
  await ate(p, t0, 2500)
  const a = await estado(p)
  ok(a.abertura && a.capaVisivel && a.botao < 0.1 && /tour 3D/i.test(a.etapa), `travado: até 5 s a capa mostra a etapa ("${a.etapa}") e ainda não oferece sair`)
  await ate(p, t0, 6500)
  const m = await estado(p)
  ok(m.abertura && m.botao > 0.9, 'travado: depois de 5 s aparece "Entrar no site"')
  await ate(p, t0, 13500)
  const f = await estado(p)
  ok(!f.abertura && !f.capaVisivel && f.conteudo > 0.9, `travado: em 12 s a capa sai sozinha e o site aparece (opacidade do conteúdo ${f.conteudo})`)
  ok(f.mem === 'lento', `travado: a memória registra que o 3D não ficou pronto (${f.mem})`)
  ok(!(await seguinte(c)), 'travado: a visita seguinte entra direto no site, sem capa')
  await c.close()
}

/* 3. "Entrar no site" */
{
  const { c, p, t0 } = await abrir(true)
  await ate(p, t0, 6000)
  await p.click('#carregando button')
  await p.waitForTimeout(900)
  const d = await estado(p)
  ok(!d.abertura && !d.capaVisivel && d.conteudo > 0.9 && d.mem === 'tentando', `"Entrar no site": o site aparece na hora (memória ${d.mem}: tocar não conta como falha)`)
  await c.close()
}

/* 4. erro de JavaScript durante a capa */
{
  const { c, p, t0 } = await abrir(true)
  await ate(p, t0, 1500)
  await p.evaluate(() => { const s = document.createElement('script'); s.textContent = 'setTimeout(function () { throw new Error("teste: falha do 3D") }, 10)'; document.head.appendChild(s) })
  await p.waitForTimeout(1000)
  const d = await estado(p)
  ok(!d.abertura && !d.capaVisivel && d.mem === 'falhou', `erro durante a capa: ela sai na hora (memória ${d.mem})`)
  await c.close()
}

await b.close()
console.log(R.join('\n'))
console.log(`\nRESUMO: ${R.length - falhas} ok · ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
