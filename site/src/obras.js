/* ================================================================
   AS OBRAS DA EXPOSIÇÃO — uma por quadro do corredor.

   10/11/2026 — a home virou portfólio comercial (o link vai pelo WhatsApp
   para quem ainda não conhece a Flow). Ordem: Ala 01 trabalhos no ar
   (primeiro os projetos de clientes, depois os produtos da Maintor) →
   Ala 02 soluções por necessidade (portas) → Ala 03 marketing.
   (01/12: eram 7 portas e havia uma Ala 03 de sistemas; ela saiu, as portas viraram 6 e o marketing, uma parada.)

   Cada ala (seção da home) tem as suas obras, na ordem em que o visitante
   as encontra. A imagem é o quadro em 3D; o resto vira a legenda em HTML
   (acessível, indexável, no prerender). Sem 3D a imagem aparece na legenda.

   Campos de uma obra:
   · selo      linha curta acima do título (grupo ou caminho)
   · objetivo  nas portas: o objetivo do visitante (vira o selo)
   · titulo    nome do projeto (ou a frase do visitante, nas portas)
   · categoria o tipo de projeto, logo abaixo do título
   · texto     descrição curta
   · acao      o botão principal { href, rotulo, externo }
   · mais      links secundários [{ href, rotulo, externo, apoio }] — nas portas são os projetos "Já no ar"; com
               `apoio: true` o link é uma página ou um guia e aparece antes desse rótulo
   · alias     ids antigos que continuam chegando nesta obra (obras que foram reunidas nela)
   · nota      aviso pequeno sobre a imagem (ilustrativa, demonstração…)
   · assunto   o que entra na mensagem do WhatsApp ("quero conversar sobre …")
   · rolagem   (12/11) a tela que rola dentro do quadro: { base, modo: 'pagina' | 'telas', n } — imagens em
               public/midia/rolagem/, geradas por testes/capturar-rolagem.mjs (ver tela())

   Regras da casa: só trabalho real e no ar; cliente só com autorização
   (VOKE, Bendita, Besten, Studio TechTrainer e, desde 15/11, Maktub Conquista
   e Alves & Oliveira — confirmada pelo Victor); apps com telas de
   demonstração; nenhum preço da Flow (decisão de 28/10).

   15/11/2026 — a Ala 01 passou a ser organizada pelo TIPO de projeto (o
   visitante acha logo um parecido com o dele): lojas → sites → sistemas e
   aplicativos. O selo de cada quadro continua dizendo se é projeto de
   cliente ou produto da Maintor. A Ala 02 virou "você conta, a gente
   constrói": portas na ordem do que o cliente da Flow mais procura. Foto de ambiente leva a nota de imagem
   ilustrativa — não é trabalho entregue.

   25/11/2026 — pedido do Victor: Matuura Seguros e TRDD Records abrem o tour, num grupo novo, "Site com
   gestão" (com a Besten, que é site + portal). E cada projeto mostra o que existe POR TRÁS do que o
   visitante vê (campo `gestao`): quem olha a Bendita vê uma loja, mas por trás tem estúdio de fotos com
   IA, etiqueta de frete no pedido, cupons, afiliados… Só entra o que foi conferido no código ou na página
   no ar de cada projeto; tela de demonstração ou de teste leva nota.
     gestao: { rotulo, resumo: [3 frases curtas], itens: [{ t, d }], telas: [{ img, legenda }], nota }
     + necessidade (01/12, só no grupo "Site com gestão"): o que o cliente precisava resolver — a frase que abre o bloco
   ================================================================ */

import { SALTOS, PARADAS } from './ecossistema.js'

const P = '/midia/portfolio/'
const F = '/midia/fotos/'
const S = '/midia/social/'
const ROL = '/midia/rolagem/'
/* a tela que rola: a primeira tela vira o quadro parado (e a imagem da legenda sem 3D); a faixa alta corre quando
   a obra está em leitura. 'pagina' = um site no ar descendo; 'telas' = n telas reais passando uma a uma. */
const G = '/midia/gestao/' // telas de gestão ("Por trás"): <nome>-1280.webp e -640.webp, de testes/capturar-gestao.mjs
const tela = (nome, modo = 'pagina', n = 0) => ({ img: ROL + nome + '-720.webp', rolagem: { base: ROL + nome, modo, n } })
/* 01/12 (pedido do Victor: "a rolagem das telas de exemplo deve conter as animações na rolagem também, para poder
   demonstrar nossas técnicas"): o quadro toca um VÍDEO do site descendo, gravado com as animações de rolagem de verdade
   (testes/gravar-animacoes.mjs → <id>-anim-v960.mp4 e -v640.mp4), e o vídeo anda junto com a rolagem de quem visita.
     · parte   quanto da leitura é do vídeo (1 = a leitura inteira). No grupo "Site com gestão" o vídeo ocupa a primeira
               metade e a faixa segue dali com as telas de gestão (salto = onde elas começam na faixa: src/ecossistema.js)
   A faixa em imagem continua existindo: é o que aparece se o vídeo não puder tocar (economia de dados, falha de rede). */
const anim = (id, parte = 1) => ({ anim: { base: ROL + id + '-anim', parte, salto: SALTOS[id] || null, paradas: PARADAS[id] || null } })
/* 01/12 (pedido do Victor: Matuura, TRDD e Besten "não foram simples sites, foram um ecossistema criado a partir da
   necessidade do cliente"): nos projetos do grupo "Site com gestão" a faixa que rola no quadro tem o começo do site e,
   em seguida, as telas de gestão do próprio projeto, cada uma com a sua legenda. São as imagens <id>-ecossistema-*,
   montadas por testes/montar-ecossistema.mjs a partir da faixa do site e do campo `gestao.telas`. O quadro parado
   continua sendo a primeira tela do site. */

/* versão HD de cada imagem para o quadro em 3D (05/11): prints dos sites em 1920 px
   (capturados em 2x) e fotos em 960 px. RH e Task só existem na resolução da captura. */
const COM_HD = ['techtrainer-site', 'bendita-desktop', 'besten-kpis', 'cmms-painel', 'fit-site-desktop', 'horaqui-site', 'voke-desktop', 'cmms-os', 'cmms-copiloto', 'besten-biblioteca', 'besten-onboarding']
export function imagemHD(img) {
  if (img.startsWith(ROL)) return img.replace('-720.webp', '-1280.webp')
  const m = img.match(/\/midia\/portfolio\/(.+)-720\.webp$/)
  if (m) return COM_HD.includes(m[1]) ? img.replace('-720.webp', '-1920.webp') : img.replace('-720.webp', '-1280.webp')
  return img.replace(/-640\.webp$/, '-960.webp')
}

const ILUSTRATIVA = 'Imagem ilustrativa do tipo de negócio, não é um projeto entregue.'
const DEMO = 'Telas de uma empresa de demonstração.'

/* Ala 01 em três grupos, pelo tipo de projeto (15/11). O id do grupo é âncora pública; `alias` mantém
   as âncoras antigas (/#projetos-clientes, /#produtos-maintor) chegando num lugar que faz sentido. */
/* 26/11: obras com tela que rola (data-rolagem) são mais altas e ficam em leitura por mais tempo; o site no quadro
   desce junto com a rolagem. O tour e o guia param no COMEÇO dessa leitura (site no topo), não no meio da obra. */
export const LEITURA_ROLA = 0.26
export const alvoLeitura = (el) => {
  const r = el.getBoundingClientRect()
  return window.scrollY + r.top + r.height * (el.dataset.rolagem ? LEITURA_ROLA : 0.5) - window.innerHeight / 2
}

export const GRUPOS = {
  gestao: { id: 'site-e-gestao', titulo: 'Site com gestão', lead: 'Nenhum destes é só um site. Cada um é um ecossistema construído a partir do que o cliente precisava: por fora, o site que o público vê; por dentro, as ferramentas com que a empresa toca o dia a dia.' },
  lojas: { id: 'lojas-virtuais', alias: 'projetos-clientes', titulo: 'Lojas virtuais', lead: 'Lojas no ar, com pedido, pagamento e frete funcionando. O domínio, a conta e o painel ficam no nome de quem é dono.' },
  sites: { id: 'sites', titulo: 'Sites que geram contato', lead: 'Para quem vende serviço ou atende com hora marcada: o visitante entende o que você faz, confia e chama.' },
  apps: { id: 'sistemas-e-aplicativos', alias: 'produtos-maintor', titulo: 'Sistemas e aplicativos', lead: 'Sistemas que a Maintor criou e mantém em operação. É a mesma engenharia que entra no seu projeto.' },
}

/* 03/12: as alas de antes (projetos por tipo → portas → marketing) viraram a FONTE dos dados; a home é montada no fim
   do arquivo, em capítulos (ver CAPÍTULOS). */
const FONTE = [
  {
    id: 'trabalhos',
    eyebrow: 'Ala 01 · Trabalhos no ar',
    eyebrowCurto: 'Ala 01 · No ar', // no celular estreito (360 px) a régua cabe em uma linha com "14 projetos"
    contagem: 'Seleção',
    titulo: 'Alguns projetos no ar. Um deles parece com o seu.',
    lead: '', // montada no fim do arquivo, com a contagem de projetos e de ferramentas (LEAD_TRABALHOS)
    obras: [
      {
        id: 'matuura', grupo: 'gestao', selo: 'Projeto para cliente', titulo: 'Matuura Seguros', categoria: 'Site e plataforma para corretora de seguros',
        texto: 'O site da corretora, com 66 anos de história, e a central com que ela acompanha renovações, cota e atende o segurado.',
        ...tela('matuura-ecossistema'), ...anim('matuura', 0.5), w: 5.4,
        acao: { href: 'https://matuura-prototipo.vercel.app', rotulo: 'Visitar site', externo: true },
        mais: [{ href: 'https://matuura-prototipo.vercel.app/central/', rotulo: 'Ver a Central (demonstração)', externo: true }],
        nota: 'Endereço provisório até a publicação no domínio da corretora.',
        assunto: 'um site com gestão como o da Matuura Seguros',
        gestao: {
          rotulo: 'Por trás do site',
          resumo: ['Radar de renovação', 'Cotação Expressa', 'Área do cliente'],
          necessidade: 'Acompanhar as renovações, montar cotações e dar ao segurado uma área só dele.',
          itens: [
            { t: 'Simulador de consórcio', d: 'O visitante simula pelo valor do bem ou pela parcela, em três passos, e manda o resultado pelo WhatsApp.' },
            { t: 'Sinistro guiado', d: 'Um passo a passo do que fazer na hora do sinistro, que termina no WhatsApp da corretora.' },
            { t: 'Pedido de avaliação', d: 'Página e cartão de balcão com QR para o cliente avaliar a corretora no Google.' },
            { t: 'Central Matuura', d: 'O radar de renovação mostra quem vence nos próximos dias e quem chamar hoje; cada cliente tem a carteira com apólices e prazos.' },
            { t: 'Cotação Expressa', d: 'O cliente manda a foto dos documentos, a corretora escolhe o que recomenda e o cliente recebe um link simples para comparar e aceitar.' },
            { t: 'Área do cliente', d: 'O segurado entra com o celular e um código no WhatsApp e vê apólices, documentos, datas e o caminho do sinistro.' },
          ],
          telas: [
            { img: G + 'matuura-central', legenda: 'Central Matuura: radar de renovação' },
            { img: G + 'matuura-cotacao', legenda: 'Cotação Expressa' },
            { img: G + 'matuura-carteira', legenda: 'A carteira do cliente' },
            { img: G + 'matuura-area', legenda: 'Área do cliente' },
          ],
          nota: 'Central, Cotação Expressa e área do cliente com dados de demonstração.',
        },
      },
      {
        id: 'trdd', grupo: 'gestao', selo: 'Projeto para cliente', titulo: 'TRDD Records', categoria: 'Site e painel de gestão para gravadora',
        texto: 'O site da gravadora e o painel em que a equipe edita tudo, recebe os pedidos de show e vende a produção do TRDD Lab.',
        ...tela('trdd-ecossistema'), ...anim('trdd', 0.5), w: 5.4,
        acao: { href: 'https://trdd-records-previa.vercel.app', rotulo: 'Visitar site', externo: true },
        nota: 'Endereço provisório até a publicação no domínio da gravadora.',
        assunto: 'um site com painel de gestão como o da TRDD Records',
        gestao: {
          rotulo: 'Por trás do site',
          resumo: ['Painel para editar o site todo', 'Pedidos de show com triagem', 'Agenda do TRDD Lab'],
          necessidade: 'Mudar o site sem programador, receber os pedidos de show já organizados e vender a produção do TRDD Lab.',
          itens: [
            { t: 'Painel de edição', d: 'A equipe muda textos, fotos (com editor de recorte), artistas, músicas, clipes e números sem programador, vê a prévia e publica.' },
            { t: 'Ordem do site', d: 'Arrastar para mudar a ordem das partes da página inicial ou esconder uma delas.' },
            { t: 'Histórico', d: 'Cada publicação fica guardada; dá para abrir uma versão antiga e publicar de novo.' },
            { t: 'Pedidos de show', d: 'Cada pedido chega com formato, evento, público e verba, já com a prioridade calculada e a resposta pronta para o WhatsApp. Exporta planilha.' },
            { t: 'Família TRDD', d: 'O cadastro dos fãs que querem saber de lançamento, drop e show, com planilha para exportar.' },
            { t: 'TRDD Lab', d: 'Página de venda de produção com questionário e reserva de horário de verdade na agenda do produtor.' },
            { t: 'Acessos por convite', d: 'Dono, equipe e artista entram com o próprio login e veem só o que é seu; o artista preenche a ficha de lançamento na área dele.' },
            { t: 'Loja TRDD Supply', d: 'A loja dos drops já está pronta e fica escondida até a gravadora decidir abrir.' },
          ],
          telas: [
            { img: G + 'trdd-artistas', legenda: 'Painel: artistas' },
            { img: G + 'trdd-pedidos', legenda: 'Pedidos de show e fãs' },
            { img: G + 'trdd-producao', legenda: 'TRDD Lab: conversas marcadas e agenda' },
            { img: G + 'trdd-ordem', legenda: 'Ordem das partes do site' },
          ],
          nota: 'Telas do painel com conteúdo de teste.',
        },
      },
      {
        id: 'besten', grupo: 'gestao', selo: 'Projeto para cliente', titulo: 'Besten Consultoria', categoria: 'Site institucional e portal interno',
        texto: 'O site institucional e o portal com os indicadores, as tarefas, os materiais e a integração dos consultores.',
        ...tela('besten-ecossistema'), ...anim('besten', 0.5), w: 5.4,
        nota: 'Na tela, o site institucional. O portal interno é de uso da equipe e exige login.',
        acao: { href: 'https://besten-site.vercel.app', rotulo: 'Visitar site institucional', externo: true },
        assunto: 'um site com portal interno parecido com o da Besten Consultoria',
        gestao: {
          rotulo: 'Por trás do site',
          resumo: ['Indicadores dos projetos', 'Tarefas do dia da equipe', 'Trilha de integração'],
          necessidade: 'Reunir num lugar só os indicadores dos projetos, as tarefas da equipe, os materiais e a integração dos consultores.',
          itens: [
            { t: 'Indicadores', d: 'Os números de cada projeto e o painel geral, com o ranking de todos os projetos da consultoria.' },
            { t: 'Hoje', d: 'As tarefas do dia de cada consultor, em lista e em quadro.' },
            { t: 'Projetos e documentos', d: 'Tudo de cada cliente num lugar só.' },
            { t: 'Biblioteca', d: 'Os materiais e o padrão de e-mails da consultoria, para a equipe inteira falar do mesmo jeito.' },
            { t: 'Trilha de integração', d: 'O caminho do consultor novo, do primeiro dia até atender sozinho.' },
            { t: 'Gestão da equipe', d: 'Aprovações e time para o gerente; consultores, regras e pedidos de acesso para o administrador.' },
            { t: 'Propostas com link', d: 'A proposta vai por um link e a consultoria vê quando o cliente abriu.' },
          ],
          telas: [
            { img: '/midia/portfolio/besten-kpis', legenda: 'Indicadores de todos os projetos' },
            { img: '/midia/portfolio/besten-biblioteca', legenda: 'Biblioteca da consultoria' },
            { img: '/midia/portfolio/besten-onboarding', legenda: 'Trilha de integração' },
          ],
          nota: 'Telas do portal com os nomes dos projetos desfocados.',
        },
      },
      {
        id: 'voke', grupo: 'lojas', selo: 'Projeto para cliente', titulo: 'VOKE WEAR', categoria: 'Loja virtual para moda fitness',
        texto: 'Loja de moda fitness com estoque por tamanho, cálculo de frete pelo CEP e aviso de reposição. A equipe gerencia os produtos em um painel próprio.',
        ...tela('voke-home'), ...anim('voke'), w: 5.4,
        acao: { href: '/casos/voke-wear/', rotulo: 'Ver case' },
        mais: [{ href: 'https://vokewear.com.br', rotulo: 'Visitar loja', externo: true }],
        assunto: 'uma loja virtual parecida com a VOKE WEAR',
        gestao: {
          rotulo: 'Por trás da loja',
          resumo: ['Painel da dona', 'Estoque por tamanho', 'Fila de espera'],
          itens: [
            { t: 'Painel da dona', d: 'Preço, produtos, fotos, estoque e pedidos do dia, mudados na hora, sem chamar programador.' },
            { t: 'Estoque por tamanho', d: 'Grade por tamanho com baixa automática a cada venda.' },
            { t: 'Fila de espera', d: 'Quem quis um tamanho esgotado deixa o e-mail e é avisada quando ele volta.' },
            { t: 'Pagamento', d: 'Pix com desconto automático no checkout e cartão parcelado.' },
            { t: 'Frete', d: 'Calculado sozinho pelo CEP, com frete grátis a partir de um valor.' },
            { t: 'Relacionamento', d: 'Newsletter e integração com o Instagram da marca.' },
          ],
        },
      },
      {
        id: 'maktub', fora: true, grupo: 'lojas', selo: 'Projeto para cliente', titulo: 'Maktub Conquista', categoria: 'Loja virtual de calçados femininos',
        texto: 'Loja de calçados femininos com vitrine por marca e por categoria, compra online com retirada na loja e um painel para a equipe cadastrar e publicar os produtos.',
        ...tela('maktub-home'), w: 5.4,
        acao: { href: 'https://www.maktubconquista.com.br', rotulo: 'Visitar loja', externo: true },
        mais: [{ href: '/loja-virtual/', rotulo: 'Como fica a sua loja' }],
        assunto: 'uma loja virtual parecida com a da Maktub Conquista',
      },
      {
        id: 'bendita', grupo: 'lojas', selo: 'Projeto para cliente', titulo: 'Bendita Acessórios', categoria: 'Loja virtual para semijoias',
        texto: 'Loja virtual de semijoias com um guia para a cliente descobrir o tamanho do anel em casa antes da compra.',
        ...tela('bendita-home'), ...anim('bendita'), w: 5.4,
        acao: { href: 'https://benditaacessorios.com', rotulo: 'Visitar loja', externo: true },
        mais: [{ href: 'https://benditaacessorios.com/descubra-seu-aro', rotulo: 'Ver o guia de aro', externo: true }, { href: '#obra-m-video', rotulo: 'Ver o comercial da marca' }],
        assunto: 'uma loja virtual parecida com a da Bendita Acessórios',
        gestao: {
          rotulo: 'Por trás da loja',
          resumo: ['Estúdio de fotos com IA', 'Etiqueta de frete no pedido', 'Cupons e afiliados'],
          itens: [
            { t: 'Estúdio de fotos com IA', d: 'A partir da foto da peça, gera a foto de catálogo em 2K, no estilo da marca, sem mudar a joia. Cada foto usa 1 crédito; se a geração falhar, o crédito volta.' },
            { t: 'Créditos e consumo', d: 'O saldo, as reservas e o histórico de cada foto, à vista no painel.' },
            { t: 'Produtos, estoque e categorias', d: 'Cadastro das peças, quantidades, reposição e as seções do catálogo.' },
            { t: 'Pedidos com etiqueta', d: 'Prepara, compra e imprime a etiqueta do Melhor Envio sem sair do pedido.' },
            { t: 'Cupons e afiliados', d: 'Promoções com limite de uso e afiliadas com comissão e as vendas atribuídas a cada uma.' },
            { t: 'Custos e margem', d: 'Os custos registrados e a receita, as comissões e a margem estimada.' },
            { t: 'Vitrine e marca', d: 'Banners, textos da vitrine, logos e as versões aprovadas da marca, editados pela loja.' },
            { t: 'Guia de aro', d: 'A cliente descobre o tamanho do anel em casa, com a tela do celular.' },
            { t: 'Acesso seguro', d: 'Login com verificação em duas etapas.' },
          ],
        },
      },
      {
        id: 'techtrainer', grupo: 'sites', selo: 'Projeto para cliente', titulo: 'Studio TechTrainer', categoria: 'Site com agendamento online para studio de personal',
        texto: 'Site de studio de personal com agendamento online da aula experimental, quiz que indica o formato de treino, vídeos de exercícios gravados no Studio e um vídeo que mostra o caminho até a sala.',
        ...tela('techtrainer-home', 'telas', 6), ...anim('techtrainer'), w: 5.4,
        acao: { href: 'https://studiotechtrainer.com.br', rotulo: 'Visitar site', externo: true },
        mais: [{ href: '#obra-m-video', rotulo: 'Ver o vídeo de como chegar' }],
        assunto: 'um site com agendamento online como o do Studio TechTrainer',
      },
      {
        id: 'ao', grupo: 'sites', selo: 'Projeto para cliente', titulo: 'Alves & Oliveira Odontologia', categoria: 'Site para clínica odontológica',
        texto: 'Site da clínica com as especialidades, o laboratório de prótese próprio, o agendamento da avaliação pelo WhatsApp e o pedido de uma prévia do sorriso.',
        ...tela('ao-site', 'telas', 6), w: 5.4,
        acao: { href: '/site-para-clinica-odontologica/', rotulo: 'Ver site para clínicas' },
        mais: [{ href: '/sites/', rotulo: 'Como fica o seu site' }],
        assunto: 'um site para clínica como o da Alves & Oliveira',
      },
      {
        id: 'horaqui', fora: true, grupo: 'apps', selo: 'Produto da Maintor', titulo: 'Horaqui', categoria: 'Agenda online',
        texto: 'Agenda online para negócios que atendem com hora marcada. O cliente escolhe o serviço, o profissional e o horário pelo link de agendamento.',
        ...tela('horaqui-site', 'telas', 6), w: 5.4,
        acao: { href: 'https://www.horaqui.com.br/demo', rotulo: 'Testar agendamento', externo: true },
        mais: [{ href: 'https://www.horaqui.com.br', rotulo: 'Conhecer o Horaqui', externo: true }],
        assunto: 'uma agenda online como o Horaqui',
      },
      {
        id: 'sorria', grupo: 'apps', selo: 'Produto da Maintor', titulo: 'SorrIA', categoria: 'Sistema para clínicas odontológicas',
        texto: 'Sistema para clínicas odontológicas: simula o novo sorriso do paciente a partir de uma foto, monta a proposta do tratamento e acompanha agenda, atendimentos e financeiro.',
        ...tela('sorria-telas', 'telas', 4), w: 5.4,
        nota: 'Na tela, a agenda, o funil de contatos, o financeiro e o estoque do SorrIA, com uma clínica de demonstração.',
        acao: { whats: true, rotulo: 'Pedir uma demonstração' },
        mais: [{ href: '/site-para-clinica-odontologica/', rotulo: 'Site para clínicas' }],
        assunto: 'uma demonstração do SorrIA para a minha clínica',
      },
      {
        id: 'fit', fora: true, grupo: 'apps', selo: 'Produto da Maintor', titulo: 'Maintor FIT', categoria: 'Aplicativo de treino e alimentação',
        texto: 'Aplicativo de treino e alimentação com a marca do profissional, painel de acompanhamento para personal trainers e nutricionistas e área para os alunos.',
        ...tela('fit-site', 'telas', 6), w: 5.4,
        acao: { href: 'https://maintorfit.com', rotulo: 'Conhecer o Maintor FIT', externo: true },
        mais: [{ href: '/sistema-para-revender/app-para-personal-trainer/', rotulo: 'Quero um app com minha marca' }],
        assunto: 'um aplicativo com a minha marca, como o Maintor FIT',
      },
      {
        id: 'cmms', grupo: 'apps', selo: 'Produto da Maintor', titulo: 'Maintor CMMS', categoria: 'Sistema de gestão de manutenção',
        texto: 'Sistema para acompanhar ordens de serviço, programar manutenções preventivas e consultar o histórico das máquinas e o estoque de peças.',
        ...tela('cmms-site'), ...anim('cmms'), w: 5.4,
        nota: 'Na tela, o site do Maintor CMMS.',
        acao: { href: 'https://maintor.com.br', rotulo: 'Conhecer o sistema', externo: true },
        assunto: 'um sistema de manutenção como o Maintor CMMS',
      },
      {
        id: 'rh', fora: true, grupo: 'apps', selo: 'Produto da Maintor', titulo: 'Maintor RH', categoria: 'Sistema de gestão de pessoas',
        texto: 'Sistema de gestão de pessoas que reúne documentos, ponto, férias e recrutamento, com relatórios para acompanhar a equipe.',
        ...tela('rh-telas', 'telas', 2), w: 5.4,
        nota: DEMO,
        acao: { href: 'https://maintor-rh.base44.app', rotulo: 'Conhecer o Maintor RH', externo: true },
        assunto: 'um sistema de RH como o Maintor RH',
      },
      {
        id: 'task', fora: true, grupo: 'apps', selo: 'Produto da Maintor', titulo: 'Maintor Task', categoria: 'Sistema de processos e qualidade',
        texto: 'Sistema para acompanhar o planejado e o executado, registrar evidências e tratar não conformidades.',
        ...tela('task-telas', 'telas', 2), w: 5.4,
        nota: DEMO,
        acao: { href: 'https://maintor-task.base44.app', rotulo: 'Conhecer o Maintor Task', externo: true },
        assunto: 'um sistema de processos como o Maintor Task',
      },
    ],
  },
  {
    id: 'problemas',
    eyebrow: 'Ala 02 · Feito para o seu caso',
    eyebrowCurto: 'Ala 02 · Seu caso', // no celular a régua cabe em uma linha
    contagem: '6 portas',
    /* 15/11 — "você conta, a gente constrói": a promessa no título, o caminho em três passos e as portas na ordem
       do que o cliente da Flow mais procura (vender, se apresentar, atrair, atender; depois a operação). Quem não
       se vê em nenhuma porta tem a saída "Meu caso é outro", direto no WhatsApp. */
    titulo: 'Você conta. A gente constrói.', // espaços sem quebra: a segunda frase fica inteira numa linha
    lead: 'Todo projeto da Ala 01 começou com uma conversa. Escolha a porta que mais parece com o seu momento e veja o que já construímos para casos assim.',
    passos: [
      { rot: 'Conversa', val: 'Você conta o que trava o seu dia.' },
      { rot: 'Proposta', val: 'Escopo, prazo e valor por escrito.' },
      { rot: 'No ar', val: 'A gente constrói, publica e ensina a usar.' },
    ],
    outro: { rotulo: 'Meu caso é outro', assunto: 'um projeto que não está na lista do site' },
    /* cada porta: objetivo → frase do visitante → o que a gente constrói → projetos no ar → página do serviço.
       `placa` é o nome curto pintado na placa da porta em 3D (cabe numa linha). */
    obras: [
      {
        id: 'p-loja', objetivo: 'Vender online', placa: 'Vender online',
        titulo: '“Vendo pelo direct e perco tempo respondendo sobre tamanho, pagamento e frete.”',
        texto: 'Uma loja sua, com catálogo, Pix, cartão e frete calculados sozinhos, e um painel para você cuidar de tudo sem depender de ninguém.',
        ...tela('bendita-produto'), foto: 'loja-moda', w: 4.6,
        nota: 'Na tela, a página de um produto da Bendita Acessórios, loja feita pela Maintor Flow.',
        acao: { href: '/loja-virtual/', rotulo: 'Ver como fica a loja' },
        mais: [{ href: '#obra-voke', rotulo: 'VOKE WEAR' }, { href: '#obra-bendita', rotulo: 'Bendita' }],
        assunto: 'vender online',
      },
      {
        id: 'p-site', objetivo: 'Apresentar minha empresa', placa: 'Minha empresa',
        titulo: '“Quando alguém pede meu site, eu só tenho o Instagram ou um PDF para enviar.”',
        texto: 'Um site que explica o que você faz, mostra o seu trabalho e leva o visitante até o seu WhatsApp ou a sua agenda.',
        ...tela('besten-servicos'), foto: 'fachada-loja', w: 4.6,
        nota: 'Na tela, o site da Besten Consultoria, feito pela Maintor Flow.',
        acao: { href: '/sites/', rotulo: 'Ver como fica o site' },
        mais: [{ href: '#obra-techtrainer', rotulo: 'Studio TechTrainer' }, { href: '#obra-ao', rotulo: 'Alves & Oliveira' }, { href: '#obra-besten', rotulo: 'Besten' }],
        assunto: 'um site para apresentar minha empresa',
      },
      {
        id: 'p-mkt', objetivo: 'Atrair novos clientes', placa: 'Novos clientes',
        titulo: '“Faço posts e anúncios, mas é difícil entender o que vira contato.”',
        texto: 'Conteúdo, vídeos e anúncios ligados a uma página, loja ou WhatsApp, para você saber de onde vem cada contato.',
        ...tela('flow-feed'), foto: 'estudio-conteudo', w: 4.0,
        nota: 'Na tela, posts autorais do perfil @maintorflow, a própria marca da Flow.',
        acao: { href: '/marketing-e-redes/', rotulo: 'Ver como funciona o marketing' },
        mais: [{ href: '#marketing', rotulo: 'Ala 03 · Marketing' }],
        assunto: 'atrair novos clientes',
      },
      {
        id: 'p-atend', objetivo: 'Automatizar o atendimento', placa: 'Atendimento',
        titulo: '“Respondo as mesmas perguntas no WhatsApp o dia inteiro.”',
        texto: 'Respostas automáticas para as perguntas de sempre, confirmação de pedido e passagem para uma pessoa quando precisa.',
        img: F + 'balcao-pedidos-640.webp', foto: 'balcao-pedidos', w: 4.6, nota: ILUSTRATIVA,
        acao: { href: '/automacao-de-atendimento/', rotulo: 'Ver como funciona a automação' },
        assunto: 'automatizar o atendimento',
      },
      /* 01/12 (recomendação aceita pelo Victor: encurtar a página em torno do diferencial): as portas de manutenção,
         RH e consultoria viraram uma só — são o mesmo pedido, "organizar a operação" — e a Ala 03 (Sistemas) saiu:
         o caminho "Sistema para minha operação" é esta porta, e o "Software com minha marca" é a porta seguinte.
         `alias` mantém os endereços antigos (/#obra-p-manut, /#sistemas…) chegando aqui. */
      {
        id: 'p-operacao', objetivo: 'Organizar a operação', placa: 'Operação',
        alias: ['obra-p-manut', 'obra-p-rh', 'obra-p-cons', 'obra-s-oficio', 'sistemas'],
        titulo: '“O controle do dia a dia está espalhado em planilhas, cadernos e arquivos diferentes.”',
        texto: 'Um sistema feito em torno do seu processo: ordens de serviço e preventivas na manutenção; documentos, ponto e férias no RH; indicadores, tarefas e materiais na consultoria.',
        ...tela('sistemas-telas', 'telas', 5), foto: 'manutencao-oficina', w: 4.6,
        nota: 'Na tela, o Maintor CMMS, o Maintor Task, o Maintor RH e o portal da Besten, com dados de demonstração.',
        acao: { href: '/sistemas-sob-medida/', rotulo: 'Ver sistemas sob medida' },
        mais: [{ href: '/para-consultorias/', rotulo: 'Ver para consultorias', apoio: true }, { href: '#obra-cmms', rotulo: 'Maintor CMMS' }, { href: '#obra-besten', rotulo: 'Besten' }, { href: 'https://maintor-rh.base44.app', rotulo: 'Maintor RH', externo: true }],
        assunto: 'organizar a operação',
      },
      {
        id: 'p-marca', objetivo: 'Vender com a minha marca', placa: 'Minha marca',
        alias: ['obra-s-revender'],
        titulo: '“Tenho um método que funciona e quero oferecer aos meus clientes com a minha marca.”',
        texto: 'Seu método vira um aplicativo com a sua marca, para oferecer aos seus clientes. É o modelo do Maintor FIT: cada profissional usa o app com o próprio nome e as próprias cores.',
        ...tela('fit-app', 'telas', 4), foto: 'consultoria-portal', w: 2.4,
        nota: 'Na tela, o Maintor FIT de um personal de demonstração, com a marca e as cores dele.',
        acao: { href: '/sistema-para-revender/', rotulo: 'Entender como lançar meu software' },
        mais: [{ href: '/guias/como-ganhar-dinheiro-com-um-sistema-do-seu-nicho/', rotulo: 'Guia do modelo comercial', apoio: true }, { href: 'https://maintorfit.com', rotulo: 'Maintor FIT', externo: true }],
        assunto: 'lançar um software com a minha marca',
      },
    ],
  },
  {
    id: 'marketing',
    eyebrow: 'Ala 03 · Marketing',
    contagem: '3 frentes',
    titulo: 'Conteúdo, vídeos e campanhas para divulgar seu negócio',
    lead: 'Conteúdo, vídeos e campanhas que levam o público até a sua loja, o seu site ou o seu WhatsApp.',
    obras: [
      /* 01/12: as três frentes viraram UMA parada (antes: conteúdo, tráfego e vídeos, uma cada). Fica a que mostra
         trabalho feito para clientes — os dois vídeos —, com o caminho para as três páginas. */
      {
        id: 'm-video', selo: 'Marketing', titulo: 'Conteúdo, tráfego e vídeos',
        alias: ['obra-m-conteudo', 'obra-m-trafego'],
        texto: 'Uma rotina de conteúdo para a sua marca, campanhas no Google e na Meta e vídeos personalizados, do roteiro à entrega.',
        img: '/midia/video/techtrainer-como-chegar-capa.webp', w: 2.9,
        /* 10/11: dois vídeos feitos pela Flow para clientes. Só a capa carrega; o vídeo baixa e toca
           quando o visitante clica (abre num player em janela) */
        videos: [
          {
            src: '/midia/video/techtrainer-como-chegar.mp4', capa: '/midia/video/techtrainer-como-chegar-capa.webp',
            titulo: 'Studio TechTrainer · Como chegar', duracao: '1min54',
            legenda: 'Feito para o site do Studio: o caminho da rua até a sala 11, com legendas e chamada para a aula experimental.',
          },
          {
            src: '/midia/video/bendita-comercial.mp4', capa: '/midia/video/bendita-comercial-capa.webp',
            titulo: 'Bendita Acessórios · comercial', duracao: '12 s',
            legenda: 'Comercial de produto para a marca, com cenas criadas com inteligência artificial.',
          },
        ],
        nota: 'Vídeos feitos pela Maintor Flow para clientes.',
        acao: { href: '/marketing-e-redes/', rotulo: 'Ver conteúdo e redes' },
        mais: [{ href: '/trafego-pago/', rotulo: 'Ver tráfego pago' }, { href: '/videos-personalizados/', rotulo: 'Ver vídeos personalizados' }],
        assunto: 'conteúdo, tráfego pago e vídeos',
      },
    ],
  },
]

/* ================================================================
   03/12/2026 — A HOME EM CAPÍTULOS (pedido do Victor: "em vez de termos destaque direto para os sites dos clientes,
   eles apareceriam somente no contexto da narrativa, para explicar tudo que fazemos na Maintor").
   A ordem, aprovada por ele:
     abertura → "Você conta. A gente constrói." (conversa → proposta → no ar, e o índice dos capítulos)
     → um capítulo por necessidade, cada um uma ala do corredor:
         01 Organizar a operação   (o diferencial: Matuura, TRDD e Besten — o quadro vira —, e o Maintor CMMS)
         02 Vender online          (VOKE WEAR, Bendita)
         03 Apresentar minha empresa (Studio TechTrainer, Alves & Oliveira)
         04 Automatizar o atendimento
         05 Vender com a minha marca (Maintor FIT, SorrIA)
         06 Atrair novos clientes  (os vídeos feitos para clientes)
     → como trabalhamos → perguntas → contato.
   Cada capítulo abre com a FRASE do cliente (o título), o que a gente constrói, a página do serviço e, só então, os
   projetos no ar como prova. No 3D, a porta daquela necessidade sobe no corredor quando o capítulo começa (antes as seis
   ficavam juntas num saguão). Os textos são os já aprovados: os das portas e as frases dos grupos de projetos.
   Os endereços antigos (#site-e-gestao, #lojas-virtuais, #problemas, #obra-p-loja…) continuam chegando ao capítulo certo.
   ================================================================ */
for (const a of FONTE) a.obras = a.obras.filter((o) => !o.fora || o.id === 'fit')
const TODAS = FONTE.flatMap((a) => a.obras)
const pega = (id, extra) => { const o = TODAS.find((x) => x.id === id); if (!o) throw new Error('obra não encontrada: ' + id); return extra ? { ...o, ...extra } : o }
const ENTRADA = FONTE.find((a) => a.id === 'problemas')
const MARKETING = FONTE.find((a) => a.id === 'marketing')
const doisDig = (n) => String(n).padStart(2, '0')

export const CAPITULOS = [
  { id: 'operacao', porta: 'p-operacao', servico: 'Sistemas sob medida', ponte: GRUPOS.gestao.lead, alias: ['site-e-gestao', 'sistemas'], obras: ['matuura', 'trdd', 'besten', 'cmms'] },
  { id: 'vender', porta: 'p-loja', servico: 'Lojas virtuais', ponte: GRUPOS.lojas.lead, alias: ['lojas-virtuais', 'projetos-clientes'], obras: ['voke', 'bendita'] },
  { id: 'empresa', porta: 'p-site', servico: 'Sites', ponte: GRUPOS.sites.lead, alias: ['sites'], obras: ['techtrainer', 'ao'] },
  { id: 'atendimento', porta: 'p-atend', servico: 'Automação', obras: [] },
  { id: 'marca', porta: 'p-marca', servico: 'Software próprio', ponte: GRUPOS.apps.lead, alias: ['sistemas-e-aplicativos', 'produtos-maintor'], obras: ['fit', 'sorria'] },
  { id: 'marketing', porta: 'p-mkt', servico: '3 frentes', ponte: MARKETING.lead, alias: [], obras: ['m-video'] },
].map((c, k) => {
  const p = pega(c.porta)
  // o Maintor FIT entra com as telas do app de um personal de demonstração (as da antiga porta "Minha marca")
  const obras = c.obras.map((id) => (id === 'fit' ? pega('fit', { fora: false, img: p.img, rolagem: p.rolagem, w: p.w, nota: p.nota }) : pega(id)))
  return {
    ...c, num: k + 1, objetivo: p.objetivo, placa: p.placa, frase: p.titulo, texto: p.texto, acao: p.acao, mais: p.mais, assunto: p.assunto, foto: p.foto,
    alias: [...new Set([...(c.alias || []), 'obra-' + p.id, ...(p.alias || [])])], obras,
  }
})

/* a frase da abertura dos capítulos. Regra do Victor (02/12): o site mostra SÓ ALGUNS projetos e não conta quantos
   existem ao todo; conta só as ferramentas de gestão que estão à vista (campo gestao.itens) — muda sozinho. */
export const NUMEROS = { ferramentas: CAPITULOS.flatMap((c) => c.obras).reduce((n, o) => n + (o.gestao?.itens.length || 0), 0) }

export const ALAS = [
  {
    id: 'trabalhos', intro: true, alias: ['problemas'],
    eyebrow: 'O que fazemos', eyebrowCurto: 'O que fazemos', contagem: `${CAPITULOS.length} caminhos`,
    titulo: ENTRADA.titulo,
    lead: `Cada projeto da Maintor começa com uma conversa sobre o que trava o seu dia. A seguir, o que a gente constrói para cada momento, com alguns dos projetos que deixamos abertos para visita: só neles são ${NUMEROS.ferramentas} ferramentas de gestão feitas sob medida para quem usa.`,
    passos: ENTRADA.passos, outro: ENTRADA.outro,
    obras: [],
  },
  ...CAPITULOS.map((c) => ({
    id: c.id, num: c.num, capitulo: c, alias: c.alias,
    eyebrow: `Ala ${doisDig(c.num)} · ${c.objetivo}`, eyebrowCurto: `Ala ${doisDig(c.num)} · ${c.placa}`, contagem: c.servico,
    titulo: c.frase, lead: c.texto,
    obras: c.obras,
  })),
]

/* As portas: uma por capítulo, no formato da sala e do 3D (a porta sobe no começo do capítulo dela). */
export const PORTAS = CAPITULOS.map((c) => ({
  ...pega(c.porta),
  obra: c.id, capitulo: c.id,
  frase: c.frase.replace(/[“”]/g, ''),
  img: `/midia/fotos/${c.foto}-960.webp`,
}))

/* Mensagem do WhatsApp: a conversa chega dizendo de onde veio e o assunto. */
export const msgWhats = (assunto) => `Olá! Vim pelo portfólio da Maintor Flow e quero conversar sobre ${assunto || 'o meu projeto'}.`
