/**
 * races.js — Raças jogáveis de Aedrim (window.RACAS).
 *
 * Fonte: "AEDRIM: Mundo, Deuses e Histórias". Só as raças do documento existem no cenário;
 * raças oficiais da 5e que não aparecem nele NÃO estão disponíveis, por isso esta lista é
 * escrita à mão em vez de vir da API.
 *
 * COMO EDITAR: para mudar uma raça, altere o objeto dela aqui. O app lê tudo daqui, então
 * não é preciso mexer no app.js para ajustar números, traços ou escolhas.
 *
 * Campos de cada raça (todos opcionais, exceto id e nome):
 *   id, nome, tamanho, deslocamento (metros), visaoEscuro (metros)
 *   asi          opções de aumento de atributo; o jogador escolhe UMA opção:
 *                { label, fixo:{for:2}, escolha:[{ valor, qtd, de:[...]|'qualquer', exceto:[...] }] }
 *   subracas     lista de sub-raças, cada uma com os mesmos campos (somados aos da raça)
 *   escolhas     seleções extras: { id, label, qtd, opcoes:[...] | 'pericias' | 'idiomas' | 'texto', tipo }
 *                (tipo 'pericia' / 'idioma' diz ao app como contar a escolha na ficha)
 *   idiomas      quantos idiomas livres a raça dá;  idiomasFixos: idiomas já conhecidos
 *   periciasFixas, proficiencias:{ armas, armaduras, ferramentas }
 *   tracos       [{ nome, texto, recurso? }] — texto que vai para "Características" na ficha
 *   recurso      usos que o traço dá (vão para "Dados de vida e recursos" da ficha e para os XMLs do Firecast):
 *                { nome?, usos, recarga, nivel?, dado? } ou uma lista deles (um por magia, por exemplo).
 *                usos: número, 'pb' (bônus de proficiência) ou atributo ('int', 'con'...), que vale o modificador
 *                (sem usos se for 0 ou menos; min: 1 garante pelo menos um). recarga: 'longo' ou 'curto' (curto = curto ou longo).
 *                nivel: nível do personagem em que começa. dado: o que rola ao gastar, com {pb}, {nivel} ou {con}...,
 *                ou uma tabela por nível ({ 1: '1d10', 5: '2d10' }). Sem nome, vale o nome do traço.
 *   recursosEscolhas  { 'opção': recurso } — o mesmo para opções de "escolhas" (Características Felinas, Pais Élficos)
 *   Casos especiais de Aedrim usados no cálculo:
 *     caBase + semArmadura (Constructo: CA 17 fixa, só escudo), caNatural (Lacertílio),
 *     pvNivel1 / pvPorNivel (Anão da Colina), pvMetadeNivel (Andarilho do Abismo),
 *     deslocamentoSuposto / idiomasSupostos — valores que o documento não deixa claros;
 *     o app avisa o jogador que são uma suposição.
 */
window.RACAS = [
  {
    id: 'anao', nome: 'Anão', tamanho: 'Médio', deslocamento: 7.5, visaoEscuro: 0,
    asi: [{ label: '+2 Con', fixo: { con: 2 } }],
    idiomas: 1,
    proficiencias: { armas: ['Machadinha', 'Machado de batalha', 'Martelo leve', 'Martelo de guerra'] },
    escolhas: [{ id: 'ferramenta', label: 'Ferramenta de artesão', qtd: 1, opcoes: ['Ferramentas de Ferreiro', 'Ferramentas de Cervejeiro', 'Ferramentas de Pedreiro'] }],
    tracos: [
      { nome: 'Idade', texto: 'Adultos aos 30 anos, vivem cerca de 400 anos.' },
      { nome: 'Fortitude Anã', texto: 'Vantagem em salvaguardas contra veneno e resistência a dano de veneno.' },
      { nome: 'Treinamento Anão em Combate', texto: 'Proficiência em machadinhas, machados de batalha, martelos leves e martelos de guerra. Armaduras pesadas nunca reduzem seu movimento.' },
      { nome: 'Conhecimento de Pedras', texto: 'Em testes de perícia sobre pedras ou trabalhos em pedra, você é considerado proficiente (se não for) e soma o dobro do bônus de proficiência.' }
    ],
    subracas: [
      { id: 'colina', nome: 'Anão da Colina', asi: { sab: 1 }, pvNivel1: 3, pvPorNivel: 1,
        tracos: [{ nome: 'Resiliência Anã', texto: 'Ganha 3 pontos de vida máximos e +1 ponto de vida máximo a cada nível.' }] },
      { id: 'montanha', nome: 'Anão da Montanha', asi: { for: 1 },
        proficiencias: { armaduras: ['Leves', 'Médias', 'Pesadas'], armas: ['Armas marciais'] },
        tracos: [{ nome: 'Treinamento Anão', texto: 'Proficiência em armaduras leves, médias e pesadas e em todas as armas marciais.' }] },
      { id: 'subterraneo', nome: 'Anão do Subterrâneo', asi: { for: 1 }, visaoEscuro: 18,
        tracos: [
          { nome: 'Visão no Escuro', texto: 'Enxerga em luz fraca até 18 m como luz plena e na escuridão como luz fraca (tons de cinza).' },
          { nome: 'Magia do Submundo', texto: 'No 3º nível, conjura Ampliar/Reduzir em si (só ampliar) 1x; no 5º, Invisibilidade em si 1x. Sem componentes materiais, não sob luz solar direta. Recupera em descanso longo. Habilidade: Inteligência.',
            recurso: [{ nome: 'Magia do Submundo: Ampliar/Reduzir', nivel: 3, usos: 1, recarga: 'longo' }, { nome: 'Magia do Submundo: Invisibilidade', nivel: 5, usos: 1, recarga: 'longo' }] },
          { nome: 'Sensibilidade à Luz Solar', texto: 'Desvantagem em ataques e Sabedoria (Percepção) baseada em visão sob luz solar direta.' }
        ] }
    ]
  },
  {
    id: 'bugurso', nome: 'Bugurso', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 For, +1 Des', fixo: { for: 2, des: 1 } }],
    idiomas: 1,
    tracos: [
      { nome: 'Idade', texto: 'Maturidade aos 16, vivem até 80 anos. Medem de 1,80 a 2,30 m.' },
      { nome: 'Goblinóide', texto: 'Você é considerado um Goblinóide.' },
      { nome: 'Membros Longos', texto: 'Seu alcance em ataques corpo-a-corpo é 1,5 m maior.' },
      { nome: 'Ombros Largos', texto: 'Capacidade de carga e limites de carregar, puxar e levantar dobrados.' },
      { nome: 'Ataque Surpresa', texto: 'Se a criatura está surpresa e é seu primeiro turno no combate, causa 2d6 de dano extra nesse ataque.' }
    ]
  },
  {
    id: 'croaxar', nome: 'Croaxar', tamanho: 'Médio', deslocamento: 6, natacao: 10.5, visaoEscuro: 0,
    asi: [{ label: '+1 Des, +1 Con', fixo: { des: 1, con: 1 } }],
    idiomas: 1,
    tracos: [
      { nome: 'Deslocamento', texto: '6 m de caminhada e 10,5 m de natação.' },
      { nome: 'Pernas Fortes', texto: 'Salto em distância mínimo de 3 m; altura de salto dobrada; não precisa de corrida para o salto máximo.' },
      { nome: 'Língua de Captura', texto: 'Arma natural, 1x por turno: ataque desarmado de 1d4 + For (contusão). Alvo do seu tamanho ou menor fica agarrado (CD 8 + prof + For para escapar). Só pode agarrar uma criatura assim.' },
      { nome: 'Anfíbio', texto: 'Respira ar e água.' },
      { nome: 'Sensibilidade Climática', texto: 'Desvantagem em salvaguardas de Constituição contra calor extremo e frio extremo.' }
    ],
    subracas: [
      { id: 'pequeno-colorido', nome: 'Pequeno Colorido', asi: { int: 1 }, tamanho: 'Pequeno',
        tracos: [
          { nome: 'Pele Tóxica', texto: 'Ao ser atingido corpo-a-corpo, use a reação: o atacante faz salvaguarda de Con (CD 8 + prof + Int) ou fica envenenado (repete no fim de cada turno).' },
          { nome: 'Ferrão Tóxico', texto: 'Ação bônus: recebe 2 de dano cortante e cobre uma arma ou até 3 munições com veneno por 1 minuto ou até acertar; o alvo atingido sofre os efeitos da Pele Tóxica.' }
        ] },
      { id: 'grande-marrom', nome: 'Grande Marrom', asi: { for: 1 }, deslocamentoBonus: 1.5,
        tracos: [
          { nome: 'Velocidade', texto: 'Caminhada +1,5 m.' },
          { nome: 'Amarrar', texto: 'Com criatura média ou menor agarrada, use uma ação para restringi-la com a língua (CD 8 + prof + For). Ação bônus nos turnos seguintes: causa automaticamente o dano da língua.' },
          { nome: 'Corpo Largo', texto: 'Criaturas têm desvantagem para empurrá-lo ou derrubá-lo; vantagem para resistir a ser movido.' },
          { nome: 'Sapo de Carga', texto: 'Capacidade de carga, levantar e empurrar +15 kg.' }
        ] }
    ]
  },
  {
    id: 'constructo', nome: 'Constructo Menor', tamanho: 'Médio', deslocamento: 7.5, visaoEscuro: 0,
    asi: [{ label: '+2 Con, +1 For', fixo: { con: 2, for: 1 } }],
    idiomas: 1, caBase: 17, semArmadura: true,
    escolhas: [{ id: 'material', label: 'Material de construção', qtd: 1, opcoes: ['Pedra (resistência a cortante)', 'Metal (resistência a perfurante)', 'Argila (resistência a contundente)'] }],
    tracos: [
      { nome: 'Idade', texto: 'Existem de 30 a 110 anos, conforme o material. Medem de 1,80 a 2,5 m.' },
      { nome: 'Material Reforçado', texto: 'Resistência a um tipo de dano conforme o material: Pedra (cortante), Metal (perfurante), Argila (contundente).' },
      { nome: 'Criação Arcana', texto: 'Em áreas antimagia: deslocamento pela metade, sem bônus de movimento, condição envenenado e morte se chegar a 0 PV. Dissipar Magia pode afetá-lo (teste CD 17 do conjurador; sucesso causa 5d12 de dano de energia).' },
      { nome: 'Armadura Natural', texto: 'CA base 17. Não pode usar armaduras leves, médias ou pesadas; escudo se aplica normalmente.' },
      { nome: 'Parede Viva', texto: 'Ação bônus: posição defensiva com +4 de CA, vantagem em salvaguardas e testes de For e Con, deslocamento 0. Ação bônus para sair.' },
      { nome: 'Ombros Largos', texto: 'Capacidade de carga e limites de peso dobrados.' },
      { nome: 'Natureza Artificial', texto: 'Constructo e Humanóide; não come, bebe ou respira; Medicina vira Int (Arcanismo); imune a veneno, necrótico, envenenado e doenças; vulnerável a trovejante; desvantagem em Furtividade; só volta à vida no corpo construído com Desejo.' },
      { nome: 'Conserto', texto: 'Com uma ação, ferramentas de artesão do seu material (pedra: de pedreiro; metal: de ferreiro; argila: de cerâmica) ou a magia Reparar devolvem 2d8 + nível de personagem PV. Usos = bônus de proficiência por descanso longo. A ferramenta ou Reparar substituem o pacote de curandeiro para estabilizar e na regra Dependência de Pacote de Curandeiro.',
        recurso: { usos: 'pb', recarga: 'longo', dado: '2d8+{nivel}' } }
    ]
  },
  {
    id: 'eco', nome: 'Eco', tamanho: 'Médio', deslocamento: 10.5, visaoEscuro: 0,
    asi: [{ label: '+2 Int, +1 Des', fixo: { int: 2, des: 1 } }],
    idiomas: 3,
    escolhas: [{ id: 'pericias', label: 'Proficiências Adicionais (2)', qtd: 2, tipo: 'pericia', opcoes: ['Acrobacia', 'Enganação', 'Furtividade', 'Prestidigitação', 'Religião'] }],
    tracos: [
      { nome: 'Idade', texto: 'Maturidade como humanos, vivem cerca de 60 anos.' },
      { nome: 'Imitação', texto: 'Imita sons e vozes que já ouviu. Ouvintes percebem com Sabedoria (Intuição) contra seu Carisma (Enganação). Os sons sempre têm leves ecos disformes.' },
      { nome: 'Ecos do Passado', texto: 'No 5º nível, com uma ação recebe os efeitos de Forma Etérea até o fim do turno; reaparece com som de vozes audível a 21 m. 1x por descanso longo.',
        recurso: { nivel: 5, usos: 1, recarga: 'longo' } },
      { nome: 'Linguagens', texto: 'Conhece 3 idiomas, mas só fala através da Imitação.' }
    ]
  },
  {
    id: 'felindrum', nome: 'Felindrum', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [
      { label: '(a) +2 For, +1 Des', fixo: { for: 2, des: 1 } },
      { label: '(b) +2 Des, +1 For', fixo: { des: 2, for: 1 } }
    ],
    idiomas: 1,
    escolhas: [{ id: 'caracteristicas', label: 'Características Felinas (escolha 2)', qtd: 2, opcoes: [
      'Garras Afiadas', 'Sentidos Felinos', 'Visão no Escuro', 'Agilidade Felina', 'Rugido Intimidador', 'Mandíbula Afiada', 'Surto de Movimento', 'Ancestralidade Feérica'] }],
    detalhesEscolhas: {
      'Garras Afiadas': 'Dano das garras passa a 1d6.',
      'Sentidos Felinos': 'Proficiência em duas entre Atletismo, Acrobacia, Furtividade, Percepção ou Sobrevivência.',
      'Visão no Escuro': 'Visão no escuro de 9 m.',
      'Agilidade Felina': 'Caminhada 10,5 m e escalada igual à caminhada.',
      'Rugido Intimidador': 'Proficiência em Intimidação. Ação bônus: hostis a 4,5 m fazem salvaguarda de Sab (CD 8 + Con + prof) ou ficam intimidados até o fim do seu próximo turno. 1x por descanso curto ou longo.',
      'Mandíbula Afiada': 'Ação bônus: mordida de 1d10 + For. Usos = bônus de proficiência por descanso longo.',
      'Surto de Movimento': 'Dobra caminhada e escalada até o fim do turno; só repete após um turno sem se mover.',
      'Ancestralidade Feérica': 'Vantagem contra ser enfeitiçado; magia não o faz dormir.'
    },
    // Recursos das características escolhidas (a ficha vê a escolha pelo texto das características de raça).
    recursosEscolhas: {
      'Rugido Intimidador': { usos: 1, recarga: 'curto' },
      'Mandíbula Afiada': { usos: 'pb', recarga: 'longo', dado: '1d10+{for}' }
    },
    tracos: [
      { nome: 'Idade', texto: 'Maturidade e longevidade semelhantes às de humanos. De 1,60 a 1,85 m.' },
      { nome: 'Garras', texto: 'Armas naturais para ataques desarmados: 1d4 + For de dano cortante.' }
    ]
  },
  {
    id: 'elfo', nome: 'Elfo', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 Des', fixo: { des: 2 } }],
    idiomas: 2, periciasFixas: ['Percepção'],
    tracos: [
      { nome: 'Idade', texto: 'Adulto por volta dos 100 anos, vive até 1500.' },
      { nome: 'Sentidos Aguçados', texto: 'Proficiência em Percepção.' },
      { nome: 'Ascendência Feérica', texto: 'Vantagem contra ser enfeitiçado; magia não o faz dormir.' },
      { nome: 'Transe', texto: 'Medita 4 horas em vez de dormir; descanso longo de 4 horas.' }
    ],
    subracas: [
      { id: 'floresta', nome: 'Elfo da Floresta', asi: { sab: 1 }, deslocamentoFixo: 10.5,
        proficiencias: { armas: ['Espada longa', 'Espada curta', 'Arco curto', 'Arco longo'] },
        tracos: [
          { nome: 'Treinamento em Armas Élficas', texto: 'Espada longa, espada curta, arco curto e arco longo.' },
          { nome: 'Movimento Ágil', texto: 'Deslocamento base 10,5 m.' },
          { nome: 'Máscara da Natureza', texto: 'Pode se esconder levemente oculto por folhagem, chuva, neve, névoa e afins.' }
        ] },
      { id: 'lua', nome: 'Elfo da Lua', asi: { int: 1 }, visaoEscuro: 9,
        tracos: [
          { nome: 'Visão no Escuro', texto: '9 m.' },
          { nome: 'Bênção Lunar', texto: 'Truque Luz. 3º nível: Sono 1x; 5º nível: Invisibilidade (só em si) 1x. Recupera em descanso longo. Habilidade: Inteligência.',
            recurso: [{ nome: 'Bênção Lunar: Sono', nivel: 3, usos: 1, recarga: 'longo' }, { nome: 'Bênção Lunar: Invisibilidade', nivel: 5, usos: 1, recarga: 'longo' }] }
        ] },
      { id: 'sol', nome: 'Elfo do Sol', asi: { int: 1 }, idiomasExtra: 1,
        proficiencias: { armas: ['Espada curta', 'Espada longa', 'Arco curto', 'Arco longo'] },
        escolhas: [
          { id: 'truque', label: 'Truque de mago', qtd: 1, opcoes: 'texto' },
          { id: 'magia1', label: 'Magia de 1º círculo de mago (1x por descanso longo)', qtd: 1, opcoes: 'texto' }
        ],
        tracos: [
          { nome: 'Treinamento Élfico em Armas', texto: 'Espada curta, espada longa, arco curto e arco longo.' },
          { nome: 'Magia Natural', texto: 'Um truque de mago e uma magia de 1º círculo de mago (1x por descanso longo). Habilidade: Inteligência.' },
          { nome: 'Linguagens Extras', texto: '+1 idioma.' }
        ] },
      { id: 'profundezas', nome: 'Elfo das Profundezas', asi: { car: 1 }, visaoEscuro: 18,
        proficiencias: { armas: ['Rapieira', 'Espada curta', 'Besta leve'] },
        tracos: [
          { nome: 'Visão no Escuro Superior', texto: '18 m.' },
          { nome: 'Magia das Profundezas', texto: 'Truque Luzes Dançantes. 3º nível: Fogo-Fátuo 1x; 5º nível: Escuridão 1x. Recupera em descanso longo. Habilidade: Carisma.',
            recurso: [{ nome: 'Magia das Profundezas: Fogo-Fátuo', nivel: 3, usos: 1, recarga: 'longo' }, { nome: 'Magia das Profundezas: Escuridão', nivel: 5, usos: 1, recarga: 'longo' }] },
          { nome: 'Treinamento em Armas das Profundezas', texto: 'Rapieiras, espadas curtas e bestas leves.' }
        ] }
    ]
  },
  {
    id: 'goblin', nome: 'Goblin', tamanho: 'Pequeno', deslocamento: 7.5, visaoEscuro: 0,
    asi: [
      { label: '+2 Des, +1 Con', fixo: { des: 2, con: 1 } },
      { label: '+3 Des, +1 Con, −2 For', fixo: { des: 3, con: 1, for: -2 } },
      { label: '+3 Des, +1 Con, −2 Int', fixo: { des: 3, con: 1, int: -2 } }
    ],
    idiomas: 1,
    tracos: [
      { nome: 'Idade', texto: 'Maturidade aos 12, vivem até 50. De 50 cm a 1,20 m.' },
      { nome: 'Goblinóide', texto: 'Você é considerado um goblinóide.' },
      { nome: 'Escapada Ágil', texto: 'Disparada e Desengajar com ação bônus.' },
      { nome: 'Fúria dos Pequenos', texto: '1x por turno, ao causar dano corpo-a-corpo a criatura maior que você, dano extra igual ao bônus de proficiência. Usos = bônus de proficiência por descanso longo.',
        recurso: { usos: 'pb', recarga: 'longo' } }
    ]
  },
  {
    id: 'golias', nome: 'Golias', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 For, +1 Con', fixo: { for: 2, con: 1 } }],
    idiomas: 1, periciasFixas: ['Atletismo'],
    tracos: [
      { nome: 'Idade', texto: 'Maturidade aos 14, vivem cerca de 120 anos; chegam a 2,5 m.' },
      { nome: 'Nascido das Montanhas', texto: 'Resistência a frio; acostumado a grandes altitudes.' },
      { nome: 'Andarilho dos Sussurros', texto: 'Proficiência em Atletismo; vantagem em Sobrevivência para não se perder em montanhas.' },
      { nome: 'Ombros Largos', texto: 'Capacidade de carga e limites de carregar, puxar e levantar dobrados.' },
      { nome: 'Pele de Pedra', texto: 'Reação ao sofrer dano: reduz em 1d12 + Con. Usos = bônus de proficiência por descanso longo.',
        recurso: { usos: 'pb', recarga: 'longo', dado: '1d12+{con}' } }
    ]
  },
  {
    id: 'hobgoblin', nome: 'Hobgoblin', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 Int, +1 For', fixo: { int: 2, for: 1 } }],
    idiomas: 2, // documento de 26/12: dois idiomas
    proficiencias: { armaduras: ['Leves'] },
    escolhas: [{ id: 'armas', label: 'Treinamento Marcial: 2 armas marciais', qtd: 2, opcoes: 'texto' }],
    tracos: [
      { nome: 'Idade', texto: 'Adultos aos 13 anos; expectativa de vida parecida com a dos humanos. Medem de 1,60 a 1,80 m.' },
      { nome: 'Treinamento Marcial', texto: 'Proficiência com duas armas marciais e com armaduras leves.' },
      { nome: 'Preservar Honra', texto: 'Ao errar uma jogada de ataque ou falhar num teste de habilidade ou de resistência, bônus na rolagem igual ao número de aliados que você vê a até 9 m (máx. +5). Usos = mod. de Inteligência (mín. 1); recupera todos num descanso curto.',
        recurso: { usos: 'int', min: 1, recarga: 'curto' } },
      { nome: 'Táticas de Combate', texto: 'Ajudar como ação bônus, um número de vezes igual ao mod. de Inteligência (mín. 1); você e a criatura ajudada ganham +3 m de deslocamento até o início do seu próximo turno. Recupera todos os usos num descanso curto.',
        recurso: { usos: 'int', min: 1, recarga: 'curto' } },
      { nome: 'Ressentimento', texto: 'Na primeira vez que o aliado ajudado acertar um alvo, este tem desvantagem no próximo ataque dentro de 1 minuto.' }
    ]
  },
  {
    id: 'humano', nome: 'Humano', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 em um atributo e +1 em outro', escolha: [{ valor: 2, qtd: 1, de: 'qualquer' }, { valor: 1, qtd: 1, de: 'qualquer' }] }],
    idiomas: 2,
    escolhas: [
      { id: 'pericia', label: 'Adaptabilidade de Perícia', qtd: 1, tipo: 'pericia', opcoes: 'pericias' },
      { id: 'conhecimento', label: 'Conhecimento Armazenado', qtd: 1, opcoes: ['Ferramenta de artesão (escreva nas proficiências)', 'Um idioma a mais'] },
      { id: 'talento', label: 'Talento', qtd: 1, opcoes: 'texto' }
    ],
    tracos: [
      { nome: 'Idade', texto: 'Adultos aos 16 anos, vivem menos de um século.' },
      { nome: 'Adaptabilidade de Perícia', texto: 'Proficiência em uma perícia à escolha.' },
      { nome: 'Conhecimento Armazenado', texto: 'Proficiência em uma ferramenta de artesão ou um idioma a mais.' },
      { nome: 'Talento', texto: 'Um talento à sua escolha.' }
    ]
  },
  {
    id: 'kobold', nome: 'Kobold', tamanho: 'Pequeno', deslocamento: 7.5, visaoEscuro: 0,
    asi: [{ label: '+3 Des, −2 For', fixo: { des: 3, for: -2 } }],
    idiomas: 1, idiomasFixos: ['Dracônico'],
    escolhas: [{ id: 'cor', label: 'Ancestralidade dracônica (cor)', qtd: 1, opcoes: ['Azul (Frio)', 'Branco (Frio)', 'Preto (Ácido)', 'Verde (Veneno)', 'Vermelho (Fogo)'] }],
    tracos: [
      { nome: 'Idade', texto: 'Maturidade aos 10, vivem até 50.' },
      { nome: 'Táticas de Matilha', texto: 'Vantagem no ataque se um aliado não incapacitado estiver a 1,5 m do alvo.' },
      { nome: 'Ancestralidade Dracônica', texto: 'Resistência ao tipo de dano da cor escolhida.' },
      { nome: 'Coragem Dracônica', texto: 'Desvantagem em salvaguardas contra ser amedrontado; imune a amedrontado enquanto vê um Dragão Grande ou maior.' }
    ]
  },
  {
    id: 'meia-liga', nome: 'Meia-Liga', tamanho: 'Pequeno', deslocamento: 7.5, visaoEscuro: 0,
    asi: [{ label: '+2 Des', fixo: { des: 2 } }],
    idiomas: 2,
    tracos: [
      { nome: 'Idade', texto: 'Adulto aos 20, vive até meados do segundo século. Cerca de 80 cm.' },
      { nome: 'Sortudo', texto: 'Ao rolar 1 em ataque, teste de habilidade ou resistência, rola de novo e usa o novo resultado.' },
      { nome: 'Destemido', texto: 'Vantagem contra ser amedrontado.' },
      { nome: 'Um Pé e Meio', texto: 'Move-se pelo espaço de criaturas de tamanho maior que o seu.' }
    ],
    subracas: [
      { id: 'pes-leves', nome: 'Meia-Liga de Pés Leves', asi: { car: 1 },
        tracos: [{ nome: 'Furtividade Natural', texto: 'Pode se esconder obscurecido por uma criatura pelo menos uma categoria maior.' }] },
      { id: 'robusto', nome: 'Meia-Liga Robusto', asi: { con: 1 },
        tracos: [{ nome: 'Robustez', texto: 'Vantagem em salvaguardas contra veneno e resistência a dano de veneno.' }] },
      { id: 'pedra', nome: 'Meia-Liga de Pedra', asi: { int: 1 },
        proficiencias: { ferramentas: ['Ferramentas de inventor'] },
        tracos: [
          { nome: 'Sabedoria do Artífice', texto: 'Dobro da proficiência em Int (História) sobre itens mágicos, alquímicos ou tecnológicos.' },
          { nome: 'Inventor', texto: 'Ferramentas de inventor. 1 hora e 10 po: constrói um dispositivo minúsculo (Brinquedo Mecânico, Iniciador de Fogo ou Caixa de Música) que dura 24 h; até 3 ativos.' }
        ] },
      { id: 'silvestre', nome: 'Meia-Liga Silvestre', asi: { sab: 1 },
        tracos: [
          { nome: 'Falar com Pequenas Criaturas', texto: 'Comunica ideias simples com bestas Pequenas ou menores.' },
          { nome: 'Ilusionista Natural', texto: 'Truque Ilusão Menor. Habilidade: Sabedoria.' }
        ] }
    ]
  },
  {
    id: 'meio-celestial', nome: 'Meio-Celestial', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [
      { label: '(a) +2 Car, +1 Sab', fixo: { car: 2, sab: 1 } },
      { label: '(b) +2 Sab, +1 Car', fixo: { sab: 2, car: 1 } }
    ],
    idiomas: 1,
    escolhas: [{ id: 'idioma-celestial', label: 'Idioma de herança', qtd: 1, tipo: 'idioma', opcoes: ['Alto Celestial', 'Erma'] }],
    tracos: [
      { nome: 'Idade', texto: 'Maturidade como humanos, vivem até 800 anos.' },
      { nome: 'Toque de Cura', texto: 'Ação: toca uma criatura e cura d4s iguais ao bônus de proficiência (não afeta mortos-vivos ou constructos). 1x por descanso curto.',
        recurso: { usos: 1, recarga: 'curto', dado: '{pb}d4' } }
    ],
    subracas: [
      { id: 'radiante', nome: 'Alma Radiante', asi: {},
        tracos: [
          { nome: 'Portador da Luz', texto: 'Truque Luz (Sabedoria).' },
          { nome: 'Resistência Celestial', texto: 'Resistência a dano radiante.' },
          { nome: 'Revelação Celestial', texto: '3º nível, ação bônus por 1 minuto: hostis a 3 m sofrem dano radiante = mod. Sab (mín. 1); 1x por turno, dano radiante extra = mod. Sab. 1x por descanso longo.',
            recurso: { nivel: 3, usos: 1, recarga: 'longo' } },
          { nome: 'Asas Celestes', texto: '5º nível, ação bônus: voo igual à caminhada por 1 minuto. 1x por descanso longo.',
            recurso: { nivel: 5, usos: 1, recarga: 'longo' } }
        ] },
      { id: 'escura', nome: 'Alma Escura', asi: {},
        tracos: [
          { nome: 'Portador da Sombra', texto: 'Truque Toque Arrepiante (Carisma).' },
          { nome: 'Resistência Celestial', texto: 'Resistência a dano necrótico.' },
          { nome: 'Revelação Celestial', texto: '3º nível, ação bônus por 1 minuto: não aliados a 3 m que o vejam fazem salvaguarda de Car (CD 8 + prof + Car) ou ficam amedrontados até o fim do seu próximo turno; 1x por turno, dano necrótico extra = mod. Car. 1x por descanso longo.',
            recurso: { nivel: 3, usos: 1, recarga: 'longo' } },
          { nome: 'Asas Negras', texto: '5º nível, ação: asas esqueléticas; deslocamento extra igual ao seu ao se mover na direção de uma criatura hostil. 1x por descanso curto ou longo.',
            recurso: { nivel: 5, usos: 1, recarga: 'curto' } }
        ] }
    ]
  },
  {
    id: 'meio-dragao', nome: 'Meio-Dragão', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 For, +1 Car', fixo: { for: 2, car: 1 } }],
    idiomas: 1, idiomasFixos: ['Dracônico'],
    // Ancestral Dracônico: o app mostra 3 quadros (Cromático, Metálico, Gema), depois a cor/material e o elemento.
    // As opções continuam no formato "Cor — Dano (Tipo)" para a ficha e o resumo.
    dragoes: {
      'Cromático': { cores: [['Azul', 'Elétrico'], ['Branco', 'Frio'], ['Preto', 'Ácido'], ['Verde', 'Veneno'], ['Vermelho', 'Ígneo']],
        heranca: 'A partir do 5º nível, como uma ação, você pode canalizar sua energia dracônica para se proteger. Por 1 minuto, você se torna imune ao tipo de dano associado à sua Ancestralidade Dracônica. Uma vez que use esse traço, só pode usá-lo de novo após um descanso longo.',
        recurso: { nome: 'Herança Ancestral: Imunidade', nivel: 5, usos: 1, recarga: 'longo' } },
      'Metálico': { cores: [['Prata', 'Frio'], ['Ouro', 'Ígneo'], ['Latão', 'Ígneo'], ['Cobre', 'Ácido'], ['Bronze', 'Elétrico']],
        heranca: 'No 5º nível, você ganha uma segunda arma de sopro. Sempre que usar a Arma de Sopro, em vez de causar dano, pode escolher: Sopro Debilitante (cada criatura no cone faz salvaguarda de Constituição ou fica incapacitada até o início do seu próximo turno) ou Sopro de Repulsão (cada criatura no cone faz salvaguarda de Força ou é empurrada 6 m para longe de você e fica caída).' },
      'Gema': { cores: [['Ametista', 'Energia'], ['Cristal', 'Radiante'], ['Esmeralda', 'Psíquico'], ['Safira', 'Trovejante'], ['Topázio', 'Necrótico']],
        heranca: 'A partir do 5º nível, você pode usar uma ação bônus para manifestar asas espectrais por 1 minuto. Enquanto ativas, você tem deslocamento de voo igual ao de caminhada e pode pairar. Uma vez que use esse traço, só pode usá-lo de novo após um descanso longo.',
        recurso: { nome: 'Herança Ancestral: Asas', nivel: 5, usos: 1, recarga: 'longo' } }
    },
    escolhas: [{ id: 'ancestral', label: 'Ancestral Dracônico', qtd: 1, opcoes: [
      'Azul — Elétrico (Cromático)', 'Branco — Frio (Cromático)', 'Preto — Ácido (Cromático)', 'Verde — Veneno (Cromático)', 'Vermelho — Ígneo (Cromático)',
      'Prata — Frio (Metálico)', 'Ouro — Ígneo (Metálico)', 'Latão — Ígneo (Metálico)', 'Cobre — Ácido (Metálico)', 'Bronze — Elétrico (Metálico)',
      'Ametista — Energia (Gema)', 'Cristal — Radiante (Gema)', 'Esmeralda — Psíquico (Gema)', 'Safira — Trovejante (Gema)', 'Topázio — Necrótico (Gema)'] }],
    tracos: [
      { nome: 'Idade', texto: 'Maturidade aos 35, vivem cerca de 300 anos. De 1,80 a 2 m.' },
      { nome: 'Arma de Sopro', texto: 'Substitui um ataque da ação de Ataque: cone de 4,5 m, salvaguarda de Des (CD 8 + Con + prof), 1d10 do tipo do ancestral (metade no sucesso). 2d10 no 5º, 3d10 no 11º, 4d10 no 17º. Usos = bônus de proficiência por descanso longo.',
        recurso: { usos: 'pb', recarga: 'longo', dado: { 1: '1d10', 5: '2d10', 11: '3d10', 17: '4d10' } } },
      { nome: 'Resistência a Dano', texto: 'Resistência ao tipo de dano do ancestral.' },
      { nome: 'Herança Ancestral', texto: 'Cromático: 5º nível, ação, imunidade ao tipo por 1 min (1x/descanso longo). Metálico: 5º nível, sopro alternativo Debilitante (Con ou incapacitado) ou de Repulsão (For ou empurrado 6 m e caído). Gema: 5º nível, ação bônus, asas espectrais com voo por 1 min (1x/descanso longo).' }
    ]
  },
  {
    id: 'meio-elfo', nome: 'Meio-Elfo', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 Car e +1 em dois outros', fixo: { car: 2 }, escolha: [{ valor: 1, qtd: 2, de: 'qualquer', exceto: ['car'] }] }],
    idiomas: 2,
    escolhas: [
      { id: 'pericias', label: 'Versatilidade em Habilidades (2 perícias)', qtd: 2, tipo: 'pericia', opcoes: 'pericias' },
      { id: 'pais', label: 'Pais Élficos: sub-raça e característica (exceto atributo)', qtd: 1, opcoes: [
        'Floresta — Treinamento em Armas Élficas', 'Floresta — Movimento Ágil (10,5 m)', 'Floresta — Máscara da Natureza',
        'Lua — Visão no Escuro (9 m)', 'Lua — Bênção Lunar',
        'Sol — Treinamento Élfico em Armas', 'Sol — Magia Natural', 'Sol — Linguagens Extras (+1 idioma)',
        'Profundezas — Visão no Escuro Superior (18 m)', 'Profundezas — Magia das Profundezas', 'Profundezas — Treinamento em Armas das Profundezas'] }
    ],
    tracos: [
      { nome: 'Idade', texto: 'Adulto aos 20, ultrapassa frequentemente os 180 anos.' },
      { nome: 'Ascendência Feérica', texto: 'Vantagem contra ser enfeitiçado; magia não o faz dormir.' },
      { nome: 'Versatilidade em Habilidades', texto: 'Proficiência em duas perícias.' },
      { nome: 'Pais Élficos', texto: 'Uma característica (não de atributo) de uma sub-raça de elfo.' }
    ]
  },
  {
    id: 'meio-orc', nome: 'Meio-Orc', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 For, +1 Con', fixo: { for: 2, con: 1 } }],
    idiomas: 2, periciasFixas: ['Intimidação'],
    tracos: [
      { nome: 'Idade', texto: 'Adulto aos 14, raramente passa dos 75.' },
      { nome: 'Ameaçador', texto: 'Proficiência em Intimidação.' },
      { nome: 'Persistência Inabalável', texto: 'Ao cair a 0 PV sem morrer, fica com 1 PV. 1x por descanso longo.',
        recurso: { usos: 1, recarga: 'longo' } },
      { nome: 'Ataques Selvagens', texto: 'Em crítico corpo-a-corpo com arma, rola um dado de dano extra.' }
    ]
  },
  {
    id: 'lacertilio', nome: 'Lacertílio', tamanho: 'Médio', deslocamento: 9, natacaoIgual: true, visaoEscuro: 0,
    asi: [{ label: '+2 Sab, +1 Con', fixo: { sab: 2, con: 1 } }],
    idiomas: 2, caNatural: 13,
    escolhas: [
      { id: 'pericias', label: 'Conhecimento de Caçador (2 perícias)', qtd: 2, tipo: 'pericia', opcoes: ['Adestrar Animais', 'Natureza', 'Percepção', 'Furtividade', 'Sobrevivência'] },
      { id: 'subespecie', label: 'Subespécie', qtd: 1, opcoes: ['Serpente', 'Crocodilo', 'Camaleão', 'Lagarto'] }
    ],
    detalhesEscolhas: {
      'Serpente': 'Mandíbulas Famintas causa 3d4 de dano de veneno extra.',
      'Crocodilo': 'Mandíbulas Famintas causa 1d10 + For e você ganha PV temporários iguais à metade do dano.',
      'Camaleão': '+2 em Destreza (Furtividade).',
      'Lagarto': 'Odor fétido por 1 minuto: quem iniciar o turno a 1,5 m faz salvaguarda de Con (CD 10 + prof) ou fica envenenado.'
    },
    tracos: [
      { nome: 'Idade', texto: 'Maturidade aos 14, raramente passam dos 60.' },
      { nome: 'Natação', texto: 'Deslocamento de natação igual ao de caminhada.' },
      { nome: 'Mordida', texto: 'Arma natural: 1d6 + For perfurante.' },
      { nome: 'Prender a Respiração', texto: 'Até 15 minutos.' },
      { nome: 'Armadura Natural', texto: 'Sem armadura, CA 13 + Des. Escudo se aplica.' },
      { nome: 'Mandíbulas Famintas', texto: 'Ação bônus: mordida especial; se acertar, PV temporários = mod. Con (mín. 1). Usos = bônus de proficiência por descanso curto ou longo.',
        recurso: { usos: 'pb', recarga: 'curto' } },
      { nome: 'Camuflagem', texto: 'Pode se esconder levemente obscurecido.' }
    ]
  },
  {
    id: 'sangue-de-fogo', nome: 'Sangue de Fogo', tamanho: 'Médio', deslocamento: 9, visaoEscuro: 0,
    asi: [{ label: '+2 Car', fixo: { car: 2 } }],
    idiomas: 1,
    tracos: [{ nome: 'Idade', texto: 'Maturidade como humanos, vivem alguns anos a menos.' }],
    subracas: [
      { id: 'cria-do-caos', nome: 'Cria do Caos', asiEscolha: [{ valor: 1, qtd: 1, de: 'qualquer' }],
        tracos: [
          { nome: 'Resistência Caótica', texto: 'Ao fim de cada descanso longo, role 1d4: 1 Ígneo, 2 Frio, 3 Energia, 4 Psíquico. Ganha resistência a esse tipo até o próximo descanso longo.' },
          { nome: 'Legado do Caos', texto: 'A cada descanso longo, rola truque (1º nível), magia de 1º (3º nível, conjurada como 2º círculo) e de 2º (5º nível) na tabela do Legado do Caos. Habilidade: Carisma.',
            recurso: [{ nome: 'Legado do Caos: magia de 1º círculo', nivel: 3, usos: 1, recarga: 'longo' }, { nome: 'Legado do Caos: magia de 2º círculo', nivel: 5, usos: 1, recarga: 'longo' }] }
        ] },
      { id: 'sangue-de-uro', nome: 'Sangue de Uro', asi: { int: 1 },
        tracos: [
          { nome: 'Resistência Erma', texto: 'Resistência a dano ígneo.' },
          { nome: 'Legado Infernal', texto: 'Truque Taumaturgia. 3º nível: Repreensão Infernal (2º círculo) 1x; 5º nível: Esfera Flamejante 1x. Recupera em descanso longo. Habilidade: Inteligência.',
            recurso: [{ nome: 'Legado Infernal: Repreensão Infernal', nivel: 3, usos: 1, recarga: 'longo' }, { nome: 'Legado Infernal: Esfera Flamejante', nivel: 5, usos: 1, recarga: 'longo' }] }
        ] },
      { id: 'andarilho-abismo', nome: 'Andarilho do Abismo', asi: { con: 1 }, pvMetadeNivel: true,
        tracos: [
          { nome: 'Resistência Abissal', texto: 'PV máximos aumentam em metade do nível (arred. para cima); toda manhã recebe essa quantidade em PV temporários.' },
          { nome: 'Legado do Abismo', texto: 'Truque Toque Arrepiante. 3º nível: Destruição Cauterizante (2º círculo) 1x; 5º nível: Marca da Punição 1x. Recupera em descanso longo. Habilidade: Inteligência ou Carisma (a maior).',
            recurso: [{ nome: 'Legado do Abismo: Destruição Cauterizante', nivel: 3, usos: 1, recarga: 'longo' }, { nome: 'Legado do Abismo: Marca da Punição', nivel: 5, usos: 1, recarga: 'longo' }] }
        ] }
    ]
  },
  {
    id: 'vampiro', nome: 'Vampiro Sangue Impuro', tamanho: 'Médio', deslocamento: 10.5, visaoEscuro: 9,
    asi: [
      { label: '(a) +2 Car, +1 Con', fixo: { car: 2, con: 1 } },
      { label: '(b) +1 em dois atributos à escolha', escolha: [{ valor: 1, qtd: 2, de: 'qualquer' }] }
    ],
    idiomas: 3,
    escolhas: [{ id: 'tamanho', label: 'Tamanho (altura de quando foi criado)', qtd: 1, opcoes: ['Médio', 'Pequeno'] }],
    tracos: [
      { nome: 'Idade', texto: 'Não envelhece.' },
      { nome: 'Natureza Morta-Viva', texto: 'Humanóide e Morto-Vivo. Não precisa respirar nem beber água; alimenta-se de sangue.' },
      { nome: 'Visão no Escuro', texto: '9 m.' },
      { nome: 'Mordida Vampírica', texto: 'Arma natural proficiente usando Con: 1d4 perfurante + 1d6 + Con necrótico. Vantagem abaixo de metade dos PV. Ao morder criatura viva: cura o dano necrótico; 4+ necrótico dá vantagem no próximo corpo-a-corpo; 5+ permite Disparada/Desengajar como ação bônus.' },
      { nome: 'Escalada de Aranha', texto: '3º nível: escalada igual à caminhada. 5º nível: anda por paredes e tetos com mãos livres.' },
      { nome: 'Resistência Morta-Viva', texto: 'Resistência a frio, necrótico e veneno.' },
      { nome: 'Amaldiçoado pela Luz', texto: 'Vulnerável a ígneo e radiante. Sob luz solar direta: desvantagem em Percepção, salvaguardas e testes de Des e For e ataques.' }
    ]
  }
];

// Meio-Dragão: texto do ancestral escolhido (elemento da Arma de Sopro, resistência e Herança Ancestral do tipo),
// usado na ficha. Gerado a partir de "dragoes" para não repetir o texto 15 vezes.
(() => {
  const md = window.RACAS.find(r => r.id === 'meio-dragao'); md.detalhesEscolhas = {};
  Object.entries(md.dragoes).forEach(([tipo, d]) => d.cores.forEach(([cor, dano]) => {
    md.detalhesEscolhas[`${cor} — ${dano} (${tipo})`] = `Arma de Sopro causa dano ${dano.toLowerCase()}; resistência a dano ${dano.toLowerCase()}. Herança Ancestral (${tipo}): ${d.heranca}`;
  }));
  // Recurso da Herança Ancestral (Cromático e Gema; a do Metálico usa os usos da Arma de Sopro).
  md.recursosEscolhas = {};
  Object.entries(md.dragoes).forEach(([tipo, d]) => d.recurso && d.cores.forEach(([cor, dano]) => {
    md.recursosEscolhas[`${cor} — ${dano} (${tipo})`] = { ...d.recurso, texto: d.heranca };
  }));
})();

// Meio-Elfo: a característica de sub-raça de elfo escolhida em Pais Élficos dá os mesmos usos que no elfo.
(() => {
  const elfo = window.RACAS.find(r => r.id === 'elfo'), me = window.RACAS.find(r => r.id === 'meio-elfo');
  const doElfo = (sub, nome) => { const t = elfo.subracas.find(s => s.id === sub).tracos.find(x => x.nome === nome); return [].concat(t.recurso).map(q => ({ ...q, texto: t.texto })); };
  me.recursosEscolhas = { 'Lua — Bênção Lunar': doElfo('lua', 'Bênção Lunar'), 'Profundezas — Magia das Profundezas': doElfo('profundezas', 'Magia das Profundezas') };
})();
