// Aceite do PASSEIO DO BONECO (01/12/2026) — pedido do Victor: "que fique nítido o passeio dele no museu, e visualizando
// os trabalhos feitos". O boneco fica no corredor o passeio inteiro (Exposicao.jsx, bloco PASSEIO):
//   1. computador, andando entre dois trabalhos: está em cena, inteiro na tela, com pelo menos 180 px de altura
//   2. computador, com um trabalho em leitura: parado ao pé do quadro, virado para ele (olhando o trabalho), dentro da
//      tela e FORA da legenda (a legenda é HTML e passaria por cima dele); o companheiro não aparece
// 02/12 (pedido do Victor: "o personagem está se perdendo no fluxo de troca de informações; ele não deve sair da tela
// do começo ao fim") — acabou o revezamento entre as duas figuras a cada troca de assunto:
//   3. computador, com um título em leitura: ele CONTINUA no corredor, inteiro na tela, na faixa livre da direita,
//      e a fala daquela parte aparece num balão ao lado dele; o companheiro não aparece
//   4. celular: depois da abertura o companheiro fica FIXO no canto de baixo, à direita — entre dois trabalhos, com a
//      legenda de um trabalho aberta e com um título em leitura: sempre visível, no mesmo canto, do mesmo tamanho,
//      nunca escondido na borda; o boneco do corredor não volta
//   5. em nenhum momento os dois aparecem juntos; sem erro de JavaScript
// Uso (na pasta site/, depois de `npm run build`, com o dist servido em :4175): node testes/aceite-passeio.mjs
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const BASE = process.env.BASE || 'http://localhost:4175'
const ESPERA = Number(process.env.ESPERA || 3200) // ms para a cena assentar depois de rolar (sem placa de vídeo, use 6000)
const R = []; let falhas = 0
const ok = (c, m) => { R.push((c ? 'OK  ' : 'FALHA ') + m); if (!c) falhas++ }
const b = await chromium.launch(PW ? { args: ['--ignore-gpu-blocklist'] } : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11'] })

// o que o teste lê da cena: o estado do passeio, o retângulo do boneco na tela (pés e topo da cabeça projetados) e o companheiro
const LER = () => {
  const s = window.__expoSonda(), ps = window.__passeio(), V = s.T.Vector3, g = s.guia.raiz
  const tela = (v) => { const q = v.clone().project(s.cam); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight, frente: q.z < 1 } }
  const pe = tela(new V().copy(g.position)), cab = tela(new V().copy(g.position).setY(ps.altura * g.scale.x))
  const meia = Math.abs(cab.y - pe.y) * 0.3
  const foco = document.querySelector('.obra.em-foco'), leg = foco?.querySelector('.obra-legenda')?.getBoundingClientRect()
  return {
    ...ps, pe, cab, meia, altPx: Math.abs(pe.y - cab.y),
    foco: foco?.id || null, leg: leg ? { l: leg.left, r: leg.right, t: leg.top, b: leg.bottom } : null,
    comp: !!window.__companheiro?.visivel(), balao: !!window.__companheiro?.balao(), cls: document.documentElement.className,
    compLugar: window.__companheiro?.lugar() || null, compCaixa: (() => { const r = document.querySelector('.companheiro.on')?.getBoundingClientRect(); return r ? { l: Math.round(r.left), r: Math.round(r.right), h: Math.round(r.height), b: Math.round(r.bottom) } : null })(),
  }
}
const rolar = async (p, expr) => {
  const y = await p.evaluate(expr)
  await p.evaluate((v) => window.scrollTo(0, v - innerHeight * 0.6), y); await p.waitForTimeout(ESPERA * 0.5)
  await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(ESPERA * 1.6)
}
const leitura = (id) => `(() => { const e = document.getElementById('${id}'); const r = e.getBoundingClientRect(); return scrollY + r.top + r.height * (e.dataset.rolagem ? 0.28 : 0.5) - innerHeight / 2 })()`
const fimDe = (id, f = 0.93) => `(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return scrollY + r.top + r.height * ${f} - innerHeight / 2 })()`
const titulo = (sel) => `(() => scrollY + document.querySelector('${sel}').getBoundingClientRect().top - innerHeight * 0.25)()`
const abrir = async (cfg) => {
  const c = await b.newContext(cfg), p = await c.newPage(), erros = []
  p.on('pageerror', (e) => erros.push(e.message))
  await p.goto(BASE + '/#trabalhos', { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.documentElement.classList.contains('expo-pronta') && window.__passeio, null, { timeout: 90000 })
  return { c, p, erros }
}
let juntos = 0
const ver = async (p) => { const d = await p.evaluate(LER); if (d.emCena > 0.5 && d.comp) juntos++; return d }

/* ---------- computador ---------- */
{
  const { c, p, erros } = await abrir({ viewport: { width: 1440, height: 900 } })
  // 1. andando entre dois trabalhos
  await rolar(p, fimDe('obra-matuura'))
  let d = await ver(p)
  ok(d.emCena > 0.9 && !d.comp, `computador, entre dois trabalhos: o boneco está no corredor e o companheiro não (em cena ${d.emCena.toFixed(2)})`)
  ok(d.altPx >= 180 && d.cab.y > 60 && d.pe.y <= 900 + 4 && d.pe.x > 40 && d.pe.x < 1400, `computador, andando: inteiro na tela, com ${Math.round(d.altPx)} px de altura (x ${Math.round(d.pe.x)}, da cabeça ${Math.round(d.cab.y)} aos pés ${Math.round(d.pe.y)})`)
  ok(d.escala > 1.1, `no passeio ele é maior que na abertura (escala ${d.escala.toFixed(2)})`)
  // 2. diante de cada trabalho (legenda à esquerda, à direita, quadro em pé)
  for (const id of ['obra-matuura', 'obra-voke', 'obra-techtrainer', 'obra-sorria']) {
    await rolar(p, leitura(id))
    // espera o ESTADO (ele chegar e olhar), não um tempo fixo: numa máquina lenta a cena anda devagar
    await p.waitForFunction((alvo) => window.__passeio().vendo === alvo, id, { timeout: 90000 }).catch(() => {})
    d = await ver(p)
    const naLegenda = d.leg && d.pe.x + d.meia > d.leg.l && d.pe.x - d.meia < d.leg.r && d.pe.y > d.leg.t && d.cab.y < d.leg.b
    ok(d.foco === id && d.vendo === id && d.emCena > 0.9, `${id}: ele parou para ver este trabalho (vendo: ${d.vendo})`)
    ok(!naLegenda && d.pe.x - d.meia > 0 && d.pe.x + d.meia < 1440, `${id}: dentro da tela e fora da legenda (x ${Math.round(d.pe.x)} ± ${Math.round(d.meia)}; legenda ${d.leg ? Math.round(d.leg.l) + '–' + Math.round(d.leg.r) : 'sem'})`)
    ok(d.altPx >= 180 && d.cab.y > 60, `${id}: com ${Math.round(d.altPx)} px de altura, cabeça abaixo do cabeçalho`)
    ok(!d.comp, `${id}: o companheiro não aparece junto`)
  }
  // 3. título em leitura: ele fica, na faixa da direita, e fala daquela parte
  for (const sel of ['#atendimento .ala-cabeca', '#perguntas > .wrap']) {
    await rolar(p, titulo(sel))
    await p.waitForFunction(() => document.documentElement.classList.contains('lendo'), null, { timeout: 90000 }).catch(() => {})
    await p.waitForTimeout(ESPERA)
    d = await ver(p)
    ok(d.emCena > 0.9 && !d.comp, `computador, título em leitura (${sel}): ele continua no corredor e o companheiro não entra (em cena ${d.emCena.toFixed(2)})`)
    ok(d.altPx >= 180 && d.cab.y > 60 && d.pe.y <= 900 + 4 && d.pe.x - d.meia > 1440 * 0.5 && d.pe.x + d.meia < 1440, `computador, título em leitura (${sel}): inteiro na tela, na metade livre da direita, com ${Math.round(d.altPx)} px (x ${Math.round(d.pe.x)}, da cabeça ${Math.round(d.cab.y)} aos pés ${Math.round(d.pe.y)})`)
  }
  await rolar(p, titulo('#atendimento .ala-cabeca'))
  await p.waitForFunction(() => window.__companheiro?.balao(), null, { timeout: 90000 }).catch(() => {})
  d = await ver(p)
  ok(d.balao && d.emCena > 0.9, 'computador, título em leitura: a fala daquela parte aparece num balão ao lado dele')
  ok(erros.length === 0, `computador sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

/* ---------- celular ---------- */
{
  const { c, p, erros } = await abrir({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  // 4. o companheiro fixo no canto, do começo ao fim
  const paradas = [['entre dois trabalhos', fimDe('obra-matuura', 0.985)], ['legenda aberta', leitura('obra-trdd')], ['título em leitura', titulo('#atendimento .ala-cabeca')], ['perguntas', titulo('#perguntas > .wrap')], ['contato', titulo('#contato > .wrap')]]
  const caixas = []
  for (const [nome, onde] of paradas) {
    await rolar(p, onde); await p.waitForTimeout(ESPERA * 0.6)
    const d = await ver(p)
    ok(d.emCena < 0.1 && d.comp && d.compLugar === 'baixo-dir', `celular, ${nome}: o companheiro está em cena, no canto de baixo à direita (lugar ${d.compLugar}; corredor ${d.emCena.toFixed(2)})`)
    if (d.compCaixa) caixas.push(d.compCaixa)
  }
  // a caixa de desenho tem folga dos lados (o braço que acena); a FIGURA ocupa 44% da altura da caixa, no centro dela
  const fig = (k) => ({ x0: (k.l + k.r) / 2 - k.h * 0.22, x1: (k.l + k.r) / 2 + k.h * 0.22 })
  ok(caixas.length === paradas.length && caixas.every((k) => k.h === caixas[0].h && Math.abs(k.l - caixas[0].l) <= 1 && fig(k).x1 <= 390 && fig(k).x0 >= 390 - 110 && k.b <= 844), `celular: sempre do mesmo tamanho e no mesmo canto, inteiro na tela (figura de ${Math.round(fig(caixas[0] || { l: 0, r: 0, h: 0 }).x0)} a ${Math.round(fig(caixas[0] || { l: 0, r: 0, h: 0 }).x1)} px, ${caixas[0]?.h} px de altura, nas ${caixas.length} paradas)`)
  ok(erros.length === 0, `celular sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}
ok(juntos === 0, `em nenhum ponto medido os dois aparecem juntos (${juntos})`)

await b.close()
console.log(R.join('\n'))
console.log(`\nRESUMO: ${R.length - falhas} ok · ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
