/* Pré-renderiza o HTML da home no build.
 *
 * Por quê: o conteúdo do site é montado por JavaScript. Crawler simples,
 * leitor de link e a primeira pintura viam só <div id="root"></div>.
 * Aqui o build sobe o preview, deixa o React montar, limpa o que é
 * puramente decorativo/estado de runtime e grava o HTML resultante dentro
 * do #root do dist/index.html.
 *
 * Não é hidratação: o React continua com createRoot e substitui o conteúdo
 * ao montar. O HTML estático serve a quem não executa JS e adianta o texto
 * na primeira pintura — sem risco de hydration mismatch (o app lê
 * matchMedia/innerWidth no primeiro render, o que quebraria hydrateRoot).
 *
 * Uso: npm run build (roda automaticamente depois do vite build).
 */
import { spawn, spawnSync } from 'node:child_process'
import net from 'node:net'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const INDEX = join(aqui, 'dist', 'index.html')
const PORTA = 4321
/* Os dois caminhos são os da máquina do Victor. Em outra máquina (ou num ambiente de nuvem), aponte pelas
   variáveis PRERENDER_PLAYWRIGHT (o index.mjs do Playwright, como URL file://) e PRERENDER_CHROME (o executável;
   vazio = o navegador que o próprio Playwright instalou). */
const PLAYWRIGHT = process.env.PRERENDER_PLAYWRIGHT || 'file:///C:/Users/victo/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright/index.mjs'
const CHROME = process.env.PRERENDER_PLAYWRIGHT ? (process.env.PRERENDER_CHROME || undefined) : 'C:/Users/victo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe'

if (!existsSync(INDEX)) {
  console.error('prerender: dist/index.html não existe — rode o build antes.')
  process.exit(1)
}

let chromium
try {
  ({ chromium } = await import(PLAYWRIGHT))
} catch {
  console.warn('prerender: Playwright indisponível — pulando (build segue válido).')
  process.exit(0)
}

/* Trava: se já existe um servidor na porta (um `vite preview` órfão de outro
   build, de outra pasta), o --strictPort faz o NOSSO preview falhar em
   silêncio e o Playwright lê o servidor antigo — o HTML gravado na home sai
   desatualizado sem nenhum erro. Aconteceu em 03/10/2026. Melhor parar. */
const ocupada = await new Promise((r) => {
  const s = net.connect(PORTA, 'localhost')
  s.once('connect', () => { s.destroy(); r(true) })
  s.once('error', () => r(false))
})
if (ocupada) {
  console.error(`prerender: a porta ${PORTA} já tem um servidor (provável vite preview órfão). Encerre-o e rode o build de novo.`)
  process.exit(1)
}

const preview = spawn('npx', ['vite', 'preview', '--port', String(PORTA), '--strictPort'], {
  cwd: aqui, shell: true, stdio: 'ignore', detached: process.platform !== 'win32', // fora do Windows: grupo próprio, para encerrar a árvore toda
})
/* No Windows, com shell:true, preview.kill() mata só o cmd.exe e o node do
   vite fica órfão segurando a porta. taskkill /T derruba a árvore inteira. */
const encerrar = () => {
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(preview.pid), '/T', '/F'], { stdio: 'ignore' })
    else process.kill(-preview.pid) // o sinal vai para o grupo: com shell:true, preview.kill() matava só o sh e o vite ficava órfão na porta
  } catch {}
}
process.on('exit', encerrar)

/* Espera a porta RESPONDER (até 60 s) em vez de um tempo fixo: com a máquina
   carregada o preview levou mais de 4 s e o prerender falhava com
   ERR_CONNECTION_REFUSED (22/10/2026). */
const subiu = await (async () => {
  for (let t = 0; t < 120; t++) {
    const ok = await new Promise((r) => {
      const s = net.connect(PORTA, 'localhost')
      s.once('connect', () => { s.destroy(); r(true) })
      s.once('error', () => r(false))
    })
    if (ok) return true
    await new Promise((r) => setTimeout(r, 500))
  }
  return false
})()
if (!subiu) {
  console.error(`prerender: o vite preview não subiu na porta ${PORTA} em 60 s.`)
  encerrar()
  process.exit(1)
}

let html = null
try {
  const navegador = await chromium.launch({ executablePath: CHROME })
  const pagina = await navegador.newPage({ viewport: { width: 1440, height: 900 } })
  await pagina.goto(`http://localhost:${PORTA}/`, { waitUntil: 'networkidle', timeout: 45000 })
  await pagina.waitForTimeout(3500) // fontes, preloader e primeiro reveal

  html = await pagina.evaluate(() => {
    const raiz = document.getElementById('root').cloneNode(true)

    // fora: só existem em runtime ou dependem de WebGL/áudio
    raiz.querySelectorAll('#canvas-root, #cursor, #grao, #preloader, #abertura, svg.fio').forEach((n) => n.remove())

    // o GSAP deixa opacity/transform inline nos blocos ainda não revelados;
    // no HTML estático tudo precisa nascer visível e no lugar
    raiz.querySelectorAll('[style]').forEach((n) => {
      const s = n.getAttribute('style')
      if (/opacity|transform|visibility/.test(s)) {
        const limpo = s
          .split(';')
          .filter((d) => d && !/^\s*(opacity|transform|visibility|will-change)\s*:/.test(d))
          .join(';')
        limpo.trim() ? n.setAttribute('style', limpo) : n.removeAttribute('style')
      }
    })

    // o menu do celular nasce fechado
    const menu = raiz.querySelector('.menu-painel')
    if (menu) { menu.setAttribute('hidden', ''); menu.classList.remove('aberto') }

    return raiz.innerHTML
  })
  await navegador.close()
} catch (e) {
  console.warn('prerender: falhou (' + e.message.split('\n')[0] + ') — build segue válido.')
}

encerrar()

if (html) {
  const original = readFileSync(INDEX, 'utf8')
  const saida = original.replace(
    /<div id="root"><\/div>/,
    `<div id="root">${html}</div>`,
  )
  if (saida === original) {
    console.warn('prerender: <div id="root"></div> não encontrado — nada injetado.')
  } else {
    writeFileSync(INDEX, saida)
    console.log(`prerender: ${Math.round(html.length / 1024)}KB de HTML injetados no dist/index.html`)
  }
}
