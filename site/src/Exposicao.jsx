import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { criarAcabamento, marcarTela } from './acabamento.js'
import { criarBoneco } from './Boneco.js'

/* ================================================================
   A EXPOSIÇÃO (05/11/2026, v2) — a home é uma galeria em 3D que o
   visitante percorre rolando. Cada <section class="cena"> é uma ALA;
   cada <article class="obra"> é um QUADRO pendurado na parede.

   · a abertura acontece AQUI DENTRO: as peças do lockup oficial caem e
     se montam no pórtico da entrada, com a câmera já na posição da hero —
     o fim da animação é o próprio logo da fachada
   · rolando, a câmera anda pelo corredor; quando a legenda de uma obra
     está na tela, o quadro dela SE SOLTA DA PAREDE, flutua na frente de
     quem anda, virado para a câmera, e volta à parede quando se segue —
     uma de cada vez
   · o fio mostarda é a linha-guia no chão; o boneco do Victor caminha sobre ele, à frente
     (10/11 — era uma bolinha dourada; ver src/Boneco.js)
   · alas sem quadro ganham uma peça (lâminas de vidro, laço, balão)

   v3 (05/11, à noite) — o que era HTML por cima virou parte do mundo:
   · (até 14/11 um TOTEM na entrada perguntava "Qual é o seu problema?". 15/11: saiu — quem recebe o visitante
     é o boneco do Victor, acenando, com um BALÃO de fala que convida para o tour; clicar no balão começa o tour)
   · o LETREIRO pendurado sobre o corredor corre os serviços (era a faixa)
   · o SAGUÃO da Ala 2: uma porta por necessidade (sete), sobem do chão quando se
     chega; clicar numa porta leva para a SALA daquele tema (cômodo fora do
     corredor, com cortina de transição), de onde se volta ao saguão ou se
     passa para a porta seguinte — o estado da sala vive no React
   ================================================================ */

const COR = { abismo: 0x0d2626, petroleo: 0x1f4747, mostarda: 0xd4a574, creme: 0xfaf7f2, bege: 0xe6ddd0 }
/* 02/12 — GALERIA MAIS CLARA (pedido do Victor: "preciso que deixe nosso ambiente do site mais claro, ele está muito
   escuro"). As cores da marca não mudam; o que muda é a LUZ sobre elas:
     · mais luz ambiente, de teto e de reflexo, e a exposição da câmera um ponto acima;
     · a névoa é mais rala e esmaece para o petróleo-profundo (#143535), não para o quase-preto: o fundo do corredor
       continua aparecendo;
     · piso de madeira menos tingido e teto petróleo no lugar do quase-preto;
     · o modo LER (título em leitura) ainda acalma o fundo, mas não o apaga (ver LER, mais abaixo).
   Para voltar ao que era: exposicao 1.05, hemi 0.55, sol 0.5, spotA 60, spotB 42, env 0.42, nevoa 0.028,
   corNevoa COR.abismo, piso 0x2c2925, teto 0x0a1c1c. */
const LUZ = { exposicao: 1.32, hemi: 1.35, sol: 1.05, spotA: 82, spotB: 60, env: 0.9, nevoa: 0.017, corNevoa: 0x143535, piso: 0x5c544a, teto: 0x17393a, tetoLuz: 2.3 }
const PASSO = 34
const LARG = 11.5
const ALT = 7.5
const OLHO = 1.7
const suave = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/* texto desenhado num canvas vira textura (placas, balão do boneco, letreiro).
   Repinta quando as fontes do site terminam de carregar. */
function placaCanvas(w, h, desenhar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  let ultimos = []
  const pintar = (...a) => { if (a.length) ultimos = a; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); desenhar(g, c, ...ultimos); tex.needsUpdate = true }
  pintar()
  if (document.fonts) Promise.all([
    document.fonts.load('italic 80px "DM Serif Display"'), document.fonts.load('700 30px Inter'), document.fonts.load('400 30px Inter'),
  ]).then(() => pintar()).catch(() => {})
  return { tex, pintar, canvas: c }
}
function quebrar(g, texto, larg) {
  const linhas = []; let atual = ''
  for (const p of texto.split(' ')) { const t = atual ? atual + ' ' + p : p; if (g.measureText(t).width > larg && atual) { linhas.push(atual); atual = p } else atual = t }
  if (atual) linhas.push(atual)
  return linhas
}
// a foto "cobre" o retângulo (como object-fit: cover)
function cobrir(tex, aspectoAlvo) {
  const a = tex.image.width / tex.image.height
  if (a > aspectoAlvo) { tex.repeat.set(aspectoAlvo / a, 1); tex.offset.set((1 - aspectoAlvo / a) / 2, 0) }
  else { tex.repeat.set(1, a / aspectoAlvo); tex.offset.set(0, (1 - a / aspectoAlvo) / 2) }
}
// repete a textura pelo tamanho real da superfície (uma junta a cada 2,4 m na parede, réguas de 3 m no chão)
function uvEscala(geo, sx, sy) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy)
  return geo
}
const F_LETREIRO = 'italic 104px "DM Serif Display"'
const SERVICOS = ['loja virtual', 'loja no Instagram', 'site institucional', 'sistemas sob medida', 'gestão de manutenção',
  'gestão de RH', 'sistema para revender', 'automação de atendimento', 'vídeos personalizados', 'marketing e redes', 'tráfego pago']

export default function Exposicao({ intro = false, aoFimIntro, pularRef, portas = [], sala = null, aoPorta, aoTour }) {
  const hostRef = useRef(null)
  // a cena é montada uma vez; o que muda depois chega por referência
  const salaRef = useRef(sala)
  const cbRef = useRef({})
  salaRef.current = sala
  cbRef.current = { aoPorta, aoTour, aoFimIntro }
  const portasRef = useRef(portas)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    window.__flowCarga?.(0.55, 'Montando a galeria') // 03/12: a capa de carregamento mostra a etapa (index.html)
    let vivo = true
    const celular = window.innerWidth < 820 || matchMedia('(pointer: coarse)').matches

    // 06/11: o celular também ganha antialias e a densidade real da tela (até 2x) — o 1,5x deixava tudo borrado
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(LUZ.corNevoa, 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = LUZ.exposicao
    renderer.shadowMap.enabled = !celular
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(renderer.domElement)

    const cena = new THREE.Scene()
    cena.fog = new THREE.FogExp2(LUZ.corNevoa, LUZ.nevoa)
    const pmrem = new THREE.PMREMGenerator(renderer)
    cena.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture
    cena.environmentIntensity = 0.35 * LUZ.env / 0.42
    // 09/11: o reflexo passa a ser de uma galeria de verdade (foto 360° CC0, Poly Haven) — o latão e o vidro
    // refletem luz quente em vez do estúdio cinza genérico. Até ela chegar, fica o estúdio.
    /* 30/11: no celular o reflexo vem da versão de 512 px (374 KB na rede, contra 1,4 MB da de 1k) e o taco, das
       versões de 1k — juntos, cerca de 1,8 MB a menos de dados móveis. O computador segue com os arquivos de antes. */
    new RGBELoader().load(celular ? '/midia/texturas/galeria-512.hdr' : '/midia/texturas/galeria-1k.hdr', (hdr) => {
      if (!vivo) { hdr.dispose(); return }
      const env = pmrem.fromEquirectangular(hdr).texture; hdr.dispose()
      cena.environment = env; if (introAcabou) cena.environmentIntensity = INT.env
    })
    const maxAniso = renderer.capabilities.getMaxAnisotropy()
    const texLoader = new THREE.TextureLoader()
    // textura de material (CC0, Poly Haven): repete e filtra com anisotropia máxima
    const texMaterial = (url, rx, ry, srgb = false) => {
      const t = texLoader.load(url)
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = maxAniso
      if (srgb) t.colorSpace = THREE.SRGBColorSpace
      return t
    }
    /* 11/11: o alcance era 160 m num corredor de ~290 m. O que ficava além não era desenhado e, no lugar, aparecia
       a cor de fundo SEM névoa: um retângulo claro no ponto de fuga, atrás do texto em quase todas as telas. */
    const cam = new THREE.PerspectiveCamera(52, 1, 0.1, 340)
    const acab = criarAcabamento(renderer, cena, cam, { celular, exposicao: LUZ.exposicao })

    const secoes = [...document.querySelectorAll('main#conteudo > section.cena')]
    const nomes = secoes.map((s) => s.id)
    const N = Math.max(secoes.length, 2)
    const ladoAla = (i) => (i % 2 ? 1 : -1)
    const pontos = []
    for (let i = 0; i < N; i++) pontos.push(new THREE.Vector3(ladoAla(i) * 1.6, OLHO, -i * PASSO))
    pontos.push(new THREE.Vector3(0, OLHO, -N * PASSO))
    const caminho = new THREE.CatmullRomCurve3(pontos, false, 'centripetal', 0.6)
    /* 01/12: as duas folgas ao longo do caminho — para onde a câmera olha (0,012) e onde o boneco espera na abertura
       (0,02) — eram frações do caminho INTEIRO, afinadas quando a página tinha 8 seções. Com uma seção a menos o
       corredor encurtou e as duas encolheram em metros: o boneco da abertura ficou mais perto e maior, e a câmera
       olhava para um ponto mais próximo. Agora valem os mesmos metros de antes, tenha a página quantas seções tiver. */
    const FOLGA_OLHAR = 0.012 * 8 / N, FOLGA_BONECO = 0.02 * 8 / N

    // 06/11: paredes e chão com acabamento. 09/11: materiais fotografados (CC0, Poly Haven) —
    // reboco com relevo e brilho variável; piso de taco espinha-de-peixe com veio, relevo e verniz.
    // A cor da parede continua a da marca: o reboco entra como variação por cima dela.
    const texParede = (() => {
      const W = 512, H = 2048
      const c = document.createElement('canvas'); c.width = W; c.height = H
      const g = c.getContext('2d')
      const pintar = (reboco) => {
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
        g.fillStyle = '#1F4747'; g.fillRect(0, 0, W, H)
        if (reboco) {
          g.globalAlpha = 0.5; g.globalCompositeOperation = 'overlay'
          for (let y = 0; y < H; y += W) g.drawImage(reboco, 0, y, W, W) // um ladrilho a cada 2,4 m
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
        }
        const gr = g.createLinearGradient(0, 0, 0, H)
        gr.addColorStop(0, 'rgba(0,0,0,.16)'); gr.addColorStop(0.25, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.12)') // 02/12: sombra de teto e de rodapé mais leve
        g.fillStyle = gr; g.fillRect(0, 0, W, H)
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 3, H); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(3, 0, 2, H)
        const yR = H * (1 - 1.05 / ALT)
        g.fillStyle = 'rgba(212,165,116,.26)'; g.fillRect(0, yR, W, 5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, yR + 5, W, 4)
      }
      pintar(null)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = maxAniso
      const img = new Image()
      img.onload = () => { if (vivo) { pintar(img); t.needsUpdate = true } }
      img.src = '/midia/texturas/reboco-cor-1k.webp'
      return t
    })()
    // a parede: UV = 2,4 m por 7,5 m → o relevo repete 1 x 3,1 para ficar quadrado
    const matParede = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: texParede, roughness: 1,
      normalMap: texMaterial('/midia/texturas/reboco-normal-1k.webp', 1, ALT / 2.4), normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: texMaterial('/midia/texturas/reboco-rugosidade-1k.webp', 1, ALT / 2.4),
    })
    // o chão: UV = 3 m; o taco da foto cobre ~2 m → repete 1,5. Tingido para madeira escura (não briga com os quadros)
    const matChao = new THREE.MeshPhysicalMaterial({
      color: LUZ.piso, map: texMaterial(celular ? '/midia/texturas/taco-cor-1k.webp' : '/midia/texturas/taco-cor-2k.webp', 1.5, 1.5, true),
      normalMap: texMaterial(celular ? '/midia/texturas/taco-normal-1k.webp' : '/midia/texturas/taco-normal-2k.webp', 1.5, 1.5), normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: texMaterial('/midia/texturas/taco-rugosidade-1k.webp', 1.5, 1.5), roughness: 1.7, metalness: 0, envMapIntensity: 0.24, specularIntensity: 0.3,
    })
    const matTeto = new THREE.MeshStandardMaterial({ color: LUZ.teto, roughness: 1 })
    const matLatao = new THREE.MeshStandardMaterial({ color: COR.mostarda, roughness: 0.3, metalness: 0.9 })
    // rodapés e quinas das divisórias: somem no modo LER (11/11). Só escurecer não basta — metal polido visto de
    // raspão reflete o foco do boneco mesmo preto (um risco claro atrás dos rótulos pequenos); por isso esmaecem
    const matLataoArq = matLatao.clone(); matLataoArq.transparent = true
    const matLuzTeto = new THREE.MeshStandardMaterial({ color: COR.bege, emissive: COR.bege, emissiveIntensity: LUZ.tetoLuz, roughness: 1 })
    const matFio = new THREE.MeshStandardMaterial({ color: COR.mostarda, emissive: COR.mostarda, emissiveIntensity: 1.4, roughness: 0.6 })
    const matVidro = new THREE.MeshPhysicalMaterial({ color: COR.creme, roughness: 0.08, transmission: 0.85, thickness: 0.6, ior: 1.45, transparent: true, opacity: 0.9 })
    const matCreme = new THREE.MeshPhysicalMaterial({ color: COR.creme, emissive: COR.creme, emissiveIntensity: 0.14, roughness: 0.35, metalness: 0.05, clearcoat: 0.6 })
    // o pórtico tem material próprio: no celular ele esmaece enquanto um quadro está na frente dele
    const matLataoL = matLatao.clone(); matLataoL.transparent = true; matCreme.transparent = true

    const COMP = N * PASSO + PASSO
    const zMeio = -COMP / 2 + PASSO / 2
    const chao = new THREE.Mesh(uvEscala(new THREE.PlaneGeometry(LARG, COMP), LARG / 3, COMP / 3), matChao)
    chao.rotation.x = -Math.PI / 2; chao.position.set(0, 0, zMeio); chao.receiveShadow = true; cena.add(chao)
    const teto = new THREE.Mesh(new THREE.PlaneGeometry(LARG, COMP), matTeto)
    teto.rotation.x = Math.PI / 2; teto.position.set(0, ALT, zMeio); cena.add(teto)
    for (const lado of [-1, 1]) {
      const p = new THREE.Mesh(uvEscala(new THREE.PlaneGeometry(COMP, ALT), COMP / 2.4, 1), matParede)
      p.rotation.y = lado > 0 ? -Math.PI / 2 : Math.PI / 2
      p.position.set(lado * LARG / 2, ALT / 2, zMeio); p.receiveShadow = true; cena.add(p)
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, COMP), matLataoArq)
      r.position.set(lado * (LARG / 2 - 0.03), 0.06, zMeio); cena.add(r)
    }
    // 11/11: o fim do corredor é uma parede (antes ficava aberto para a cor de fundo)
    const paredeFim = new THREE.Mesh(uvEscala(new THREE.PlaneGeometry(LARG, ALT), LARG / 2.4, 1), matParede)
    paredeFim.position.set(0, ALT / 2, zMeio - COMP / 2 + 0.05); cena.add(paredeFim)
    // 09/11: cada luminária ganha um halo suave no teto (o brilho de luz real, sem custo de pós-processo)
    const texHalo = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64
      const g = c.getContext('2d'), gr = g.createRadialGradient(128, 32, 0, 128, 32, 128)
      gr.addColorStop(0, 'rgba(255,240,215,.55)'); gr.addColorStop(0.35, 'rgba(255,236,205,.16)'); gr.addColorStop(1, 'rgba(255,236,205,0)')
      g.setTransform(1, 0, 0, 0.25, 0, 24); g.fillStyle = gr; g.fillRect(0, 0, 256, 256)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
    })()
    const matHalo = new THREE.MeshBasicMaterial({ map: texHalo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })
    // 11/11: num material ADITIVO a névoa leva ao preto, não à cor da névoa (senão cada halo distante soma um pouco de verde)
    matHalo.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tfloat fogHalo = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n\tgl_FragColor.rgb *= 1.0 - fogHalo;\n#endif')
    }
    matHalo.customProgramCacheKey = () => 'halo-nevoa-preta'
    const luzesTeto = []
    for (let i = 0; i < N * 2; i++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(LARG * 0.5, 0.05, 0.18), matLuzTeto)
      l.position.set(0, ALT - 0.03, -i * PASSO / 2 + 2); cena.add(l)
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(LARG * 0.95, 2.4), matHalo)
      halo.rotation.x = Math.PI / 2; halo.position.set(0, ALT - 0.06, l.position.z); cena.add(halo)
      luzesTeto.push([l, halo])
    }
    const DIV = LARG * 0.3
    const divisorias = [] // (11/11) guardadas para esconder por distância, como as luminárias e os quadros
    for (let i = 0; i < N - 1; i++) {
      const lado = -ladoAla(i + 1)
      const d = new THREE.Mesh(new THREE.BoxGeometry(DIV, ALT, 0.35), matParede)
      d.position.set(lado * (LARG / 2 - DIV / 2), ALT / 2, -i * PASSO - 27)
      d.castShadow = !celular; d.receiveShadow = true; cena.add(d)
      const q = new THREE.Mesh(new THREE.BoxGeometry(0.06, ALT, 0.37), matLataoArq)
      q.position.set(lado * (LARG / 2 - DIV), ALT / 2, d.position.z); cena.add(q)
      divisorias.push(d, q)
    }

    const fioCurva = new THREE.CatmullRomCurve3(pontos.map((p) => new THREE.Vector3(p.x, 0.03, p.z)), false, 'centripetal', 0.6)
    cena.add(new THREE.Mesh(new THREE.TubeGeometry(fioCurva, 240, 0.025, 8, false), matFio))
    // 10/11: o guia do passeio é o boneco do Victor (no lugar da bolinha). Leva o brilho dela:
    // a mesma luz mostarda e um halo no chão sob os pés.
    const guia = criarBoneco({ altura: celular ? 0.9 : 1, celular })
    // a luz fica do lado de quem olha (não dentro do corpo): ilumina o rosto e o chão em volta
    const luzGuia = new THREE.PointLight(0xffe2bd, 5.5, 7, 2); cena.add(luzGuia)
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40), new THREE.MeshBasicMaterial({
      map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(212,165,116,.85)'); r.addColorStop(1, 'rgba(212,165,116,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx })(),
      transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    }))
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.012; guia.raiz.add(halo)
    guia.raiz.scale.setScalar(0.001); cena.add(guia.raiz)
    if (navigator.webdriver) window.__guia = guia.raiz // só para a bateria de aceite (robôs): conferir que ele anda
    window.__guiaEmCena = () => 1 - bonecoSome // 0..1: quanto do boneco do corredor está em cena (o companheiro só entra quando ele sai)
    /* 02/12: onde o boneco do corredor está NA TELA (px) — o Companheiro.jsx ancora nele o balão de fala de cada parte.
       null quando ele não está em cena (ou está atrás da câmera). */
    const telaG = new THREE.Vector3()
    window.__guiaTela = () => {
      if (bonecoSome > 0.5 || modo === 'sala') return null
      const vw = host.clientWidth || window.innerWidth, vh = host.clientHeight || window.innerHeight, alt = guia.altura * guia.raiz.scale.x
      telaG.copy(guia.raiz.position).project(cam); if (telaG.z > 1) return null
      const x = (telaG.x + 1) / 2 * vw, y1 = (1 - telaG.y) / 2 * vh
      telaG.copy(guia.raiz.position); telaG.y += alt; telaG.project(cam)
      const y0 = (1 - telaG.y) / 2 * vh, h = y1 - y0
      return h > 30 ? { x, y0, y1, larg: h * 0.5 } : null
    }
    if (navigator.webdriver) window.__passeio = () => ({ emCena: 1 - bonecoSome, escala: guia.raiz.scale.x, vendo: vendoObra, lugar: verK, parede: paredePeso, altura: guia.altura, virando: virandoAgora, extra: frenteExtra }) // só para os aceites
    /* 27/11: o que o 3D ocupa na tela agora (portas de pé, esculturas das alas, quadro em leitura), em retângulos de px.
       O companheiro (Companheiro.jsx) consulta isto 4× por segundo para não parar em cima de uma peça. */
    const cxO = new THREE.Box3(), vO = new THREE.Vector3()
    window.__expoOcupado = () => {
      const out = [], vw = window.innerWidth, vh = window.innerHeight
      const add = (g) => {
        if (!g?.visible) return
        cxO.setFromObject(g); if (cxO.isEmpty()) return
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, frente = 0
        for (let i = 0; i < 8; i++) {
          vO.set(i & 1 ? cxO.max.x : cxO.min.x, i & 2 ? cxO.max.y : cxO.min.y, i & 4 ? cxO.max.z : cxO.min.z).project(cam)
          if (vO.z < 1) frente++
          const x = (vO.x + 1) / 2 * vw, y = (1 - vO.y) / 2 * vh
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
        }
        if (frente < 8 || x1 < 0 || x0 > vw || y1 < 0 || y0 > vh) return
        out.push({ x0, y0, x1, y1 })
      }
      for (const p of portas3d) add(p.g)
      for (const g of pecasAla) if (Math.abs(g.position.z - cam.position.z) < 30) add(g)
      for (const o of obras) if (o.fs > 0.2) add(o.grupo)
      return out
    }
    // 11/11: sonda da limpeza visual (só robôs) — testes/aceite-limpeza.mjs lê daqui os objetos da cena e projeta os retângulos de tela.
    // Só as classes usadas, nunca o módulo THREE inteiro: passar o módulo como valor desliga o tree-shaking (+45 KB em gzip)
    if (navigator.webdriver) window.__expoSonda = () => ({ T: { Raycaster: THREE.Raycaster, Vector2: THREE.Vector2, Vector3: THREE.Vector3, Box3: THREE.Box3, AdditiveBlending: THREE.AdditiveBlending }, cam, cena, lockup, matCreme, balao, portas3d, obras, guia, pecasAla, prog, ler, lado, get caixaLetreiro() { return letreiroAtual.grupo } })
    const guiaPos = new THREE.Vector3(), guiaAnt = new THREE.Vector3(), guiaTan = new THREE.Vector3(), guiaDelta = new THREE.Vector3()
    /* 01/12 — O PASSEIO DO BONECO (pedido do Victor: "que fique nítido o passeio dele no museu, e visualizando os
       trabalhos feitos"). Ele fica NO CORREDOR o passeio inteiro, mais perto de quem anda e um pouco maior, e:
         · entre um trabalho e outro, caminha no fio, à frente da câmera;
         · quando um quadro se solta da parede, vai até o pé do quadro, vira o corpo para ele, ergue o rosto,
           mostra com o braço e fica olhando (Boneco.js: encarar, mostrar, admirar);
         · sai de cena só enquanto um título é lido (quem fala ali é o companheiro, em primeiro plano) e, no
           celular, com a legenda de uma obra aberta (ela cobre o chão onde ele estaria).
       PASSEIO.frente = metros à frente da câmera; .escala = tamanho no passeio (1 = o da abertura no computador). */
    const PASSEIO = { frente: 4.7, escala: 1.28, recuo: 0.55, meiaLarg: 0.33, lados: [0.42, 0.12, -0.2, -0.5, -0.85], palco: 0.3 } // palco: quanto ele cresce com um título em leitura (02/12)
    const fioCompr = fioCurva.getLength()
    const verPos = new THREE.Vector3(), verAlvo = new THREE.Vector3(), verTmp = new THREE.Vector3()
    let verObra = null, verK = 0, verEm = 0, verPeso = 0, chegouEm = -1, mostrarAte = 0, escPasseio = 1, paredePeso = 0, vendoObra = null
    let guiaComecou = false, virandoAgora = false, frenteExtra = 0
    const fundoV = new THREE.Vector3()

    const hemi = new THREE.HemisphereLight(0xe9f1ee, 0x2e4c49, LUZ.hemi); cena.add(hemi) // 02/12: o chão devolve petróleo, não preto
    const sol = new THREE.DirectionalLight(0xfff3e4, LUZ.sol); cena.add(sol); cena.add(sol.target)
    const spotA = new THREE.SpotLight(0xfff1dc, LUZ.spotA, 26, Math.PI / 5, 0.5, 1.6)
    const spotB = new THREE.SpotLight(0xfff1dc, LUZ.spotB, 26, Math.PI / 5, 0.6, 1.6)
    spotA.castShadow = !celular; spotA.shadow.mapSize.set(1024, 1024); spotA.shadow.bias = -0.0005; spotA.shadow.radius = 4
    for (const s of [spotA, spotB]) { cena.add(s); cena.add(s.target) }
    const luzPortico = new THREE.SpotLight(0xfff1dc, 140, 30, Math.PI / 6, 0.5, 1.4)
    luzPortico.position.set(1.2, ALT - 0.1, -14); luzPortico.target.position.set(1.2, 5.2, -24)
    cena.add(luzPortico); cena.add(luzPortico.target)
    const retratoIni = window.innerWidth < window.innerHeight
    /* 11/11 — ABERTURA NO CELULAR (limpeza visual, Fase 1): "uma coisa por vez". Na primeira tela em pé,
       cada elemento tem a sua faixa e nenhum passa atrás do texto:
         · no alto, entre o cabeçalho e o título: o letreiro e, logo abaixo, o logo 3D (mais perto e menor)
         · no meio: título, proposta e as duas ações, sobre o corredor escurecido (modo LER)
         · embaixo, à direita: o boneco inteiro, esperando ao lado do fio
       Para isso quem chega OLHA PARA CIMA, para o pórtico (a câmera inclina ~10°); quando a rolagem
       começa, o olhar desce, o boneco vem para o fio e o passeio segue como antes. As posições são
       ângulos (frações da altura da tela), então valem de 664 a 844 px de altura. */
    const ABRE = { inclina: 0.235, nevoa: 0.03, logoD: 10, logoY: 6.19, logoLarg: 3.5, letD: 8, letY: 6.06, letLarg: 2.95, letAlt: 0.46, bonecoFrente: 0.8, bonecoLado: 0.6, bonecoProf: 6 }
    const p0 = caminho.getPointAt(0), dir0 = caminho.getPointAt(0.012).sub(p0).setY(0).normalize()
    const INT = { hemi: LUZ.hemi, sol: LUZ.sol, spotA: LUZ.spotA, spotB: LUZ.spotB, portico: retratoIni ? 55 : 140, fio: 1.4, env: LUZ.env } // portico: ver posicionarLockup
    let luzBaixa = false // as luzes estão rebaixadas pelo modo LER (ver aplicarLer)
    // a abertura começa no escuro: a luz da galeria (foto 360°) acende junto com as outras
    if (intro) cena.environmentIntensity = 0.04
    if (intro) { hemi.intensity = 0.06; sol.intensity = 0; spotA.intensity = 0; spotB.intensity = 0; luzPortico.intensity = 0; matFio.emissiveIntensity = 0.05 }

    // o pórtico (lockup oficial) e a abertura dentro dele
    const lockup = new THREE.Group(); cena.add(lockup)
    const esc = 8 / 940
    lockup.scale.set(esc, -esc, esc)
    lockup.position.set(-470 * esc + 1.2, 300 * esc + 3.6, -24)
    // no retrato o logo vem para perto do teto, logo depois da entrada, e encolhe: cabe na faixa livre acima do título
    let lockupCaixa = null, lockupGiro = 0
    /* 26/11 ("limpar e dar palco"): o logo 3D se monta na abertura e depois sobe e sai de cena — a marca fica só no
       cabeçalho (eram dois logos na mesma tela). Sem a animação de abertura (visita repetida), ele nem aparece. */
    let lockupFora = !intro
    const alvoLogo = new THREE.Vector3()
    const posicionarLockup = () => {
      // a luminária do teto que ficaria logo abaixo do logo (lida como um risco cinza) sai no retrato
      luzesTeto[1]?.forEach((o) => { o.visible = !(cam.aspect < 1) })
      /* 12/11 (Fase 5): o letreiro e o foco do pórtico seguem a orientação ATUAL (antes ficavam presos à
         do carregamento: virar o aparelho deixava o letreiro do computador atrás do título do celular) */
      const retr = cam.aspect < 1
      letreiroAtual = letreiros[retr ? 0 : 1]
      for (const lt of letreiros) lt.grupo.visible = lt === letreiroAtual
      INT.portico = retr ? 55 : 140
      if (introAcabou && !luzBaixa) luzPortico.intensity = INT.portico
      if (lockupFora) lockup.visible = false
      if (!lockupCaixa) return
      if (cam.aspect < 1) {
        const e = ABRE.logoLarg / lockupCaixa.larg
        alvoLogo.copy(p0).addScaledVector(dir0, ABRE.logoD).setY(ABRE.logoY)
        lockupGiro = Math.atan2(-dir0.x, -dir0.z) // de frente para quem chega
        lockup.scale.set(e, -e, e)
        lockup.position.set(alvoLogo.x - lockupCaixa.cx * e * Math.cos(lockupGiro), alvoLogo.y + lockupCaixa.cy * e, alvoLogo.z + lockupCaixa.cx * e * Math.sin(lockupGiro))
        luzPortico.position.copy(alvoLogo).addScaledVector(dir0, -4.5).setY(ALT - 0.1); luzPortico.target.position.copy(alvoLogo)
      } else {
        lockupGiro = 0
        lockup.scale.set(esc, -esc, esc)
        lockup.position.set(-470 * esc + 1.2, 300 * esc + 3.6, -24)
        luzPortico.position.set(1.2, ALT - 0.1, -14); luzPortico.target.position.set(1.2, 5.2, -24)
      }
    }
    let introTl = null, renderizou = false, introAcabou = !intro, quadrosDesenhados = 0
    // o boneco, o balão e o letreiro só entram depois que o logo se monta (antes disputavam a tela com a abertura)
    const entrada = { v: intro ? 0 : 1 }
    const terminarIntro = () => {
      introAcabou = true
      // pulou no meio: o logo vai direto para a forma final — a fachada fica idêntica ao fim da animação
      if (introTl) { const tl = introTl; introTl = null; tl.eventCallback('onComplete', null); tl.progress(1).kill() }
      gsap.to(hemi, { intensity: INT.hemi, duration: 0.6 }); gsap.to(sol, { intensity: INT.sol, duration: 0.6 })
      gsap.to(spotA, { intensity: INT.spotA, duration: 0.6 }); gsap.to(spotB, { intensity: INT.spotB, duration: 0.6 })
      gsap.to(luzPortico, { intensity: INT.portico, duration: 0.6 }); gsap.to(matFio, { emissiveIntensity: INT.fio, duration: 0.6 })
      gsap.to(cena, { environmentIntensity: INT.env, duration: 0.9 })
      gsap.to(entrada, { v: 1, duration: 1.3, ease: 'power3.out', delay: 0.15 })
      if (!lockupFora) gsap.to(lockup.position, { y: lockup.position.y + 6, duration: 1.2, delay: 0.7, ease: 'power2.in', onComplete: () => { lockupFora = true; lockup.visible = false } })
      cbRef.current.aoFimIntro?.()
    }
    if (pularRef) pularRef.current = terminarIntro
    fetch('/midia/marca/maintor-lockup-pecas.svg').then((r) => r.text()).then((txt) => {
      if (!vivo) return
      const pecas = {}
      for (const p of new SVGLoader().parse(txt).paths) {
        const id = p.userData?.node?.id
        if (!id || id === 'divisor') continue
        const geo = new THREE.ExtrudeGeometry(SVGLoader.createShapes(p), { depth: 18, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1, bevelSegments: 2, curveSegments: 8 })
        geo.computeBoundingBox()
        const bb = geo.boundingBox, cx = (bb.min.x + bb.max.x) / 2, base = bb.max.y
        geo.translate(-cx, -base, 0)
        const m = new THREE.Mesh(geo, ['arco', 'bolinha', 'ponto'].includes(id) ? matLataoL : matCreme)
        m.position.set(cx, base, 0); m.castShadow = !celular
        lockup.add(m); pecas[id] = m
      }
      // a caixa do logo (em unidades do SVG, com as peças no lugar final) serve para centrar e dimensionar no retrato
      const cx0 = new THREE.Box3()
      for (const m of lockup.children) cx0.union(m.geometry.boundingBox.clone().translate(m.position))
      lockupCaixa = { cx: (cx0.min.x + cx0.max.x) / 2, cy: (cx0.min.y + cx0.max.y) / 2, larg: cx0.max.x - cx0.min.x }
      posicionarLockup()
      if (!intro || introAcabou) return
      const W = (k) => pecas[k]
      for (let i = 0; i < 7; i++) { const l = W('wm-' + i); l.userData.y0 = l.position.y; l.position.y -= 420 + i * 60; l.rotation.z = (i % 2 ? 1 : -1) * 0.45 }
      W('simbolo').scale.set(1, 0.001, 1)
      W('arco').scale.set(0.001, 1, 1)
      W('bolinha').scale.setScalar(0.001)
      for (let i = 0; i < 4; i++) { const f = W('fl-' + i); f.userData.y0 = f.position.y; f.position.y += 70; f.scale.setScalar(0.001) }
      const pt = W('ponto'), bol = W('bolinha')
      const ptFinal = pt.position.clone()
      pt.position.copy(bol.position); pt.scale.setScalar(0.001)

      introTl = gsap.timeline({ paused: true, delay: 0.5, onComplete: () => { introTl = null; terminarIntro() } })
      if (renderizou) introTl.play()
      introTl.to(luzPortico, { intensity: INT.portico, duration: 0.8, ease: 'power2.out' }, 0)
      for (let i = 0; i < 7; i++) {
        const l = W('wm-' + i)
        introTl.to(l.position, { y: l.userData.y0, duration: 0.95, ease: 'bounce.out' }, 0.2 + i * 0.075)
        introTl.to(l.rotation, { z: 0, duration: 0.8, ease: 'back.out(2)' }, 0.2 + i * 0.075)
      }
      introTl.to(W('simbolo').scale, { y: 1, duration: 0.9, ease: 'elastic.out(1, 0.55)' }, 0.4)
      introTl.to(W('arco').scale, { x: 1, duration: 0.55, ease: 'power3.out' }, 1.0)
      introTl.to(pt.scale, { x: 1, y: 1, z: 1, duration: 0.25, ease: 'back.out(3)' }, 1.4)
      const saltos = [{ x: -40, y: 175 }, { x: 300, y: 185 }, { x: ptFinal.x, y: ptFinal.y }]
      let t0 = 1.65, de = { x: bol.position.x, y: bol.position.y }
      saltos.forEach((s, i) => {
        const dur = 0.42, altura = [150, 120, 120][i], est = { t: 0 }, ini = { ...de }
        introTl.to(est, { t: 1, duration: dur, ease: 'none', onUpdate: () => { pt.position.x = ini.x + (s.x - ini.x) * est.t; pt.position.y = ini.y + (s.y - ini.y) * est.t - Math.sin(Math.PI * est.t) * altura; pt.rotation.z = -est.t * Math.PI * 2 } }, t0)
        introTl.to(pt.scale, { x: 1.35, y: 0.7, duration: 0.08 }, t0 + dur - 0.02)
        introTl.to(pt.scale, { x: 1, y: 1, duration: 0.18, ease: 'back.out(3)' }, t0 + dur + 0.06)
        de = { x: s.x, y: s.y }; t0 += dur + 0.12
      })
      introTl.to(bol.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: 'back.out(3)' }, 1.9)
      for (let i = 0; i < 4; i++) {
        const f = W('fl-' + i)
        introTl.to(f.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2)' }, 2.1 + i * 0.07)
        introTl.to(f.position, { y: f.userData.y0, duration: 0.55, ease: 'power3.out' }, 2.1 + i * 0.07)
      }
      introTl.to(hemi, { intensity: INT.hemi, duration: 0.9, ease: 'power2.inOut' }, 3.0)
      introTl.to(sol, { intensity: INT.sol, duration: 0.9 }, 3.0)
      introTl.to(cena, { environmentIntensity: INT.env, duration: 1.1 }, 3.0)
      introTl.to(spotA, { intensity: INT.spotA, duration: 0.7 }, 3.15)
      introTl.to(spotB, { intensity: INT.spotB, duration: 0.7 }, 3.35)
      introTl.to(matFio, { emissiveIntensity: INT.fio, duration: 1.1, ease: 'power2.out' }, 3.2)
      introTl.to({}, { duration: 0.5 }, 3.9)
    })

    // as obras
    const loader = new THREE.TextureLoader()
    const toque = matchMedia('(pointer: coarse)').matches
    const obras = [...document.querySelectorAll('article.obra[data-img]')].map((el) => ({
      // no computador a HD (1920 px); no celular a de 1280 (06/11: a de 720 ficava borrada na tela 2x)
      el, src: (celular ? el.dataset.imgHd?.replace('-1920.webp', '-1280.webp') : el.dataset.imgHd) || el.dataset.img, w: parseFloat(el.dataset.w || '5'), lado: parseInt(el.dataset.lado || '1', 10),
      // (12/11) quadros que rolam não trocam para a HD: a faixa que rola já chega quando eles se aproximam
      hd: celular && !el.dataset.rolagem ? el.dataset.imgHd : null, tela: null,
      rol: el.dataset.rolagem ? { base: el.dataset.rolagem, modo: el.dataset.rolagemModo || 'pagina', n: parseInt(el.dataset.rolagemN || '0', 10), tex: null, carregando: false, falhou: false, t: 0, frac: 0, janela: 1 } : null,
      // 01/12: o vídeo do site descendo com as animações (ver `anim` em obras.js e o bloco VÍDEO, mais abaixo)
      anim: el.dataset.anim ? { base: el.dataset.anim, parte: parseFloat(el.dataset.animParte || '1'), salto: (el.dataset.animSalto || '').split(',').map(Number)[celular ? 1 : 0] || 0, estado: 'nada', video: null, tex: null, ativo: false, t: 0, naFaixa: false,
        paradas: el.dataset.animParadas ? (el.dataset.animParadas.split('|')[celular ? 1 : 0] || '').split(',').map(Number).filter((v) => v > 0) : null } : null,
      // 02/12: o quadro que VIRA (ver ECO): giro 0 = o site à mostra, 1 = o verso, com as ferramentas de gestão
      giro: 0, noVerso: false, verso: null, versoMalha: null, vFrac: 0, viraMarca: false, jan: null,
      grupo: new THREE.Group(), parede: { pos: new THREE.Vector3(), quat: new THREE.Quaternion() }, topo: 0, alt: 1, f: 0, fs: 0, ws: 0, foco: false, ps: 1,
    }))
    /* 12/11 — TELAS QUE ROLAM. Quadros com data-rolagem mostram o site (ou o sistema) andando: na parede, a primeira
       tela; perto, baixa a faixa alta (testes/capturar-rolagem.mjs); em leitura, a faixa corre dentro do quadro —
       "pagina" desce devagar, com pausa no topo e no fim; "telas" passa de uma tela para a outra. Longe, a faixa é
       descartada e volta a primeira tela (um celular não aguenta todas na memória). */
    const ROL = { vel: 0.22, pausaTopo: 1.8, pausaFim: 1.6, volta: 1.4, segura: 2.6, desliza: 0.8 }
    for (const o of obras) { o.eco = !!(o.rol && o.anim?.paradas && o.anim.paradas.length > 1); o.longa = !!(o.rol && !o.eco && o.el.closest('.cena-capitulo')) }
    /* 02/12 — O QUADRO VIRA (pedido do Victor: "nas trocas das telas, quando formos mostrar as ferramentas que
       construímos por trás, precisamos ser mais lentos no scroll e ter uma animação na tela — pode ser o nosso
       personagem virando o quadro e mostrando o que foi construído por trás do site").
       Nos projetos "Site com gestão" a leitura do quadro tem três tempos, e a página dá a cada um o seu trecho de
       rolagem (styles.css: a obra fica mais alta conforme o número de telas de gestão):
         1. SITE    — a frente do quadro: a gravação do site descendo, junto com a rolagem;
         2. VIRADA  — o boneco empurra a borda e o quadro GIRA no eixo (meia-volta): atrás dele está o que a empresa
                      usa por dentro. A virada é uma animação com tempo próprio (ECO.dur), disparada pela rolagem —
                      rolar depressa não a atropela; rolar de volta desvira;
         3. VERSO   — as ferramentas de gestão, uma tela por vez: cada uma PARA no quadro (ECO.segura da parada) e só
                      então desliza para a seguinte.
       site / vira / parada = quanto de rolagem cada tempo ocupa, em alturas de tela. */
    /* 03/12 (pedido do Victor: "a Hero da Matuura está passando muito rápido"): o site ganha 1,8 alturas de tela de
       rolagem (era 0,7 — o vídeo inteiro passava em menos de uma tela), a virada 0,4 e cada tela de gestão 0,45. */
    const ECO = { site: 1.8, vira: 0.4, parada: 0.45, dur: 1.15, segura: 0.5 }
    const eixoY = new THREE.Vector3(0, 1, 0), giroQ = new THREE.Quaternion()
    const criarVerso = (o) => {
      const r = o.rol, tv = r.tex.clone(); tv.needsUpdate = true
      o.vFrac = o.anim.paradas[0]; tv.offset.set(0, (1 - r.janela) * (1 - o.vFrac))
      if (!o.versoMalha) {
        // a mesma tela da frente (cor exata, sem névoa), de costas, rente ao fundo da moldura
        o.versoMalha = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), marcarTela(new THREE.MeshBasicMaterial({ map: tv, toneMapped: false, fog: false })))
        o.versoMalha.rotation.y = Math.PI; o.versoMalha.position.z = -0.0915; o.grupo.add(o.versoMalha)
      } else { o.versoMalha.material.map = tv; o.versoMalha.material.needsUpdate = true; o.versoMalha.visible = true }
      o.verso = o.versoMalha
    }
    const soltarVerso = (o) => {
      if (!o.verso) return
      o.verso.material.map?.dispose(); o.verso.material.map = null; o.verso.visible = false; o.verso = null
    }
    const viraPara = (o, verso) => {
      if (o.noVerso === verso) return
      o.noVerso = verso; o.viraMarca = true; if (o.anim) o.anim.naFaixa = verso
      o.el.classList.toggle('no-verso', verso)
      window.dispatchEvent(new CustomEvent('flow:virar', { detail: { id: o.el.id, verso } }))
    }
    const rolarEco = (o, f, dt, k) => {
      const r = o.rol, a = o.anim, par = a.paradas, m = par.length
      const R = ECO.site + ECO.vira + ECO.parada * (m - ECO.segura), V = ECO.site / R, G = (ECO.site + ECO.vira) / R
      // 1. a frente: o vídeo do site (ou, sem vídeo, o trecho do site na faixa em imagem), na posição da leitura
      const kS = Math.min(1, k / V), mat = o.tela.material
      if (podeVideo && a.estado === 'pronto') {
        a.ativo = true
        if (mat.map !== a.tex) { mat.map = a.tex; mat.needsUpdate = true }
        const v = a.video, alvoT = kS * Math.max(0, (v.duration || 0) - 0.08)
        a.t += (alvoT - a.t) * Math.min(1, dt * 6)
        if (!v.seeking && Math.abs(v.currentTime - a.t) > 0.03) v.currentTime = a.t
      } else if (r.tex) {
        if (mat.map !== r.tex) { mat.map = r.tex; mat.needsUpdate = true }
        r.frac += (kS * a.salto - r.frac) * Math.min(1, dt * 6)
        r.tex.offset.y = (1 - r.janela) * (1 - r.frac)
      }
      // 2. a virada: a faixa em imagem chegou → existe verso. Vai quando a leitura entra no trecho da virada com o
      //    quadro em posição; volta quando a leitura recua (com folga: não fica indo e voltando no limite)
      if (r.tex && !o.verso) criarVerso(o)
      const lim = V + (G - V) * 0.25
      if (!o.noVerso) { if (o.verso && k > lim && f > 0.6) viraPara(o, true) }
      else if (k < lim - (G - V) * 0.2 || f < 0.45 || !o.verso) viraPara(o, false)
      // 3. o verso: de parada em parada — segura a tela, depois desliza para a próxima
      if (o.verso) {
        const x = Math.max(0, (k - G) / (1 - G)) * (m - ECO.segura), i = Math.min(m - 1, Math.floor(x))
        const alvoF = i >= m - 1 ? par[m - 1] : par[i] + (par[i + 1] - par[i]) * easeInOut(THREE.MathUtils.clamp((x - i - ECO.segura) / (1 - ECO.segura), 0, 1))
        o.vFrac += (alvoF - o.vFrac) * Math.min(1, dt * 5)
        o.verso.material.map.offset.y = (1 - r.janela) * (1 - o.vFrac)
      }
    }
    const linhaDoTempo = (r, t) => {
      if (r.modo === 'telas' && r.n > 1) {
        const ciclo = r.n * ROL.segura + (r.n - 1) * ROL.desliza + ROL.volta
        let tt = t % ciclo
        for (let k = 0; k < r.n; k++) {
          if (tt < ROL.segura) return k / (r.n - 1)
          tt -= ROL.segura
          if (k < r.n - 1) { if (tt < ROL.desliza) return (k + easeInOut(tt / ROL.desliza)) / (r.n - 1); tt -= ROL.desliza }
        }
        return 1 - easeInOut(Math.min(1, tt / ROL.volta))
      }
      const corre = Math.max(1.5, (1 / r.janela - 1) / ROL.vel), ciclo = ROL.pausaTopo + corre + ROL.pausaFim + ROL.volta
      const tt = t % ciclo
      if (tt < ROL.pausaTopo) return 0
      if (tt < ROL.pausaTopo + corre) return suave(0, 1, (tt - ROL.pausaTopo) / corre)
      if (tt < ROL.pausaTopo + corre + ROL.pausaFim) return 1
      return 1 - easeInOut((tt - ROL.pausaTopo - corre - ROL.pausaFim) / ROL.volta)
    }
    /* VÍDEO (01/12 — pedido do Victor: as telas de exemplo mostram as animações de rolagem do site, "para poder
       demonstrar nossas técnicas"). O quadro toca a gravação do site descendo (testes/gravar-animacoes.mjs) e a
       gravação anda JUNTO COM A ROLAGEM de quem visita: o tempo do vídeo é a posição da leitura (para a frente e
       para trás; parou de rolar, o vídeo para).
         · formato: H.264 (.mp4); onde o navegador não toca, fica a faixa em imagem
         · economia de dados ligada no aparelho (saveData): fica a faixa em imagem
         · no máximo dois vídeos na memória, como as faixas; o vídeo é solto quando o quadro volta para a parede
         · enquanto o vídeo não chega, o quadro mostra a faixa em imagem (ou a primeira tela); quando chega, assume */
    const podeVideo = (() => {
      try {
        if (navigator.connection?.saveData) return null
        const v = document.createElement('video')
        if (v.canPlayType('video/mp4; codecs="avc1.640028"')) return 'mp4'
      } catch {}
      return null
    })()
    const carregarVideo = (o) => {
      const a = o.anim; a.estado = 'carregando'
      const v = document.createElement('video')
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '')
      /* 03/12 (o "tudo preto" no quadro): onde há requestVideoFrameCallback (Chrome, Safari), a VideoTexture do three só
         manda um quadro à placa de vídeo quando o vídeo APRESENTA um quadro novo. Parado no instante 0, isso nunca
         acontecia: a tela trocava a foto por uma textura ainda vazia — preta — até a rolagem forçar uma busca. Agora o
         vídeo é posicionado de propósito e só assume o quadro depois que esse primeiro quadro chegou (até lá fica a foto). */
      const pronto = () => {
        if (!vivo || a.video !== v || a.estado === 'pronto') return
        if (!a.tex) { a.tex = new THREE.VideoTexture(v); a.tex.colorSpace = THREE.SRGBColorSpace; a.tex.anisotropy = maxAniso; a.tex.generateMipmaps = true; a.tex.minFilter = THREE.LinearMipmapLinearFilter }
        a.tex.needsUpdate = true; a.t = 0; a.estado = 'pronto'
      }
      v.addEventListener('loadeddata', () => {
        if (!vivo || a.video !== v) return
        v.addEventListener('seeked', pronto, { once: true })
        try { v.currentTime = 0.001 } catch { pronto() }
        setTimeout(() => { if (v.readyState >= 2) pronto() }, 2500) // sem 'seeked' (raro): o quadro atual já serve
      }, { once: true })
      v.addEventListener('error', () => { if (a.video === v) { a.estado = 'falhou'; a.video = null } }, { once: true })
      // posicionado (não tocando), o vídeo só entrega quadro novo quando termina de se posicionar
      v.addEventListener('seeked', () => { if (a.tex) a.tex.needsUpdate = true })
      a.video = v
      v.src = `${a.base}-${celular ? 'v640' : 'v960'}.${podeVideo}`
      v.load()
      // iPhone: um vídeo que nunca tocou não mostra quadro ao ser posicionado — toca (mudo, na página) e pausa em seguida
      v.play().then(() => v.pause()).catch(() => {})
    }
    const soltarVideo = (o) => {
      const a = o.anim; if (!a || a.estado === 'nada') return
      if (o.tela && a.tex && o.tela.material.map === a.tex) { o.tela.material.map = o.rol?.tex || o.tex0; o.tela.material.needsUpdate = true }
      try { a.video?.pause(); a.video?.removeAttribute('src'); a.video?.load() } catch {}
      a.tex?.dispose(); a.tex = null; a.video = null; a.ativo = false; a.naFaixa = false; a.t = 0
      if (a.estado !== 'falhou') a.estado = 'nada'
    }
    const rolar = (o, f, dt) => {
      const r = o.rol, dz = Math.abs(o.parede.pos.z - cam.position.z)
      const a = podeVideo ? o.anim : null
      const perto = f > 0.001 || o.ws > 0.02
      if (a && a.estado === 'nada' && perto && o.tela && obras.filter((x) => x.anim?.video).length < 2) carregarVideo(o)
      if (a && a.estado !== 'nada' && f <= 0.001 && o.ws < 0.01 && (dz > 18 || obras.some((x) => x !== o && x.anim?.video))) soltarVideo(o)
      // só com o vídeo (parte = 1) a faixa em imagem não precisa baixar — a não ser que o vídeo falhe
      const precisaFaixa = !a || a.parte < 1 || a.estado === 'falhou'
      // baixa quando quem anda começa a virar o rosto para o quadro (o.ws) — 1 ou 2 faixas na memória por vez
      if (precisaFaixa && !r.tex && !r.carregando && !r.falhou && perto) {
        r.carregando = true
        // a imagem é decodificada antes de virar textura (decode() fora da thread principal): sem tranco ao chegar
        const img = new Image(); img.crossOrigin = 'anonymous'; img.src = `${r.base}-r${celular ? 640 : 960}.webp`
        img.decode().then(() => {
          r.carregando = false
          if (!vivo || !o.tela) return
          const tx = new THREE.Texture(img)
          tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAniso; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.needsUpdate = true
          // a janela do quadro: a largura toda da faixa e a altura que cabe na proporção do quadro
          r.janela = Math.min(1, (img.naturalWidth * (o.h / o.w)) / img.naturalHeight)
          tx.repeat.set(1, r.janela); tx.offset.set(0, 1 - r.janela)
          r.tex = tx; r.frac = 0; if (!o.anim?.ativo) { o.tela.material.map = tx; o.tela.material.needsUpdate = true }
        }).catch(() => { r.carregando = false; r.falhou = true })
      }
      if (o.eco) {
        // longe, a faixa (e o verso com ela) é descartada como nas outras obras; o quadro volta à primeira tela
        if (r.tex && f <= 0.001 && o.ws < 0.01 && o.giro <= 0 && (dz > 18 || obras.some((x) => x !== o && x.rol?.tex))) {
          soltarVerso(o); if (o.tela.material.map === r.tex) { o.tela.material.map = o.tex0; o.tela.material.needsUpdate = true }
          r.tex.dispose(); r.tex = null; return
        }
        const j = o.jan, k = j ? THREE.MathUtils.clamp(((o.p ?? 0) - j.k0) / (j.k1 - j.k0), 0, 1) : 0
        if (o.tela) rolarEco(o, f, dt, k)
        return
      }
      // 0..1: a posição de quem lê dentro do trecho desta obra (03/12: nas obras longas, pela janela de leitura — ver medir)
      const k = o.jan ? THREE.MathUtils.clamp(((o.p ?? 0) - o.jan.k0) / (o.jan.k1 - o.jan.k0), 0, 1) : suave(0.25, 0.72, o.p ?? 0)
      if (a && a.estado === 'pronto') {
        a.ativo = true // chegou, assume: vindo de cima ou de baixo, o tempo do vídeo é sempre a posição da leitura
        if (a.ativo) {
          const v = a.video, dur = v.duration || 0
          const noVideo = k <= a.parte || !r.tex
          if (noVideo) {
            if (a.naFaixa || o.tela.material.map !== a.tex) { o.tela.material.map = a.tex; o.tela.material.needsUpdate = true; a.naFaixa = false }
            const alvoT = Math.min(1, k / a.parte) * Math.max(0, dur - 0.08)
            a.t += (alvoT - a.t) * Math.min(1, dt * 6)
            if (!v.seeking && Math.abs(v.currentTime - a.t) > 0.03) v.currentTime = a.t
          } else {
            // o vídeo do site acabou: a faixa entra direto nas telas de gestão ("Por trás do site") e segue com a rolagem
            if (!a.naFaixa) { a.naFaixa = true; r.frac = a.salto; o.tela.material.map = r.tex; o.tela.material.needsUpdate = true }
            const alvoF = a.salto + (1 - a.salto) * Math.min(1, (k - a.parte) / (1 - a.parte))
            r.frac += (alvoF - r.frac) * Math.min(1, dt * 6)
            r.tex.offset.y = (1 - r.janela) * (1 - r.frac)
          }
          return
        }
      }
      if (!r.tex) return
      // 26/11: com as obras mais altas, a faixa de quem já saiu demorava a ser descartada (até 4 na memória): fora de
      // cena, ela sai também quando já há outra faixa carregada — no máximo 2 por vez, como pede o celular
      if (f <= 0.001 && o.ws < 0.01 && (dz > 18 || obras.some((x) => x !== o && x.rol?.tex))) { if (o.anim?.ativo) soltarVideo(o); o.tela.material.map = o.tex0; o.tela.material.needsUpdate = true; r.tex.dispose(); r.tex = null; r.t = 0; return }
      /* 26/11 (pedido do Victor: "passa muito rápido, não dá para ver a tela"): o site desce JUNTO COM A ROLAGEM de
         quem visita — parou de rolar, a tela para; voltou, ela sobe. 'telas' segura cada tela e desliza no fim do trecho
         dela. (linhaDoTempo, por tempo, ficou para quem quiser voltar.) */
      let alvo = k
      if (r.modo === 'telas' && r.n > 1) { const x = k * (r.n - 1), i = Math.min(r.n - 2, Math.floor(x)); alvo = (i + easeInOut(THREE.MathUtils.clamp((x - i - 0.55) / 0.45, 0, 1))) / (r.n - 1) }
      r.frac += (alvo - r.frac) * Math.min(1, dt * 6)
      r.tex.offset.y = (1 - r.janela) * (1 - r.frac)
    }

    for (const o of obras) {
      cena.add(o.grupo)
      loader.load(o.src, (tex) => {
        if (!vivo) return
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
        tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter
        const h = o.w * (tex.image.height / tex.image.width)
        o.h = h // (12/11) para caber entre o cabeçalho e a legenda no celular
        o.tex0 = tex // a primeira tela (volta para ela quando a faixa que rola é descartada)
        const moldura = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.18, h + 0.18, 0.09), matLatao)
        moldura.position.z = -0.045; moldura.castShadow = !celular
        const passe = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.08, h + 0.08, 0.06), new THREE.MeshStandardMaterial({ color: 0x0b1f1f, roughness: 0.9 }))
        passe.position.z = -0.02
        // a tela mostra a cor EXATA do print: sem luz da cena e sem o filtro de tom (ACES lavava o contraste)
        // 02/12: e sem a névoa do corredor (a 7 m, no celular, ela punha ~4% de verde por cima do site mostrado)
        const tela = new THREE.Mesh(new THREE.PlaneGeometry(o.w, h), marcarTela(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })))
        o.tela = tela
        tela.position.z = 0.012
        const placa = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.02), matLatao)
        placa.position.set(0, -h / 2 - 0.32, 0)
        o.grupo.add(moldura, passe, tela, placa)
      })
    }

    /* 11/11 (Fase 4): as peças das alas de texto ficam todas do lado DIREITO do corredor, fora da coluna do texto
       (o nó das Perguntas ficava à esquerda, atrás da régua e do título); os degraus viram de lado, em
       perspectiva, para caber na faixa livre. No celular elas se recolhem enquanto o texto é lido. */
    const pecasAla = []
    const idx = (n) => nomes.indexOf(n)
    const zAla = (i) => -i * PASSO - 9
    if (idx('como') >= 0) {
      const g = new THREE.Group(); g.position.set(4.3, 0, zAla(idx('como'))); g.rotation.y = -0.95; cena.add(g); pecasAla.push(g)
      for (let k = 0; k < 4; k++) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9 + k * 0.55, 0.12), matVidro)
        l.position.set(k * 1.25 - 1.9, (0.9 + k * 0.55) / 2, 0); l.castShadow = !celular; g.add(l)
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.5), matLatao); base.position.set(l.position.x, 0.04, 0); g.add(base)
      }
    }
    if (idx('perguntas') >= 0) {
      const g = new THREE.Group(); g.position.set(3.9, 2.1, zAla(idx('perguntas'))); cena.add(g); pecasAla.push(g)
      const no = new THREE.Mesh(new THREE.TorusKnotGeometry(0.75, 0.22, 160, 24, 2, 3), new THREE.MeshPhysicalMaterial({ color: COR.mostarda, roughness: 0.25, metalness: 0.85, clearcoat: 0.5 }))
      no.castShadow = !celular; g.add(no)
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 2.1, 32), matParede); ped.position.y = -2.1; g.add(ped)
    }
    if (idx('contato') >= 0) {
      const g = new THREE.Group(); g.position.set(4.6, 0, zAla(idx('contato'))); cena.add(g); pecasAla.push(g)
      loader.load('/midia/contato-balao.webp', (tex) => {
        if (!vivo) return
        tex.colorSpace = THREE.SRGBColorSpace
        const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.2 }))
        b.position.y = 2.2; b.userData.billboard = true; g.add(b)
      })
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.9, 32), matParede); ped.position.y = 0.45; g.add(ped)
    }

    // ---------- o que se clica dentro do 3D ----------
    const clicaveis = []   // meshes com userData.acao
    const matBase = (cor) => new THREE.MeshBasicMaterial({ color: cor, toneMapped: false })

    /* 1) o BALÃO de fala do boneco (15/11): na abertura o Victor recebe o visitante e convida para o tour. O balão
       é um plano sempre de frente para a câmera, preso ao lado da cabeça do boneco; clicar nele começa o tour
       (o mesmo que o botão "Começar o tour" do HTML). Some quando a rolagem começa. */
    const balao = new THREE.Group(); cena.add(balao); balao.visible = false
    const BAL = { w: 1024, h: 560 }
    const placaBalao = placaCanvas(BAL.w, BAL.h, (g, c, hover = false, pc = true) => {
      g.fillStyle = 'rgba(9, 27, 27, 0.985)'; g.strokeStyle = '#D4A574'; g.lineWidth = hover ? 7 : 4
      const botao = (x, y, w, h, fonte, texto, tx) => {
        g.fillStyle = hover ? '#E2B98A' : '#D4A574'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill()
        g.fillStyle = '#0B1F1F'; g.font = fonte; g.fillText(texto, tx, y + h * 0.64)
      }
      if (pc) {
        // corpo arredondado + a ponta embaixo, à esquerda, apontando para a cabeça do boneco
        const base = c.height - 70, px = 150
        g.beginPath(); g.roundRect(6, 6, c.width - 12, base - 6, 40)
        g.moveTo(px - 34, base - 2); g.lineTo(px - 64, c.height - 8); g.lineTo(px + 34, base - 2)
        g.fill(); g.stroke()
        g.fillRect(px - 30, base - 8, 60, 10) // apaga o traço da emenda entre o corpo e a ponta
        g.fillStyle = '#D4A574'; g.font = '700 26px Inter'; g.letterSpacing = '7px'; g.fillText('VICTOR · MAINTOR FLOW', 60, 84)
        g.letterSpacing = '0px'; g.font = 'italic 84px "DM Serif Display"'
        g.fillStyle = '#FAF7F2'; g.fillText('Oi! Eu sou o Victor.', 60, 184)
        g.fillStyle = '#E6DDD0'; g.font = '400 36px Inter'
        g.fillText('Vem comigo ver o que a gente', 60, 252); g.fillText('já construiu?', 60, 300)
        botao(60, 344, 470, 92, '700 36px Inter', 'Começar o tour  →', 104)
      } else {
        // celular: o boneco fica no canto direito — a ponta sai da lateral direita, na altura da cabeça; letra maior
        const dir = c.width - 64, py = 330
        g.beginPath(); g.roundRect(6, 6, dir - 6, c.height - 12, 44)
        g.moveTo(dir - 2, py - 36); g.lineTo(c.width - 6, py + 26); g.lineTo(dir - 2, py + 36)
        g.fill(); g.stroke()
        g.fillRect(dir - 8, py - 32, 10, 64)
        g.fillStyle = '#FAF7F2'; g.font = 'italic 104px "DM Serif Display"'; g.fillText('Oi! Eu sou o Victor.', 54, 138)
        g.fillStyle = '#E6DDD0'; g.font = '400 56px Inter'
        g.fillText('Vem comigo ver o que a', 54, 232); g.fillText('gente já construiu?', 54, 302)
        botao(54, 372, 640, 128, '700 58px Inter', 'Começar o tour  →', 112)
      }
    })
    const telaBalao = new THREE.Mesh(new THREE.PlaneGeometry(1, BAL.h / BAL.w), new THREE.MeshBasicMaterial({ map: placaBalao.tex, transparent: true, toneMapped: false, depthTest: false }))
    telaBalao.renderOrder = 20; telaBalao.userData.acao = { tipo: 'tour' }
    balao.add(telaBalao); clicaveis.push(telaBalao)
    let balaoLado = true, balaoV = 0, acenoEm = 0, ctasEl = null, ctasBase = 0, ctasEm = 0
    const cabB = new THREE.Vector3(), upCam = new THREE.Vector3()

    // 2) o LETREIRO dos serviços, pendurado sobre o corredor (era a faixa que passava no site)
    /* 10/11: no celular em pé o letreiro ficava escondido atrás do cabeçalho e cortado nas laterais
       (9,7 m de largura para uma tela que mostra ~5 m a essa distância). No retrato ele desce,
       chega mais perto e encolhe na largura — as letras ficam do mesmo tamanho na tela. */
    /* 11/11: no retrato ele sobe para junto do teto e chega ainda mais perto — fica na faixa do alto da
       primeira tela, acima do logo, e nunca atrás do título (a câmera olha para cima na abertura). */
    /* 12/11 (Fase 5): há DOIS letreiros, um por orientação, e aparece o da orientação atual — virar o celular
       ou o tablet depois de abrir a página não deixa mais o letreiro do outro modo atrás do título.
       Os dois usam a mesma imagem (a textura do segundo é uma cópia que divide a mesma imagem na placa). */
    const CFG_LET = {
      retrato: { x: p0.x + dir0.x * ABRE.letD, y: ABRE.letY, z: p0.z + dir0.z * ABRE.letD, alt: ABRE.letAlt, larg: ABRE.letLarg, giro: Math.atan2(-dir0.x, -dir0.z) },
      paisagem: { x: 0, y: 6.35, z: -15, alt: 0.62, larg: LARG * 0.84, giro: 0 },
    }
    const letreiros = Object.entries(CFG_LET).map(([nome, L]) => {
      const grupo = new THREE.Group(); grupo.position.set(L.x, L.y, L.z); grupo.rotation.y = L.giro; cena.add(grupo)
      // a textura é recriada quando a fonte carrega (a largura do texto muda e o WebGL não redimensiona textura já enviada)
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(L.larg, L.alt), new THREE.MeshBasicMaterial({ color: 0x081a1a, toneMapped: false }))
      tela.position.z = 0.04; grupo.add(tela)
      grupo.add(new THREE.Mesh(new THREE.BoxGeometry(L.larg + 0.12, L.alt + 0.12, 0.06), matLatao))
      for (const x of [-L.larg / 2 + 0.4, L.larg / 2 - 0.4]) {
        const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, ALT - L.y, 6), matLatao)
        cabo.position.set(x, (ALT - L.y) / 2 + L.alt / 2, 0); grupo.add(cabo)
      }
      return { nome, L, grupo, tela, tex: null }
    })
    let letreiroAtual = letreiros[retratoIni ? 0 : 1]
    for (const lt of letreiros) lt.grupo.visible = lt === letreiroAtual
    const letreiro = { tex: null }
    const montarLetreiro = () => {
      if (!vivo) return
      const c = document.createElement('canvas'), H = 160, F = 'italic 104px "DM Serif Display"'
      let g = c.getContext('2d'); g.font = F
      const pedacos = SERVICOS.flatMap((s) => [[s, '#FAF7F2'], ['   ✦   ', '#D4A574']])
      const larg = pedacos.reduce((s, [t]) => s + g.measureText(t).width, 0)
      c.width = Math.min(16000, Math.ceil(larg)); c.height = H
      g = c.getContext('2d'); g.font = F; g.fillStyle = '#081a1a'; g.fillRect(0, 0, c.width, H)
      let x = 0
      for (const [t, cor] of pedacos) { g.fillStyle = cor; g.fillText(t, x, 112); x += g.measureText(t).width }
      const base = new THREE.CanvasTexture(c)
      base.colorSpace = THREE.SRGBColorSpace; base.anisotropy = 8; base.wrapS = THREE.RepeatWrapping
      const offset = letreiro.tex ? letreiro.tex.offset.x : 0
      letreiros.forEach((lt, i) => {
        const tex = i === 0 ? base : base.clone()
        tex.repeat.x = lt.L.larg / ((c.width / H) * lt.L.alt); tex.offset.x = offset
        lt.tex?.dispose(); lt.tex = tex
        lt.tela.material.map = tex; lt.tela.material.color.set(0xffffff); lt.tela.material.needsUpdate = true
      })
      letreiro.tex = base
    }
    montarLetreiro()
    document.fonts?.load(F_LETREIRO).then(montarLetreiro).catch(() => {})
    const correrLetreiro = (dt) => { for (const lt of letreiros) if (lt.tex) lt.tex.offset.x += dt * 0.025 }

    // 3) o SAGUÃO da Ala 2: uma porta por necessidade (sete desde 10/11); sobem do chão quando se chega
    const portas3d = portasRef.current.map((pt, k) => {
      const g = new THREE.Group(); g.visible = false; cena.add(g)
      const PW = 1.5, PH = 2.6
      const vao = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ color: 0x3a4a48, toneMapped: false }))
      vao.position.y = PH / 2; vao.userData.acao = { tipo: 'porta', k }; g.add(vao); clicaveis.push(vao)
      loader.load(pt.img, (tex) => {
        if (!vivo) return
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); cobrir(tex, PW / PH)
        vao.material.map = tex; vao.material.color.setScalar(0.72); vao.material.needsUpdate = true
      })
      for (const [w, h, x, y] of [[0.09, PH + 0.09, -PW / 2 - 0.045, PH / 2], [0.09, PH + 0.09, PW / 2 + 0.045, PH / 2], [PW + 0.18, 0.09, 0, PH + 0.045]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), matLatao); b.position.set(x, y, 0); g.add(b)
      }
      const placa = placaCanvas(640, 190, (gc, c, hover = false) => {
        gc.fillStyle = hover ? '#D4A574' : 'rgba(9, 27, 27, 0.95)'; gc.beginPath(); gc.roundRect(4, 4, c.width - 8, c.height - 8, 22); gc.fill()
        gc.fillStyle = hover ? '#0D2626' : '#D4A574'; gc.font = '700 24px Inter'; gc.letterSpacing = '6px'
        gc.fillText(`ALA ${String(k + 1).padStart(2, '0')}`, 34, 58); gc.letterSpacing = '0px' // 03/12: a porta abre a ala (capítulo) dela
        gc.fillStyle = hover ? '#0D2626' : '#FAF7F2'; gc.font = 'italic 58px "DM Serif Display"'
        gc.fillText(pt.placa || pt.curto, 34, 140)
      })
      const plaq = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.18, (PW + 0.18) * 190 / 640), new THREE.MeshBasicMaterial({ map: placa.tex, transparent: true, toneMapped: false }))
      plaq.position.set(0, PH + 0.42, 0.02); plaq.userData.acao = { tipo: 'porta', k }; g.add(plaq); clicaveis.push(plaq)
      const luz = new THREE.Mesh(new THREE.PlaneGeometry(PW, 0.9), new THREE.MeshBasicMaterial({ color: COR.mostarda, transparent: true, opacity: 0.12, toneMapped: false, depthWrite: false }))
      luz.rotation.x = -Math.PI / 2; luz.position.set(0, 0.015, 0.5); g.add(luz)
      return { g, vao, placa, luz, base: new THREE.Vector3(), hover: 0, capitulo: pt.capitulo, cab: { topo: 0, base: 0 }, viva: false }
    })

    // 4) a SALA de cada tema: um cômodo fora do corredor, para onde se entra pela porta
    const SX = 140
    const salaG = new THREE.Group(); salaG.position.set(SX, 0, 0); cena.add(salaG)
    const SW = 12, SD = 14, SH = 6.6
    const chaoS = new THREE.Mesh(uvEscala(new THREE.PlaneGeometry(SW, SD), SW / 3, SD / 3), matChao); chaoS.rotation.x = -Math.PI / 2; salaG.add(chaoS)
    const tetoS = new THREE.Mesh(new THREE.PlaneGeometry(SW, SD), matTeto); tetoS.rotation.x = Math.PI / 2; tetoS.position.y = SH; salaG.add(tetoS)
    for (const [w, x, z, ry] of [[SW, 0, -SD / 2, 0], [SD, -SW / 2, 0, Math.PI / 2], [SD, SW / 2, 0, -Math.PI / 2], [SW, 0, SD / 2, Math.PI]]) {
      const p = new THREE.Mesh(uvEscala(new THREE.PlaneGeometry(w, SH), w / 2.4, 1), matParede); p.position.set(x, SH / 2, z); p.rotation.y = ry; salaG.add(p)
    }
    const FW = 6.4, FH = 4.0
    const fotoSala = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), marcarTela(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }))) // 02/12: cor exata, como a tela dos quadros
    fotoSala.position.set(1.2, 2.75, -SD / 2 + 0.08); salaG.add(fotoSala)
    const moldS = new THREE.Mesh(new THREE.BoxGeometry(FW + 0.22, FH + 0.22, 0.1), matLatao); moldS.position.set(1.2, 2.75, -SD / 2 + 0.02); salaG.add(moldS)
    const placaSala = placaCanvas(1400, 260, (g, c, dados) => {
      if (!dados) return
      g.fillStyle = '#D4A574'; g.font = '700 30px Inter'; g.letterSpacing = '8px'; g.fillText((dados.objetivo || dados.area || "").toUpperCase(), 8, 52); g.letterSpacing = '0px'
      // 10/11: as frases das portas ficaram mais longas — até três linhas, um pouco menores
      g.fillStyle = '#FAF7F2'; g.font = 'italic 52px "DM Serif Display"'
      quebrar(g, `“${dados.frase || dados.dor}”`, c.width - 20).slice(0, 3).forEach((l, i) => g.fillText(l, 8, 118 + i * 62))
    })
    const plaqSala = new THREE.Mesh(new THREE.PlaneGeometry(FW, FW * 260 / 1400), new THREE.MeshBasicMaterial({ map: placaSala.tex, transparent: true, toneMapped: false }))
    plaqSala.position.set(1.2, 2.75 + FH / 2 + 0.75, -SD / 2 + 0.06); salaG.add(plaqSala)
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(SW * 0.5, 0.05, 0.18), matLuzTeto); l.position.set(0, SH - 0.03, 3 - i * 4); salaG.add(l) }
    const fioSala = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, SD - 1), matFio); fioSala.position.set(-1.2, 0.02, 0); salaG.add(fioSala)
    const spotSala = new THREE.SpotLight(0xfff1dc, 90, 22, Math.PI / 5, 0.5, 1.4)
    spotSala.position.set(SX + 1.2, SH - 0.2, 1); spotSala.target.position.set(SX + 1.2, 2.6, -SD / 2); cena.add(spotSala); cena.add(spotSala.target)
    const texFotos = {}
    const mostrarSala = (k) => {
      const pt = portasRef.current[k]; if (!pt) return
      placaSala.pintar(pt)
      const usar = (tex) => { fotoSala.material.map = tex; fotoSala.material.needsUpdate = true }
      if (texFotos[k]) usar(texFotos[k])
      else loader.load(pt.img, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); cobrir(tex, FW / FH); texFotos[k] = tex; if (salaVista === k) usar(tex) })
    }

    // a cortina: escurece a tela para trocar de lugar (corredor ↔ sala)
    const cortina = document.createElement('div')
    cortina.style.cssText = 'position:absolute;inset:0;background:#0D2626;opacity:0;pointer-events:none'
    host.appendChild(cortina)
    let modo = 'passeio', salaVista = null, trocando = false
    const trocar = (destino) => {
      trocando = true
      gsap.to(cortina, { opacity: 1, duration: 0.38, ease: 'power2.in', onComplete: () => {
        if (destino == null) { modo = 'passeio'; salaVista = null }
        else { modo = 'sala'; salaVista = destino; mostrarSala(destino) }
        gsap.to(cortina, { opacity: 0, duration: 0.7, ease: 'power2.out', delay: 0.05, onComplete: () => { trocando = false } })
      } })
    }

    // cliques e passagem do mouse sobre o que é clicável
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
    const acima = (x, y) => {
      ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1)
      ray.setFromCamera(ndc, cam)
      const vis = clicaveis.filter((m) => { let o = m; while (o) { if (!o.visible) return false; o = o.parent } return true })
      const h = ray.intersectObjects(vis, false)[0]
      return h && h.distance < 30 ? h.object.userData.acao : null
    }
    const interativo = (el) => el?.closest?.('a, button, input, textarea, select, label, .obra-legenda, .guia, header, .sala-painel, .menu-painel, .portas-lista')
    let hoverAcao = null
    const aoClicar = (e) => {
      if (modo !== 'passeio' || trocando || interativo(e.target)) return
      const a = acima(e.clientX, e.clientY)
      if (!a) return
      if (a.tipo === 'tour') cbRef.current.aoTour?.()
      if (a.tipo === 'porta') cbRef.current.aoPorta?.(a.k)
    }
    const aoPairar = (e) => {
      if (modo !== 'passeio' || interativo(e.target)) { if (hoverAcao) { hoverAcao = null; document.body.style.cursor = '' } return }
      const a = acima(e.clientX, e.clientY)
      const mudou = JSON.stringify(a) !== JSON.stringify(hoverAcao)
      if (!mudou) return
      hoverAcao = a
      document.body.style.cursor = a ? 'pointer' : ''
      document.getElementById('cursor')?.classList.toggle('cresce', !!a)
      placaBalao.pintar(a?.tipo === 'tour', balaoLado)
      portas3d.forEach((p, k) => p.placa.pintar(a?.tipo === 'porta' && a.k === k))
    }
    window.addEventListener('click', aoClicar)
    if (matchMedia('(pointer: fine)').matches) window.addEventListener('pointermove', aoPairar, { passive: true })

    const nP = celular ? 240 : 700
    const pa = new Float32Array(nP * 3)
    for (let i = 0; i < nP; i++) { pa[i * 3] = (Math.random() - 0.5) * LARG; pa[i * 3 + 1] = Math.random() * ALT; pa[i * 3 + 2] = -Math.random() * COMP }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3))
    const po = new THREE.Points(pg, new THREE.PointsMaterial({ color: COR.mostarda, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false })); cena.add(po)

    let centros = []
    /* 11/11 — MODO LER (limpeza visual, Fase 2). As "cabeças" são os blocos de leitura do passeio: o título
       de cada ala e o painel de cada grupo. Enquanto uma cabeça está na zona de leitura, o 3D recua —
       os quadros se recolhem na parede, o corredor escurece, o olhar sobe (celular) e o boneco muda de
       faixa. Só depois que o título sai é que os quadros voltam e o primeiro se solta (o "respiro"). */
    let cabecas = []
    const LONGE = 150 // além disso a névoa já apagou tudo: não se desenha
    const LONGE_PECA = 75 // as peças das alas (uma é de vidro: custa um passe a mais da cena inteira enquanto visível)
    const yDoc = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y } // sem as transformações das animações de entrada
    /* 02/12: o modo LER baixa a luz atrás do texto, mas a galeria continua visível (antes o corredor ficava quase preto:
       cena 0.82, parede 0.7, piso 0.85, luz 1, nevoa 0.035, latao 0.75). */
    const LER = { nevoa: 0.014, luz: 0.6, fio: 0.9, cena: 0.46, latao: 0.6, lataoArq: 1, bonecoPc: 0.36, fora: 1.55, parede: 0.32, piso: 0.56, abrePcLado: 0.21, abrePcFrente: -1.5 }
    // 15/11 — a recepção: largura máxima do balão de fala na tela (px) no computador e no celular; abaixo do mínimo ele não aparece
    const RECEBE = { balaoPc: 400, balaoCel: 290, minimo: 190 }
    const alaDe = (y) => {
      if (!centros.length || y <= centros[0]) return 0
      for (let i = 1; i < centros.length; i++) if (y <= centros[i]) return i - 1 + (y - centros[i - 1]) / Math.max(centros[i] - centros[i - 1], 1)
      return N - 1
    }
    const uDe = (a) => THREE.MathUtils.clamp(a / N, 0, 0.995)
    const tmp = new THREE.Vector3()
    let topoUtil = 0 // base do cabeçalho, em px
    const medir = () => {
      const sy = window.scrollY
      topoUtil = document.querySelector('header')?.getBoundingClientRect().bottom || 0
      centros = secoes.map((s) => { const r = s.getBoundingClientRect(); return sy + r.top + r.height / 2 })
      for (const o of obras) {
        const r = o.el.getBoundingClientRect(); o.topo = sy + r.top; o.alt = Math.max(r.height, 1)
        /* 02/12: as obras que viram são mais altas na página (mais rolagem para o site, a virada e cada tela de gestão).
           Chegar e sair do quadro continua custando a mesma rolagem das outras (as frações abaixo são as de uma obra
           de 190 alturas de tela, convertidas): o que cresce é só o miolo, a leitura. */
        /* 03/12: e também as outras obras da Ala 01 com tela que rola (styles.css: 280 alturas de tela) — o vídeo do
           site tem o dobro de rolagem para passar */
        if (o.eco || o.longa) { const u = window.innerHeight / o.alt; o.jan = { a: 0.42 * u, b: 1 - 0.5 * u, c: 1 - 0.23 * u, k0: 0.47 * u, k1: 1 - 0.55 * u, w0: -0.85 * u, w1: -0.28 * u, w2: 0.57 * u } }
        caminho.getPointAt(uDe(alaDe(o.topo + o.alt / 2)), tmp)
        o.parede.pos.set(-o.lado * (LARG / 2 - 0.2), 2.6, tmp.z - 3.4)
        o.parede.quat.setFromEuler(new THREE.Euler(0, (o.lado < 0 ? -Math.PI / 2 : Math.PI / 2) - o.lado * 0.25, 0))
        o.grupo.position.copy(o.parede.pos); o.grupo.quaternion.copy(o.parede.quat); o.grupo.scale.setScalar(1)
      }
      montarSaguao()
      // as cabeças (Fase 3: inclui a do saguão — as portas só sobem depois que ela foi lida)
      // (Fase 4: e as seções de texto — processo, perguntas, contato —, lidas inteiras em fundo calmo)
      cabecas = [...document.querySelectorAll('main#conteudo .ala-cabeca, main#conteudo .grupo-painel, main#conteudo > section.cena:not(.cena-entrada):not(.cena-ala) > .wrap')].map((el) => {
        const filhos = el.classList.contains('grupo-painel') ? [el] : [...el.children]
        const ultimo = filhos[filhos.length - 1]
        return { topo: yDoc(filhos[0]), base: yDoc(ultimo) + ultimo.offsetHeight }
      })
      const w = host.clientWidth, h = host.clientHeight
      renderer.setSize(w, h, false); acab.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix()
      posicionarLockup()
    }
    /* 03/12 — UMA PORTA POR CAPÍTULO (aprovado pelo Victor: "virar a abertura de cada capítulo"). Antes as seis portas
       ficavam juntas num saguão, na Ala 02. Agora a porta de cada necessidade sobe no corredor quando o capítulo dela
       começa: depois que a cabeça do capítulo (a frase do cliente e o que a gente constrói) foi lida, no palco vazio que
       vem em seguida (styles.css: .ala-cabeca.saguao), e desce antes de o primeiro quadro do capítulo se soltar.
       A posição é calculada com o layout final (quando a porta vai subir) — à frente de quem anda, no centro do olhar. */
    function montarPorta(p) {
      const cab = document.querySelector(`#${p.capitulo} .ala-cabeca`)
      if (!cab) return
      const filhos = [...cab.children], ultimo = filhos[filhos.length - 1]
      p.cab = { topo: yDoc(filhos[0]), base: yDoc(ultimo) + ultimo.offsetHeight }
      const uS = uDe(alaDe(p.cab.base + window.innerHeight * 0.72))
      const c = new THREE.Vector3(); caminho.getPointAt(uS, c)
      // a 8 m de quem chega; se cair em cima de uma divisória entre alas, vai para logo depois dela
      let z = c.z - 8
      for (let i = 0; i < N - 1; i++) { const zd = -i * PASSO - 27; if (Math.abs(zd - z) < 2) z = zd - 2.5 }
      const cF = new THREE.Vector3(); caminho.getPointAt(Math.min(uS + FOLGA_OLHAR, 0.999), cF)
      const dzF = Math.max(0.5, c.z - cF.z)
      const x = THREE.MathUtils.clamp(c.x + (cF.x - c.x) * ((c.z - z) / dzF), -3.4, 3.4)
      p.base.set(x, 0, z); p.esc = 1.2
      p.g.position.copy(p.base); p.g.rotation.y = Math.atan2(c.x - x, c.z - z); p.g.scale.setScalar(p.esc)
    }
    function montarSaguao() { for (const p of portas3d) montarPorta(p) } // (o nome ficou: é chamado ao medir a página)
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 }
    const temMouse = matchMedia('(pointer: fine)').matches
    const aoMover = (e) => { mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = (e.clientY / window.innerHeight) * 2 - 1 }
    if (temMouse) window.addEventListener('pointermove', aoMover, { passive: true })
    window.addEventListener('resize', medir)
    // 02/12: no celular a tela do 3D muda de tamanho quando as barras do navegador entram e saem, e nem sempre a janela
    // avisa (resize): a imagem ficava esticada até a próxima rolagem. O observador mede de novo quando o canvas muda.
    let roEm = 0
    const roHost = new ResizeObserver(() => { cancelAnimationFrame(roEm); roEm = requestAnimationFrame(() => { if (vivo && (host.clientWidth !== renderer.domElement.width / renderer.getPixelRatio() || host.clientHeight !== renderer.domElement.height / renderer.getPixelRatio())) medir() }) })
    roHost.observe(host)
    const ro = new ResizeObserver(() => medir()); ro.observe(document.querySelector('main#conteudo'))
    medir()
    // fontes e imagens mudam a altura das seções depois do primeiro quadro: mede de novo
    document.fonts?.ready.then(() => vivo && medir())
    const remedir = setTimeout(() => vivo && medir(), 1800)

    const relogio = new THREE.Clock()
    const pos = new THREE.Vector3(), frente = new THREE.Vector3(), olhar = new THREE.Vector3()
    const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), alvoPos = new THREE.Vector3()
    const dirOlhar = new THREE.Vector3(), dirObra = new THREE.Vector3(), ctrl = new THREE.Vector3()
    const balanco = new THREE.Quaternion(), eixoZ = new THREE.Vector3(0, 0, 1)
    let prog = 0, raf, visivel = true, primeiro = true, emFoco = false, abre = -1, bonecoSome = 0, lendoCls = false
    let fPortas = 0 // quanto as portas do saguão estão de pé (0..1), do quadro anterior
    let ler = 0, lado = -1, legendaCel = false, focoId = null, frentePc = 0, focoAnt = null
    /* modo LER: as luzes da galeria baixam (névoa, luminárias, fio, focos) — fica aceso o foco do boneco.
       12/11 (Fase 5): virou função porque a SALA de cada porta usa os mesmos materiais: lá dentro ela é chamada
       com (0, 0) — sem isso a sala ficava presa no LER do momento em que se entrou pela lista (escura e enevoada). */
    const aplicarLer = (l, a) => {
      cena.fog.density = LUZ.nevoa + ABRE.nevoa * a + LER.nevoa * l
      matLuzTeto.emissiveIntensity = LUZ.tetoLuz * (1 - LER.luz * l); matHalo.opacity = 1 - 0.97 * LER.luz * l
      matLuzTeto.color.setHex(COR.bege).multiplyScalar(1 - 0.98 * LER.luz * l)
      // o latão (rodapés, quinas das divisórias) também apaga: riscos brilhantes atrás de rótulos pequenos
      matLatao.color.setHex(COR.mostarda).multiplyScalar(1 - LER.latao * l); matLatao.envMapIntensity = 1 - LER.latao * l
      matLataoArq.opacity = 1 - LER.lataoArq * l
      matParede.color.setScalar(1 - LER.parede * l) // a parede tem um friso pintado a 1 m do chão: escurece junto
      // o piso de taco tem desenho miúdo: escurece junto, para não vibrar atrás das letras; as partículas somem
      matChao.color.setHex(LUZ.piso).multiplyScalar(1 - LER.piso * l)
      po.material.opacity = 0.55 * (1 - l)
      if (introAcabou && (l > 0.001 || luzBaixa)) {
        const k = 1 - LER.cena * l
        matFio.emissiveIntensity = INT.fio * (1 - LER.fio * l); matFio.color.setHex(COR.mostarda).multiplyScalar(1 - 0.85 * l)
        hemi.intensity = INT.hemi * k; sol.intensity = INT.sol * k; spotA.intensity = INT.spotA * k; spotB.intensity = INT.spotB * k; luzPortico.intensity = INT.portico * k
        cena.environmentIntensity = INT.env * (1 - 0.5 * l) // o reflexo da galeria no verniz do piso também desenha o taco
        luzBaixa = l > 0.001
      }
    }
    // o painel "Qual é o seu problema?" (no celular abre na faixa do boneco)
    const guiaRumo = new THREE.Vector3()
    const aoVis = () => { visivel = document.visibilityState === 'visible'; if (visivel) quadro() }
    document.addEventListener('visibilitychange', aoVis)
    const quadro = () => {
      if (!vivo || !visivel) return
      const dt = Math.min(relogio.getDelta(), 0.05), t = relogio.elapsedTime
      const yTela = window.scrollY + window.innerHeight * 0.5
      const alvo = alaDe(yTela) / Math.max(N - 1, 1)
      prog += (alvo - prog) * Math.min(1, dt * 4.5)
      mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4)

      // modo LER: liga quando o topo de uma cabeça passa de 102% para 90% da altura da tela (entrando por baixo)
      // (12/11: antes 90%→76% — o título surgia na borda de baixo sobre o chão aceso, o fio e a luz do boneco;
      // agora o fundo já está calmo quando ele aparece. Nesse ponto a obra anterior já voltava para a parede.)
      // e desliga quando a base dela sobe de 26% para 12% (saindo por cima). cantoLivre: nenhuma cabeça
      // ocupa a faixa de baixo da tela (onde o boneco para, no celular).
      const vhTela = window.innerHeight, syTela = window.scrollY
      let lerAlvo = 0, cantoLivre = true
      for (const c of cabecas) {
        const tc = c.topo - syTela, bc = c.base - syTela
        if (bc < 0 || tc > vhTela) continue
        lerAlvo = Math.max(lerAlvo, suave(vhTela * 1.02, vhTela * 0.9, tc) * suave(vhTela * 0.12, vhTela * 0.26, bc))
        if (bc > vhTela * 0.77) cantoLivre = false
      }
      ler += (lerAlvo - ler) * Math.min(1, dt * 5)
      if (Math.abs(lerAlvo - ler) < 0.0005) ler = lerAlvo

      // a porta escolhida no site (estado do React) chega por referência: entra, troca ou sai da sala
      const pedida = salaRef.current
      if (!trocando && pedida !== salaVista) trocar(pedida)

      const u = uDe(prog * (N - 1))
      caminho.getPointAt(u, pos); caminho.getPointAt(Math.min(u + FOLGA_OLHAR, 0.999), frente)
      pos.y = OLHO + Math.sin(t * 1.4) * 0.025
      if (modo === 'sala') {
        // dentro da sala: parado diante da obra do tema, olhando com o mouse
        const retr = cam.aspect < 1
        // no celular, de mais longe e olhando um pouco para baixo: a obra fica na metade de cima, acima do painel
        cam.position.set(SX + (retr ? 1.2 : -1.6) + mouse.sx * 0.3, OLHO + 0.1 + Math.sin(t * 1.2) * 0.02, retr ? 6.9 : 3.6)
        cam.lookAt(SX + (retr ? 1.2 : -0.2) + mouse.sx * 1.2, (retr ? 0.6 : 2.9) - mouse.sy * 0.4, -SD / 2)
        correrLetreiro(dt)
        aplicarLer(0, 0) // a sala é sempre a galeria acesa, venha-se de onde vier
        acab.foco(5, 0); acab.desenhar(dt)
        raf = requestAnimationFrame(quadro)
        return
      }
      const retrato = cam.aspect < 1
      const pTopo = (yTela - window.innerHeight * 0.5) / Math.max(window.innerHeight, 1)
      // abertura no computador: o boneco espera mais à frente e um passo à direita do fio (ver lado/frentePc)
      const abrePc = retrato ? 0 : 1 - suave(0.02, 0.5, pTopo)

      // 06/11 — cada quadro tem o seu trecho de rolagem, em três tempos:
      //  1. quem anda VIRA O ROSTO para o quadro na parede (no celular a parede fica fora da tela estreita;
      //     sem isso o quadro "surgia" do nada na frente)
      //  2. o quadro SE SOLTA: sai da parede para o meio do corredor e faz uma curva até a posição de leitura
      //  3. ao seguir, ele faz o caminho de volta para a parede — e o próximo quadro repete o mesmo gesto
      // Tudo segue o scroll com amortecimento: o toque do celular rola aos trancos e o quadro não pode pular.
      let olharPeso = 0, olharObra = null
      for (const o of obras) {
        const p = (yTela - o.topo) / o.alt
        // 11/11: o quadro volta um pouco antes (0,84 em vez de 0,9) e não se solta enquanto um título está em
        // leitura — o título nunca divide a tela com um quadro em destaque
        // 26/11: obra com tela que rola (mais alta na página): fica em leitura de 22% a 74% dela — o site
        // no quadro desce junto com a rolagem nesse trecho (ver rolar). Sai antes do fim da obra: o título seguinte entra
        // com o fundo calmo (aceite-limpeza). As outras seguem como antes.
        o.p = p
        const jn = o.jan
        const fAlvo = (p < -0.9 || p > 1.5 ? 0 : jn ? suave(0, jn.a, p) * (1 - suave(jn.b, jn.c, p)) : o.rol ? suave(0, 0.22, p) * (1 - suave(0.74, 0.88, p)) : suave(-0.1, 0.38, p) * (1 - suave(0.56, 0.84, p))) * (1 - suave(0.05, 0.4, ler))
        o.fs += (fAlvo - o.fs) * Math.min(1, dt * 6)
        if (Math.abs(fAlvo - o.fs) < 0.0005) o.fs = fAlvo
        // o olhar para o próximo começa quando o anterior volta para a parede (os dois gestos se encadeiam)
        const wAlvo = (p < -1 || p > 1 ? 0 : jn ? suave(jn.w0, jn.w1, p) * (1 - suave(0, jn.w2, p)) : suave(-0.45, -0.15, p) * (1 - suave(0, 0.3, p))) * (1 - ler) * (1 - fPortas) // (Fase 3: nem enquanto as portas estão de pé)
        o.ws += (wAlvo - o.ws) * Math.min(1, dt * 4)
        if (o.ws > olharPeso) { olharPeso = o.ws; olharObra = o }
      }

      cam.position.copy(pos)
      // 12/11: na abertura e no modo LER o mouse quase não gira o olhar — girando, o boneco (que fica ao lado do
      // fio) voltava para trás da coluna do texto
      olhar.copy(frente); olhar.y = OLHO - 0.18 + mouse.sy * -0.35; olhar.x += mouse.sx * 1.6 * (1 - 0.85 * Math.max(ler, abrePc))
      dirOlhar.copy(olhar).sub(pos).normalize()
      if (olharObra && olharPeso > 0.002) {
        dirObra.copy(olharObra.parede.pos).sub(pos); dirObra.y *= 0.5; dirObra.normalize()
        dirOlhar.lerp(dirObra, olharPeso * (retrato ? 0.8 : 0.28)).normalize()
      }
      // abertura no celular: quem chega olha para o pórtico, no alto; o olhar desce quando a rolagem começa
      // (amortecido: o toque rola aos trancos). Enquanto se lê a abertura, o fundo do corredor escurece.
      const abreAlvo = retrato ? 1 - suave(0.02, 0.5, pTopo) : 0
      abre = abre < 0 ? abreAlvo : abre + (abreAlvo - abre) * Math.min(1, dt * 5)
      if (Math.abs(abreAlvo - abre) < 0.0005) abre = abreAlvo
      // no celular o olhar também sobe enquanto se lê uma cabeça: o chão (e o boneco) descem para a faixa de baixo
      // 02/12: com um título em leitura o olhar sobe só um pouco — não há mais boneco do corredor para abrir espaço embaixo,
      // e olhando para o teto a metade de cima da tela ficava preta
      const sobe = retrato ? Math.max(abre, ler * 0.3) : 0
      if (sobe > 0) { dirOlhar.y += ABRE.inclina * sobe; dirOlhar.normalize() }
      aplicarLer(ler, abre)

      olhar.copy(pos).add(dirOlhar)
      cam.lookAt(olhar)
      cam.getWorldDirection(fwd); right.crossVectors(fwd, up).normalize()

      // o letreiro corre; as portas sobem no saguão (o balão do boneco é posicionado junto com ele, mais abaixo)
      correrLetreiro(dt)
      /* 11/11 (Fase 3): as portas sobem DEPOIS que o título e a lista foram lidos — quando a base do bloco passa
         de 30% para 10% da altura da tela —, ficam de pé por ~55% de tela de rolagem (o "palco" delas, sem
         texto por cima) e descem antes de o primeiro quadro da ala se soltar. Antes subiam enquanto a
         cabeça estava na tela, e as placas ficavam atrás do título e dos botões. */
      // 03/12: cada porta pelo palco do SEU capítulo (antes, uma conta só para o saguão das seis)
      let fMax = 0
      portas3d.forEach((p, k) => {
        const bS = (p.cab.base - syTela) / vhTela
        const fS = p.cab.base ? suave(0.3, 0.1, bS) * (1 - suave(-0.45, -0.62, bS)) : 0
        if (fS > 0 && !p.viva) montarPorta(p) // vai começar a subir: posiciona com o layout final
        p.viva = fS > 0
        fMax = Math.max(fMax, fS)
        const fk = suave(0, 1, fS * 1.4)
        p.g.visible = fk > 0.01
        p.g.position.y = (fk - 1) * 3.4
        const alvoH = hoverAcao?.tipo === 'porta' && hoverAcao.k === k ? 1 : 0
        p.hover += (alvoH - p.hover) * Math.min(1, dt * 8)
        if (p.vao.material.map) p.vao.material.color.setScalar(0.72 + p.hover * 0.28)
        p.luz.material.opacity = 0.1 + p.hover * 0.25
        p.g.scale.setScalar((p.esc || 1) * (1 + p.hover * 0.03))
      })
      fPortas = fMax

      // o boneco caminha no fio, à frente da câmera: a velocidade é a da câmera ao longo do fio
      // (negativa = o visitante voltou, ele se vira); olha para o quadro que se soltou da parede
      // 01/12: na abertura ele espera onde sempre esperou (FOLGA_BONECO); no passeio vem para perto (PASSEIO.frente)
      const noPasseio = suave(0.3, 0.9, pTopo)
      /* 03/12: numa curva do fio o ponto a PASSEIO.frente metros fica mais perto da câmera do que no reto, e os pés dele
         saíam pela borda de baixo da tela (no capítulo "Organizar a operação", longo, isso acontece entre dois quadros).
         (04/12) Também diante de um quadro: o pé do quadro pode estar abaixo da borda. A correção (frenteExtra) fica no
         fim, depois de todos os lugares dele — ver "os pés na tela". */
      const uG = Math.min(u + FOLGA_BONECO + (PASSEIO.frente / fioCompr - FOLGA_BONECO) * noPasseio, 0.999)
      fioCurva.getPointAt(uG, guiaPos); fioCurva.getTangentAt(uG, guiaTan); guiaPos.y = 0
      /* 11/11 — o boneco nunca fica atrás de texto nem de botão: quando um bloco de leitura ocupa o lugar dele,
         ele muda de faixa (o alvo é uma fração da meia-largura da tela, à direita do fio):
           celular    · canto de baixo, à direita, na abertura e nas cabeças (o olhar sobe e abre essa faixa)
                      · sai de cena pela direita quando o canto está ocupado (título entrando por baixo) ou há
                        uma legenda de obra aberta; volta para o fio quando o texto passa
           computador · anda pela faixa da direita enquanto o título está na coluna da esquerda */
      const lendo = lerAlvo > 0.3
      const foraCel = retrato && ((lendo && !cantoLivre) || legendaCel)
      const ladoAlvo = retrato ? (foraCel ? LER.fora : Math.max(ABRE.bonecoLado * abre, lendo ? ABRE.bonecoLado : 0)) : Math.max(lendo ? LER.bonecoPc : 0, LER.abrePcLado * abrePc)
      lado = lado < 0 ? ladoAlvo : lado + (ladoAlvo - lado) * Math.min(1, dt * 3.2)
      if (Math.abs(ladoAlvo - lado) < 0.0005) lado = ladoAlvo
      frentePc += (LER.abrePcFrente * abrePc - frentePc) * Math.min(1, dt * 3.2)
      if (lado > 0.0005 || frentePc > 0.001) {
        guiaPos.addScaledVector(guiaTan, retrato ? ABRE.bonecoFrente * Math.min(1, lado / ABRE.bonecoLado) : frentePc).addScaledVector(right, lado * 0.4877 * cam.aspect * ABRE.bonecoProf).setY(0)
        // não atravessa parede nem divisória entre alas
        guiaPos.x = THREE.MathUtils.clamp(guiaPos.x, -(LARG / 2 - 0.7), LARG / 2 - 0.7)
        for (let i = 0; i < N - 1; i++) {
          if (Math.abs(guiaPos.z - (-i * PASSO - 27)) > 1.2) continue
          const livre = LARG / 2 - DIV - 0.55
          if (-ladoAla(i + 1) > 0) guiaPos.x = Math.min(guiaPos.x, livre); else guiaPos.x = Math.max(guiaPos.x, -livre)
        }
      }
      /* 01/12 — diante de um trabalho (computador): o lugar dele é o pé do quadro, do lado de dentro (o do meio da
         tela), meio passo à frente do plano do quadro. Entre os lugares possíveis (PASSEIO.lados: de fora do quadro
         para debaixo dele) fica o primeiro em que ele não entra atrás da legenda — a legenda é HTML e passaria por
         cima dele. Usa o quadro em foco do quadro anterior (um quadro de atraso não se vê). */
      const fv = !retrato && focoAnt && !lendo ? focoAnt : null
      const pesoAlvo = fv ? suave(0.3, 0.85, fv.f) : 0
      verPeso += (pesoAlvo - verPeso) * Math.min(1, dt * 3.5)
      if (Math.abs(pesoAlvo - verPeso) < 0.001) verPeso = pesoAlvo
      if (fv && fv.o !== verObra) { verObra = fv.o; verK = 0; verEm = 0; chegouEm = -1 }
      if (!fv && verPeso < 0.02) verObra = null
      if (verObra && verPeso > 0.001) {
        const o = verObra, meia = (o.w * o.grupo.scale.x) / 2
        const lugarDe = (k, saida) => saida.copy(o.grupo.position).addScaledVector(right, o.lado * (meia + PASSEIO.lados[k])).addScaledVector(fwd, -PASSEIO.recuo).setY(0)
        if (t >= verEm) {
          verEm = t + 0.35
          const leg = o.leg || (o.leg = o.el.querySelector('.obra-legenda'))
          const rl = leg?.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight
          const livre = (k) => {
            lugarDe(k, verTmp); const alt = guia.altura * PASSEIO.escala
            const d = Math.max(0.5, cabB.copy(verTmp).sub(cam.position).dot(fwd)), meiaPx = (PASSEIO.meiaLarg * PASSEIO.escala) / ((2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / vh)
            cabB.copy(verTmp).project(cam); const x = (cabB.x + 1) / 2 * vw, yPe = (1 - cabB.y) / 2 * vh
            cabB.copy(verTmp).setY(alt).project(cam); const yCab = (1 - cabB.y) / 2 * vh
            if (x - meiaPx < 8 || x + meiaPx > vw - 8) return false
            return !(rl && rl.width > 0 && x + meiaPx + 14 > rl.left && x - meiaPx - 14 < rl.right && yPe > rl.top - 10 && yCab < rl.bottom + 10)
          }
          if (!livre(verK)) { let k = 0; while (k < PASSEIO.lados.length - 1 && !livre(k)) k++; verK = k }
        }
        lugarDe(verK, verPos)
        verPos.x = THREE.MathUtils.clamp(verPos.x, -(LARG / 2 - 0.7), LARG / 2 - 0.7)
        const e = verPeso * verPeso * (3 - 2 * verPeso)
        guiaPos.lerp(verPos, e)
      }
      /* 01/12 — celular: entre dois trabalhos a câmera vira o rosto para o próximo quadro, ainda na parede, e o fio
         (com o boneco) saía da tela estreita. Agora ele vai na frente até o quadro: para a um passo da parede, embaixo
         dele, e olha para cima — é para lá que a câmera está olhando. Quando o quadro se solta e a legenda abre,
         ele sai de cena como antes. */
      paredePeso = 0
      if (retrato && olharObra && !lendo) {
        paredePeso = suave(0.05, 0.6, olharPeso)
        if (paredePeso > 0.001) {
          verTmp.copy(olharObra.parede.pos); verTmp.x += olharObra.lado * 1.25; verTmp.y = 0
          guiaPos.lerp(verTmp, paredePeso)
        }
      }
      /* (03/12, refeito em 04/12) os pés na tela, no computador, em qualquer lugar dele (no fio, de lado, diante de um
         quadro): se os pés passam de 93% da altura da tela, ele se afasta da câmera até o ponto do chão que aparece a
         90% — conta exata (o raio da câmera até o chão), não tentativa, para valer também com a cena lenta; quando
         sobra espaço (pés acima de 85%), volta. */
      if (!retrato) {
        fundoV.set(fwd.x, 0, fwd.z); if (fundoV.lengthSq() > 1e-6) fundoV.normalize()
        guiaPos.addScaledVector(fundoV, frenteExtra)
        cabB.copy(guiaPos).project(cam); const yPe = (1 - cabB.y) / 2
        let alvoX = frenteExtra
        if (yPe > 0.93 || (frenteExtra > 0 && yPe < 0.85)) {
          verTmp.set(cabB.x, 1 - 2 * 0.9, 0.5).unproject(cam).sub(cam.position)
          if (verTmp.y < -0.01) {
            const k = cam.position.y / -verTmp.y
            alvoX = frenteExtra + (cam.position.x + verTmp.x * k - guiaPos.x) * fundoV.x + (cam.position.z + verTmp.z * k - guiaPos.z) * fundoV.z
          } else alvoX = 6
          alvoX = THREE.MathUtils.clamp(alvoX, 0, 6)
        }
        const antes = frenteExtra
        frenteExtra += (alvoX - frenteExtra) * Math.min(1, dt * 8)
        guiaPos.addScaledVector(fundoV, frenteExtra - antes)
        guiaPos.x = THREE.MathUtils.clamp(guiaPos.x, -(LARG / 2 - 0.7), LARG / 2 - 0.7)
      } else frenteExtra += (0 - frenteExtra) * Math.min(1, dt * 2)
      // a passada acompanha o deslocamento real: para a frente no fio, ou de lado quando troca de faixa
      if (!guiaComecou) { guiaAnt.copy(guiaPos); guiaComecou = true }
      guiaDelta.subVectors(guiaPos, guiaAnt); guiaAnt.copy(guiaPos)
      const vLong = dt > 0 ? guiaDelta.dot(guiaTan) / dt : 0, vLat = dt > 0 ? guiaDelta.dot(right) / dt : 0
      const deLado = Math.abs(vLat) > Math.abs(vLong)
      let vGuia = THREE.MathUtils.clamp(deLado ? Math.abs(vLat) : vLong, -6, 6)
      // parado diante de um trabalho, o quadro flutua e o lugar dele acompanha: esse resto de movimento não vira passo
      if ((verPeso > 0.95 || paredePeso > 0.95) && Math.abs(vGuia) < 0.2) vGuia = 0
      if (deLado) guiaRumo.copy(right).multiplyScalar(Math.sign(vLat)); else guiaRumo.copy(guiaTan)
      guia.raiz.position.copy(guiaPos)
      guiaDelta.subVectors(cam.position, guiaPos).setY(0).setLength(1.1)
      luzGuia.position.copy(guiaPos).add(guiaDelta).setY(1.5)
      // no computador, em modo LER, o foco dele fica do lado de fora (direita): a luz não cai na coluna do texto
      // (02/12: na janela larga ele está na faixa da direita, longe do texto — a luz fica quase de frente para ele)
      if (!retrato && ler > 0.001) luzGuia.position.addScaledVector(right, (window.innerWidth >= 1100 ? 0.25 : 1.0) * ler)
      // no celular ele some de cena enquanto o painel de opções está aberto (abre na faixa dele) e quando sai pela direita
      bonecoSome += ((foraCel ? 1 : 0) - bonecoSome) * Math.min(1, dt * 7)
      /* 26/11: o boneco do corredor recebe na abertura e sai quando o passeio começa — dali em diante quem acompanha é
         o companheiro, num canto fixo da tela (Companheiro.jsx, entra a partir de 26% da primeira tela) */
      /* 01/12: ele não sai mais quando o passeio começa. Sai enquanto um título está em leitura (depois da abertura):
         ali o companheiro assume, grande, com a fala daquela parte. */
      /* 02/12 (pedido do Victor: "o personagem está se perdendo no fluxo de troca de informações; ele não deve sair da
         tela do começo ao fim"). Havia duas figuras se revezando a cada troca de assunto — a do corredor encolhia e
         sumia, a de primeiro plano aparecia em outro ponto, de outro tamanho. Agora há UMA por tipo de tela:
           computador (janela larga) · o boneco do corredor fica em cena o passeio inteiro: com um título em leitura
                       ele anda pela faixa livre da direita, maior, e a fala daquela parte aparece ao lado dele
                       (Companheiro.jsx só desenha o balão, ancorado nele — window.__guiaTela);
           celular     · o boneco do corredor recebe na abertura e passa a vez UMA vez, quando o passeio começa: dali
                       em diante o companheiro fica fixo no canto de baixo, do começo ao fim (não há chão livre no
                       celular: a legenda de cada trabalho cobre onde o boneco do corredor estaria).
         Numa janela estreita de computador (menos de 1100 px) o texto chega à faixa da direita: vale a regra antiga,
         em que o companheiro assume enquanto um título é lido. */
      const largo = !retrato && window.innerWidth >= 1100
      const saiCorredor = retrato ? suave(0.12, 0.3, pTopo) : largo ? 0 : suave(0.3, 0.65, ler) * suave(0.25, 0.4, pTopo)
      bonecoSome = Math.max(bonecoSome, saiCorredor)
      // diante de um quadro ele fica um pouco menor (e o quadro, um palmo mais alto): a cabeça dele cobria um terço da altura do site mostrado
      escPasseio = (1 + (PASSEIO.escala - 1) * noPasseio) * (largo ? 1 + PASSEIO.palco * ler * suave(0.25, 0.4, pTopo) : 1) * (1 - 0.12 * verPeso)
      // 26/11: no celular ele recebe maior (o logo saiu e deixou espaço); volta ao tamanho do passeio quando a rolagem começa
      guia.raiz.scale.setScalar(Math.max(0.001, suave(0, 1, entrada.v) * (1 - bonecoSome) * Math.max(escPasseio, 1 + 0.32 * (retrato ? abre : 0))))
      // no modo LER o foco dele fecha: ilumina o boneco e o chão em volta, sem acender a parede atrás dos rótulos
      luzGuia.intensity = 5.5 * (1 - bonecoSome) * (largo ? 1 + 0.9 * ler : 1 - 0.3 * ler); luzGuia.distance = 7 - (retrato ? 3.5 : largo ? 2.4 : 4.2) * ler
      /* 15/11 — a recepção: na abertura (antes de a rolagem começar) o boneco fica de frente para quem chega, acena
         quando aparece e de novo a cada ~9 s, e o balão de fala fica ao lado da cabeça dele — à direita no computador
         (o texto da abertura ocupa a esquerda), à esquerda no celular (ele fica no canto direito). */
      const recebe = (1 - suave(0.03, 0.22, pTopo)) * (entrada.v > 0.98 ? 1 : 0) * (1 - ler) * (1 - bonecoSome)
      balaoV += ((recebe > 0.5 ? 1 : 0) - balaoV) * Math.min(1, dt * (recebe > 0.5 ? 5 : 9))
      if (recebe > 0.5 && Math.abs(vGuia) < 0.2) { acenoEm -= dt; if (acenoEm <= 0) { guia.acenar(); acenoEm = 9 } } else acenoEm = Math.min(acenoEm, 0.6)
      const ladoB = !retrato
      if (ladoB !== balaoLado) { balaoLado = ladoB; placaBalao.pintar(hoverAcao?.tipo === 'tour', balaoLado) }
      balao.visible = balaoV > 0.02
      if (balao.visible) {
        /* O balão é colocado pela TELA: acha a cabeça do boneco em px e ocupa o espaço livre ao lado dela —
           no computador, acima e à direita (até a borda); no celular, à esquerda, entre os botões da abertura e a
           base da tela. Se não couber um balão legível (tela muito baixa), ele não aparece: o botão em HTML basta. */
        /* 02/12: as contas usam o tamanho da TELA DO 3D (o canvas), não o da janela. No Chrome do iPhone o canvas pode
           ser mais alto que a parte visível (a barra de baixo fica por cima dele): medindo pela janela, o balão saía
           ~10% maior e a ponta esquerda passava da borda — "Oi! Eu sou o Victor" aparecia cortado (print do Victor,
           02/12). O limite de baixo continua sendo o fim da parte visível. */
        const vw = host.clientWidth || window.innerWidth, vh = host.clientHeight || window.innerHeight, hB = guia.altura
        const visivelAte = Math.min(vh, window.visualViewport?.height || window.innerHeight)
        const d = Math.max(0.5, cabB.copy(guiaPos).sub(cam.position).dot(fwd))
        const mpp = (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / vh // metros por px, na profundidade do boneco
        cabB.copy(guiaPos); cabB.y = hB * 0.8; cabB.project(cam)
        const hx = (cabB.x + 1) / 2 * vw, hy = (1 - cabB.y) / 2 * vh, meiaLarg = (hB * 0.3) / mpp, cabeca = (hB * 0.2) / mpp
        ctasEm -= dt
        if (ctasEm <= 0) { ctasEm = 0.4; ctasEl = ctasEl || document.querySelector('.entrada-ctas'); ctasBase = ctasEl ? ctasEl.getBoundingClientRect().bottom : 0 }
        let largPx, cx, cy
        if (ladoB) {
          largPx = Math.min(RECEBE.balaoPc, vw - 24 - (hx + meiaLarg * 0.4))
          const altPx = largPx * BAL.h / BAL.w
          cx = hx + meiaLarg * 0.4 - largPx * 0.084 + largPx / 2
          cy = Math.max(topoUtil + 12 + altPx / 2, hy - cabeca - altPx / 2)
        } else {
          const topo = ctasBase + 12, base = visivelAte - 10
          largPx = Math.min(RECEBE.balaoCel, hx - meiaLarg - 6 - 12, (base - topo) * BAL.w / BAL.h)
          const altPx = largPx * BAL.h / BAL.w
          cx = hx - meiaLarg - 6 - largPx / 2
          cy = THREE.MathUtils.clamp(hy + altPx * 0.09 - altPx * 0.5 + altPx * 0.0, topo + altPx / 2, base - altPx / 2)
        }
        if (largPx < RECEBE.minimo) balao.visible = false
        else {
          upCam.crossVectors(right, fwd)
          balao.position.copy(cam.position).addScaledVector(fwd, d).addScaledVector(right, (cx - vw / 2) * mpp).addScaledVector(upCam, (vh / 2 - cy) * mpp)
          balao.quaternion.copy(cam.quaternion)
          const e = balaoV * balaoV * (3 - 2 * balaoV)
          balao.scale.setScalar(largPx * mpp * (0.6 + 0.4 * e)); telaBalao.material.opacity = e
        }
      }
      // 01/12: diante do trabalho ele vira o corpo para o quadro e fica olhando; ao chegar, mostra com o braço do lado
      // do quadro por ~3 s e repete o gesto de tempos em tempos
      const naParede = paredePeso > 0.6 && olharObra // celular: diante do quadro ainda pendurado
      const vendo = ((verObra && verPeso > 0.6) || naParede) && bonecoSome < 0.5
      const obraVista = naParede ? olharObra : verObra
      vendoObra = vendo && chegouEm >= 0 ? obraVista.el.id : null
      if (vendo) {
        verAlvo.copy(naParede ? olharObra.parede.pos : verObra.grupo.position)
        // chegou quando o lugar dele já é o do quadro (pela posição, não pela velocidade: num aparelho lento o passo medido nunca zera)
        if (chegouEm < 0 && (naParede ? paredePeso : verPeso) > 0.92) { chegouEm = t; mostrarAte = t + 3.2 }
        if (chegouEm >= 0 && t > mostrarAte + 7) mostrarAte = t + 2.4
      } else chegouEm = -1
      /* 02/12: é ele quem vira o quadro — enquanto o quadro gira, o braço do lado do quadro empurra a borda; quando o
         verso assenta (ou a frente volta), ele mostra com o braço o que apareceu */
      const girando = vendo && !naParede && verObra.eco && verObra.giro > 0.002 && verObra.giro < 0.998
      if (vendo && !naParede && verObra.viraMarca) { verObra.viraMarca = false; mostrarAte = t + ECO.dur + 3.4 }
      virandoAgora = !!girando
      guia.virar(girando ? (verObra.lado < 0 ? 'dir' : 'esq') : null, girando ? (verObra.noVerso ? verObra.giro : 1 - verObra.giro) : 0)
      guia.admirar(!!vendo && chegouEm >= 0)
      guia.mostrar(vendo && !girando && chegouEm >= 0 && t < mostrarAte ? (obraVista.lado < 0 ? 'dir' : 'esq') : null)
      guia.atualizar(dt, { v: vGuia, tangente: guiaRumo, camera: cam.position, alvo: vendo ? verAlvo : olharObra && olharPeso > 0.05 ? olharObra.grupo.position : null, t, receber: recebe > 0.5 || (largo && ler > 0.5), encarar: vendo ? verAlvo : null })

      let maior = 0, maiorObra = null, atual = olharPeso > 0.05 ? olharObra : null, maiorLuz = olharPeso
      const dist = retrato ? 7.2 : 4.6
      const largVisivel = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect
      /* 11/11 (Fase 5): com o alcance da câmera em 340 m, o que a névoa já apagou deixa de ser desenhado por
         distância (a 150 m a névoa não deixa nada visível). Assim o corredor inteiro não entra na conta do
         celular: o número de objetos desenhados volta a ser o de antes. */
      for (let i = 0; i < luzesTeto.length; i++) { const v = Math.abs(luzesTeto[i][0].position.z - cam.position.z) < LONGE && !(i === 1 && retrato); luzesTeto[i][0].visible = luzesTeto[i][1].visible = v }
      for (const d of divisorias) d.visible = Math.abs(d.position.z - cam.position.z) < LONGE
      // modo LER: os quadros se recolhem na parede enquanto um título é lido e voltam quando ele passa
      // (Fase 3: e enquanto as portas do saguão estão de pé — o palco é só delas)
      const presAlvo = (1 - suave(0.25, 0.75, ler)) * (1 - suave(0.05, 0.6, fPortas))
      for (const o of obras) {
        const f = o.fs
        // na abertura do computador, a parede do lado do texto (a esquerda) fica livre: os quadros dela surgem quando o passeio começa
        let presObra = !retrato && o.lado > 0 ? Math.min(presAlvo, 1 - suave(0.3, 0.8, abrePc)) : presAlvo
        // 12/11 (modo VER): com uma obra em foco, os quadros da parede atrás da legenda se recolhem — no computador a
        // parede do lado da legenda; no celular, onde a legenda ocupa a largura toda, as duas (usa o foco do quadro anterior)
        if (focoAnt && focoAnt.o !== o && (retrato || o.lado !== focoAnt.o.lado) && o.fs <= 0.001) presObra = Math.min(presObra, 1 - suave(0.35, 0.8, focoAnt.f))
        o.ps += (presObra - o.ps) * Math.min(1, dt * 4); if (Math.abs(presObra - o.ps) < 0.001) o.ps = presObra
        const pe = Math.max(0.001, o.ps * o.ps * (3 - 2 * o.ps))
        o.grupo.visible = pe > 0.02 && (f > 0.001 || Math.abs(o.parede.pos.z - cam.position.z) < LONGE)
        const focoObra = f > 0.72
        if (focoObra !== o.foco) { o.foco = focoObra; o.el.classList.toggle('em-foco', focoObra) }
        if (o.rol && o.tela) rolar(o, f, dt)
        // 09/11: no celular, o quadro que chega na leitura troca para a imagem grande (1920 px) — só ele
        if (f > 0.3 && o.hd && o.tela) {
          const url = o.hd; o.hd = null
          loader.load(url, (t2) => {
            if (!vivo) return
            t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = maxAniso
            const velha = o.tela.material.map; o.tela.material.map = t2; o.tela.material.needsUpdate = true; velha?.dispose()
          })
        }
        if (f <= 0.001) { if (o.f) { o.grupo.position.copy(o.parede.pos); o.grupo.quaternion.copy(o.parede.quat); o.f = 0 } if (o.giro) { o.giro = 0; if (o.noVerso) viraPara(o, false) } o.grupo.scale.setScalar(pe); continue }
        o.f = f
        const e = easeInOut(f)
        // 02/12: o deslocamento lateral acompanha a largura da tela (era 1,75 m fixo: em 16:10 a borda do quadro saía da tela)
        alvoPos.copy(cam.position).addScaledVector(fwd, dist).addScaledVector(right, retrato ? 0 : -o.lado * Math.min(1.75, largVisivel * 0.235)).addScaledVector(up, (retrato ? 0.85 : 0.17) + Math.sin(t * 1.1) * 0.04)
        // a curva: da parede, primeiro para o meio do corredor (e um pouco para cima), depois para a frente de quem anda
        ctrl.copy(o.parede.pos); ctrl.x += o.lado * 2.8; ctrl.y += 0.45
        const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c = e * e
        o.grupo.position.set(0, 0, 0).addScaledVector(o.parede.pos, a).addScaledVector(ctrl, b).addScaledVector(alvoPos, c)
        // vira de frente um pouco antes de chegar, com um leve balanço de quem foi tirado da parede
        o.grupo.quaternion.slerpQuaternions(o.parede.quat, cam.quaternion, suave(0, 0.85, e))
        balanco.setFromAxisAngle(eixoZ, Math.sin(Math.PI * e) * 0.07 * o.lado); o.grupo.quaternion.multiply(balanco)
        /* 02/12: a virada. A borda do lado do boneco (o lado de dentro da tela) vai para o fundo, a outra vem para a
           frente — é ele quem empurra. No meio do giro o quadro encolhe um pouco: de lado ele chega mais perto de
           quem olha, e sem isso a borda passava da tela. */
        const gAlvo = o.noVerso ? 1 : 0
        if (o.giro !== gAlvo) o.giro = THREE.MathUtils.clamp(o.giro + Math.sign(gAlvo - o.giro) * dt / ECO.dur, 0, 1)
        const gE = easeInOut(o.giro)
        if (gE > 0.0005) { giroQ.setFromAxisAngle(eixoY, (retrato ? 1 : o.lado) * Math.PI * gE); o.grupo.quaternion.multiply(giroQ) }
        let escAlvo = Math.min(1, (largVisivel * (retrato ? 0.9 : 0.48)) / o.w)
        // 12/11: no computador, um quadro em pé (o app do Caminho 2) também cabe na altura — os deitados não mudam
        if (!retrato && o.h) escAlvo = Math.min(escAlvo, (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 0.74) / (o.h + 0.5))
        /* 12/11 (Fase 5): no celular o quadro em leitura cabe INTEIRO entre o cabeçalho e o topo da legenda (antes
           a legenda podia cobrir a base do quadro, em telas mais baixas como 360×740): centro e altura saem da faixa
           livre medida a cada quadro, com amortecimento */
        if (retrato && o.h) {
          const leg = o.leg || (o.leg = o.el.querySelector('.obra-legenda'))
          const rl = leg?.getBoundingClientRect(), vh = window.innerHeight
          if (rl && rl.height > 0) {
            const Hv = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
            const cima = topoUtil + 12, baixo = Math.max(cima + vh * 0.1, Math.min(vh, rl.top) - 12) // legenda alta (portas): quadro menor, mas inteiro
            const hTot = o.h + 0.5 // moldura em cima, placa embaixo
            const escAlt = (((baixo - cima) / vh) * Hv * 0.96) / hTot
            const subirAlvo = ((vh / 2 - (cima + baixo) / 2) / vh) * Hv
            o.esc2 = o.esc2 == null ? escAlt : o.esc2 + (escAlt - o.esc2) * Math.min(1, dt * 6)
            o.sub2 = o.sub2 == null ? subirAlvo : o.sub2 + (subirAlvo - o.sub2) * Math.min(1, dt * 6)
            escAlvo = Math.min(escAlvo, o.esc2)
            alvoPos.addScaledVector(up, o.sub2 + 0.155 * escAlvo - 0.85) // troca o 0,85 fixo pela faixa livre
            o.grupo.position.set(0, 0, 0).addScaledVector(o.parede.pos, a).addScaledVector(ctrl, b).addScaledVector(alvoPos, c)
          }
        }
        o.grupo.scale.setScalar((1 + (escAlvo - 1) * e) * pe * (1 - 0.12 * Math.sin(Math.PI * gE)))
        if (f > maior) { maior = f; maiorObra = o }
        if (f > maiorLuz) { maiorLuz = f; atual = o }
      }
      // quem está em foco: o guia (barra "Quero algo assim") só aparece com obra em foco; no celular, a legenda
      // aberta ocupa a faixa do boneco
      focoAnt = maiorObra ? { o: maiorObra, f: maior } : null
      const emLeitura = obras.find((o) => o.foco)
      legendaCel = retrato && !!emLeitura
      if ((emLeitura?.el.id || null) !== focoId) { focoId = emLeitura?.el.id || null; window.dispatchEvent(new CustomEvent('flow:obra-foco', { detail: focoId })) }
      // no celular o quadro sobe à frente do pórtico: o logo esmaece enquanto se lê
      // (11/11: e também quando o passeio começa — ele sai por cima sem virar uma mancha atrás do cabeçalho)
      // (11/11, Fase 2: no computador ele esmaece quando o título da Ala 01 entra em leitura e não volta — o logo
      // é a fachada da abertura; antes reaparecia gigante atrás das legendas das primeiras obras)
      const opPortico = retrato ? (1 - 0.85 * suave(0.2, 0.8, maior)) * suave(0.5, 0.9, abre) : (1 - suave(0.1, 0.6, ler)) * (1 - suave(0.7, 1.15, pTopo))
      // 09/11: com o buffer em alta faixa, o reflexo forte do latão atravessava a transparência —
      // o reflexo esmaece junto (e a opacidade cai em curva) para o logo sumir de verdade atrás do quadro
      matCreme.opacity = matLataoL.opacity = opPortico * opPortico
      matCreme.envMapIntensity = matLataoL.envMapIntensity = opPortico
      matCreme.emissiveIntensity = 0.14 * opPortico
      // o letreiro entra depois da abertura
      // (11/11: no retrato ele também se recolhe no teto quando o passeio começa — não passa por trás do cabeçalho)
      // (26/11: no computador também — com a página mais alta a câmera anda menos por rolagem e o letreiro ficava atrás
      //  do título da abertura saindo por cima, quando a Ala 01 entrava)
      letreiroAtual.grupo.position.y = letreiroAtual.L.y + (1 - entrada.v) * 2.2 + (letreiroAtual.nome === 'retrato' ? (1 - abre) * 2 : suave(0.15, 0.45, pTopo) * 2.6)

      // com uma obra flutuando, o grão de filme quase some (ele sujava o print)
      const foco = maior > 0.35
      if (foco !== emFoco) { emFoco = foco; document.documentElement.classList.toggle('obra-em-foco', foco) }
      // 27/11: modo LER à vista do companheiro — com um título em leitura o 3D está calmo e sobra palco para ele
      const lendoAgora = ler > 0.5
      if (lendoAgora !== lendoCls) { lendoCls = lendoAgora; document.documentElement.classList.toggle('lendo', lendoAgora) }
      const ala = Math.round(prog * (N - 1)), alaZ = (i) => -i * PASSO
      if (atual) { spotA.position.copy(cam.position).addScaledVector(up, ALT - 0.2 - OLHO).addScaledVector(fwd, 1.5); spotA.target.position.copy(atual.grupo.position) }
      else { spotA.position.set(0, ALT - 0.2, alaZ(ala) - 4); spotA.target.position.set(0, 1.4, alaZ(ala) - 14) }
      const prox = Math.min(ala + 1, N - 1)
      spotB.position.set(0, ALT - 0.2, alaZ(prox) - 4); spotB.target.position.set(0, 1.4, alaZ(prox) - 14)
      /* 11/11 (Fase 4): nas alas de texto as luzes baixam, mas a peça da ala ganha o foco dela (no computador):
         um facho fechado, de cima, que acende a peça e o chão em volta sem chegar à coluna do texto.
         No celular a peça se recolhe enquanto o texto está na tela (não há faixa livre para ela). */
      let peca = null, dPeca = Infinity
      for (const g of pecasAla) {
        const d = cam.position.z - g.position.z
        if (d > -3 && d < 28 && d < dPeca) { dPeca = d; peca = g }
        const alvoP = retrato ? 1 - suave(0.1, 0.6, ler) : 1
        g.userData.pres = (g.userData.pres ?? 1) + (alvoP - (g.userData.pres ?? 1)) * Math.min(1, dt * 4)
        /* 01/12: as peças das alas somem a 75 m (antes, a 150 m, o limite geral). A dos degraus é de VIDRO: enquanto um
           objeto com transmissão está visível, o three desenha a cena inteira uma vez a mais por quadro — e a 75 m a
           névoa já apagou 98% da peça. Com a página mais curta ela tinha entrado no alcance já na abertura (136 m),
           e o primeiro quadro da home ficou ~70% mais caro sem nada novo na tela. */
        g.visible = g.userData.pres > 0.02 && d < LONGE_PECA && d > -20; g.scale.setScalar(Math.max(0.001, g.userData.pres))
      }
      if (introAcabou) {
        if (peca && !retrato) { spotB.position.set(peca.position.x - 0.5, ALT - 0.3, peca.position.z + 2.4); spotB.target.position.set(peca.position.x, peca.position.y > 1 ? peca.position.y : 1.4, peca.position.z); spotB.angle = Math.PI / 11; spotB.intensity = INT.spotB * 1.7 }
        else { spotB.angle = Math.PI / 5; spotB.intensity = INT.spotB * (1 - LER.cena * ler) }
      }
      sol.position.set(pos.x + 3, pos.y + 7, pos.z + 4); sol.target.position.set(pos.x, 0, pos.z - 10)

      lockup.rotation.y = lockupGiro + Math.sin(t * 0.5) * (retrato ? 0.04 : 0.08)
      for (const g of pecasAla) { const no = g.children[0]; if (no?.geometry?.type === 'TorusKnotGeometry') { no.rotation.y = t * 0.4; no.rotation.x = Math.sin(t * 0.3) * 0.3 } for (const c of g.children) if (c.userData.billboard) c.lookAt(cam.position) }
      po.position.y = Math.sin(t * 0.15) * 0.3; po.rotation.y = t * 0.01

      // foco de câmera no quadro em leitura (o fundo desfoca)
      acab.foco(retrato ? 7.2 : 4.6, suave(0.5, 0.95, maior))
      acab.desenhar(dt)
      if (primeiro) { primeiro = false; document.documentElement.classList.add('expo-pronta'); window.dispatchEvent(new Event('flow:expo-pronta')) }
      // a abertura só começa depois de uns quadros já desenhados: o 1º quadro compila os shaders (trava),
      // e se a queda das letras começasse ali o visitante via só o fim dela
      if (!renderizou && ++quadrosDesenhados >= 4) { renderizou = true; if (introTl && introTl.paused()) introTl.play() }
      raf = requestAnimationFrame(quadro)
    }
    window.__flowCarga?.(0.8, 'Acendendo as luzes')
    quadro()

    return () => {
      vivo = false
      cancelAnimationFrame(raf); introTl?.kill(); ro.disconnect(); clearTimeout(remedir)
      window.removeEventListener('resize', medir)
      if (temMouse) window.removeEventListener('pointermove', aoMover)
      window.removeEventListener('click', aoClicar); window.removeEventListener('pointermove', aoPairar)
      document.body.style.cursor = ''
      document.removeEventListener('visibilitychange', aoVis)
      acab.dispose(); pmrem.dispose(); renderer.dispose(); host.innerHTML = ''
      for (const o of obras) soltarVideo(o)
      roHost.disconnect(); cancelAnimationFrame(roEm)
      document.documentElement.classList.remove('obra-em-foco', 'lendo'); delete window.__expoOcupado; delete window.__guiaEmCena; delete window.__guiaTela; delete window.__passeio
      window.dispatchEvent(new CustomEvent('flow:obra-foco', { detail: null }))
      obras.forEach((o) => o.el.classList.remove('em-foco'))
      if (pularRef) pularRef.current = null
    }
    // monta UMA vez: quando a abertura acaba, a cena segue a mesma (antes ela era desmontada e remontada
    // no fim da abertura, e o logo da fachada sumia e voltava)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div id="canvas-root" ref={hostRef} aria-hidden="true" />
}
