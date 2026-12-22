/* AS PÁGINAS DE DIAGNÓSTICO (22/12/2026) — escritas no build a partir de src/diagnosticos.js.
 *
 * Cada /diagnostico/<dor>/index.html é só um marcador (<!--diagnostico:operacao-->). Este plugin escreve a página
 * inteira: as perguntas vão no HTML como um formulário de verdade (fieldset, radio, checkbox), e o script
 * (src/paginas/diagnostico.js) mostra uma por vez. Sem JavaScript a pessoa lê todas as perguntas e o link do
 * WhatsApp continua lá. O cabeçalho é curto de propósito (marca e WhatsApp): aqui a pessoa responde, não navega. Por isso
 * o <body> não é o "pagina" puro que o menu-paginas.js procura.
 */
import { DIAGNOSTICOS, diagnostico, linkDiagnostico } from './src/diagnosticos.js'
import { WHATS_NUMERO } from './src/menu.js'

const SITE = 'https://maintorflow.com.br'
export const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const zap = (t) => `https://wa.me/${WHATS_NUMERO}?text=${encodeURIComponent(t)}`

const cabeca = ({ titulo, descricao, caminho, trilho }) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)} | Maintor Flow</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${SITE}${caminho}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:locale" content="pt_BR">
<meta property="og:url" content="${SITE}${caminho}">
<meta property="og:image" content="${SITE}/midia/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#143535">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/fontes/fontes.css">
<link rel="stylesheet" href="/src/styles.css">
<link rel="stylesheet" href="/src/paginas/paginas.css">
<link rel="stylesheet" href="/src/paginas/diagnostico.css">
<script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trilho.map(([name, item], k) => ({ '@type': 'ListItem', position: k + 1, name, item: SITE + item })) })}
</script>
</head>`

const topo = (msg) => `<header>
  <div class="wrap navrow"><a class="marca marca-lockup" href="/" aria-label="Maintor Flow — início"><img src="/midia/marca/maintor-lockup-claro.svg" alt="Maintor Flow" width="132" height="42"></a>
    <a class="nav-cta" href="${zap(msg)}" target="_blank" rel="noopener">WhatsApp ↗</a>
  </div>
</header>`

const rodape = (msg) => `<footer>
  <div class="wrap rodape-linhas">
    <div><span class="serif" style="color:var(--creme)"><b style="font-style:normal">maintor</b> <span style="color:var(--mostarda)">flow</span></span> · operação que flui</div>
    <div>
      <a href="mailto:victor@maintor.com.br">victor@maintor.com.br</a> ·
      <a href="${zap(msg)}" target="_blank" rel="noopener">(11) 94661-0634</a> ·
      <a href="https://instagram.com/maintorflow" target="_blank" rel="noopener">@maintorflow</a>
    </div>
    <div>MAINTOR TECNOLOGIA LTDA · CNPJ 66.511.174/0001-27 · São Paulo/SP · <a href="/privacidade/">Privacidade</a></div>
  </div>
</footer>
</body>
</html>`

const figura = (pose, classe) => `<img class="${classe}" src="/midia/personagem/${pose}-900.webp" srcset="/midia/personagem/${pose}-480.webp 480w, /midia/personagem/${pose}-900.webp 900w" sizes="(max-width: 900px) 200px, 380px" width="900" height="900" alt="" decoding="async">`

function pergunta(p) {
  if (p.texto) {
    return `
      <fieldset class="dg-p" data-p="${p.id}" data-tipo="texto">
        <legend class="serif" tabindex="-1">${esc(p.q)}</legend>
        <p class="dg-ajuda">${esc(p.ajuda)}</p>
        <textarea name="${p.id}" rows="3" maxlength="280" aria-label="${esc(p.q)}" placeholder="${esc(p.exemplo)}"></textarea>
      </fieldset>`
  }
  const tipo = p.varias ? 'checkbox' : 'radio'
  return `
      <fieldset class="dg-p${p.ops.length > 6 ? ' dg-muitas' : ''}" data-p="${p.id}" data-tipo="${tipo}"${p.se ? ' data-se' : ''}>
        <legend class="serif" tabindex="-1">${esc(p.q)}</legend>
        ${p.varias ? '<p class="dg-ajuda">Pode marcar mais de uma.</p>' : ''}
        <div class="dg-ops">${p.ops.map((o) => `<label class="dg-op"><input type="${tipo}" name="${p.id}" value="${o.id}"><span>${esc(o.t)}</span></label>`).join('')}</div>
      </fieldset>`
}

function paginaDiagnostico(d) {
  const caminho = linkDiagnostico(d.id), msg = `Olá! Vim pelo diagnóstico "${d.objetivo}" do site e quero conversar.`
  const outros = DIAGNOSTICOS.filter((x) => x.id !== d.id)
  return `${cabeca({ titulo: d.titulo, descricao: d.descricao, caminho, trilho: [['Maintor Flow', '/'], ['Diagnóstico', '/diagnostico/'], [d.objetivo, caminho]] })}
<body class="pagina diag" data-diagnostico="${d.id}">
${topo(msg)}
<main id="conteudo">
  <section class="dg-palco">
    <div class="wrap dg-grade">
      <div class="dg-abre">
        <p class="micro dg-olho">Diagnóstico · ${esc(d.objetivo)}</p>
        <h1 class="serif">${esc(d.h1)} <em>${esc(d.em)}</em></h1>
        <p class="dg-lead">${esc(d.lead)}</p>
        ${figura(d.pose, 'dg-boneco')}
      </div>
      <form class="dg-ficha" novalidate>
        <div class="dg-andar" hidden><button type="button" class="dg-voltar">← Voltar</button><p class="dg-conta" aria-live="polite"></p><div class="dg-barra" aria-hidden="true"><i></i></div></div>
        <div class="dg-perguntas">${d.perguntas.map(pergunta).join('')}
        </div>
        <div class="dg-pe" hidden><button type="submit" class="dg-btn dg-seguir">Continuar</button><button type="button" class="dg-pular" hidden>Pular</button></div>
        <noscript><p class="dg-ajuda">O questionário precisa de JavaScript para mostrar o resultado. Se preferir, <a href="${zap(msg)}">responda pelo WhatsApp</a>.</p></noscript>
        <p class="dg-sigilo">As respostas ficam só no seu aparelho até você decidir mandar.</p>
      </form>
    </div>
  </section>
  <section class="dg-resultado" hidden aria-label="O seu resultado"></section>
  <section class="dg-outros">
    <div class="wrap">
      <h2 class="serif">Não era bem isso? <em>Escolha outra dor.</em></h2>
      <ul>${outros.map((x) => `<li><a href="${linkDiagnostico(x.id)}"><b class="serif">${esc(x.chamada)}</b><span>${esc(x.nota)}</span></a></li>`).join('')}</ul>
    </div>
  </section>
</main>
${rodape(msg)}`.replace('</footer>', '</footer>\n<script type="module" src="/src/paginas/diagnostico.js"></script>')
}

function paginaEscolha() {
  const msg = 'Olá! Vim pela página de diagnóstico do site e quero conversar.'
  return `${cabeca({ titulo: 'O que mais pesa no seu negócio hoje? Diagnóstico gratuito', descricao: 'Escolha a frase que mais parece com o seu dia, responda em 2 minutos e veja o que resolver primeiro. Resultado na hora, sem deixar telefone.', caminho: '/diagnostico/', trilho: [['Maintor Flow', '/'], ['Diagnóstico', '/diagnostico/']] })}
<body class="pagina diag diag-escolha">
${topo(msg)}
<main id="conteudo">
  <section class="dg-palco">
    <div class="wrap dg-grade">
      <div class="dg-abre">
        <p class="micro dg-olho">Diagnóstico · 2 minutos</p>
        <h1 class="serif">O que mais pesa <em>no seu dia?</em></h1>
        <p class="dg-lead">Escolha a frase que mais parece com você. São oito ou nove perguntas de um toque, e o resultado aparece na hora: o que está travando, o que dá para fazer de graça e se vale chamar alguém.</p>
        ${figura('pensando', 'dg-boneco')}
      </div>
      <ul class="dg-dores">${DIAGNOSTICOS.map((x) => `<li><a href="${linkDiagnostico(x.id)}"><b class="serif">${esc(x.chamada)}</b><span>${esc(x.nota)}</span><i aria-hidden="true">→</i></a></li>`).join('')}</ul>
    </div>
  </section>
</main>
${rodape(msg)}`
}

/* a primeira pergunta do questionário, dentro de uma página de serviço: cada resposta já é um link que começa
   o diagnóstico respondido (?r=), então funciona sem JavaScript */
export function faixaDiagnostico(id) {
  const d = diagnostico(id); if (!d) return ''
  const p = d.perguntas[0]
  return `<section class="pg-faixa" aria-label="Diagnóstico: ${esc(d.objetivo)}">
    <div class="wrap pg-faixa-grade">
      <div>
        <p class="micro pg-faixa-olho">Comece pelo seu caso · 2 minutos</p>
        <h2 class="serif">${esc(p.q)}</h2>
        <p>Toque na sua resposta. Você vê na hora o que está travando e o que dá para resolver sem gastar.</p>
      </div>
      <ul>${p.ops.map((o) => `<li><a href="${linkDiagnostico(id)}?r=${o.id}">${esc(o.t)}<i aria-hidden="true">→</i></a></li>`).join('')}</ul>
    </div>
  </section>
`
}

export function diagnosticoPaginas() {
  return {
    name: 'flow-diagnostico-paginas',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        // /links/ (bio do Instagram): a lista das dores no estilo da própria página
        if (html.includes('<!--dores-->')) return html.replace('<!--dores-->', `<ul>${DIAGNOSTICOS.map((x) => `<li><a href="${linkDiagnostico(x.id)}"><b>${esc(x.chamada)}</b><span>${esc(x.nota)}</span><i aria-hidden="true">→</i></a></li>`).join('')}</ul>`)
        const m = html.match(/<!--diagnostico:([a-z]+)-->/)
        if (!m) return html
        return m[1] === 'escolha' ? paginaEscolha() : paginaDiagnostico(diagnostico(m[1]))
      },
    },
  }
}
