import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { medicao } from './medicao.js'
import { menuPaginas } from './menu-paginas.js'
import { diagnosticoPaginas } from './diagnostico-paginas.js'

const aqui = fileURLToPath(new URL('.', import.meta.url))

// Build fica em site/dist; o script publicar.mjs copia para a pasta do ramo gh-pages
// (onde o GitHub Pages serve), preservando CNAME, .nojekyll e index.md.
export default defineConfig({
  plugins: [react(), medicao(), diagnosticoPaginas(), menuPaginas()],
  base: '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    /* Testado e descartado: tirar o chunk `three` do modulepreload não mudou
       o FCP (mediana 460ms → 456ms em Fast 3G, dentro do ruído) e ATRASA as
       partículas, já que o canvas é visível desde o hero. O preload fica. */
    rollupOptions: {
      /* Multi-page: cada página de nicho é um HTML estático próprio (sem React,
         sem canvas), servido em /<pasta>/ pelo GitHub Pages. O Vite preserva o
         caminho relativo dos HTMLs de entrada dentro do dist. */
      input: {
        home: aqui + 'index.html',
        clinica: aqui + 'site-para-clinica-odontologica/index.html',
        modaFitness: aqui + 'loja-virtual-moda-fitness/index.html',
        casoVoke: aqui + 'casos/voke-wear/index.html',
        automacao: aqui + 'automacao-de-atendimento/index.html',
        lojaVirtual: aqui + 'loja-virtual/index.html',
        lojaInstagram: aqui + 'loja-no-instagram/index.html',
        links: aqui + 'links/index.html', // link da bio do Instagram (noindex, fora do sitemap)
        sistemaRevender: aqui + 'sistema-para-revender/index.html',
        revenderPersonal: aqui + 'sistema-para-revender/app-para-personal-trainer/index.html',
        revenderSalao: aqui + 'sistema-para-revender/sistema-para-salao-de-beleza/index.html',
        guiaNicho: aqui + 'guias/como-ganhar-dinheiro-com-um-sistema-do-seu-nicho/index.html',
        consultorias: aqui + 'para-consultorias/index.html',
        sites: aqui + 'sites/index.html',
        sistemas: aqui + 'sistemas-sob-medida/index.html',
        manutencao: aqui + 'manutencao-mensal/index.html',
        marketing: aqui + 'marketing-e-redes/index.html',
        videos: aqui + 'videos-personalizados/index.html',
        trafego: aqui + 'trafego-pago/index.html',
        trilha: aqui + 'por-onde-comecar/index.html',
        guias: aqui + 'guias/index.html',
        guiaPlataforma: aqui + 'guias/loja-propria-ou-plataforma-pronta/index.html',
        guiaCusto: aqui + 'guias/quanto-custa-uma-loja-virtual/index.html',
        guiaSumir: aqui + 'guias/se-o-desenvolvedor-sumir/index.html',
        // questionários por dor (22/12): o HTML é um marcador, a página é escrita por diagnostico-paginas.js
        diagnostico: aqui + 'diagnostico/index.html',
        diagnosticoOperacao: aqui + 'diagnostico/operacao/index.html',
        diagnosticoVender: aqui + 'diagnostico/vender/index.html',
        diagnosticoEmpresa: aqui + 'diagnostico/empresa/index.html',
        diagnosticoAtendimento: aqui + 'diagnostico/atendimento/index.html',
        diagnosticoMarca: aqui + 'diagnostico/marca/index.html',
        diagnosticoMarketing: aqui + 'diagnostico/marketing/index.html',
        privacidade: aqui + 'privacidade/index.html',
        privacidadeConecta: aqui + 'privacidade/whatsapp/index.html', // política do app Maintor Conecta (WhatsApp oficial), pedida pela Meta (15/12)
        naoEncontrada: aqui + '404.html', // página leve para endereço que não existe (30/11); o publicar.mjs não copia mais a home por cima
      },
      output: {
        /* Função, não objeto: com `{three: ['three','@react-three/*']}` o Rollup
           arrastava o React para dentro do chunk do three (fiber depende dele),
           e o modulepreload puxava ~958KB antes do primeiro pixel — anulando o
           lazy load do canvas. Aqui o 3D fica isolado de verdade. */
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('/three/') || id.includes('@react-three') || id.includes('/zustand/')) {
            return 'three'
          }
          return 'vendor' // react, react-dom, gsap, lenis
        },
      },
    },
  },
})
