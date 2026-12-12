/**
 * disciplinas.js — Monge: Tradição Monástica dos Quatro Elementos, retrabalhada em Aedrim.
 * Fonte: documento "AEDRIM: Mundo, Deuses e Histórias" (v3, p. 52–56), rework baseado em
 * "wayof4elements_remastered" (SpiketailDrake).
 *
 * Como editar:
 *   - qtd: quantas disciplinas o monge conhece no total a partir de cada nível de monge.
 *   - kiMax: máximo de ki que pode gastar numa magia de disciplina (custo base + aumento de nível).
 *   - truques: lista do "Iniciado no Caminho" e quantos truques o monge conhece por nível.
 *   - disciplinas: uma por linha. nivel = nível de monge em que fica disponível; ki = custo
 *     (0 = sem custo); magia = nome da magia no site (igual ao da lista de magias), se a disciplina
 *     conjura uma. A magia entra sozinha nas magias da ficha quando a disciplina é escolhida.
 *   - magias: magias que o documento descreve e que precisam existir mesmo sem o livro extra
 *     (Lufada, Moldar Água e Moldar Terra). nomeEn evita repetir a versão do compêndio.
 *
 * Observação: o documento traz duas seções "Disciplinas elementares de 11º nível"; a segunda
 * (Avatar dos Elementos, Sopro do Inverno, Onda de Terra Rolante) foi tratada como 17º nível,
 * seguindo a tabela da tradição (novas disciplinas no 3º, 6º, 11º e 17º nível).
 */
window.MONGE_ELEMENTOS = {
  classe: 'monge', subclasse: 'quatro-elementos',
  qtd: { 3: 2, 6: 4, 11: 6, 17: 8 },
  kiMax: { 6: 3, 11: 4, 17: 5 },
  truques: {
    qtd: { 3: 2, 6: 4 },
    // "Criar Chamas" no documento é a magia Produzir Chama do Livro do Jogador.
    opcoes: ['Produzir Chama', 'Taumaturgia', 'Lufada', 'Moldar Água', 'Moldar Terra']
  },
  // Características da tradição (substituem o texto corrido do documento: as disciplinas escolhidas entram à parte).
  features: [
    { nivel: 3, nome: 'Discípulo dos Elementos', texto: 'Você aprende disciplinas mágicas que canalizam o poder dos quatro elementos. Algumas disciplinas exigem que você gaste pontos de ki ao usá-las. Você aprende duas disciplinas elementares à sua escolha e mais duas no 6º, 11º e 17º nível. Sempre que aprender uma nova disciplina, pode substituir uma que já conhece por outra.\nConjuração de Magias Elementais: algumas disciplinas permitem lançar magias (regras gerais no capítulo 10 do Livro do Jogador). Você usa o tempo de conjuração e as regras normais da magia, mas não precisa de componentes materiais. A magia é lançada no nível mais baixo, a menos que seja dito o contrário.\nA partir do 6º nível, você pode gastar pontos de ki adicionais para aumentar o nível de uma magia elemental que tenha efeito aprimorado em níveis superiores: +1 nível por ponto de ki adicional. O máximo de ki (custo base + adicionais) numa magia é 3, aumentando para 4 no 11º nível e 5 no 17º nível.' },
    { nivel: 3, nome: 'Iniciado no Caminho', texto: 'Você ganha a habilidade de manipular os elementos de forma sutil. Você aprende dois truques da seguinte lista: Criar Chamas (Produzir Chama), Taumaturgia, Lufada, Moldar Água e Moldar Terra. Você aprende mais dois truques dessa lista no 6º nível.' },
    { nivel: 6, nome: 'Disciplinas Elementares', texto: 'Você aprende mais duas disciplinas elementares (total 4) e mais dois truques do Iniciado no Caminho. Agora pode gastar ki adicional para aumentar o nível das magias elementais (máximo de 3 pontos de ki por magia).' },
    { nivel: 11, nome: 'Disciplinas Elementares', texto: 'Você aprende mais duas disciplinas elementares (total 6). O máximo de ki por magia elemental passa a 4.' },
    { nivel: 17, nome: 'Disciplinas Elementares', texto: 'Você aprende mais duas disciplinas elementares (total 8). O máximo de ki por magia elemental passa a 5.' }
  ],
  disciplinas: [
    // ----- 3º nível -----
    { nivel: 3, nome: 'Passo Esforçado', ki: 0, texto: 'O ar ao seu redor trabalha em uníssono com seus movimentos, elevando-o ao pular. Sua altura e distância de salto são dobradas (quadruplicadas com Passo do Vento), e você ganha vantagem em testes de Força (Atletismo) relacionados ao salto.' },
    { nivel: 3, nome: 'Postura da Montanha Duradoura', ki: 0, texto: 'Seu corpo e mente tornam-se tão rígidos quanto o solo abaixo de você. Quando você usa a ação de Esquiva, você não pode ser movido, empurrado, agarrado, amedrontado ou derrubado contra sua vontade até o início do seu próximo turno, mesmo que seja magicamente compelido. Você precisa estar de pé no solo para usar essa habilidade.' },
    { nivel: 3, nome: 'Presas da Serpente de Fogo', ki: 1, texto: 'Seus braços e pernas ficam envoltos em chamas. Quando faz um ataque desarmado, pode estender tentáculos de chamas: seu alcance aumenta em 1,5 metro para esse ataque, e ele causa dano de fogo em vez de contundente. Se o ataque atingir, você pode gastar 1 ponto de ki para causar 1d10 de dano de fogo extra.' },
    { nivel: 3, nome: 'Punho dos Quatro Trovões', ki: 1, magia: 'Onda Trovejante', texto: 'Você bate os punhos à sua frente, causando um estrondo trovejante que empurra tudo ao redor. Você pode gastar 1 ponto de ki para conjurar Onda Trovejante.' },
    { nivel: 3, nome: 'Punho do Ar Inquebrável', ki: 1, texto: 'Você concentra um redemoinho de vento em torno do punho. Quando faz um ataque desarmado, pode lançar rajadas de ar condensado: seu alcance aumenta em 3 metros para esse ataque. Se o ataque atingir, você pode gastar 1 ponto de ki para forçar o alvo a fazer um teste de resistência de Força ou ser empurrado 3 metros para trás e derrubado.' },
    { nivel: 3, nome: 'Caminho de Gelo da Serpente Dourada', ki: 1, texto: 'Sempre que usar a ação Disparada, você pode gastar 1 ponto de ki: até o fim do seu turno, qualquer movimento que fizer sobre uma superfície deixa um rastro de gelo escorregadio, que conta como terreno difícil e dura até o início do seu próximo turno.' },
    { nivel: 3, nome: 'Corrente de Espíritos da Brisa', ki: 2, magia: 'Lufada de Vento', texto: 'Você envia uma rajada de ar com um empurrão da mão aberta. Você pode gastar 2 pontos de ki para conjurar Lufada de Vento (Rajada de Vento).' },
    { nivel: 3, nome: 'Moldar a Nuvem de Chuva', ki: 1, magia: 'Criar ou Destruir Água', texto: 'Você pode gastar 1 ponto de ki para conjurar Criar ou Destruir Água.' },
    { nivel: 3, nome: 'Golpe de Faísca Varrente', ki: 1, magia: 'Mãos Flamejantes', texto: 'Com um gesto amplo, você invoca uma barragem de brasas quentes. Você pode gastar 1 ponto de ki para conjurar Mãos Flamejantes.' },
    { nivel: 3, nome: 'Chicote de Água', ki: 1, texto: 'Você pode gastar 1 ponto de ki como ação bônus para criar um chicote de água. Uma criatura que você possa ver a até 9 metros deve fazer um teste de resistência de Destreza. Na falha, sofre dano contundente igual ao seu dado de Artes Marciais + seu modificador de Sabedoria, mais 1d10 de dano contundente extra por ponto de ki adicional gasto, e você pode derrubá-la ou puxá-la até 7,5 metros para perto. No sucesso, sofre metade do dano e não é puxada nem derrubada. Você não pode usar Chicote de Água e conjurar uma magia no mesmo turno.' },
    // ----- 6º nível -----
    { nivel: 6, nome: 'Folha ao Vento', ki: 0, texto: 'Sua Queda Lenta não precisa mais de reação: ativa sozinha sempre que você estiver consciente e não incapacitado, anulando todo o dano de queda, de qualquer altura. Ao usar Queda Lenta, você também pode planar, movendo-se 1,5 metro na horizontal para cada 1,5 metro que cair.' },
    { nivel: 6, nome: 'Gongo da Montanha', ki: 2, magia: 'Despedaçar', texto: 'Você golpeia o ar como se fosse um gongo. Você pode gastar 2 pontos de ki para conjurar Despedaçar.' },
    { nivel: 6, nome: 'Carapaça de Tartaruga de Ferro Impenetrável', ki: 2, texto: 'Você ergue uma barreira de terra para se defender ou proteger um aliado. Como reação, pode gastar 2 pontos de ki para usar Desviar Projéteis contra um ataque que você possa ver a até 9 metros. O dano não evitado é sofrido pelo alvo original. Se reduzir o dano a 0, não pode fazer um ataque com isso.' },
    { nivel: 6, nome: 'Partícula do Sol', ki: 2, magia: 'Esfera Flamejante', texto: 'Seu ki se manifesta como uma esfera flamejante. Você pode gastar 2 pontos de ki para conjurar Esfera Flamejante.' },
    { nivel: 6, nome: 'Garras do Dragão Vermelho', ki: 2, magia: 'Raio Ardente', texto: 'Raios de fogo saem da sua mão estendida. Você pode gastar 2 pontos de ki para conjurar Raio Ardente.' },
    { nivel: 6, nome: 'Jato de Água', ki: 2, texto: 'Você pode gastar 2 pontos de ki como ação para liberar um jato de água numa linha de 9 metros de comprimento e 1,5 metro de largura. Cada criatura na linha faz um teste de resistência de Força: sofre dano de concussão igual ao seu dado de Artes Marciais + seu modificador de Sabedoria na falha, ou metade no sucesso. Você pode mover cada alvo que falhar para qualquer espaço desocupado tocando a linha.' },
    // ----- 11º nível -----
    { nivel: 11, nome: 'Defesa da Montanha Eterna', ki: 4, magia: 'Pele de Pedra', texto: 'Seu corpo endurece como pedra. Você pode gastar 4 pontos de ki para conjurar Pele de Pedra em si mesmo.' },
    { nivel: 11, nome: 'Chamas da Fênix', ki: 3, magia: 'Bola de Fogo', texto: 'Com um movimento de mão, você conjura uma pequena esfera de energia ardente. Você gasta 3 pontos de ki para conjurar Bola de Fogo.' },
    { nivel: 11, nome: 'Forma de Névoa', ki: 3, magia: 'Forma Gasosa', texto: 'Uma névoa rodopiante envolve seu corpo e você se funde a ela. Você pode gastar 3 pontos de ki para conjurar Forma Gasosa em si mesmo.' },
    { nivel: 11, nome: 'Um com as Marés', ki: 2, texto: 'Você gasta 2 pontos de ki como ação para ganhar adaptações subaquáticas por 8 horas: respira normalmente debaixo d\'água, ganha deslocamento de natação igual ao de caminhada e Visão às Cegas de 18 metros enquanto estiver debaixo d\'água.' },
    // ----- 17º nível -----
    { nivel: 17, nome: 'Avatar dos Elementos', ki: 7, texto: 'Você pode gastar 7 pontos de ki como ação para que terra, fogo, ar e água formem uma esfera protetora ao seu redor por 1 minuto. Você ganha resistência a dano contundente, perfurante, cortante, de frio, fogo, elétrico e trovejante, e deslocamento de escavação, voo e natação igual ao seu deslocamento. Como ação bônus, pode usar um destes efeitos:\n• Terremoto num raio de 4,5 metros ao seu redor: cada criatura faz um teste de resistência de Destreza; na falha, sofre 1d6 de dano contundente e cai.\n• Linha de fogo de 4,5 metros por 1,5 metro a partir de você: teste de resistência de Destreza, 3d6 de dano de fogo na falha ou metade no sucesso.\n• Cubo de 4,5 metros de ventos num ponto a até 18 metros: teste de resistência de Constituição, 1d10 de dano contundente na falha ou metade no sucesso; criaturas Grandes ou menores que falharem são empurradas até 3 metros para longe do centro.\n• Cone de 4,5 metros de estilhaços de gelo: teste de resistência de Constituição, 2d6 de dano de frio na falha ou metade no sucesso; quem falhar tem o deslocamento reduzido à metade até o início do seu próximo turno.' },
    { nivel: 17, nome: 'Sopro do Inverno', ki: 5, magia: 'Cone de Frio', texto: 'Você inala fundo e exala um cone de ar gelado que congela tudo no caminho. Você pode gastar 5 pontos de ki para conjurar Cone de Frio.' },
    { nivel: 17, nome: 'Onda de Terra Rolante', ki: 5, magia: 'Muralha de Pedra', texto: 'O chão treme e uma parede de pedra irrompe. Você pode gastar 5 pontos de ki para conjurar Muralha de Pedra.' }
  ],
  magias: [
    { nome: 'Lufada', nomeEn: 'Gust', nivel: 0, escola: 'Transmutação', tempo: '1 ação', alcance: '9 metros', comp: 'V, S', dur: 'Instantânea', classes: [], origem: 'Aedrim',
      texto: 'Você controla o ar de forma rápida para realizar um dos seguintes efeitos:\n• Uma criatura Média ou menor que você escolher deve ser bem-sucedida num teste de resistência de Força ou será afastada 1,5 metro de você.\n• Você cria uma pequena rajada de ar capaz de mover um objeto que não esteja sendo segurado nem carregado e que não pese mais de 2,5 kg. O objeto é afastado 3 metros de você, sem força para causar dano.\n• Você cria um efeito sensorial inofensivo usando o ar, como fazer folhas farfalharem, ventos fecharem persianas ou suas roupas balançarem com uma brisa.' },
    { nome: 'Moldar Água', nomeEn: 'Shape Water', nivel: 0, escola: 'Transmutação', tempo: '1 ação', alcance: '9 metros', comp: 'S', dur: 'Instantânea ou 1 hora', classes: [], origem: 'Aedrim',
      texto: 'Você escolhe uma área de água que possa ver, dentro do alcance, e que caiba num cubo de 1,5 metro, e a manipula de uma destas maneiras:\n• Move instantaneamente ou muda o curso da água até 1,5 metro em qualquer direção, sem força para causar dano.\n• Faz a água formar formas simples e se animar como você ordena, por 1 hora.\n• Muda a cor ou a opacidade da água (por inteiro), por 1 hora.\n• Congela a água, se não houver criaturas nela. Ela descongela em 1 hora.\nSe conjurar a magia várias vezes, pode ter até dois efeitos não instantâneos ativos ao mesmo tempo e pode dissipar um deles com uma ação.' },
    { nome: 'Moldar Terra', nomeEn: 'Mold Earth', nivel: 0, escola: 'Transmutação', tempo: '1 ação', alcance: '9 metros', comp: 'S', dur: 'Instantânea ou 1 hora', classes: [], origem: 'Aedrim',
      texto: 'Você escolhe uma porção de terra ou pedra que possa ver, dentro do alcance, e que caiba num cubo de 1,5 metro, e a manipula de uma destas maneiras:\n• Em terra solta, escava instantaneamente e deposita a terra a 1,5 metro, sem força para causar dano.\n• Faz formas, cores ou ambos aparecerem na terra ou pedra (palavras, imagens, padrões), por 1 hora.\n• Se a terra ou pedra estiver no solo, torna-o terreno difícil, ou volta a ser terreno normal se já for difícil, por 1 hora.\nSe conjurar a magia várias vezes, pode ter até dois efeitos não instantâneos ativos ao mesmo tempo e pode dissipar um deles com uma ação.' }
  ]
};
