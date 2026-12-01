// Aceite das ANIMAÇÕES DE ROLAGEM nos quadros (01/12/2026) — pedido do Victor: "a rolagem das telas de exemplo deve conter
// as animações na rolagem também, para poder demonstrar nossas técnicas". O quadro toca a gravação do site descendo
// (testes/gravar-animacoes.mjs) e a gravação anda junto com a rolagem de quem visita (Exposicao.jsx, bloco VÍDEO).
//   1. toda obra com `anim` em src/obras.js tem os dois vídeos servidos (computador e celular), em mp4, com duração
//   2. com a obra em leitura o quadro mostra o vídeo, e o tempo do vídeo ACOMPANHA a rolagem: avança quando a pessoa
//      desce e VOLTA quando ela sobe; parou de rolar, o vídeo para
//   3. no grupo "Site com gestão" o vídeo ocupa a primeira parte da leitura e depois o quadro passa para a faixa com as
//      telas de gestão, já na posição em que elas começam (não volta para o começo do site)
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
  const o = window.__expoSonda().obras.find((x) => x.el.id === 'obra-' + i), a = o.anim, mapa = o.tela?.material.map
  return { estado: a?.estado, ativo: !!a?.ativo, naFaixa: !!a?.naFaixa, t: a?.video?.currentTime ?? -1, dur: a?.video?.duration || 0, pausado: a?.video ? a.video.paused : null, src: a?.video?.currentSrc?.split('/').pop() || '', noQuadro: mapa ? (mapa === a?.tex ? 'video' : mapa === o.rol?.tex ? 'faixa' : 'foto') : 'nada', frac: o.rol?.frac ?? 0, carregados: window.__expoSonda().obras.filter((x) => x.anim?.video).length }
}, id)
// rola até uma fração do trecho da obra e espera o tempo do vídeo (ou a posição da faixa) parar de mudar
const ir = async (p, id, fracao) => {
  const y = await p.evaluate(([i, f]) => { const r = document.getElementById('obra-' + i).getBoundingClientRect(); return scrollY + r.top + r.height * f - innerHeight / 2 }, [id, fracao])
  await p.evaluate((v) => window.scrollTo(0, v), y)
  let ant = null, igual = 0
  for (const fim = Date.now() + LIMITE; Date.now() < fim;) { await p.waitForTimeout(1500); const e = await estado(p, id); const chave = `${e.estado}|${e.noQuadro}|${e.t.toFixed(1)}|${e.frac.toFixed(2)}`; if (chave === ant && e.estado !== 'carregando') { if (++igual >= 2) return e } else { igual = 0; ant = chave } }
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
  // Matuura: vídeo, depois as telas de gestão
  const g1 = await ir(p, 'matuura', 0.33), g2 = await ir(p, 'matuura', 0.6), g3 = await ir(p, 'matuura', 0.7)
  const salto = ALAS[0].obras.find((o) => o.id === 'matuura').anim.salto[0]
  ok(g1.noQuadro === 'video' && g1.t > 0.3, `matuura: a leitura começa pelo vídeo do site (${g1.t.toFixed(1)} s)`)
  ok(g2.noQuadro === 'faixa' && g2.naFaixa && g2.frac >= salto - 0.01, `matuura: depois o quadro passa para as telas de gestão, do ponto em que elas começam (posição ${g2.frac.toFixed(2)}, começo ${salto})`)
  ok(g3.frac > g2.frac + 0.05, `matuura: as telas de gestão seguem com a rolagem (${g2.frac.toFixed(2)} → ${g3.frac.toFixed(2)})`)
  const g4 = await ir(p, 'matuura', 0.33)
  ok(g4.noQuadro === 'video', 'matuura: subindo de volta, o quadro retorna ao vídeo do site')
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
