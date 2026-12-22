# Site da Maintor Flow — maintorflow.com.br

Site da marca de **serviços** da MAINTOR TECNOLOGIA LTDA: sites, lojas
virtuais, marketing, automação de atendimento e sistemas sob medida para
pequenos negócios.

> ⚠️ Este repositório é público. Nada de segredo, preço fechado, dado de
> cliente ou informação interna aqui.

## Como mexer

A fonte fica em **`site/`** (Vite + React + React Three Fiber + GSAP + Lenis),
no ramo `main`. O que vai ao ar fica no ramo **`gh-pages`**, que guarda só o
build e é o único que o GitHub Pages serve. Não edite o `gh-pages` à mão: ele
é sobrescrito a cada publicação.

```bash
cd site
npm install
npm run dev            # servidor de desenvolvimento
npm run build          # gera site/dist (com prerender)
npm run publicar       # travas de conteúdo + cópia para a pasta do ramo gh-pages
                       # (../maintor-app-publicado, criada na primeira vez)
git -C ../../maintor-app-publicado add -A
git -C ../../maintor-app-publicado commit -m "deploy: … (build de <hash>)"
git -C ../../maintor-app-publicado push origin gh-pages   # GitHub Pages publica
```

O prerender e os testes de aceite usam o Playwright da máquina do Victor. Em outra
máquina, aponte para o seu: `PRERENDER_PLAYWRIGHT=file:///caminho/playwright/index.mjs npm run build`.

## Três peças que não são a home nem página de serviço

- **`site/404.html`** — página leve para endereço que não existe. É uma entrada do
  build; o `publicar.mjs` não copia mais a home por cima dela.
- **`site/privacidade/`** — o que o site guarda de quem visita. Se o site passar a
  usar cookie, medição ou outro destino para o formulário, esta página muda junto.
- **Modo lista** — na Ala 01 a pessoa pode trocar o tour 3D pela página em lista
  (a mesma versão de quem pede movimento reduzido). A escolha fica em
  `localStorage` (`flow.modo`); o `index.html` e o `App.jsx` leem a mesma chave.

## Diagnósticos (questionários por dor)

`/diagnostico/` e seis páginas, uma por capítulo da home. **Tudo o que se lê ali está em
`site/src/diagnosticos.js`**: perguntas, sequência (`se`), leitura de cada resposta, os três resultados e os
passos gratuitos. O build escreve as páginas (`diagnostico-paginas.js`) e põe a primeira pergunta nas páginas de
serviço; `src/paginas/diagnostico.js` roda o questionário.

- Link para uma publicação: `/diagnostico/<dor>/?utm_source=instagram&utm_campaign=<código do post>`.
  O código chega na mensagem do WhatsApp e no CRM.
- Só vai para o CRM quem deixa o telefone (`src/crm.js`, o mesmo caminho do formulário da home).
- Teste: `node testes/aceite-diagnostico.mjs` percorre todos os caminhos e intercepta o CRM.
- O personagem das páginas sai de `testes/renders/`: `exportar.mjs` (pose em GLB) e `renderizar.py`
  (Blender, `pip install bpy`, gratuito).

## Design system

`site/MASTER.md` é a fonte única de verdade: paleta (verde petróleo `#1F4747`
e profundo `#143535`, mostarda `#D4A574` só como acento pela regra 60-30-10,
creme `#FAF7F2`), tipografia (DM Serif Display itálico + Inter), espaçamento
e tokens de movimento. Nada de valor mágico fora dele.

## Conteúdo com regra

`site/src/dados.js` guarda depoimentos e telas dos sistemas. **Lista vazia =
seção não renderiza.** Nunca preencher com exemplo ou texto fictício: só
entra prova real e autorizada.

## A home em capítulos

Desde 03/12 a home conta o que a Maintor faz, uma necessidade por vez, e os
projetos aparecem só como exemplo dentro de cada capítulo (pedido do Victor:
nada de destaque direto para os sites dos clientes). A ordem: a abertura, "Você
conta. A gente constrói." (os três passos e o índice), seis capítulos
(Organizar a operação, Vender online, Apresentar minha empresa, Automatizar o
atendimento, Vender com a minha marca, Atrair novos clientes) e, por fim, como
trabalhamos, perguntas e contato. Tudo sai de `CAPITULOS`, no fim de
`site/src/obras.js`: o título de cada capítulo é a frase do cliente; depois
vêm o que a gente constrói, a página do serviço e os projetos no ar. No 3D, a
porta de cada necessidade sobe no corredor logo depois da cabeça do capítulo
dela (antes as seis ficavam juntas num saguão). O menu segue os mesmos
capítulos e não lista clientes pelo nome. Os endereços antigos
(`#site-e-gestao`, `#lojas-virtuais`, `#problemas`, `#obra-p-loja`…) continuam
chegando ao capítulo certo.

## O ecossistema dos projetos "Site com gestão"

Matuura, TRDD e Besten não são só sites: cada um tem as ferramentas de gestão
feitas para o cliente. Elas vêm do campo `gestao` de cada obra em
`site/src/obras.js` e aparecem em três lugares: na legenda (a necessidade e o
nome de todas as ferramentas), na janela "Por trás" e dentro do quadro, na faixa
que rola (site + telas de gestão). Mudou uma tela ou uma legenda? Rode
`node testes/montar-ecossistema.mjs` para refazer as faixas.

## As animações de rolagem dentro dos quadros

Os quadros dos sites tocam um vídeo do site descendo, gravado com as animações
de verdade, e o vídeo anda junto com a rolagem de quem visita. A gravação desce
a 240 px/s, segura a primeira dobra (a Hero) 1,6 s no começo e arranca devagar:
mais rápido que isso, as seções entram no quadro antes de as animações de
entrada do site terminarem (na TRDD saía tela preta). Na página, cada obra com
vídeo da Ala 01 tem 280 alturas de tela de rolagem (`styles.css`). Mudou um site de
cliente? Regrave: `node testes/gravar-animacoes.mjs --so=matuura` (precisa do
`ffmpeg`). Onde o vídeo não toca, ou com economia de dados ligada, o quadro
mostra a faixa em imagem de antes (`testes/capturar-rolagem.mjs`).

## O quadro que vira (projetos "Site com gestão")

Em Matuura, TRDD e Besten a leitura do quadro tem três tempos: o site na frente
(o vídeo, junto com a rolagem), a **virada** (o quadro dá meia-volta, com o
boneco empurrando a borda) e o **verso**, onde as telas de gestão param uma a
uma. Tudo fica em `site/src/Exposicao.jsx`, no bloco `ECO`: quanto de rolagem
cada tempo ocupa (`site`, `vira`, `parada`, em alturas de tela) e a duração do
giro (`dur`). A altura da obra na página acompanha essas contas em
`site/src/styles.css` (`.obra[data-anim-paradas]`): mexeu num, mexa no outro.
As posições em que o verso para saem de `testes/montar-ecossistema.mjs`
(`PARADAS` em `site/src/ecossistema.js`, arquivo gerado).

## O personagem fica em cena do começo ao fim

Não há mais revezamento entre duas figuras a cada troca de assunto:

- **Computador (janela de 1100 px ou mais):** o boneco do corredor fica em cena
  o passeio inteiro. Com um título em leitura ele anda pela faixa livre da
  direita, e `Companheiro.jsx` desenha só o balão de fala, ancorado nele
  (`window.__guiaTela`).
- **Celular:** o boneco do corredor recebe na abertura e passa a vez uma única
  vez; dali em diante o companheiro fica fixo no canto de baixo, à direita,
  sempre do mesmo tamanho. Ele pode passar por cima do fim de uma linha de
  texto (como um botão de conversa); o toque atravessa quando há um botão ou
  campo embaixo dele.

## A capa de carregamento (abertura)

Na primeira visita da sessão a página abre com uma capa que espera o 1º quadro
da galeria 3D. A capa é HTML e CSS puro no `site/index.html` (aparece antes de
qualquer JavaScript do site): o símbolo da Maintor se desenhando, uma barra de
progresso e a etapa por escrito ("Carregando o tour 3D", "Montando a galeria",
"Acendendo as luzes"; o App e a cena avançam a barra com `__flowCarga`). Ela
nunca prende ninguém: "Entrar no site" aparece em 5 s, a capa sai sozinha em
12 s sem o 3D pronto, e um erro de JavaScript também a tira. A memória
`flow.3d` (localStorage) lembra se o 3D ficou pronto: se não ficou, a visita
seguinte entra direto, sem capa. Teste: `node testes/aceite-carregando.mjs`.
Se alguém mandar print da capa parada, a etapa escrita diz onde parou.

## A luz da galeria

A claridade do corredor está num lugar só: `LUZ`, no alto de
`site/src/Exposicao.jsx` (exposição, luz ambiente, névoa, piso, teto), com os
valores antigos anotados no comentário. O quanto o fundo acalma atrás de um
título fica em `LER`, no mesmo arquivo. Texto solto sobre a cena precisa de
contraste de 4,5:1: clareou o `LER`, confira os rótulos pequenos em mostarda.

## Armadilhas já pagas (não repetir)

- **A tela do quadro e o alfa.** A tela de cada quadro escreve alfa 0 no buffer
  para o passe final entregar a cor exata do site (sem filtro de tom). No modo
  leve (nível 0, sem passe final) esse alfa ia direto para a tela do navegador:
  o quadro ficava "transparente" e o fundo verde da página somava por cima do
  site mostrado — tudo esverdeado e sem contraste. Hoje a máscara só liga quando
  existe passe final (`MASCARA`, em `site/src/acabamento.js`). Qualquer material
  novo que use `marcarTela` herda a regra.
- **Textura de vídeo vazia.** Onde há `requestVideoFrameCallback`, a
  `VideoTexture` do three só envia um quadro à placa de vídeo quando o vídeo
  apresenta um quadro novo; parado no instante 0, nunca envia e o quadro fica
  preto. O vídeo só assume a tela depois de uma busca proposital (`seeked`).
- **Vídeo sem cor declarada.** Um `.mp4` sem matriz, primárias e curva
  declaradas deixa cada navegador adivinhar a cor. O `gravar-animacoes.mjs`
  grava em BT.709 com tudo declarado.
- O `manualChunks` como objeto arrastava o React para o chunk do three.js e
  ~958KB entravam no caminho crítico. Hoje é função: `vendor` (React/GSAP) e
  `three` (3D, carregado só quando o canvas monta).
- O React Three Fiber escreve `pointer-events: auto` inline no canvas e no seu
  wrapper. Sem `#canvas-root, #canvas-root * { pointer-events: none !important }`
  o canvas cobre a página e **engole os cliques do formulário**.
- `og:image` é **JPG** de propósito: o WhatsApp não renderiza WebP em preview,
  e o link é compartilhado por lá.
- O certificado HTTPS do domínio já falhou uma vez; o conserto é rebater o
  domínio custom na API do Pages.
