/* O QUESTIONÁRIO (22/12/2026): uma pergunta por tela, sequência que muda conforme a resposta, resultado na hora e a
   conversa do WhatsApp já escrita. As perguntas estão no HTML (diagnostico-paginas.js); a conta e os textos vêm de
   src/diagnosticos.js. Sem biblioteca: abre dentro do Instagram, em 4G, e precisa responder no primeiro toque. */
import { diagnostico, caminhoDe, avaliar, mensagem, resumir } from '../diagnosticos.js'
import { registrarLead } from '../crm.js'
import { WHATS_NUMERO } from '../menu.js'

const d = diagnostico(document.body.dataset.diagnostico)
const $ = (s, em = document) => em.querySelector(s)
const form = $('.dg-ficha'), andar = $('.dg-andar'), conta = $('.dg-conta'), barra = $('.dg-barra i'), pe = $('.dg-pe')
const seguir = $('.dg-seguir'), pular = $('.dg-pular'), voltar = $('.dg-voltar'), palco = $('.dg-palco'), saida = $('.dg-resultado')
const CHAVE = 'flow.diag.' + d.id
const url = new URLSearchParams(location.search)
const limpo = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40)
const el = (tag, attrs = {}, ...filhos) => {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') n.className = v; else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v) }
  n.append(...filhos.filter((f) => f != null)); return n
}

/* ---------- o que fica guardado: só nesta aba, só até fechar ---------- */
let E = { r: {}, post: '', enviado: false }
try { E = { ...E, ...JSON.parse(sessionStorage.getItem(CHAVE) || '{}') } } catch { /* aba sem armazenamento: segue sem retomar */ }
const guardar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify(E)) } catch { /* idem */ } }
if (url.get('utm_campaign')) E.post = limpo(url.get('utm_campaign'))

const ids = () => caminhoDe(d, E.r).map((p) => p.id)
const fs = (id) => $(`[data-p="${id}"]`)
const respondida = (id) => { const v = E.r[id]; return Array.isArray(v) ? v.length > 0 : v !== undefined }
const primeiraAberta = () => ids().find((id) => !respondida(id)) || 'fim'

/* ---------- mostrar um passo ---------- */
let atual = null
function mostrar(passo, { foco = true } = {}) {
  const lista = ids()
  if (passo !== 'fim' && !lista.includes(passo)) passo = primeiraAberta()
  if (passo === 'fim' && primeiraAberta() !== 'fim') passo = primeiraAberta()
  const anterior = atual; atual = passo
  const fim = passo === 'fim'
  palco.hidden = fim; saida.hidden = !fim
  document.body.classList.toggle('diag-fim', fim)
  if (fim) { desenharResultado(); if (foco) { scrollTo(0, 0); $('.dg-r-titulo').focus({ preventScroll: true }) } return }
  const k = lista.indexOf(passo), p = d.perguntas.find((x) => x.id === passo)
  for (const f of form.querySelectorAll('.dg-p')) f.hidden = f.dataset.p !== passo
  document.body.classList.toggle('diag-andando', k > 0)
  andar.hidden = pe.hidden = false; voltar.hidden = k === 0
  // o total só aparece depois da primeira resposta: é ela que decide a sequência
  conta.textContent = k ? `Pergunta ${k + 1} de ${lista.length}` : 'Comece por aqui'
  barra.style.transform = `scaleX(${(k + 1) / lista.length})`
  pintarPe(p, k === lista.length - 1)
  if (foco && anterior) {
    $('legend', fs(passo)).focus({ preventScroll: true })
    const y = form.getBoundingClientRect().top
    if (y < 60 || y > innerHeight * 0.4) scrollTo({ top: scrollY + y - 84, behavior: 'instant' })
  }
}
function pintarPe(p, ultima) {
  const ok = respondida(p.id)
  seguir.textContent = ultima ? 'Ver o meu resultado' : 'Continuar'
  seguir.disabled = !ok && !p.texto
  pular.hidden = true
  if (p.texto) { const tem = !!$('textarea', fs(p.id)).value.trim(); seguir.textContent = tem ? 'Ver o meu resultado' : 'Pular e ver o resultado' }
}

/* ---------- navegação: o voltar do celular volta uma pergunta, não sai do questionário ---------- */
function ir(passo) { guardar(); history.pushState({ passo, n: (history.state?.n || 0) + 1 }, ''); mostrar(passo) }
function avancar() {
  const lista = ids(), k = lista.indexOf(atual), p = d.perguntas.find((x) => x.id === atual)
  if (p.texto) E.r[p.id] = $('textarea', fs(p.id)).value.trim()
  if (!respondida(atual)) return
  // a sequência pode ter mudado: respostas de perguntas que saíram do caminho não entram na conta
  for (const id of Object.keys(E.r)) if (!ids().includes(id)) { delete E.r[id]; fs(id)?.querySelectorAll('input').forEach((i) => { i.checked = false }) }
  ir(lista[k + 1] || ids()[k + 1] || 'fim')
}
voltar.addEventListener('click', () => {
  if (history.state?.n > 0) { history.back(); return }
  const lista = ids(), k = atual === 'fim' ? lista.length : lista.indexOf(atual)
  history.replaceState({ passo: lista[Math.max(0, k - 1)], n: 0 }, ''); mostrar(lista[Math.max(0, k - 1)])
})
addEventListener('popstate', (e) => { if (e.state?.passo) mostrar(e.state.passo) })

form.addEventListener('change', (e) => {
  const p = d.perguntas.find((x) => x.id === e.target.name); if (!p || p.texto) return
  const marcados = [...form.querySelectorAll(`input[name="${p.id}"]:checked`)].map((i) => i.value)
  if (p.varias) { if (marcados.length) E.r[p.id] = marcados; else delete E.r[p.id] } else E.r[p.id] = marcados[0]
  guardar(); pintarPe(p, ids().at(-1) === p.id)
})
form.addEventListener('input', (e) => { if (e.target.matches('textarea')) pintarPe(d.perguntas.find((x) => x.id === e.target.name), true) })
/* toque ou clique numa resposta única já leva à próxima; pelo teclado, as setas escolhem e o Enter continua */
let espera = 0
form.addEventListener('click', (e) => {
  const op = e.target.closest('.dg-op'); if (!op || e.target.matches('input') || !e.detail) return
  if (op.closest('.dg-p').dataset.tipo !== 'radio') return
  clearTimeout(espera); const de = atual; espera = setTimeout(() => { if (atual === de) avancar() }, 260)
})
form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(espera); avancar() })

/* ---------- o resultado ---------- */
function desenharResultado() {
  const a = avaliar(d, E.r), r = d.resultado[a.nivel], c = d.caminho, bem = a.nivel === 'base'
  const nome = el('input', { id: 'dg-nome', name: 'nome', autocomplete: 'given-name', maxlength: 60 })
  const fone = el('input', { id: 'dg-fone', name: 'fone', type: 'tel', inputmode: 'tel', autocomplete: 'tel-national', placeholder: '(11) 90000-0000', maxlength: 20 })
  const texto = el('textarea', { id: 'dg-texto', rows: 9 })
  let mexeu = false
  const botao = el('a', { class: 'dg-btn dg-mandar', target: '_blank', rel: 'noopener' }, 'Mandar o resumo no WhatsApp')
  const montar = () => {
    if (!mexeu) texto.value = mensagem(d, E.r, { nome: nome.value.trim(), post: E.post })
    botao.href = `https://wa.me/${WHATS_NUMERO}?text=${encodeURIComponent(texto.value)}`
  }
  nome.addEventListener('input', montar)
  texto.addEventListener('input', () => { mexeu = true; montar() })
  botao.addEventListener('click', () => {
    const tel = fone.value.replace(/\D/g, '')
    if (tel.length < 10 || E.enviado === tel) return
    E.enviado = tel; guardar()
    registrarLead({
      nome: nome.value.trim(), telefone: tel, origem: `site · diagnóstico ${d.objetivo}`,
      mensagem: [`Diagnóstico: ${d.objetivo}`, `Resultado: ${r.t} ${r.em}`, ...resumir(d, E.r).map((x) => `${x.rotulo.replace(/[?:]$/, '')}: ${x.valor}`)].join(' · '),
      utm_source: limpo(url.get('utm_source')) || window.__flowOrigem?.() || '', utm_medium: limpo(url.get('utm_medium')), utm_campaign: E.post,
    }).catch(() => {})
  })
  const refazer = el('button', { type: 'button', class: 'dg-refazer' }, 'Responder de novo')
  refazer.addEventListener('click', () => { E.r = {}; form.reset(); guardar(); ir(ids()[0]) })
  const titulo = el('h2', { class: 'serif dg-r-titulo', tabindex: '-1' }, r.t + ' ', el('em', {}, r.em))
  const caminho = el('section', { class: 'dg-caminho' },
    el('p', { class: 'micro' }, bem ? 'Quando fizer sentido' : 'O que a gente faria'),
    el('h3', { class: 'serif' }, c.t), el('p', {}, c.p),
    el('p', { class: 'dg-links' }, el('a', { href: c.href }, c.rotulo + ' →'), el('a', { href: c.exemplo.href }, c.exemplo.rotulo + ' →')))
  const mandar = el('section', { class: 'dg-envio' },
    el('h3', { class: 'serif' }, bem ? 'Ficou uma dúvida? ' : 'Quer conversar sobre isso? ', el('em', {}, 'Você não começa do zero.')),
    el('p', {}, 'O Victor recebe este resumo e já responde sobre o seu caso. Confira o que vai na mensagem e mude o que quiser.'),
    el('div', { class: 'dg-campos' },
      el('label', { for: 'dg-nome' }, 'Seu nome', nome),
      el('label', { for: 'dg-fone' }, 'Seu WhatsApp (opcional)', fone)),
    el('p', { class: 'dg-ajuda' }, 'Se você deixar o número, a gente registra o contato e o resumo para poder retornar. ', el('a', { href: '/privacidade/' }, 'Como cuidamos disso')),
    el('details', {}, el('summary', {}, 'Ver e editar a mensagem'), el('label', { class: 'sr-only', for: 'dg-texto' }, 'Mensagem'), texto),
    botao)
  saida.replaceChildren(el('div', { class: 'wrap dg-r' },
    el('div', { class: 'dg-r-topo' }, el('p', { class: 'micro dg-olho' }, 'O seu resultado · ' + d.objetivo), titulo, el('p', { class: 'dg-lead' }, r.p),
      el('img', { class: 'dg-r-boneco', src: `/midia/personagem/${bem ? 'ola' : d.pose}-900.webp`, width: 900, height: 900, alt: '', decoding: 'async' })),
    el('div', { class: 'dg-r-corpo' },
      el('section', { class: 'dg-lido' }, el('h3', { class: 'serif' }, 'O que as suas respostas mostram'), el('ul', {}, ...a.leituras.map((x) => el('li', {}, x)))),
      el('section', { class: 'dg-hoje' }, el('h3', { class: 'serif' }, 'Para fazer hoje, sem gastar'), el('ol', {}, ...a.hoje.map((h) => el('li', {}, el('b', {}, h.t), el('span', {}, h.p)))))),
    el('div', { class: 'dg-r-fim' }, caminho, mandar), refazer))
  montar()
}

/* ---------- começar: retoma o que estava aberto; ?r= vem da pergunta que está nas páginas de serviço ---------- */
const p0 = d.perguntas[0], r0 = url.get('r')
if (r0 && p0.ops.some((o) => o.id === r0)) { if (E.r[p0.id] !== r0) E.r = { [p0.id]: r0 } }
for (const [id, v] of Object.entries(E.r)) {
  const f = fs(id); if (!f) { delete E.r[id]; continue }
  const t = $('textarea', f); if (t) t.value = v
  f.querySelectorAll('input').forEach((i) => { i.checked = [].concat(v).includes(i.value) })
}
if (r0) { url.delete('r'); const s = url.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '')) }
guardar()
const inicio = history.state?.passo || primeiraAberta()
history.replaceState({ passo: inicio, n: history.state?.n || 0 }, '')
document.documentElement.classList.add('dg-pronto')
mostrar(inicio, { foco: false })
