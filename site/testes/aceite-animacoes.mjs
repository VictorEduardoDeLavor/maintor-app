// Aceite das ANIMAÇÕES DE ROLAGEM nos quadros (01/12/2026) — pedido do Victor: "a rolagem das telas de exemplo deve conter
// as animações na rolagem também, para poder demonstrar nossas técnicas". O quadro toca a gravação do site descendo
// (testes/gravar-animacoes.mjs) e a gravação anda junto com a rolagem de quem visita (Exposicao.jsx, bloco VÍDEO).
//   1. toda obra com `anim` em src/obras.js tem os dois vídeos servidos (computador e celular), em mp4, com duração
//   2. com a obra em leitura o quadro mostra o vídeo, e o tempo do vídeo ACOMPANHA a rolagem: avança quando a pessoa
//      desce e VOLTA quando ela sobe; parou de rolar, o vídeo para
//   3. (02/12 — pedido do Victor: "ser mais lento no scroll e ter uma animação: o personagem virando o quadro e
//      mostrando o que foi construído por trás do site") no grupo "Site com gestão" a frente do quadro toca o vídeo do
//      site; passado o trecho do site o quadro VIRA (meia-volta, com o boneco empurrando) e o verso mostra as telas de
//      gestão, que PARAM uma a uma — a primeira é o título "Por trás do site"; rolando de volta, o quadro desvira
//   4. no celular o vídeo servido é o de 640 px
//   5. com economia de dados ligada (saveData) nenhum vídeo é baixado e o quadro rola a faixa em imagem, como antes
//   6. no máximo dois vídeos carregados ao mesmo tempo; sem erro de JavaScript
// Uso (na pasta site/, depois de `npm run build`, com o dist servido em :4175): node testes/aceite-animacoes.mjs
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
import { ALAS } from '../src/obras.js'

const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const BASE = process.env.BASE || 'http://localhost:4175'
const LIMITE = Number(process.env.LIMITE || 60000) // ms que cada estado pode levar para chegar (sem placa de vídeo a cena anda devagar)
const R = []; let falhas = 0
const ok = (c, m) => { R.push((c ? 'OK  ' : 'FALHA ') + m); if (!c) falhas++ }
const args = ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
const b = await chromium.launch(PW ? { args } : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: [...args, '--use-angle=d3d11'] })
const comAnim = ALAS.flatMap((a) => a.obras).filter((o) => o.anim)

const estado = (p, id) => p.evaluate((i) => {
  const s = window.__expoSonda(), o = s.obras.find((x) => x.el.id === 'obra-' + i), a = o.anim, mapa = o.tela?.material.map
  return { giro: o.giro ?? 0, noVerso: !!o.noVerso, vFrac: o.vFrac ?? 0, temVerso: !!o.verso, classe: o.el.classList.contains('no-verso'), altVh: +(o.alt / innerHeight).toFixed(2), virando: !!s.guia && window.__passeio?.().virando, estado: a?.estado, ativo: !!a?.ativo, naFaixa: !!a?.naFaixa, t: a?.video?.currentTime ?? -1, dur: a?.video?.duration || 0, pausado: a?.video ? a.video.paused : null, src: a?.video?.currentSrc?.split('/').pop() || '', noQuadro: mapa ? (mapa === a?.tex ? 'video' : mapa === o.rol?.tex ? 'faixa' : 'foto') : 'nada', frac: o.rol?.frac ?? 0, carregados: window.__expoSonda().obras.filter((x) => x.anim?.video).length }
}, id)
// rola até uma fração do trecho da obra e espera o tempo do vídeo (ou a posição da faixa) parar de mudar
const ir = async (p, id, fracao) => {
  const y = await p.evaluate(([i, f]) => { const r = document.getElementById('obra-' + i).getBoundingClientRect(); return scrollY + r.top + r.height * f - innerHeight / 2 }, [id, fracao])
  await p.evaluate((v) => window.scrollTo(0, v), y)
  let ant = null, igual = 0
  for (const fim = Date.now() + LIMITE; Date.now() < fim;) { await p.waitForTimeout(1500); const e = await estado(p, id); const chave = `${e.estado}|${e.noQuadro}|${e.t.toFixed(1)}|${e.frac.toFixed(2)}|${e.giro.toFixed(2)}|${e.vFrac.toFixed(2)}`; if (chave === ant && e.estado !== 'carregando') { if (++igual >= 2) return e } else { igual = 0; ant = chave } }
  return estado(p, id)
}
const abrir = async (cfg, antes) => {
  const c = await b.newContext(cfg); if (antes) await c.addInitScript(antes)
  const p = await c.newPage(), erros = [], videos = []
  p.on('pageerror', (e) => erros.push(e.message)); p.on('request', (r) => { if (/-anim-v\d+\.mp4/.test(r.url())) videos.push(r.url().split('/').pop()) })
  await p.goto(BASE + '/#trabalhos', { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.documentElement.classList.contains('expo-pronta') && window.__expoSonda, null, { timeout: 90000 })
  return { c, p, erros, videos }
}

/* ---------- 1. os vídeos existem ---------- */
{
  const c = await b.newContext(), p = await c.newPage()
  await p.goto(BASE + '/404.html')
  ok(comAnim.length >= 7, `${comAnim.length} obras com gravação (${comAnim.map((o) => o.id).join(', ')})`)
  for (const o of comAnim) {
    const d = await p.evaluate(async (base) => { const um = (u) => new Promise((r) => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => r([v.videoWidth, v.videoHeight, +v.duration.toFixed(1)]); v.onerror = () => r(null); v.src = u }); return { v960: await um(base + '-v960.mp4'), v640: await um(base + '-v640.mp4') } }, o.anim.base)
    ok(d.v960?.[0] === 960 && d.v960[1] === 600 && d.v640?.[0] === 640 && d.v640[1] === 400 && d.v960[2] >= 5, `${o.id}: os dois vídeos existem e tocam (${JSON.stringify(d.v960)}, ${JSON.stringify(d.v640)})`)
  }
  await c.close()
}

/* ---------- 2 e 3. computador: o vídeo acompanha a rolagem; no "Site com gestão", depois vem a faixa ---------- */
{
  const { c, p, erros, videos } = await abrir({ viewport: { width: 1440, height: 900 } })
  // VOKE: o vídeo é a leitura inteira
  const a = await ir(p, 'voke', 0.3), m = await ir(p, 'voke', 0.5), f = await ir(p, 'voke', 0.66), volta = await ir(p, 'voke', 0.4)
  ok(a.noQuadro === 'video' && a.ativo && /voke-anim-v960\.mp4/.test(a.src), `voke: com a obra em leitura o quadro mostra o vídeo (${a.src}, ${a.noQuadro})`)
  ok(m.t > a.t + 1 && f.t > m.t + 1, `voke: descendo, o tempo do vídeo avança (${a.t.toFixed(1)} → ${m.t.toFixed(1)} → ${f.t.toFixed(1)} s de ${f.dur.toFixed(1)})`)
  ok(volta.t < f.t - 1 && volta.t < m.t, `voke: subindo, o vídeo volta (${f.t.toFixed(1)} → ${volta.t.toFixed(1)} s)`)
  const t1 = volta.t; await p.waitForTimeout(2500); const parado = await estado(p, 'voke')
  ok(parado.pausado && Math.abs(parado.t - t1) < 0.1, `voke: parou de rolar, o vídeo para (${t1.toFixed(2)} → ${parado.t.toFixed(2)} s, pausado: ${parado.pausado})`)
  // Matuura: o site na frente, a virada, e as telas de gestão no verso, uma por vez
  // (as posições abaixo são da LEITURA do quadro, de 0 a 1 — a obra que vira é mais alta na página)
  const irK = async (id, k) => {
    const y = await p.evaluate(([i, k]) => { const o = window.__expoSonda().obras.find((x) => x.el.id === 'obra-' + i), j = o.jan; return o.topo + (j.k0 + (j.k1 - j.k0) * k) * o.alt - innerHeight / 2 }, [id, k])
    await p.evaluate((v) => window.scrollTo(0, v), y)
    let ant = null, igual = 0, e
    for (const fim = Date.now() + LIMITE; Date.now() < fim;) { await p.waitForTimeout(1500); e = await estado(p, id); const chave = `${e.noQuadro}|${e.t.toFixed(1)}|${e.giro.toFixed(2)}|${e.vFrac.toFixed(3)}`; if (chave === ant && e.estado !== 'carregando') { if (++igual >= 2) return e } else { igual = 0; ant = chave } }
    return e
  }
  const par = ALAS.flatMap((a) => a.obras).find((o) => o.id === 'matuura').anim.paradas[0]
  // as mesmas contas do ECO (Exposicao.jsx): site 1,8 + virada 0,4 + 0,45 por parada (alturas de tela); em cada parada a
  // tela SEGURA a primeira metade do trecho e desliza na segunda. kDe(x) = a posição da leitura em que o verso está na
  // parada x; kVira = logo depois do ponto em que o quadro vira
  const ECO = { site: 1.8, vira: 0.4, parada: 0.45, segura: 0.5 }
  const Rk = ECO.site + ECO.vira + ECO.parada * (par.length - ECO.segura), Gk = (ECO.site + ECO.vira) / Rk, Vk = ECO.site / Rk
  const kDe = (x) => Gk + (x / (par.length - ECO.segura)) * (1 - Gk), kVira = Gk + 0.01
  const g1 = await irK('matuura', Vk * 0.15), g1b = await irK('matuura', Vk * 0.6)
  ok(g1.noQuadro === 'video' && g1.giro === 0 && g1b.t > g1.t + 1, `matuura: a leitura começa pela frente, com o vídeo do site acompanhando a rolagem (${g1.t.toFixed(1)} → ${g1b.t.toFixed(1)} s)`)
  ok(g1.altVh > 4.5, `matuura: a obra que vira tem rolagem para o site, a virada e cada tela de gestão (${g1.altVh} alturas de tela)`)
  // a virada: passa do limite e acompanha o giro
  await p.evaluate((k) => { const o = window.__expoSonda().obras.find((x) => x.el.id === 'obra-matuura'), j = o.jan; window.scrollTo(0, o.topo + (j.k0 + (j.k1 - j.k0) * k) * o.alt - innerHeight / 2) }, kVira)
  let meio = null, empurrou = false
  for (const fim = Date.now() + LIMITE * 2; Date.now() < fim;) { await p.waitForTimeout(700); const e = await estado(p, 'matuura'); if (e.giro > 0.1 && e.giro < 0.9) { meio = meio || e; if (e.virando) empurrou = true } if (e.giro >= 1) break }
  const g2 = await irK('matuura', kVira)
  ok(!!meio, `matuura: o quadro passa por posições intermediárias — é um giro, não uma troca seca (${meio ? meio.giro.toFixed(2) : 'não visto'})`)
  ok(empurrou, 'matuura: enquanto o quadro gira, o boneco faz o gesto de virar')
  ok(g2.giro === 1 && g2.noVerso && g2.temVerso && g2.classe, 'matuura: o quadro termina de costas, com o verso à mostra, e a legenda acende o bloco "Por trás do site"')
  ok(Math.abs(g2.vFrac - par[0]) < 0.01, `matuura: o verso abre no título "Por trás do site" (posição ${g2.vFrac.toFixed(3)}, esperado ${par[0]})`)
  // as paradas: no meio de um trecho a tela está PARADA numa das posições; no fim, na última
  const g3 = await irK('matuura', kDe(2.12)), g3b = await irK('matuura', kDe(2.4)), g3c = await irK('matuura', kDe(2.78)), g4f = await irK('matuura', 1)
  ok(Math.abs(g3.vFrac - par[2]) < 0.012 && Math.abs(g3b.vFrac - par[2]) < 0.012, `matuura: a tela de gestão PARA no quadro enquanto a rolagem segue (${g3.vFrac.toFixed(3)} e ${g3b.vFrac.toFixed(3)}; parada ${par[2]})`)
  ok(g3c.vFrac > par[2] + 0.03 && g3c.vFrac < par[3] - 0.03, `matuura: e depois desliza para a tela seguinte (${g3c.vFrac.toFixed(3)}, entre ${par[2]} e ${par[3]})`)
  ok(Math.abs(g4f.vFrac - par[par.length - 1]) < 0.012, `matuura: no fim da leitura o verso está na última tela (${g4f.vFrac.toFixed(3)})`)
  // de volta
  const g4 = await irK('matuura', 0.15)
  ok(g4.giro === 0 && !g4.noVerso && g4.noQuadro === 'video' && !g4.classe, 'matuura: rolando de volta, o quadro desvira e a frente retoma o vídeo do site')
  ok(g4.carregados <= 2 && new Set(videos).size <= 4, `no máximo dois vídeos carregados por vez (${g4.carregados} agora; pedidos: ${[...new Set(videos)].join(', ')})`)
  ok(videos.every((v) => /v960/.test(v)), 'computador: só o vídeo de 960 px é pedido')
  ok(erros.length === 0, `computador sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

/* ---------- 4. celular ---------- */
{
  const { c, p, erros, videos } = await abrir({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const a = await ir(p, 'bendita', 0.3), m = await ir(p, 'bendita', 0.6)
  ok(a.noQuadro === 'video' && /bendita-anim-v640\.mp4/.test(a.src) && m.t > a.t + 1, `celular: o quadro toca o vídeo de 640 px e ele acompanha a rolagem (${a.src}; ${a.t.toFixed(1)} → ${m.t.toFixed(1)} s)`)
  ok(videos.every((v) => /v640/.test(v)), `celular: só o vídeo de 640 px é pedido (${[...new Set(videos)].join(', ')})`)
  ok(erros.length === 0, `celular sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

/* ---------- 5. economia de dados: sem vídeo, a faixa em imagem ---------- */
{
  const { c, p, erros, videos } = await abrir({ viewport: { width: 1440, height: 900 } }, () => { Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true }) })
  const a = await ir(p, 'voke', 0.3), m = await ir(p, 'voke', 0.6)
  ok(videos.length === 0 && a.estado === 'nada', `economia de dados: nenhum vídeo é baixado (${videos.length})`)
  ok(m.noQuadro === 'faixa' && m.frac > a.frac + 0.1, `economia de dados: o quadro rola a faixa em imagem (${a.frac.toFixed(2)} → ${m.frac.toFixed(2)})`)
  ok(erros.length === 0, `economia de dados sem erro de JavaScript (${erros.join(' | ')})`)
  await c.close()
}

await b.close()
console.log(R.join('\n'))
console.log(`\nRESUMO: ${R.length - falhas} ok · ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
