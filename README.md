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

## Design system

`site/MASTER.md` é a fonte única de verdade: paleta (verde petróleo `#1F4747`
e profundo `#143535`, mostarda `#D4A574` só como acento pela regra 60-30-10,
creme `#FAF7F2`), tipografia (DM Serif Display itálico + Inter), espaçamento
e tokens de movimento. Nada de valor mágico fora dele.

## Conteúdo com regra

`site/src/dados.js` guarda depoimentos e telas dos sistemas. **Lista vazia =
seção não renderiza.** Nunca preencher com exemplo ou texto fictício: só
entra prova real e autorizada.

## O ecossistema dos projetos "Site com gestão"

Matuura, TRDD e Besten não são só sites: cada um tem as ferramentas de gestão
feitas para o cliente. Elas vêm do campo `gestao` de cada obra em
`site/src/obras.js` e aparecem em três lugares: na legenda (a necessidade e o
nome de todas as ferramentas), na janela "Por trás" e dentro do quadro, na faixa
que rola (site + telas de gestão). Mudou uma tela ou uma legenda? Rode
`node testes/montar-ecossistema.mjs` para refazer as faixas.

## As animações de rolagem dentro dos quadros

Os quadros dos sites tocam um vídeo do site descendo, gravado com as animações
de verdade, e o vídeo anda junto com a rolagem de quem visita. Mudou um site de
cliente? Regrave: `node testes/gravar-animacoes.mjs --so=matuura` (precisa do
`ffmpeg`). Onde o vídeo não toca, ou com economia de dados ligada, o quadro
mostra a faixa em imagem de antes (`testes/capturar-rolagem.mjs`).

## Armadilhas já pagas (não repetir)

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
