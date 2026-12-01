// Aceite do PASSEIO DO BONECO (01/12/2026) — pedido do Victor: "que fique nítido o passeio dele no museu, e visualizando
// os trabalhos feitos". O boneco fica no corredor o passeio inteiro (Exposicao.jsx, bloco PASSEIO):
//   1. computador, andando entre dois trabalhos: está em cena, inteiro na tela, com pelo menos 180 px de altura
//   2. computador, com um trabalho em leitura: parado ao pé do quadro, virado para ele (olhando o trabalho), dentro da
//      tela e FORA da legenda (a legenda é HTML e passaria por cima dele); o companheiro não aparece
//   3. com um título em leitura: ele sai do corredor e o companheiro assume, com a fala daquela parte
//   4. celular, entre dois trabalhos: a câmera vira para o quadro na parede e ele está lá, na tela, olhando para cima
//   5. celular, com a legenda de um trabalho aberta: sai do corredor (a legenda cobre o chão) e o companheiro aparece
//   6. em nenhum momento os dois aparecem juntos; sem erro de JavaScript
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
  // 3. título em leitura
  await rolar(p, titulo('#problemas .ala-cabeca'))
  d = await ver(p)
  ok(d.emCena < 0.1 && d.comp, `computador, título em leitura: ele sai do corredor e o companheiro assume (em cena ${d.emCena.toFixed(2)})`)
  ok(d.balao, 'computador, título em leitura: o companheiro fala daquela parte (balão)')
  ok(erros.length === 0, `computador sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

/* ---------- celular ---------- */
{
  const { c, p, erros } = await abrir({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  // 4. entre dois trabalhos: a câmera olha para o próximo quadro, na parede, e ele está lá
  await rolar(p, fimDe('obra-matuura', 0.96))
  let d = await ver(p)
  ok(d.emCena > 0.9 && !d.comp, `celular, entre dois trabalhos: o boneco está no corredor (em cena ${d.emCena.toFixed(2)})`)
  ok(d.pe.x - d.meia > 0 && d.pe.x + d.meia < 390 && d.cab.y > 60 && d.pe.y < 844, `celular, entre dois trabalhos: inteiro na tela estreita (x ${Math.round(d.pe.x)}, da cabeça ${Math.round(d.cab.y)} aos pés ${Math.round(d.pe.y)})`)
  ok(d.parede > 0.6 && d.altPx >= 90, `celular: foi até o quadro na parede e olha para ele (${Math.round(d.altPx)} px de altura)`)
  // 5. legenda aberta
  await rolar(p, leitura('obra-trdd')); await p.waitForTimeout(ESPERA * 0.6)
  d = await ver(p)
  ok(d.foco === 'obra-trdd' && d.emCena < 0.1 && d.comp, `celular, legenda aberta: ele sai do corredor e o companheiro aparece (em cena ${d.emCena.toFixed(2)})`)
  ok(erros.length === 0, `celular sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}
ok(juntos === 0, `em nenhum ponto medido os dois aparecem juntos (${juntos})`)

await b.close()
console.log(R.join('\n'))
console.log(`\nRESUMO: ${R.length - falhas} ok · ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
