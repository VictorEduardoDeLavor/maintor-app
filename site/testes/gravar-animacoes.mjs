// GRAVA O SITE DE CADA PROJETO DESCENDO, COM AS ANIMAÇÕES DE ROLAGEM (01/12/2026).
//
// Pedido do Victor: "a rolagem das telas de exemplo deve conter as animações na rolagem também, para poder demonstrar
// nossas técnicas". A faixa que rola no quadro (capturar-rolagem.mjs) é uma foto alta do site: as entradas, as seções
// presas e os contadores não aparecem — a Matuura era capturada com ?captura=1, que DESLIGA as animações. Aqui o site é
// gravado em vídeo enquanto desce; no quadro, o vídeo anda junto com a rolagem de quem visita (Exposicao.jsx, `anim`).
//
// Como grava sem depender de placa de vídeo: o site roda em CÂMERA LENTA (LENTO = 0,1: relógio do JavaScript,
// requestAnimationFrame, temporizadores, animações e transições de CSS e vídeos da página, todos a 10% da velocidade) e a
// página desce devagar na mesma proporção. Cada quadro do vídeo é uma captura de tela; como o tempo da página está dez
// vezes mais lento, há meio segundo real para cada quadro e nenhuma animação é perdida. O vídeo final toca em
// velocidade normal: 20 quadros por segundo, a página descendo a 240 px por segundo.
//
// 03/12 (pedido do Victor: "a Hero da Matuura está passando muito rápido"; "na TRDD aparece tudo preto primeiro"): a
// 420 px/s a página descia mais depressa do que as animações de entrada dos sites — na TRDD as seções escuras entravam
// no quadro antes do conteúdo aparecer (2 a 3 s de tela quase preta) e a primeira dobra passava em 1 s. Agora:
//   · a primeira dobra (a Hero) fica PARADA por SEGURA_TOPO segundos no começo do vídeo;
//   · a descida começa devagar (RAMPA) e segue a 240 px/s — cada seção chega com tempo de animar;
//   · no fim, a última tela fica parada por SEGURA_FIM segundos.
//
// Regras da casa aplicadas antes e durante a gravação (as mesmas do capturar-rolagem.mjs): aviso de cookies recusado e
// escondido; o nome da plataforma dos apps e de endereços provisórios escondido do texto visível; preço dos produtos
// da Maintor desfocado (semPreco).
//
// Saída, em public/midia/rolagem/: <id>-anim-v960.mp4 (computador) e <id>-anim-v640.mp4 (celular), em H.264 — o formato
// que Safari, Chrome, Edge e Firefox tocam. Onde ele não tocar, o quadro mostra a faixa em imagem, como antes. Um
// quadro-chave a cada meio segundo: o vídeo é posicionado pela rolagem, para a frente e para trás.
//
// Uso (na pasta site/): node testes/gravar-animacoes.mjs            (todos)
//                       node testes/gravar-animacoes.mjs --so=matuura,trdd
// Precisa do ffmpeg no caminho (FFMPEG=/caminho/ffmpeg para apontar outro).
// Em outra máquina: PRERENDER_PLAYWRIGHT=file:///caminho/do/playwright/index.mjs (o mesmo nome do prerender.mjs).
import { mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
import path from 'node:path'

const PW = process.env.PRERENDER_PLAYWRIGHT
const { chromium } = await import(PW || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs')
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SAIDA = path.resolve(AQUI, '..', 'public', 'midia', 'rolagem')
const FFMPEG = process.env.FFMPEG || 'ffmpeg'
const arg = (n, padrao = null) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : padrao }

/* id = o id da obra em src/obras.js · ate = até onde a página desce (px de rolagem) · semPreco = desfoca preço */
const SITES = [
  { id: 'matuura', url: 'https://matuura-prototipo.vercel.app/', ate: 3600 },
  { id: 'trdd', url: 'https://trdd-records-previa.vercel.app/', ate: 3600 },
  { id: 'besten', url: 'https://besten-site.vercel.app/', ate: 3600 },
  { id: 'voke', url: 'https://www.vokewear.com.br/', ate: 4200 },
  { id: 'bendita', url: 'https://benditaacessorios.com/', ate: 4200 },
  { id: 'techtrainer', url: 'https://studiotechtrainer.com.br/', ate: 5400 },
  { id: 'cmms', url: 'https://maintor.com.br/', ate: 3600, semPreco: true },
].filter((s) => !arg('so') || arg('so').split(',').includes(s.id))

const VW = 1280, VH = 800, FPS = 20, VELOCIDADE = 240, LENTO = 0.1
const SEGURA_TOPO = 1.6, RAMPA = 0.8, SEGURA_FIM = 0.8 // segundos de vídeo
const ASSENTAR = 2600 // ms em velocidade normal antes de gravar: a entrada da primeira tela termina (o vídeo começa igual à foto do quadro)

/* a câmera lenta: entra antes de qualquer script da página; window.__lento(v) muda a velocidade sem salto no relógio */
const RELOGIO = `(() => {
  let S = 1
  const pn = performance.now.bind(performance), dn = Date.now.bind(Date)
  let baseV = pn(), baseR = baseV, baseDV = dn(), baseDR = baseDV
  const agora = () => baseV + (pn() - baseR) * S
  window.__lento = (v) => { const a = agora(), d = baseDV + (dn() - baseDR) * S; baseV = a; baseR = pn(); baseDV = d; baseDR = dn(); S = v; for (const el of document.querySelectorAll('video')) { try { el.playbackRate = Math.max(0.0625, v) } catch (e) {} } }
  performance.now = agora
  Date.now = () => Math.round(baseDV + (dn() - baseDR) * S)
  const raf = window.requestAnimationFrame.bind(window)
  // o quadro recebe a hora do relógio lento, lida na hora — não a que o navegador entrega: com as animações de CSS em
  // câmera lenta (Animation.setPlaybackRate) o próprio navegador já atrasa essa hora, e convertê-la atrasava duas vezes
  // (os contadores da Matuura saíam abaixo de zero)
  window.requestAnimationFrame = (cb) => raf(() => cb(agora()))
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window)
  window.setTimeout = (fn, d, ...a) => st(fn, (d || 0) / S, ...a)
  window.setInterval = (fn, d, ...a) => si(fn, (d || 0) / S, ...a)
  /* Outras fontes de hora que um site pode usar como "início" de uma animação: a do IntersectionObserver e a dos
     eventos, que vêm no relógio real. (A da linha do tempo do documento o navegador já entrega em câmera lenta.) */
  const conv = (t) => (typeof t === 'number' ? baseV + (t - baseR) * S : t)
  const trocar = (proto, nome) => { try { const d = Object.getOwnPropertyDescriptor(proto, nome); if (d && d.get) Object.defineProperty(proto, nome, { ...d, get() { return conv(d.get.call(this)) } }) } catch (e) {} }
  if (window.IntersectionObserverEntry) trocar(IntersectionObserverEntry.prototype, 'time')
  trocar(Event.prototype, 'timeStamp')
})();`

const LIMPAR = (semPreco) => {
  for (const el of document.querySelectorAll('[class*=cookie],[id*=cookie],[class*=Cookie],[class*=consent],[id*=consent]')) el.style.setProperty('display', 'none', 'important')
  for (const el of document.querySelectorAll('body *')) {
    const folha = !el.children.length
    const t = ((folha ? el.textContent || '' : '') + (el.tagName === 'A' ? el.getAttribute('href') || '' : '')).toLowerCase()
    if ((t.includes('base44') || t.includes('higgsfield')) && (folha || el.getBoundingClientRect().height < 80)) el.style.setProperty('visibility', 'hidden', 'important')
  }
  if (semPreco) for (const el of document.querySelectorAll('body *')) { if (el.children.length > 2) continue; const t = el.textContent || ''; if (/R\$\s*\d|\d+,\d{2}\s*\/\s*m[eê]s|\/m[eê]s\b/i.test(t) && t.length < 160) el.style.filter = 'blur(9px)' }
}

const ff = (args) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' }); if (r.status !== 0) throw new Error('ffmpeg: ' + (r.stderr || r.error?.message || '').split('\n').slice(-3).join(' ')) }

const b = await chromium.launch(PW ? {} : { executablePath: 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe' })
for (const s of SITES) {
  const pasta = path.join(os.tmpdir(), `gravar-${s.id}`); rmSync(pasta, { recursive: true, force: true }); mkdirSync(pasta, { recursive: true })
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, locale: 'pt-BR' })
  await ctx.addInitScript(RELOGIO)
  const p = await ctx.newPage()
  try { await p.goto(s.url, { waitUntil: 'networkidle', timeout: 60000 }) } catch (e) { console.log('aviso', s.id, e.message.split('\n')[0]) }
  for (const rx of [/s[óo] essenciais/i, /^recusar$/i, /rejeitar/i]) { const bt = p.getByRole('button', { name: rx }).first(); if (await bt.isVisible().catch(() => false)) { await bt.click().catch(() => {}); await p.waitForTimeout(400); break } }
  // as fotos sob demanda carregam sem a página rolar (rolar agora gastaria as animações de entrada antes da gravação)
  await p.evaluate(async () => {
    for (const i of document.querySelectorAll('img[loading=lazy]')) i.loading = 'eager'
    await Promise.race([Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r }))), new Promise((r) => setTimeout(r, 8000))])
    window.scrollTo(0, 0)
  })
  await p.evaluate(LIMPAR, !!s.semPreco)
  await p.waitForTimeout(ASSENTAR)
  const altura = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  const ate = Math.min(s.ate, altura)
  // posição da página no instante t do vídeo: parada no topo, arranque suave (aceleração constante), velocidade de cruzeiro
  const yEm = (t) => { const u = t - SEGURA_TOPO; if (u <= 0) return 0; return Math.min(ate, u < RAMPA ? VELOCIDADE * u * u / (2 * RAMPA) : VELOCIDADE * (u - RAMPA / 2)) }
  const descida = SEGURA_TOPO + RAMPA / 2 + ate / VELOCIDADE
  const quadros = Math.ceil((descida + SEGURA_FIM) * FPS) + 1
  // câmera lenta: o relógio da página e as animações de CSS
  const cdp = await ctx.newCDPSession(p)
  await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: LENTO })
  await p.evaluate((v) => window.__lento(v), LENTO)
  const passoReal = 1000 / (FPS * LENTO) // ms reais entre dois quadros
  const t0 = Date.now()
  for (let i = 0; i < quadros; i++) {
    const y = Math.round(yEm(i / FPS))
    await p.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y)
    // o quadro é tirado no FIM do intervalo dele: a página teve o tempo todo para animar até ali
    const falta = t0 + (i + 1) * passoReal - Date.now() - 90
    if (falta > 0) await p.waitForTimeout(falta)
    if (i % 20 === 10) await p.evaluate(LIMPAR, !!s.semPreco)
    writeFileSync(path.join(pasta, `q${String(i).padStart(4, '0')}.jpg`), await p.screenshot({ type: 'jpeg', quality: 92 }))
  }
  const atraso = (Date.now() - t0) / (quadros * passoReal)
  await ctx.close()
  const entrada = ['-framerate', String(FPS), '-i', path.join(pasta, 'q%04d.jpg')]
  for (const [suf, w, h, crf] of [['v960', 960, 600, 27], ['v640', 640, 400, 29]]) {
    /* 02/12: a cor vai DECLARADA no arquivo (matriz, primárias, curva e faixa: BT.709, faixa de TV). Sem isso cada
       navegador adivinha — e um palpite errado deixa o vídeo do quadro com o preto acinzentado ou o vermelho puxado
       para o laranja, diferente da foto do mesmo site. */
    ff([...entrada, '-vf', `scale=${w}:${h}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-an', '-g', String(FPS / 2), '-keyint_min', String(FPS / 2), '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', path.join(SAIDA, `${s.id}-anim-${suf}.mp4`)])
  }
  const kb = (n) => Math.round(statSync(path.join(SAIDA, n)).size / 1024)
  console.log(`${s.id}: ${quadros} quadros (${(quadros / FPS).toFixed(1)} s, até ${ate} px de ${altura}) · ${kb(`${s.id}-anim-v960.mp4`)} KB (computador) e ${kb(`${s.id}-anim-v640.mp4`)} KB (celular) · relógio ${atraso > 1.08 ? 'ATRASOU ' + Math.round((atraso - 1) * 100) + '%' : 'em dia'} · quadros em ${pasta}`)
}
await b.close()
