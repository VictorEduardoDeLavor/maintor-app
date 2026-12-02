/* ================================================================
   CONTEÚDO REAL DO SITE — o único lugar para editar depoimentos e telas.

   ⚠️ REGRA DA CASA (BRIEF, regra 2): zero prova social inventada.
   Enquanto uma lista estiver vazia, a seção correspondente NÃO é
   renderizada. Nunca preencher com exemplo, placeholder ou "lorem".
   Só entra aqui o que existe de verdade e foi autorizado por quem falou.
   ================================================================ */

/* DEPOIMENTOS ----------------------------------------------------
   Preencher SÓ com depoimento real, com autorização de quem assina.
   Formato:
   {
     texto: 'o que a pessoa disse, na palavra dela',
     nome: 'Poliana',
     papel: 'VOKE WEAR — moda fitness feminina',
     foto: '/midia/depoimentos/poliana.webp',   // opcional
     link: 'https://vokewear.com.br',           // opcional
     linkRotulo: 'Ver a loja',                  // opcional
   }
   Pendente: áudio da Poliana (pedido em comercial/pedido-depoimento-poliana.md).
   ---------------------------------------------------------------- */
export const depoimentos = []

/* TELAS DOS SISTEMAS --------------------------------------------
   Capturas REAIS de tela dos sistemas que a Maintor desenvolveu.
   Sem dado de cliente visível (nome, CPF, telefone, foto de paciente):
   usar conta de demonstração ou dados mascarados antes de capturar.
   Formato:
   {
     src: '/midia/telas/task-tarefas.webp',
     alt: 'descrição objetiva do que a tela mostra',
     sistema: 'Task',
     titulo: 'Tarefas por setor e responsável',
     nota: 'uma linha sobre o que aquela tela resolve',
     largura: 1440, altura: 900,
   }
   Como capturar: ver marca/guia-capturar-telas.md na área maintor-flow.
   ---------------------------------------------------------------- */
export const telas = []

/* QUEM ATENDE (02/12) ------------------------------------------
   O Victor de verdade, logo abaixo do formulário de contato: a abertura promete "quem constrói é quem atende", e o
   visitante só via o boneco. Pedido do Victor: incluir o acesso ao LinkedIn dele e um trecho tirado de lá.
   ⚠️ Mesma regra dos depoimentos: nada inventado. O bloco NÃO aparece enquanto `texto` e `linkedin` estiverem
   vazios. Só entra o que o Victor escreveu (o "Sobre" do LinkedIn, por exemplo) e o endereço do perfil dele.
     nome      como ele assina (ex.: 'Victor Eduardo')
     papel     uma linha (ex.: 'Fundador da Maintor · desenvolvimento e atendimento')
     texto     duas ou três frases, na palavra dele
     foto      opcional: '/midia/quem/victor.webp' (retrato quadrado, 320 px ou mais)
     linkedin  endereço completo do perfil (https://www.linkedin.com/in/…)
   Ao preencher o linkedin, acrescente o mesmo endereço em "sameAs" no JSON-LD do index.html.
   ---------------------------------------------------------------- */
// 02/12: preenchido com o perfil do Victor no LinkedIn (prints e endereço enviados por ele). `papel` é o cargo atual
// de lá; `texto` são as duas primeiras frases do "Sobre", na palavra dele; a foto é a do perfil.
export const quemAtende = {
  nome: 'Victor Eduardo',
  papel: 'Fundador da Maintor Flow · sistemas sob medida e automação',
  texto: 'Sou engenheiro de produção formado pela USP, com 10 anos entre indústria e consultoria. Junto as duas pontas: entendo o processo no chão da operação e construo o sistema que faz ele rodar.',
  foto: '/midia/quem/victor.webp',
  linkedin: 'https://www.linkedin.com/in/victor-eduardo-557733124',
}
