/**
 * escolhas.js — Escolhas de características de classe que dependem do nível (pedido de Keura, 29/12/2026).
 *
 * Sempre que a classe ou a subclasse dá uma escolha num nível (Estilo de Luta Adicional do Campeão,
 * Invocações do Bruxo, Metamagia, Manobras...), o site pede essa escolha: na criação, para todos os níveis
 * já alcançados, e no LVL UP, só para o que o nível novo dá. O Estilo de Luta do 1º nível continua em
 * classes.js (escolhas da classe), porque já existia antes.
 *
 * Campos de cada escolha:
 *   id       chave em que a ficha guarda os valores (f.criacao.escolhasNivel[id] = ['Nome', ...])
 *   classe   id da classe; sub = id da subclasse (opcional)
 *   label    título mostrado ao jogador e usado na linha da ficha
 *   qtd      { nível: total conhecido a partir dele }, ex.: { 3: 2, 10: 3 } = 2 no 3º nível, 3 no 10º
 *   opcoes   lista de { nome, texto, nivelMin?, requer?, texto livre? }; ou uma fonte lida em app.js:
 *            srd: 'prefixo-'      características do Livro do Jogador (srd.js) cujo id começa com o prefixo
 *            aedrimFlechas: true  Opções de Disparo Arcano do documento de Aedrim
 *   requer   { escolha, valor }: a opção só aparece se outra escolha tiver esse valor (ex.: melhoria do estilo)
 *   excluiEstilo  a opção some se for o Estilo de Luta do 1º nível (não se repete estilo)
 *   livre    a opção pede um texto (ex.: "Duas raças humanoides" pede quais)
 *   magia    o valor escolhido é uma magia que entra na ficha (truque da Tradição do Arqueiro Arcano); se a opção
 *            tiver "magia", entra essa magia (Afinidade Divina: "Bem" põe Curar Ferimentos)
 *   oculta   nomes de características que só valem para quem as escolhe: saem da lista automática e
 *            entram na ficha pela escolha (ex.: os seis "Estilo Adicional" do Campeão)
 *   nota     aviso curto mostrado junto da escolha
 */
(function () {
  const ESTILOS_GUERREIRO = [
    { nome: 'Arquearia', srdId: 'fighter-fighting-style-archery' },
    { nome: 'Combate com Armas Grandes', srdId: 'fighter-fighting-style-great-weapon-fighting' },
    { nome: 'Combate com Duas Armas', srdId: 'fighter-fighting-style-two-weapon-fighting' },
    { nome: 'Defesa', srdId: 'fighter-fighting-style-defense' },
    { nome: 'Duelismo', srdId: 'fighter-fighting-style-dueling' },
    { nome: 'Proteção', srdId: 'fighter-fighting-style-protection' }
  ];
  // Melhorias do Campeão de Aedrim: cada uma pede o estilo correspondente.
  const MELHORIAS = [
    ['Arquearia Melhorada', 'Arquearia'], ['Combate Com Armas Grandes Melhorada', 'Combate com Armas Grandes'],
    ['Combate Com Duas Armas Melhorada', 'Combate com Duas Armas'], ['Defesa Melhorada', 'Defesa'],
    ['Duelismo Melhorado', 'Duelismo'], ['Proteção Melhorada', 'Proteção']
  ];
  const TOTENS = ['Urso', 'Águia', 'Lobo'];

  window.ESCOLHAS_NIVEL = [
    { id: 'estilo-paladino', classe: 'paladino', label: 'Estilo de Luta', qtd: { 2: 1 },
      opcoes: [{ nome: 'Combate com Armas Grandes', srdId: 'fighting-style-great-weapon-fighting' }, { nome: 'Defesa', srdId: 'fighting-style-defense' },
        { nome: 'Duelismo', srdId: 'fighting-style-dueling' }, { nome: 'Proteção', srdId: 'fighting-style-protection' }] },

    { id: 'estilo-campeao', classe: 'guerreiro', sub: 'campeao', label: 'Estilo de Luta Adicional', qtd: { 10: 1 },
      nota: 'Um segundo Estilo de Luta, ou a melhoria do estilo que você já tem (substitui o estilo).',
      opcoes: ESTILOS_GUERREIRO.map(e => Object.assign({ excluiEstilo: true }, e))
        .concat(MELHORIAS.map(([n, req]) => ({ nome: 'Estilo Adicional: ' + n, aedrim: ['guerreiro_campeao', 'Estilo Adicional: ' + n], requer: { escolha: 'estilo', valor: req } }))),
      oculta: MELHORIAS.map(([n]) => 'Estilo Adicional: ' + n) },

    { id: 'manobras', classe: 'guerreiro', sub: 'mestre-batalha', label: 'Manobras', qtd: { 3: 3, 7: 5, 10: 7, 15: 9 },
      opcoes: [
        { nome: 'Ataque Ameaçador', texto: 'Quando atinge uma criatura com um ataque com arma, você pode gastar um dado de superioridade para tentar amedrontar o alvo. Some o dado ao dano do ataque; o alvo faz um teste de resistência de Sabedoria. Se falhar, fica amedrontado por você até o fim do seu próximo turno.' },
        { nome: 'Ataque de Encontrão', texto: 'Quando atinge uma criatura com um ataque com arma, você pode gastar um dado de superioridade para tentar empurrar o alvo. Some o dado ao dano do ataque; se o alvo for Grande ou menor, faz um teste de resistência de Força. Se falhar, você o empurra até 4,5 m para longe de você.' },
        { nome: 'Ataque de Finta', texto: 'Você pode gastar um dado de superioridade e usar uma ação bônus no seu turno para fintar uma criatura a até 1,5 m. Você tem vantagem na próxima jogada de ataque contra ela neste turno; se acertar, some o dado ao dano. A vantagem se perde se não for usada no mesmo turno.' },
        { nome: 'Ataque de Manobra', texto: 'Quando atinge uma criatura com um ataque com arma, você pode gastar um dado de superioridade para posicionar um aliado. Some o dado ao dano do ataque e escolha uma criatura amiga que possa ver ou ouvir você: ela pode usar a reação para se mover até metade do deslocamento sem provocar ataques de oportunidade do alvo.' },
        { nome: 'Ataque de Precisão', texto: 'Quando faz uma jogada de ataque com arma contra uma criatura, você pode gastar um dado de superioridade e somá-lo à jogada, antes ou depois de rolar, mas antes de aplicar os efeitos do ataque.' },
        { nome: 'Ataque de Provocação', texto: 'Quando atinge uma criatura com um ataque com arma, você pode gastar um dado de superioridade para provocar o alvo. Some o dado ao dano do ataque; o alvo faz um teste de resistência de Sabedoria. Se falhar, tem desvantagem nas jogadas de ataque contra alvos que não sejam você até o fim do seu próximo turno.' },
        { nome: 'Ataque Desarmante', texto: 'Quando atinge uma criatura com um ataque com arma, você pode gastar um dado de superioridade para tentar desarmar o alvo. Some o dado ao dano do ataque; o alvo faz um teste de resistência de Força. Se falhar, larga um item à sua escolha que esteja segurando, que cai aos pés dele.' },
        { nome: 'Ataque Distrativo', texto: 'Quando atinge uma criatura com um ataque com arma, você pode gastar um dado de superioridade para distraí-la. Some o dado ao dano do ataque. A próxima jogada de ataque contra o alvo feita por outro atacante tem vantagem, se feita antes do início do seu próximo turno.' },
        { nome: 'Ataque Estendido', texto: 'Quando faz um ataque corpo a corpo com arma no seu turno, você pode gastar um dado de superioridade para aumentar seu alcance em 1,5 m nesse ataque. Se acertar, some o dado ao dano.' },
        { nome: 'Ataque Giratório', texto: 'Quando atinge uma criatura com um ataque corpo a corpo com arma, você pode gastar um dado de superioridade para tentar ferir outra criatura com o mesmo ataque. Escolha outra criatura a até 1,5 m do alvo original e ao seu alcance: se a jogada de ataque original atingiria essa criatura, ela sofre dano igual ao resultado do dado, do mesmo tipo do ataque original.' },
        { nome: 'Ataque de Derrubada', texto: 'Quando atinge uma criatura com um ataque com arma, você pode gastar um dado de superioridade para tentar derrubar o alvo. Some o dado ao dano do ataque; se o alvo for Grande ou menor, faz um teste de resistência de Força. Se falhar, fica caído.' },
        { nome: 'Aparar', texto: 'Quando outra criatura causa dano a você com um ataque corpo a corpo, você pode usar a reação e gastar um dado de superioridade para reduzir o dano pelo resultado do dado + seu modificador de Destreza.' },
        { nome: 'Contra-Ataque', texto: 'Quando uma criatura erra você com um ataque corpo a corpo, você pode usar a reação e gastar um dado de superioridade para fazer um ataque corpo a corpo com arma contra ela. Se acertar, some o dado ao dano.' },
        { nome: 'Golpe do Comandante', texto: 'Quando usa a ação Atacar no seu turno, você pode abrir mão de um dos ataques e usar uma ação bônus para mandar um aliado atacar. Escolha uma criatura amiga que possa ver ou ouvir você e gaste um dado de superioridade: ela pode usar a reação para fazer um ataque com arma, somando o dado ao dano.' },
        { nome: 'Juntar Forças', texto: 'No seu turno, você pode usar uma ação bônus e gastar um dado de superioridade para fortalecer um aliado. Escolha uma criatura amiga que possa ver ou ouvir você: ela ganha pontos de vida temporários iguais ao resultado do dado + seu modificador de Carisma.' },
        { nome: 'Passo Evasivo', texto: 'Quando se move, você pode gastar um dado de superioridade, rolá-lo e somar o resultado à sua CA até parar de se mover.' }
      ] },

    { id: 'disparos', classe: 'guerreiro', sub: 'arqueiro-arcano', label: 'Disparo Arcano', qtd: { 3: 2, 7: 4, 10: 5, 15: 6, 18: 8 },
      opcoes: { aedrimFlechas: true }, oculta: ['Arquearia Melhorada'] },
    { id: 'truque-arqueiro', classe: 'guerreiro', sub: 'arqueiro-arcano', label: 'Truque da Tradição do Arqueiro Arcano', qtd: { 3: 1 }, magia: true,
      opcoes: [{ nome: 'Prestidigitação', texto: 'Truque aprendido pela Tradição do Arqueiro Arcano.' }, { nome: 'Arte Druídica', texto: 'Truque aprendido pela Tradição do Arqueiro Arcano (druidismo).' }] },

    { id: 'invocacoes', classe: 'bruxo', label: 'Invocações Místicas', qtd: { 2: 2, 5: 3, 7: 4, 9: 5, 12: 6, 15: 7, 18: 8 },
      nota: 'As que pedem Rajada Mística (Explosão Agonizante, Lança Mística, Explosão Repulsiva) só valem com esse truque.',
      opcoes: { srd: 'eldritch-invocation-' },
      // Invocações que pedem uma Dádiva do Pacto específica
      requerPacto: { 'Livro de Segredos Antigos': 'Pacto do Tomo', 'Lâmina Sedenta': 'Pacto da Lâmina', 'Bebedor de Vida': 'Pacto da Lâmina', 'Voz do Mestre das Correntes': 'Pacto da Corrente' } },
    { id: 'pacto', classe: 'bruxo', label: 'Dádiva do Pacto', qtd: { 3: 1 },
      opcoes: [{ nome: 'Pacto da Corrente', srdId: 'pact-of-the-chain' }, { nome: 'Pacto da Lâmina', srdId: 'pact-of-the-blade' }, { nome: 'Pacto do Tomo', srdId: 'pact-of-the-tome' }] },

    { id: 'metamagia', classe: 'feiticeiro', label: 'Metamagia', qtd: { 3: 2, 10: 3, 17: 4 }, opcoes: { srd: 'metamagic-' } },
    { id: 'ancestral', classe: 'feiticeiro', sub: 'draconica', label: 'Ancestral Dracônico', qtd: { 1: 1 }, opcoes: { srd: 'dragon-ancestor-' } },
    // Alma Divina (Guia de Xanathar), Magia Divina do 1º nível (Keura, 31/12): a afinidade dá uma magia a mais, que é
    // magia de feiticeiro mas não conta no limite de magias conhecidas. "magia" na opção = a magia que entra na ficha.
    { id: 'afinidade-divina', classe: 'feiticeiro', sub: 'livro:Alma Divina', label: 'Afinidade Divina', qtd: { 1: 1 }, magia: true,
      nota: 'A magia da afinidade não conta no limite de magias conhecidas. Se trocá-la depois, a nova tem que ser da lista do Clérigo.',
      opcoes: [
        { nome: 'Bem', magia: 'Curar Ferimentos', texto: 'Você aprende Curar Ferimentos. Com Asas de Outro Mundo (14º nível), as asas são de águia.' },
        { nome: 'Mal', magia: 'Infligir Ferimentos', texto: 'Você aprende Infligir Ferimentos. Com Asas de Outro Mundo (14º nível), as asas são de morcego.' },
        { nome: 'Ordem', magia: 'Bênção', texto: 'Você aprende Bênção. Com Asas de Outro Mundo (14º nível), as asas são de águia.' },
        { nome: 'Caos', magia: 'Perdição', texto: 'Você aprende Perdição. Com Asas de Outro Mundo (14º nível), as asas são de morcego.' },
        { nome: 'Neutralidade', magia: 'Proteção contra o Bem e o Mal', texto: 'Você aprende Proteção contra o Bem e o Mal. Com Asas de Outro Mundo (14º nível), as asas são de libélula.' }
      ] },

    { id: 'terreno-druida', classe: 'druida', sub: 'terra', label: 'Terreno do Círculo da Terra', qtd: { 2: 1 }, opcoes: { srd: 'circle-of-the-land-' } },

    { id: 'totem3', classe: 'barbaro', sub: 'totemico', label: 'Espírito Totêmico', qtd: { 3: 1 },
      opcoes: TOTENS.map(t => ({ nome: t, comp: ['Barbarian', 'Path of the Totem Warrior', 'Caminho do Guerreiro Totêmico: ' + t] })),
      oculta: TOTENS.concat(['Alce', 'Tigre']).map(t => 'Caminho do Guerreiro Totêmico: ' + t) },
    { id: 'totem6', classe: 'barbaro', sub: 'totemico', label: 'Aspecto da Besta', qtd: { 6: 1 }, nota: 'Pode ser o mesmo animal do 3º nível ou outro.',
      opcoes: [
        { nome: 'Urso', texto: 'Você ganha a força de um urso. Sua capacidade de carga (incluindo carga máxima e levantamento máximo) dobra, e você tem vantagem em testes de Força para empurrar, puxar, levantar ou quebrar objetos.' },
        { nome: 'Águia', texto: 'Você ganha a visão de uma águia. Você enxerga até 1,5 km sem dificuldade, distinguindo detalhes como se olhasse algo a até 30 m. Além disso, a penumbra não impõe desvantagem nos seus testes de Sabedoria (Percepção).' },
        { nome: 'Lobo', texto: 'Você ganha os sentidos de caça de um lobo. Você pode rastrear criaturas viajando em ritmo rápido e pode se mover furtivamente viajando em ritmo normal.' }
      ] },
    { id: 'totem14', classe: 'barbaro', sub: 'totemico', label: 'Sintonia Totêmica', qtd: { 14: 1 }, nota: 'Pode ser o mesmo animal escolhido antes ou outro.',
      opcoes: [
        { nome: 'Urso', texto: 'Enquanto estiver em fúria, qualquer criatura hostil a até 1,5 m de você tem desvantagem nas jogadas de ataque contra alvos que não sejam você ou outro personagem com esta característica. Um inimigo é imune se não puder ver nem ouvir você ou se não puder ser amedrontado.' },
        { nome: 'Águia', texto: 'Enquanto estiver em fúria, você tem deslocamento de voo igual ao seu deslocamento de caminhada atual. Só funciona em impulsos curtos: você cai se terminar o turno no ar sem nada que o sustente.' },
        { nome: 'Lobo', texto: 'Enquanto estiver em fúria, você pode usar uma ação bônus no seu turno para derrubar uma criatura Grande ou menor quando a atinge com um ataque corpo a corpo com arma.' }
      ] },

    { id: 'inimigo', classe: 'guardiao', label: 'Inimigo Favorito', qtd: { 1: 1, 3: 2, 6: 3, 9: 4, 12: 5 },
      nota: 'Cada inimigo favorito também ensina um idioma falado por ele, se houver: anote nos idiomas.',
      opcoes: ['Aberrações', 'Bestas', 'Celestiais', 'Constructos', 'Corruptores', 'Dragões', 'Elementais', 'Fadas', 'Gigantes', 'Gosmas', 'Monstruosidades', 'Mortos-vivos', 'Plantas']
        .map(nome => ({ nome })).concat([{ nome: 'Duas raças humanoides', livre: 'Quais? (ex.: Orcs e Goblinoides)' }]) },
    { id: 'terreno-guardiao', classe: 'guardiao', label: 'Terreno Favorito', qtd: { 1: 1, 4: 2, 6: 3, 10: 4 },
      opcoes: ['Ártico', 'Costa', 'Deserto', 'Floresta', 'Montanha', 'Pântano', 'Planície', 'Subterrâneo'].map(nome => ({ nome })) }
  ];
})();
