/* ================================================================
   DIAGNÓSTICOS (22/12/2026) — um questionário por dor, um por capítulo da home.

   Para que servem: cada publicação do Instagram fala de UMA dor e leva para o questionário DELA. Quem responde sai
   com uma leitura do próprio caso (e com o que dá para fazer hoje, sem gastar), e a conversa no WhatsApp já chega
   com o resumo: a dor, o ramo, o tamanho da equipe, a pressa e a tarefa que mais pesa.

   Regras da casa que valem aqui:
   · nada inventado: a leitura só repete e interpreta o que a pessoa marcou; nenhum número de mercado, nenhuma promessa
   · resposta honesta: quem está bem lê que NÃO precisa da gente agora
   · sem preço, e sem pedir telefone para mostrar o resultado
   · linguagem de dono de negócio (marca: prática, próxima, sem jargão)

   Formato de uma pergunta:
     id, q (a pergunta), ajuda (opcional), varias: true (marca mais de uma), texto: true (resposta livre, opcional)
     se: { idDaPergunta: ['opção', …] }   só aparece se a resposta foi uma dessas — é a sequência que muda
     ops: [{ id, t (texto), p (peso 0 a 3), l (a frase da leitura), r (como vai no resumo; se faltar, usa t) }]
   resultado: três níveis pelo peso médio (alto ≥ 0.6, medio ≥ 0.3, base)
   hoje: passos gratuitos; `se` casa com a resposta, e os que casam vêm primeiro (mostra três)

   Quem usa: diagnostico-paginas.js (escreve as páginas no build), src/paginas/diagnostico.js (roda o questionário),
   menu-paginas.js (a primeira pergunta em cada página de serviço), src/App.jsx (o convite em cada capítulo).
   ================================================================ */

/* as perguntas que fecham todos os questionários: quem é, de que tamanho, com que pressa, e a tarefa que mais pesa */
const FIM = [
  { id: 'ramo', q: 'Qual é o seu ramo?', ops: [
    { id: 'comercio', t: 'Comércio ou loja' }, { id: 'servicos', t: 'Serviços ou escritório' }, { id: 'saude', t: 'Clínica ou saúde' },
    { id: 'industria', t: 'Indústria ou oficina' }, { id: 'alimentacao', t: 'Alimentação' }, { id: 'beleza', t: 'Beleza ou estética' },
    { id: 'fitness', t: 'Academia ou personal' }, { id: 'consultoria', t: 'Consultoria ou ensino' }, { id: 'outro', t: 'Outro' }] },
  { id: 'equipe', q: 'Quantas pessoas trabalham com você?', ops: [
    { id: 'so', t: 'Só eu' }, { id: 'ate7', t: 'De 2 a 7' }, { id: 'ate20', t: 'De 8 a 20' }, { id: 'ate50', t: 'De 21 a 50' }, { id: 'mais50', t: 'Mais de 50' }] },
  { id: 'quando', q: 'Quando você quer isso resolvido?', ops: [
    { id: 'agora', t: 'O quanto antes' }, { id: 'tres', t: 'Nos próximos três meses' }, { id: 'pesquisa', t: 'Ainda estou pesquisando' }] },
  { id: 'tarefa', q: 'Se uma tarefa saísse das suas costas amanhã, qual seria?', ajuda: 'Escreva do seu jeito. Se preferir, pule.', texto: true,
    exemplo: 'Ex.: conferir comprovante de Pix toda noite' },
]

export const DIAGNOSTICOS = [
  {
    id: 'operacao', capitulo: 'operacao', pose: 'operacao', objetivo: 'Organizar a operação',
    chamada: 'Tudo depende de mim', nota: 'Tarefa no WhatsApp, planilha, caderno',
    h1: 'Se você sumir uma semana,', em: 'o que para?',
    lead: 'Responda sobre um dia comum da sua empresa. No fim você vê onde a operação depende só de você, e o que dá para arrumar primeiro.',
    titulo: 'Sua empresa funciona sem você? Diagnóstico da operação', descricao: 'Um questionário de 2 minutos para ver onde a sua operação depende da memória de alguém. Resultado na hora, sem deixar telefone.',
    perguntas: [
      { id: 'onde', q: 'Onde fica a informação que a sua equipe precisa para trabalhar?', ops: [
        { id: 'cabeca', t: 'No WhatsApp e na cabeça de alguém', p: 3, l: 'A informação mora no WhatsApp e na memória de alguém. Quando essa pessoa folga, o trabalho espera.' },
        { id: 'papel', t: 'No papel ou no caderno', p: 3, l: 'O papel registra, mas não avisa. Ninguém descobre um atraso folheando caderno.' },
        { id: 'planilha', t: 'Em planilhas', p: 2, l: 'A planilha guarda o dado, mas não cobra ninguém: ela depende de alguém lembrar de abrir.' },
        { id: 'encostado', t: 'Num sistema que quase ninguém usa', p: 2, l: 'O sistema existe e o trabalho acontece fora dele. Você paga por uma ferramenta e controla por outra.' },
        { id: 'sistema', t: 'Num sistema que funciona', p: 0, l: 'A informação já tem um lugar certo. É a parte mais difícil, e ela está feita.' }] },
      { id: 'perde', se: { onde: ['cabeca', 'papel'] }, q: 'O que mais se perde no caminho?', varias: true, ops: [
        { id: 'pedido', t: 'O que o cliente pediu', p: 2, l: 'Pedido de cliente que se perde vira retrabalho e desculpa.' },
        { id: 'quem', t: 'Quem ficou de fazer', p: 2, l: 'Tarefa sem nome não tem dono: todo mundo viu a mensagem e ninguém pegou.' },
        { id: 'prazo', t: 'O prazo', p: 2, l: 'O atraso só aparece quando o cliente cobra.' },
        { id: 'historico', t: 'O histórico do que já foi feito', p: 2, l: 'Sem histórico, o mesmo problema é resolvido do zero toda vez.' }] },
      { id: 'planilha', se: { onde: ['planilha'] }, q: 'O que acontece com essa planilha?', varias: true, ops: [
        { id: 'versoes', t: 'Existem várias versões dela', p: 2, l: 'Com várias versões da mesma planilha, cada um decide com um número diferente.' },
        { id: 'uma', t: 'Só uma pessoa entende', p: 3, l: 'A planilha que só uma pessoa entende funciona até o dia em que ela sai de licença.' },
        { id: 'sumiu', t: 'Já perdemos dado nela', p: 3, l: 'Dado perdido uma vez vai se perder de novo: planilha não guarda quem apagou.' },
        { id: 'bem', t: 'Funciona bem', p: 0, l: 'A planilha dá conta. Enquanto for assim, ela é a ferramenta certa.' }] },
      { id: 'motivo', se: { onde: ['encostado'] }, q: 'Por que ninguém usa o sistema?', ops: [
        { id: 'complicado', t: 'É complicado demais', p: 2, l: 'Sistema com tela demais perde para o WhatsApp. A equipe escolhe o caminho mais curto.' },
        { id: 'jeito', t: 'Não combina com o nosso jeito', p: 3, l: 'O sistema pede um jeito de trabalhar que não é o de vocês. Ele foi feito para outra empresa.' },
        { id: 'treino', t: 'Ninguém foi treinado', p: 1, l: 'Faltou treino, e isso se resolve antes de trocar qualquer sistema.' }] },
      { id: 'novo', q: 'Quando entra alguém novo, como essa pessoa aprende?', ops: [
        { id: 'vendo', t: 'Vai vendo e perguntando', p: 3, l: 'Quem chega aprende perguntando, então cada um aprende um pedaço diferente.' },
        { id: 'eu', t: 'Eu paro e ensino', p: 2, l: 'Cada contratação custa os seus dias. O treinamento é você.' },
        { id: 'lista', t: 'Tem um passo a passo escrito', p: 1, l: 'Já existe um passo a passo. Falta ele estar onde o trabalho acontece.' },
        { id: 'material', t: 'Tem treinamento e material', p: 0, l: 'Quem chega encontra material pronto: isso tira peso de você.' }] },
      { id: 'enxergar', q: 'O que você mais queria ver sem precisar perguntar?', ops: [
        { id: 'quem', t: 'Quem está com cada tarefa' }, { id: 'atraso', t: 'O que está atrasado' }, { id: 'historico', t: 'O histórico de cada cliente ou máquina' }, { id: 'gente', t: 'Ponto, férias e documentos da equipe' }] },
      ...FIM,
    ],
    resultado: {
      alto: { t: 'Hoje, se você some,', em: 'a operação para.', p: 'A sua empresa funciona porque você está lá segurando. Não falta esforço: falta um lugar que mostre a tarefa, o dono e o prazo sem ninguém precisar perguntar.' },
      medio: { t: 'Ela anda sem você.', em: 'Mas te liga toda hora.', p: 'Uma parte do trabalho já tem lugar certo. A outra ainda depende de alguém lembrar, e é nela que o seu dia vai embora.' },
      base: { t: 'A sua operação', em: 'está de pé.', p: 'Pelas suas respostas, você não precisa de um sistema novo agora. Mantenha o que funciona e volte aqui quando a equipe crescer.' },
    },
    hoje: [
      { se: { perde: ['quem'] }, t: 'Toda tarefa com um nome', p: 'Não aceite mais “alguém vê isso”. Escreva a tarefa com o nome de uma pessoa e um dia.' },
      { se: { planilha: ['versoes', 'sumiu'] }, t: 'Uma planilha só, na nuvem', p: 'Apague as cópias, deixe uma versão na nuvem e ligue o histórico de alterações.' },
      { se: { motivo: ['treino'] }, t: 'Uma hora de treino antes de trocar', p: 'Escolha uma única tela do sistema, treine a equipe nela e use por duas semanas.' },
      { se: { novo: ['vendo', 'eu'] }, t: 'Grave a próxima explicação', p: 'Na próxima vez que ensinar algo, grave a tela ou o celular. O vídeo de cinco minutos já treina o seguinte.' },
      { t: 'Escreva as três tarefas que só você sabe fazer', p: 'Uma folha para cada: quando fazer, como fazer e o que costuma dar errado.' },
      { t: 'Teste um dia fora', p: 'Fique um dia sem responder. O que te ligarem perguntando é a lista do que precisa sair da sua cabeça.' },
      { t: 'Escolha um lugar só para as tarefas', p: 'Um quadro, um caderno ou um aplicativo grátis: o que não estiver lá, não foi pedido.' },
    ],
    caminho: { t: 'Um sistema do tamanho da sua operação', p: 'Tarefa, responsável, prazo e histórico numa tela que a sua equipe entende, feita a partir do jeito como vocês já trabalham.', href: '/sistemas-sob-medida/', rotulo: 'Ver como funciona um sistema sob medida', exemplo: { href: '/#operacao', rotulo: 'Ver exemplos no tour' } },
    assunto: 'organizar a minha operação',
  },
  {
    id: 'vender', capitulo: 'vender', pose: 'vender', objetivo: 'Vender online',
    chamada: 'Vendo pelo direct e perco tempo', nota: 'Preço, tamanho, Pix e frete na mão',
    h1: 'Quanto do seu dia', em: 'cada venda leva?',
    lead: 'Conte como a venda acontece hoje, da pergunta ao pagamento. No fim você vê onde o cliente desiste e se já é hora de ter uma loja.',
    titulo: 'Já é hora de ter uma loja virtual? Diagnóstico de vendas', descricao: 'Questionário de 2 minutos para quem vende pelo direct, em marketplace ou em plataforma pronta. Mostra onde a venda trava e se vale ter loja própria.',
    perguntas: [
      { id: 'onde', q: 'Por onde você mais vende hoje?', ops: [
        { id: 'direct', t: 'Direct e WhatsApp', p: 3, l: 'Cada venda passa pela sua mão, da primeira pergunta ao comprovante. Você só vende enquanto está respondendo.' },
        { id: 'market', t: 'Marketplace', p: 2, l: 'O marketplace traz gente, mas o cliente é dele. Na próxima compra, ele procura o produto, não a sua marca.' },
        { id: 'pronta', t: 'Loja em plataforma pronta', p: 1, l: 'Você já tem loja no ar. A pergunta agora é se ela acompanha o que a sua marca virou.' },
        { id: 'propria', t: 'Loja própria', p: 0, l: 'A base já existe e é sua.' },
        { id: 'nada', t: 'Ainda não vendo pela internet', p: 2, l: 'Você está começando do zero, e isso tem uma vantagem: dá para montar na ordem certa.' }] },
      { id: 'tempo', se: { onde: ['direct'] }, q: 'O que mais toma tempo em cada venda?', varias: true, ops: [
        { id: 'pergunta', t: 'Responder preço, tamanho e cor', p: 2, l: 'Preço, tamanho e cor são as respostas que um catálogo dá sozinho, a qualquer hora.' },
        { id: 'pix', t: 'Mandar o Pix e conferir', p: 2, l: 'Conferir comprovante na mão toma tempo e deixa passar erro.' },
        { id: 'frete', t: 'Calcular o frete', p: 2, l: 'Entre a pergunta do frete e a sua resposta, o cliente esfria.' },
        { id: 'estoque', t: 'Saber o que ainda tem', p: 2, l: 'Vender o que já acabou custa a venda e a confiança.' }] },
      { id: 'pesa', se: { onde: ['market'] }, q: 'O que mais pesa no marketplace?', ops: [
        { id: 'taxa', t: 'A taxa em cada venda', p: 2, l: 'A taxa sai de cada venda, para sempre, mesmo do cliente que já é seu.' },
        { id: 'preco', t: 'A briga por preço', p: 2, l: 'Lado a lado com o concorrente, a única conversa que sobra é o preço.' },
        { id: 'contato', t: 'Não ficar com o contato do cliente', p: 3, l: 'Sem o contato do cliente, você paga de novo para vender para a mesma pessoa.' }] },
      { id: 'incomoda', se: { onde: ['pronta'] }, q: 'O que mais incomoda na sua loja?', ops: [
        { id: 'custo', t: 'Mensalidade e taxas', p: 2, l: 'Mensalidade e taxa crescem com o tempo e com a venda. Vale fazer a conta de dois anos.' },
        { id: 'cara', t: 'Ela tem cara de modelo pronto', p: 2, l: 'Se a loja parece com todas, o cliente compara só o preço.' },
        { id: 'mudar', t: 'Não consigo mudar o que preciso', p: 3, l: 'A marca cresceu e a loja não deixa você acompanhar.' },
        { id: 'nada', t: 'Nada, ela me atende', p: 0, l: 'A loja atende. Trocar agora seria gastar para ficar no mesmo lugar.' }] },
      { id: 'pronto', se: { onde: ['nada', 'direct'] }, q: 'O que você já tem pronto?', varias: true, ops: [
        { id: 'fotos', t: 'Fotos dos produtos' }, { id: 'marca', t: 'Nome e marca' }, { id: 'precos', t: 'Preços definidos' }, { id: 'cnpj', t: 'CNPJ' }, { id: 'nada', t: 'Nada disso ainda', p: 1, l: 'Ainda falta a base (foto, preço, marca). Ela vem antes da loja.' }] },
      { id: 'pedidos', q: 'Quantos pedidos você faz por semana?', ops: [
        { id: 'zero', t: 'Quase nenhum', p: 1, l: 'Com poucos pedidos, a loja sozinha não traz cliente. Ela precisa andar junto com a divulgação.' },
        { id: 'dez', t: 'Até 10', p: 1 }, { id: 'trinta', t: 'De 10 a 30', p: 2, l: 'Nesse ritmo, o tempo gasto em cada pedido já soma horas na sua semana.' }, { id: 'mais', t: 'Mais de 30', p: 3, l: 'Com mais de 30 pedidos por semana, fazer na mão é o que segura o próximo pedido.' }] },
      { id: 'catalogo', q: 'Quantos produtos diferentes você vende?', ops: [
        { id: 'poucos', t: 'Até 20' }, { id: 'medio', t: 'De 20 a 100' }, { id: 'muitos', t: 'Mais de 100' }] },
      ...FIM,
    ],
    resultado: {
      alto: { t: 'A venda existe.', em: 'O que falta é a loja.', p: 'O cliente quer comprar, e o caminho até o pagamento passa inteiro pela sua mão. Uma loja faz a parte repetida e deixa com você a parte que precisa de gente.' },
      medio: { t: 'Dá para vender mais', em: 'com menos conversa.', p: 'O seu jeito de vender funciona, com alguns pontos em que o cliente espera ou desiste. Arrume esses pontos antes de investir em trazer mais gente.' },
      base: { t: 'Hoje, a sua loja', em: 'te atende.', p: 'Pelas suas respostas, trocar de loja agora não muda o seu resultado. O próximo passo está em trazer mais gente para ela.' },
    },
    hoje: [
      { se: { tempo: ['pergunta'] }, t: 'Preço e tamanho na legenda', p: 'Coloque preço, tamanhos e cores em todo post de produto. É a pergunta que você mais responde.' },
      { se: { tempo: ['frete'] }, t: 'Uma tabela de frete pronta', p: 'Deixe o valor por região numa resposta rápida do WhatsApp Business.' },
      { se: { tempo: ['pix'] }, t: 'Chave Pix com o nome da empresa', p: 'Use uma chave Pix no CNPJ. O nome certo na tela diminui a dúvida na hora de pagar.' },
      { se: { onde: ['market'] }, t: 'Um cartão dentro da caixa', p: 'Mande em cada pedido um cartão com o seu Instagram, para o cliente te achar na próxima compra.' },
      { se: { onde: ['pronta'], }, t: 'Compre na sua própria loja', p: 'Pelo celular, do começo ao pagamento. Anote cada momento em que deu vontade de desistir.' },
      { t: 'Ligue o catálogo do WhatsApp Business', p: 'É grátis, e o cliente vê foto e preço sem perguntar.' },
      { t: 'Escolha os 10 produtos que mais saem', p: 'Comece por eles: foto boa, medida e preço. O resto entra depois.' },
      { t: 'Chame quem já comprou', p: 'Separe os clientes dos últimos três meses e avise quando chegar algo que combina com o que cada um levou.' },
    ],
    caminho: { t: 'Uma loja no seu nome', p: 'Catálogo, Pix, cartão e frete calculado, com um painel que você mesmo opera. Compra única: sem mensalidade e sem taxa nossa sobre as suas vendas.', href: '/loja-virtual/', rotulo: 'Ver o que vem na loja virtual', exemplo: { href: '/#vender', rotulo: 'Ver lojas no ar' } },
    assunto: 'vender online',
  },
  {
    id: 'empresa', capitulo: 'empresa', pose: 'empresa', objetivo: 'Apresentar minha empresa',
    chamada: 'Não tenho um site para mostrar', nota: 'Só Instagram, PDF ou site antigo',
    h1: 'Quando pedem o seu site,', em: 'o que você manda?',
    lead: 'O cliente confere a sua empresa antes de chamar. Responda e veja o que ele encontra hoje, e o que falta para ele confiar.',
    titulo: 'O que o cliente encontra quando procura a sua empresa? Diagnóstico', descricao: 'Questionário de 2 minutos sobre site, Google e domínio. Veja o que o cliente encontra antes de te chamar e o que arrumar primeiro.',
    perguntas: [
      { id: 'manda', q: 'Quando alguém pede o seu site, o que você manda?', ops: [
        { id: 'insta', t: 'O Instagram', p: 2, l: 'O Instagram mostra o dia a dia, mas não responde o básico: o que você faz, onde atende e como contratar.' },
        { id: 'pdf', t: 'Um PDF de apresentação', p: 2, l: 'O PDF só chega em quem já te conhece. Quem procura no Google não encontra PDF no seu WhatsApp.' },
        { id: 'antigo', t: 'Um site antigo', p: 2, l: 'O site existe, mas conta a empresa de alguns anos atrás.' },
        { id: 'nada', t: 'Nada, eu mudo de assunto', p: 3, l: 'Hoje, quem pede o seu site fica sem resposta. É nessa hora que a pessoa procura outro.' },
        { id: 'bom', t: 'O site, e ele é bom', p: 0, l: 'Você tem um site de que se orgulha. Isso já responde à primeira desconfiança.' }] },
      { id: 'vergonha', se: { manda: ['antigo'] }, q: 'O que mais incomoda nele?', varias: true, ops: [
        { id: 'velho', t: 'Está desatualizado', p: 2, l: 'Informação velha faz o cliente achar que a empresa parou.' },
        { id: 'celular', t: 'É ruim no celular', p: 3, l: 'Boa parte das visitas vem do celular. Se ele trava ou corta, a pessoa volta para o Google.' },
        { id: 'chama', t: 'Ninguém me chama por ele', p: 2, l: 'O site mostra a empresa, mas não diz ao visitante qual é o próximo passo.' },
        { id: 'mexer', t: 'Não consigo mexer nele', p: 2, l: 'Se você depende de alguém para trocar um telefone, o site envelhece sozinho.' }] },
      { id: 'google', q: 'Se eu procurar no Google o que você faz, na sua cidade, você aparece?', ops: [
        { id: 'sim', t: 'Sim, com fotos e avaliações', p: 0, l: 'Você aparece para quem já está procurando, que é o contato mais perto de virar cliente.' },
        { id: 'nome', t: 'Só se procurar pelo nome', p: 2, l: 'Só te acha quem já sabe o seu nome. Quem procura pelo serviço encontra o concorrente.' },
        { id: 'nao', t: 'Não apareço', p: 3, l: 'Quem procura o seu serviço no Google hoje não encontra você.' },
        { id: 'naosei', t: 'Nunca olhei', p: 2, l: 'Vale olhar hoje: procure o seu serviço numa janela anônima e veja quem aparece.' }] },
      { id: 'dominio', q: 'O endereço do site (.com.br) está no nome de quem?', ops: [
        { id: 'meu', t: 'No meu nome ou CNPJ', p: 0, l: 'O endereço está no seu nome. Guarde esse acesso.' },
        { id: 'outro', t: 'No nome de quem fez o site', p: 3, l: 'O endereço está no nome de outra pessoa. Se ela sumir, o seu site some junto.' },
        { id: 'naosei', t: 'Não sei', p: 2, l: 'Você não sabe em que nome está o seu endereço. Dá para conferir de graça em poucos minutos.' },
        { id: 'naotenho', t: 'Não tenho endereço próprio', p: 2, l: 'Ainda não há um endereço seu na internet. Registrar um .com.br no seu nome é o primeiro passo.' }] },
      { id: 'acao', q: 'O que a pessoa deveria fazer ao conhecer a sua empresa?', ops: [
        { id: 'chamar', t: 'Chamar no WhatsApp' }, { id: 'agendar', t: 'Agendar um horário' }, { id: 'orcamento', t: 'Pedir um orçamento' }, { id: 'confiar', t: 'Conferir que a empresa é séria' }] },
      ...FIM,
    ],
    resultado: {
      alto: { t: 'Quem procura você', em: 'encontra pouca coisa.', p: 'O seu trabalho pode ser ótimo, mas quem ainda não te conhece não tem como saber. Falta um lugar seu que responda as primeiras perguntas e leve até o contato.' },
      medio: { t: 'O cliente te encontra,', em: 'mas fica com dúvida.', p: 'Parte do caminho está pronta. Os pontos abaixo são os que fazem alguém fechar a página sem chamar.' },
      base: { t: 'A sua empresa', em: 'se apresenta bem.', p: 'Pelas suas respostas, não vale refazer o site agora. Mantenha os dados em dia e pense no próximo passo: trazer mais gente até ele.' },
    },
    hoje: [
      { se: { google: ['nome', 'nao', 'naosei'] }, t: 'Preencha o Perfil da Empresa no Google', p: 'É grátis: categoria, telefone, horário e fotos reais. Depois peça avaliação a três clientes de verdade.' },
      { se: { dominio: ['outro', 'naosei'] }, t: 'Confira de quem é o seu endereço', p: 'Procure o seu .com.br na consulta pública do Registro.br e veja o titular.' },
      { se: { dominio: ['naotenho'] }, t: 'Registre o endereço no seu nome', p: 'Faça o registro no Registro.br com o seu CPF ou CNPJ, nunca no nome de um fornecedor.' },
      { se: { vergonha: ['velho', 'chama'] }, t: 'Atualize as três primeiras linhas', p: 'O que você faz, para quem e como chamar. É o que a pessoa lê antes de decidir ficar.' },
      { t: 'Arrume a bio do Instagram', p: 'O que você faz, a cidade e um link para o WhatsApp. Sem frase de efeito.' },
      { t: 'Abra o seu site no celular de outra pessoa', p: 'Peça para ela achar o seu telefone. Se demorar, o cliente também demora.' },
      { t: 'Guarde os seus acessos', p: 'Endereço, hospedagem, Google e e-mail: anote quem é o dono de cada conta e como entrar.' },
    ],
    caminho: { t: 'Um site que leva até o contato', p: 'Rápido no celular, no seu nome, com o que o cliente precisa saber e o WhatsApp a um toque.', href: '/sites/', rotulo: 'Ver como é um site nosso', exemplo: { href: '/#empresa', rotulo: 'Ver sites no ar' } },
    assunto: 'um site para a minha empresa',
  },
  {
    id: 'atendimento', capitulo: 'atendimento', pose: 'atendimento', objetivo: 'Automatizar o atendimento',
    chamada: 'Respondo a mesma coisa o dia todo', nota: 'WhatsApp que não para',
    h1: 'Quantas vezes hoje', em: 'você respondeu a mesma coisa?',
    lead: 'Conte como o seu WhatsApp funciona. No fim você vê o que pode ser automático e o que precisa continuar com gente.',
    titulo: 'O que dá para automatizar no seu WhatsApp? Diagnóstico', descricao: 'Questionário de 2 minutos sobre o seu atendimento: o que se repete, o que se perde e o que deve continuar com gente.',
    perguntas: [
      { id: 'quem', q: 'Quem responde o WhatsApp da empresa?', ops: [
        { id: 'eu', t: 'Eu, junto com todo o resto', p: 3, l: 'Você para o trabalho para responder, e para de responder para trabalhar. Um dos dois sempre espera.' },
        { id: 'uma', t: 'Uma pessoa da equipe', p: 2, l: 'O atendimento inteiro depende de uma pessoa. Na folga dela, a fila é sua.' },
        { id: 'varias', t: 'Várias pessoas, cada uma do seu jeito', p: 3, l: 'O cliente recebe uma resposta diferente dependendo de quem pega o celular.' },
        { id: 'auto', t: 'Já tem resposta automática e gente', p: 0, l: 'Você já separou o que é automático do que é gente. É o desenho certo.' }] },
      { id: 'confusao', se: { quem: ['varias'] }, q: 'O que acontece quando várias pessoas respondem?', varias: true, ops: [
        { id: 'duplo', t: 'O cliente recebe duas respostas', p: 2, l: 'Duas respostas para o mesmo cliente mostram que ninguém sabe quem está com a conversa.' },
        { id: 'ninguem', t: 'Cada um acha que o outro respondeu', p: 3, l: 'Quando todo mundo é responsável pela conversa, ela fica sem resposta.' },
        { id: 'preco', t: 'Cada um fala um preço ou prazo', p: 3, l: 'Preço e prazo diferentes na mesma empresa viram reclamação depois.' }] },
      { id: 'volume', q: 'Quantas conversas chegam por dia?', ops: [
        { id: 'ate20', t: 'Até 20', p: 0, l: 'Com esse volume, mensagens prontas do WhatsApp Business já ajudam bastante, de graça.' }, { id: 'ate50', t: 'De 20 a 50', p: 1 }, { id: 'ate100', t: 'De 50 a 100', p: 2, l: 'Nesse volume, responder já é um trabalho de período inteiro.' }, { id: 'mais', t: 'Mais de 100', p: 3, l: 'Com mais de 100 conversas por dia, alguma sempre fica para trás.' }] },
      { id: 'repete', q: 'Quais perguntas mais se repetem?', varias: true, ops: [
        { id: 'preco', t: 'Preço', p: 1 }, { id: 'horario', t: 'Horário e endereço', p: 1, l: 'Horário e endereço não precisam de gente para responder.' }, { id: 'status', t: 'Prazo e andamento do pedido', p: 2, l: 'Quem pergunta do andamento queria ter sido avisado antes. Dá para avisar sozinho, a cada etapa.' },
        { id: 'agendar', t: 'Marcar ou remarcar horário', p: 2, l: 'Marcar horário por mensagem leva várias idas e voltas. O cliente pode escolher sozinho.' }, { id: 'tecnica', t: 'Dúvida que só eu sei responder', p: 0, l: 'A dúvida difícil deve continuar com você. É para ela que o tempo precisa sobrar.' }] },
      { id: 'noite', q: 'E quando alguém escreve fora do horário?', ops: [
        { id: 'espera', t: 'Fica para o dia seguinte', p: 2, l: 'Quem escreve à noite e não recebe nada costuma procurar outro antes de você acordar.' },
        { id: 'respondo', t: 'Eu respondo de casa', p: 3, l: 'O seu descanso virou plantão.' },
        { id: 'mensagem', t: 'Recebe uma mensagem automática', p: 0, l: 'O cliente já sabe quando vai ser respondido. Isso segura a conversa.' }] },
      ...FIM,
    ],
    resultado: {
      alto: { t: 'Você virou', em: 'a recepção da empresa.', p: 'A maior parte do que chega se repete, e ela ocupa o lugar do trabalho que só você faz. O repetido pode ser respondido sozinho, com o seu texto e as suas regras.' },
      medio: { t: 'Uma parte já podia', em: 'estar no automático.', p: 'O atendimento anda, mas com espera em alguns pontos. Dois ou três avisos automáticos já tiram um bom pedaço da fila.' },
      base: { t: 'O seu atendimento', em: 'está em ordem.', p: 'Pelas suas respostas, automatizar mais agora não se paga. Use bem as mensagens prontas do WhatsApp Business e volte quando o volume crescer.' },
    },
    hoje: [
      { se: { noite: ['espera', 'respondo'] }, t: 'Ligue a mensagem de ausência', p: 'No WhatsApp Business, diga o horário em que você responde. É grátis e leva cinco minutos.' },
      { se: { repete: ['preco', 'horario'] }, t: 'Crie respostas rápidas', p: 'Escreva uma vez a resposta de preço, horário e endereço e salve com um atalho no WhatsApp Business.' },
      { se: { quem: ['varias'] }, t: 'Uma etiqueta para cada pessoa', p: 'No WhatsApp Business, marque cada conversa com o nome de quem está cuidando dela.' },
      { se: { repete: ['status'] }, t: 'Avise antes de perguntarem', p: 'Escolha um horário do dia para mandar o andamento de todos os pedidos de uma vez.' },
      { t: 'Anote as perguntas de um dia', p: 'Um risco para cada pergunta repetida. As cinco com mais riscos são as primeiras a automatizar.' },
      { t: 'Escreva o que nunca pode ser automático', p: 'Reclamação, negociação, caso delicado. Essa lista protege o seu cliente.' },
      { t: 'Peça uma avaliação a quem foi bem atendido', p: 'Uma mensagem curta com o link do seu perfil no Google, logo depois da entrega.' },
    ],
    caminho: { t: 'O repetido no automático, o resto com você', p: 'Confirmação, prazo, andamento e agendamento respondidos na hora, com o seu texto. O que foge disso chega para você com o resumo.', href: '/automacao-de-atendimento/', rotulo: 'Ver a automação de atendimento', exemplo: { href: '/#atendimento', rotulo: 'Ver no tour' } },
    assunto: 'automatizar o meu atendimento',
  },
  {
    id: 'marca', capitulo: 'marca', pose: 'marca', objetivo: 'Vender com a minha marca',
    chamada: 'Quero vender o meu método', nota: 'Um sistema com a sua marca',
    h1: 'O que você sabe fazer', em: 'daria um sistema?',
    lead: 'Se os colegas pedem a sua planilha ou o seu jeito de trabalhar, talvez exista um produto aí. Responda e veja se já é hora ou se falta testar antes.',
    titulo: 'O seu método daria um sistema? Diagnóstico', descricao: 'Questionário de 2 minutos para quem quer transformar método, planilha ou serviço em um sistema com a própria marca. Resposta honesta, inclusive quando é cedo.',
    perguntas: [
      { id: 'tem', q: 'O que você já tem hoje?', ops: [
        { id: 'planilha', t: 'Uma planilha que outros pedem', p: 3, l: 'Se outros pedem a sua planilha, o interesse já apareceu antes do produto. É o melhor sinal que existe.' },
        { id: 'metodo', t: 'Um método que uso com clientes', p: 2, l: 'O seu método já foi testado com cliente de verdade. Falta ele funcionar sem você do lado.' },
        { id: 'curso', t: 'Curso, mentoria ou consultoria', p: 2, l: 'Quem já compra o seu conhecimento é o primeiro público do sistema.' },
        { id: 'sistema', t: 'Um sistema antigo ou de terceiros', p: 2, l: 'Você já sabe o que falta no sistema dos outros. Isso encurta o desenho do seu.' },
        { id: 'ideia', t: 'Só a ideia, por enquanto', p: 0, l: 'A ideia ainda precisa de prova. Testar com três pessoas custa menos do que construir.' }] },
      { id: 'pedem', se: { tem: ['planilha', 'metodo', 'curso', 'sistema'] }, q: 'Alguém já pagou por isso?', ops: [
        { id: 'sim', t: 'Sim, mais de uma pessoa', p: 3, l: 'Já existe quem pague. Essa era a pergunta mais difícil.' },
        { id: 'uma', t: 'Uma pessoa', p: 2, l: 'Um cliente pagou. O próximo passo é descobrir se foi por você ou pelo produto.' },
        { id: 'gratis', t: 'Só usaram de graça', p: 1, l: 'De graça, todo mundo diz que gostou. Falta o teste do pagamento.' },
        { id: 'nao', t: 'Ainda não ofereci', p: 0, l: 'Você ainda não ofereceu. Dá para fazer isso antes de ter sistema.' }] },
      { id: 'teste', se: { tem: ['ideia'] }, q: 'Você já conversou com quem usaria?', ops: [
        { id: 'sim', t: 'Sim, e se interessaram', p: 2, l: 'As conversas já aconteceram. Agora peça um compromisso: uma data ou um sinal.' },
        { id: 'pouco', t: 'Com uma ou duas pessoas', p: 1, l: 'Uma ou duas conversas mostram simpatia, não mercado.' },
        { id: 'nao', t: 'Ainda não', p: 0, l: 'Antes de qualquer tela, converse com quem usaria.' }] },
      { id: 'publico', q: 'Quem pagaria para usar?', ops: [
        { id: 'colegas', t: 'Colegas da minha profissão', p: 2, l: 'Você fala a língua de quem vai usar, porque faz o mesmo trabalho.' },
        { id: 'clientes', t: 'Os clientes que já atendo', p: 2, l: 'Os seus clientes já confiam em você. O sistema vira continuação do serviço.' },
        { id: 'empresas', t: 'Empresas do ramo', p: 1 }, { id: 'naosei', t: 'Ainda não sei', p: 0, l: 'Sem saber quem paga, o sistema tenta servir a todos e não serve a ninguém.' }] },
      { id: 'alcance', q: 'Com quantas dessas pessoas você consegue falar esta semana?', ops: [
        { id: 'nenhuma', t: 'Nenhuma ainda', p: 0, l: 'O caminho até o comprador ainda precisa ser aberto, e ele demora mais do que o sistema.' }, { id: 'dez', t: 'Até 10', p: 1 }, { id: 'cinquenta', t: 'De 10 a 50', p: 2, l: 'Você tem contato direto com gente suficiente para uma primeira turma.' }, { id: 'mais', t: 'Mais de 50', p: 3, l: 'Você já tem público. Muito produto pronto não tem.' }] },
      ...FIM,
    ],
    resultado: {
      alto: { t: 'Tem produto aí.', em: 'E tem quem pague.', p: 'Você já tem o que a maioria não tem: gente interessada e um jeito testado. Construir faz sentido, começando por uma primeira versão pequena.' },
      medio: { t: 'O caminho existe.', em: 'Falta uma prova.', p: 'A base é boa, mas ainda falta alguém pagar ou um público definido. Resolver isso antes deixa o sistema menor e mais certeiro.' },
      base: { t: 'Ainda é cedo', em: 'para construir.', p: 'Construir agora seria gastar antes de saber se alguém quer. Os passos abaixo respondem isso sem sistema nenhum.' },
    },
    hoje: [
      { se: { pedem: ['gratis', 'nao'] }, t: 'Peça o primeiro pagamento', p: 'Ofereça a planilha ou o método a três pessoas, com preço. Quem paga responde mais do que quem elogia.' },
      { se: { tem: ['ideia'] }, t: 'Dez conversas antes de uma tela', p: 'Pergunte como a pessoa resolve isso hoje e quanto tempo perde. Não mostre a sua ideia no começo.' },
      { se: { publico: ['naosei'] }, t: 'Escolha um tipo de pessoa', p: 'Uma profissão, uma cidade, um problema. Dá para ampliar depois.' },
      { se: { alcance: ['cinquenta', 'mais'] }, t: 'Abra uma lista de espera', p: 'Conte a ideia para o seu público e anote quem pede para entrar.' },
      { t: 'Desenhe as três telas principais no papel', p: 'Se não couber em três, a primeira versão ainda está grande demais.' },
      { t: 'Leia a conta real', p: 'O nosso guia mostra os custos que quase ninguém conta e quando não vale a pena.' },
      { t: 'Escreva a promessa em uma frase', p: 'Para quem é, o que resolve e quanto tempo economiza. Se a frase não sai, o produto ainda não está claro.' },
    ],
    caminho: { t: 'O seu método, com a sua marca', p: 'A gente constrói o sistema no seu nome. Você usa no seu trabalho e vende para quem faz o mesmo que você.', href: '/sistema-para-revender/', rotulo: 'Ver como funciona', exemplo: { href: '/guias/como-ganhar-dinheiro-com-um-sistema-do-seu-nicho/', rotulo: 'Ler o guia com a conta real' } },
    assunto: 'um software com a minha marca',
  },
  {
    id: 'marketing', capitulo: 'marketing', pose: 'marketing', objetivo: 'Atrair novos clientes',
    chamada: 'Posto e ninguém chama', nota: 'Conteúdo e anúncio sem retorno',
    h1: 'Você posta.', em: 'E alguém chama?',
    lead: 'Post e anúncio só trabalham quando o resto do caminho existe. Responda e veja em que ponto a pessoa interessada se perde.',
    titulo: 'Por que ninguém chama? Diagnóstico de divulgação', descricao: 'Questionário de 2 minutos sobre posts, anúncios e o caminho até o contato. Veja onde a pessoa interessada se perde antes de gastar mais.',
    perguntas: [
      { id: 'faz', q: 'Como está a sua divulgação hoje?', ops: [
        { id: 'nada', t: 'Parada', p: 3, l: 'O perfil parado conta uma história: quem chega acha que a empresa também parou.' },
        { id: 'quando', t: 'Posto quando dá', p: 2, l: 'Postar quando dá deixa buracos, e cada volta começa quase do zero.' },
        { id: 'sempre', t: 'Posto toda semana', p: 1, l: 'A constância já existe, e é a parte em que quase todo mundo desiste.' },
        { id: 'anuncio', t: 'Já pago anúncio', p: 1, l: 'Você já paga para trazer gente. O que importa agora é onde ela chega.' }] },
      { id: 'trava', se: { faz: ['nada', 'quando', 'sempre'] }, q: 'O que mais atrapalha?', varias: true, ops: [
        { id: 'tempo', t: 'Falta tempo', p: 2, l: 'O post disputa espaço com o trabalho que paga as contas, e perde.' },
        { id: 'ideia', t: 'Não sei o que postar', p: 2, l: 'As melhores ideias já estão no seu WhatsApp: são as perguntas dos clientes.' },
        { id: 'retorno', t: 'Posto e não dá retorno', p: 2, l: 'Curtida sem conversa costuma ser post sem um próximo passo.' },
        { id: 'aparecer', t: 'Não quero aparecer em vídeo', p: 1, l: 'Dá para divulgar sem aparecer: o produto, o processo e o antes e depois também falam.' }] },
      { id: 'destino', se: { faz: ['anuncio'] }, q: 'Para onde o anúncio leva a pessoa?', ops: [
        { id: 'perfil', t: 'Para o perfil', p: 3, l: 'O anúncio leva para o perfil, e lá a pessoa precisa descobrir sozinha o que fazer.' },
        { id: 'whats', t: 'Direto para o WhatsApp', p: 2, l: 'Direto no WhatsApp chega todo tipo de contato, e a triagem fica com você.' },
        { id: 'pagina', t: 'Para uma página feita para isso', p: 0, l: 'O anúncio tem uma página de destino. É o jeito certo.' },
        { id: 'naosei', t: 'Não sei', p: 3, l: 'Você paga um anúncio sem saber onde ele termina. Essa é a primeira coisa a olhar.' }] },
      { id: 'origem', q: 'Você sabe de onde veio o seu último cliente?', ops: [
        { id: 'sim', t: 'Sei', p: 0, l: 'Você sabe de onde vem cliente. Dá para repetir o que funcionou.' },
        { id: 'acho', t: 'Tenho uma ideia', p: 1, l: 'Você tem uma ideia de onde vem o cliente, mas não certeza. Perguntar custa zero.' },
        { id: 'nao', t: 'Não sei', p: 3, l: 'Sem saber de onde vem o cliente, não dá para saber o que repetir nem o que cortar.' }] },
      { id: 'resposta', q: 'Quando alguém chama, em quanto tempo recebe resposta?', ops: [
        { id: 'minutos', t: 'Em minutos', p: 0, l: 'Quem chama recebe resposta rápido. Boa parte dos concorrentes não faz isso.' },
        { id: 'horas', t: 'Em algumas horas', p: 2, l: 'Em algumas horas, a pessoa já falou com outro.' },
        { id: 'dia', t: 'No dia seguinte ou depois', p: 3, l: 'O contato que você se esforçou para atrair esfria esperando resposta.' }] },
      { id: 'casa', q: 'Você tem um lugar para mandar quem se interessa?', ops: [
        { id: 'site', t: 'Site ou loja', p: 0 }, { id: 'link', t: 'Uma página de links', p: 1 }, { id: 'perfil', t: 'Só o perfil', p: 2, l: 'O perfil é a vitrine, mas falta a porta: um lugar que explique e leve ao contato.' }] },
      ...FIM,
    ],
    resultado: {
      alto: { t: 'O problema não é', em: 'só o post.', p: 'A pessoa interessada se perde no caminho entre ver e chamar. Colocar dinheiro em anúncio agora traria mais gente para o mesmo buraco.' },
      medio: { t: 'O caminho existe,', em: 'com alguns furos.', p: 'Uma parte já funciona. Tape primeiro os pontos abaixo, e depois vale aumentar o alcance.' },
      base: { t: 'A casa está pronta', em: 'para receber mais gente.', p: 'Você responde, sabe de onde vem o cliente e tem para onde mandar. Agora sim o anúncio faz sentido.' },
    },
    hoje: [
      { se: { trava: ['ideia'] }, t: 'Cinco perguntas, cinco posts', p: 'Abra o WhatsApp e copie as cinco últimas perguntas de clientes. Cada uma vira um post.' },
      { se: { origem: ['acho', 'nao'] }, t: 'Pergunte de onde veio', p: 'Em toda conversa nova: “como você chegou até a gente?”. Anote por um mês.' },
      { se: { resposta: ['horas', 'dia'] }, t: 'Ligue a saudação automática', p: 'No WhatsApp Business, avise em quanto tempo você responde. Segura a pessoa na conversa.' },
      { se: { destino: ['perfil', 'naosei'] }, t: 'Confira o destino do anúncio', p: 'Clique no seu próprio anúncio pelo celular e siga o caminho até o contato.' },
      { se: { trava: ['tempo'] }, t: 'Uma tarde por mês', p: 'Grave e escreva tudo num dia só e deixe agendado. O Instagram agenda de graça.' },
      { t: 'Um pedido por post', p: 'Termine cada post com uma ação só: comentar, salvar ou chamar.' },
      { t: 'Fixe três posts no topo', p: 'O que você faz, um trabalho feito e como contratar.' },
      { t: 'Reaproveite o post que mais rendeu conversa', p: 'Conte a mesma ideia de outro jeito: em vídeo, em lista ou com um exemplo novo.' },
    ],
    caminho: { t: 'Um caminho inteiro, do post à conversa', p: 'Conteúdo no padrão da sua marca, página de destino e, na hora certa, anúncio com a verba na sua conta.', href: '/marketing-e-redes/', rotulo: 'Ver conteúdo e redes', exemplo: { href: '/trafego-pago/', rotulo: 'Quando vale anunciar' } },
    assunto: 'atrair novos clientes',
  },
]

export const diagnostico = (id) => DIAGNOSTICOS.find((d) => d.id === id)
export const linkDiagnostico = (id) => (id ? `/diagnostico/${id}/` : '/diagnostico/')

/* qual questionário cada página de serviço convida a fazer (menu-paginas.js) */
export const DIAGNOSTICO_DA_PAGINA = {
  '/sistemas-sob-medida/': 'operacao', '/para-consultorias/': 'marca', '/manutencao-mensal/': 'empresa',
  '/loja-virtual/': 'vender', '/loja-no-instagram/': 'vender', '/loja-virtual-moda-fitness/': 'vender', '/casos/voke-wear/': 'vender',
  '/guias/quanto-custa-uma-loja-virtual/': 'vender', '/guias/loja-propria-ou-plataforma-pronta/': 'vender',
  '/sites/': 'empresa', '/site-para-clinica-odontologica/': 'empresa', '/guias/se-o-desenvolvedor-sumir/': 'empresa',
  '/automacao-de-atendimento/': 'atendimento',
  '/sistema-para-revender/': 'marca', '/sistema-para-revender/app-para-personal-trainer/': 'marca', '/sistema-para-revender/sistema-para-salao-de-beleza/': 'marca', '/guias/como-ganhar-dinheiro-com-um-sistema-do-seu-nicho/': 'marca',
  '/marketing-e-redes/': 'marketing', '/trafego-pago/': 'marketing', '/videos-personalizados/': 'marketing',
}

/* ---------- a conta (sem tela, para o teste usar a mesma) ---------- */
export const visivel = (p, resp) => !p.se || Object.entries(p.se).every(([k, v]) => [].concat(resp[k] || []).some((x) => v.includes(x)))
export const caminhoDe = (d, resp) => d.perguntas.filter((p) => visivel(p, resp))
const marcadas = (p, resp) => (p.ops || []).filter((o) => [].concat(resp[p.id] || []).includes(o.id))

export function avaliar(d, resp) {
  const vistas = caminhoDe(d, resp); let soma = 0, teto = 0; const leituras = []
  for (const p of vistas) {
    const m = marcadas(p, resp); if (!m.length || !(p.ops || []).some((o) => o.p > 0)) continue
    soma += Math.max(...m.map((o) => o.p || 0)); teto += Math.max(...p.ops.map((o) => o.p || 0))
    for (const o of m) if (o.l) leituras.push({ p: o.p || 0, l: o.l })
  }
  const taxa = teto ? soma / teto : 0
  const nivel = taxa >= 0.6 ? 'alto' : taxa >= 0.3 ? 'medio' : 'base'
  // a leitura mostra primeiro o que pesa mais; quem está bem lê primeiro o que está bom
  const ordem = leituras.map((x, i) => ({ ...x, i })).sort((a, b) => (nivel === 'base' ? a.p - b.p : b.p - a.p) || a.i - b.i)
  const casa = d.hoje.filter((h) => h.se && visivel(h, resp)), geral = d.hoje.filter((h) => !h.se)
  return { nivel, taxa, leituras: ordem.slice(0, 4).map((x) => x.l), hoje: [...casa, ...geral].slice(0, 3) }
}

const RESUMO = { ramo: 'Ramo', equipe: 'Equipe', quando: 'Prazo', tarefa: 'Tarefa que mais pesa' }
/* o resumo que chega no WhatsApp: a pergunta e a resposta, na ordem em que a pessoa respondeu */
export function resumir(d, resp) {
  return caminhoDe(d, resp).map((p) => {
    const v = p.texto ? String(resp[p.id] || '').trim() : marcadas(p, resp).map((o) => o.r || o.t).join(', ')
    return v ? { rotulo: RESUMO[p.id] || p.q, valor: v } : null
  }).filter(Boolean)
}
export function mensagem(d, resp, { nome = '', post = '' } = {}) {
  const { nivel } = avaliar(d, resp), r = d.resultado[nivel]
  return [`Olá! Fiz o diagnóstico "${d.objetivo}" no site da Maintor Flow.`, nome && `Meu nome é ${nome}.`, '',
    ...resumir(d, resp).map((x) => `• ${x.rotulo.replace(/[?:]$/, '')}: ${x.valor}`), '', `Resultado: ${r.t} ${r.em}`, `Quero conversar sobre ${d.assunto}.`, post && `(publicação ${post})`].filter((x, i, a) => x !== false && !(x === '' && a[i - 1] === '')).filter((x) => x !== undefined).join('\n').replace(/\n+$/, '')
}
