/**
 * classes.js — Classes jogáveis (window.CLASSES) com as alterações de Aedrim.
 *
 * Os números base (dado de vida, salvaguardas, proficiências, perícias, riqueza inicial) seguem
 * o Livro do Jogador 2014 e foram conferidos com o SRD. O texto das características por nível vem
 * de js/data/srd.js (API) ou de aedrim-classes.js (classes retrabalhadas), então aqui fica só o
 * que o assistente precisa para montar a ficha.
 *
 * Alterações de Aedrim:
 *   - Monge e Guardião (antigo Patrulheiro) foram retrabalhados → campo aedrim aponta para o texto novo.
 *   - Bruxo usa Inteligência (Conjuração de Pacto) e salva em Sab/Int.
 *   - Subclasses retrabalhadas (Campeão, Cavaleiro Arcano, Ladrão Arcano, etc.) substituem as originais.
 *
 * COMO EDITAR: mude os campos da classe aqui; o app não tem números de classe "escondidos".
 *
 * Campos:
 *   id, nome, srd (índice da classe na API, ex. 'wizard'), dv (dado de vida)
 *   salvaguardas ['for','con'], armaduras, armas, ferramentas (texto que vai para a ficha)
 *   pericias { qtd, de:[...] }    quantas perícias escolher e de qual lista
 *   riqueza { dados, mult }       riqueza inicial = dados × d4 × mult (regra de Aedrim: sem equipamento de classe)
 *   conjuracao                    atributo de conjuração ('int','sab','car') ou null
 *   nivel1 [{nome,texto}]         resumo do 1º nível (usado quando não há texto da API)
 *   nivelSub, rotuloSub           nível em que se escolhe a subclasse e como ela se chama
 *   livro, comp                   (opcional) classe de livro extra: só aparece com esse livro; comp = nome no compêndio
 *   subclasses [{ id, nome, srd?, en?, aedrim?, conjuracao? }]
 *       srd    índice da subclasse na API (só as do SRD têm)
 *       en     nome em inglês, usado para achar as características no compêndio pessoal (XML)
 *       aedrim chave em window.AEDRIM_EXTRAIDO quando a subclasse foi retrabalhada
 *       conjuracao  atributo de conjuração de subclasses "terço de conjurador"
 */
window.CLASSES = [
  { id: 'barbaro', srd: 'barbarian', nome: 'Bárbaro', dv: 12, salvaguardas: ['for', 'con'],
    armaduras: 'Leves, médias, escudos', armas: 'Simples, marciais', ferramentas: '',
    pericias: { qtd: 2, de: ['Adestrar Animais', 'Atletismo', 'Intimidação', 'Natureza', 'Percepção', 'Sobrevivência'] },
    riqueza: { dados: 2, mult: 10 }, conjuracao: null, defesaSemArmadura: 'con',
    nivel1: [
      { nome: 'Fúria', texto: 'Ação bônus: vantagem em testes e salvaguardas de Força, +2 de dano corpo-a-corpo com Força, resistência a dano contundente, cortante e perfurante. 2 usos por descanso longo.' },
      { nome: 'Defesa sem Armadura', texto: 'Sem armadura, CA = 10 + Des + Con (escudo permitido).' }
    ],
    nivelSub: 3, rotuloSub: 'Caminho Primitivo',
    subclasses: [{ id: 'furioso', nome: 'Caminho do Furioso', srd: 'berserker', en: 'Path of the Berserker' }, { id: 'totemico', nome: 'Caminho do Guerreiro Totêmico', en: 'Path of the Totem Warrior' }] },

  { id: 'bardo', srd: 'bard', nome: 'Bardo', dv: 8, salvaguardas: ['des', 'car'],
    armaduras: 'Leves', armas: 'Simples, bestas de mão, espadas longas, rapieiras, espadas curtas', ferramentas: 'Três instrumentos musicais à escolha',
    pericias: { qtd: 3, de: 'qualquer' },
    riqueza: { dados: 5, mult: 10 }, conjuracao: 'car',
    nivel1: [
      { nome: 'Conjuração', texto: '2 truques e 4 magias conhecidas de bardo; 2 espaços de 1º círculo. Habilidade: Carisma.' },
      { nome: 'Inspiração de Bardo (d6)', texto: 'Ação bônus: uma criatura a 18 m ganha um d6 para somar a um teste. Usos = mod. de Carisma (mín. 1) por descanso longo.' }
    ],
    nivelSub: 3, rotuloSub: 'Colégio de Bardo',
    subclasses: [{ id: 'conhecimento', nome: 'Colégio do Conhecimento', srd: 'lore', en: 'College of Lore' }, { id: 'bravura', nome: 'Colégio da Bravura', en: 'College of Valor' }] },

  { id: 'bruxo', srd: 'warlock', nome: 'Bruxo', dv: 8, salvaguardas: ['sab', 'int'], aedrimNota: 'Conjuração de Pacto (Aedrim): usa Inteligência no lugar de Carisma e tem salvaguarda de Inteligência no lugar de Carisma.',
    armaduras: 'Leves', armas: 'Simples', ferramentas: '',
    pericias: { qtd: 2, de: ['Arcanismo', 'Enganação', 'História', 'Intimidação', 'Investigação', 'Natureza', 'Religião'] },
    riqueza: { dados: 4, mult: 10 }, conjuracao: 'int',
    nivel1: [
      { nome: 'Patrono Transcendental', texto: 'Escolha seu patrono (subclasse) no 1º nível.' },
      { nome: 'Magia de Pacto', texto: '2 truques e 2 magias conhecidas de bruxo; 1 espaço de 1º círculo que recupera em descanso curto. Habilidade: Inteligência (regra de Aedrim).' }
    ],
    nivelSub: 1, rotuloSub: 'Patrono Transcendental',
    subclasses: [{ id: 'arquifada', nome: 'A Arquifada', en: 'The Archfey' }, { id: 'corruptor', nome: 'O Corruptor', srd: 'fiend', en: 'The Fiend' }, { id: 'grande-antigo', nome: 'O Grande Antigo', en: 'The Great Old One' }] },

  { id: 'clerigo', srd: 'cleric', nome: 'Clérigo', dv: 8, salvaguardas: ['sab', 'car'],
    armaduras: 'Leves, médias, escudos', armas: 'Simples', ferramentas: '',
    pericias: { qtd: 2, de: ['História', 'Intuição', 'Medicina', 'Persuasão', 'Religião'] },
    riqueza: { dados: 5, mult: 10 }, conjuracao: 'sab',
    nivel1: [
      { nome: 'Conjuração', texto: '3 truques; prepara mod. Sab + nível de magias de clérigo; 2 espaços de 1º círculo. Habilidade: Sabedoria.' },
      { nome: 'Domínio Divino', texto: 'Escolha seu domínio (subclasse) no 1º nível.' }
    ],
    nivelSub: 1, rotuloSub: 'Domínio Divino',
    subclasses: ['Conhecimento', 'Enganação', 'Guerra', 'Luz', 'Natureza', 'Tempestade', 'Vida'].map(n => ({ id: n.toLowerCase(), nome: (n === 'Conhecimento' ? 'Domínio do ' : 'Domínio da ') + n, srd: n === 'Vida' ? 'life' : undefined, en: { Conhecimento: 'Knowledge', Enganação: 'Trickery', Guerra: 'War', Luz: 'Light', Natureza: 'Nature', Tempestade: 'Tempest', Vida: 'Life' }[n] })) },

  { id: 'druida', srd: 'druid', nome: 'Druida', dv: 8, salvaguardas: ['int', 'sab'],
    armaduras: 'Leves, médias, escudos (não metálicos)', armas: 'Clavas, adagas, dardos, azagaias, maças, bordões, cimitarras, foices, fundas, lanças', ferramentas: 'Kit de herbalismo',
    pericias: { qtd: 2, de: ['Arcanismo', 'Adestrar Animais', 'Intuição', 'Medicina', 'Natureza', 'Percepção', 'Religião', 'Sobrevivência'] },
    riqueza: { dados: 2, mult: 10 }, conjuracao: 'sab', idiomasFixos: ['Druídico'],
    nivel1: [
      { nome: 'Druídico', texto: 'Você conhece o idioma secreto dos druidas.' },
      { nome: 'Conjuração', texto: '2 truques; prepara mod. Sab + nível de magias de druida; 2 espaços de 1º círculo. Habilidade: Sabedoria.' }
    ],
    nivelSub: 2, rotuloSub: 'Círculo Druídico',
    subclasses: [{ id: 'terra', nome: 'Círculo da Terra', srd: 'land', en: 'Circle of the Land' }, { id: 'lua', nome: 'Círculo da Lua', en: 'Circle of the Moon' }] },

  { id: 'feiticeiro', srd: 'sorcerer', nome: 'Feiticeiro', dv: 6, salvaguardas: ['con', 'car'],
    armaduras: 'Nenhuma', armas: 'Adagas, dardos, fundas, bordões, bestas leves', ferramentas: '',
    pericias: { qtd: 2, de: ['Arcanismo', 'Enganação', 'Intuição', 'Intimidação', 'Persuasão', 'Religião'] },
    riqueza: { dados: 3, mult: 10 }, conjuracao: 'car',
    nivel1: [
      { nome: 'Conjuração', texto: '4 truques e 2 magias conhecidas de feiticeiro; 2 espaços de 1º círculo. Habilidade: Carisma.' },
      { nome: 'Origem de Feitiçaria', texto: 'Escolha sua origem (subclasse) no 1º nível.' }
    ],
    nivelSub: 1, rotuloSub: 'Origem de Feitiçaria',
    subclasses: [{ id: 'draconica', nome: 'Linhagem Dracônica', srd: 'draconic', en: 'Draconic Bloodline' }, { id: 'selvagem', nome: 'Magia Selvagem', en: 'Wild Magic' }] },

  { id: 'guardiao', srd: 'ranger', nome: 'Guardião (Patrulheiro)', dv: 10, salvaguardas: ['for', 'des'], aedrim: 'guardiao',
    aedrimNota: 'Classe retrabalhada em Aedrim (substitui o Patrulheiro).',
    armaduras: 'Leves, médias, escudos', armas: 'Simples, marciais', ferramentas: '',
    pericias: { qtd: 3, de: ['Adestrar Animais', 'Atletismo', 'Furtividade', 'Intuição', 'Investigação', 'Natureza', 'Percepção', 'Sobrevivência'] },
    riqueza: { dados: 5, mult: 10 }, conjuracao: 'sab',
    escolhas: [{ id: 'estilo', label: 'Estilo de Luta', opcoes: ['Arquearia', 'Combate com Duas Armas', 'Defesa', 'Duelismo'] }],
    nivelSub: 3, rotuloSub: 'Arquétipo de Patrulheiro',
    subclasses: [{ id: 'cacador', nome: 'Caçador', srd: 'hunter', en: 'Hunter' }, { id: 'mestre-bestas', nome: 'Mestre das Bestas (Aedrim)', aedrim: 'guardiao_mestre_das_bestas' }] },

  { id: 'guerreiro', srd: 'fighter', nome: 'Guerreiro', dv: 10, salvaguardas: ['for', 'con'],
    armaduras: 'Todas, escudos', armas: 'Simples, marciais', ferramentas: '',
    pericias: { qtd: 2, de: ['Acrobacia', 'Adestrar Animais', 'Atletismo', 'História', 'Intuição', 'Intimidação', 'Percepção', 'Sobrevivência'] },
    riqueza: { dados: 5, mult: 10 }, conjuracao: null,
    escolhas: [{ id: 'estilo', label: 'Estilo de Luta', opcoes: ['Arquearia', 'Combate com Armas Grandes', 'Combate com Duas Armas', 'Defesa', 'Duelismo', 'Proteção'] }],
    nivel1: [
      { nome: 'Estilo de Luta', texto: 'Escolha um estilo de luta.' },
      { nome: 'Retomar o Fôlego', texto: 'Ação bônus: recupera 1d10 + nível de guerreiro em PV. 1x por descanso curto ou longo.' }
    ],
    nivelSub: 3, rotuloSub: 'Arquétipo Marcial',
    subclasses: [
      { id: 'campeao', nome: 'Campeão (Aedrim)', aedrim: 'guerreiro_campeao' },
      { id: 'mestre-batalha', nome: 'Mestre de Batalha', en: 'Battle Master' },
      { id: 'cavaleiro-arcano', nome: 'Cavaleiro Arcano (Aedrim)', aedrim: 'guerreiro_cavaleiro_arcano', conjuracao: 'int' },
      { id: 'arqueiro-arcano', nome: 'Arqueiro Arcano (Aedrim)', aedrim: 'guerreiro_arqueiro_arcano' }] },

  { id: 'ladino', srd: 'rogue', nome: 'Ladino', dv: 8, salvaguardas: ['des', 'int'],
    armaduras: 'Leves', armas: 'Simples, bestas de mão, espadas longas, rapieiras, espadas curtas', ferramentas: 'Ferramentas de ladrão',
    pericias: { qtd: 4, de: ['Acrobacia', 'Atletismo', 'Atuação', 'Enganação', 'Furtividade', 'Intimidação', 'Intuição', 'Investigação', 'Percepção', 'Persuasão', 'Prestidigitação'] },
    riqueza: { dados: 4, mult: 10 }, conjuracao: null, idiomasFixos: ['Jargão dos Ladrões'],
    especializacao: 2,
    nivel1: [
      { nome: 'Especialização', texto: 'Dobre o bônus de proficiência em duas perícias proficientes (ou uma perícia e ferramentas de ladrão).' },
      { nome: 'Ataque Furtivo (1d6)', texto: '1x por turno, +1d6 de dano com arma de acuidade ou à distância se tiver vantagem ou um aliado a 1,5 m do alvo.' },
      { nome: 'Gíria de Ladrão', texto: 'Você conhece o Jargão dos Ladrões.' }
    ],
    nivelSub: 3, rotuloSub: 'Arquétipo Ladino',
    subclasses: [{ id: 'ladrao', nome: 'Ladrão', srd: 'thief', en: 'Thief' }, { id: 'assassino', nome: 'Assassino', en: 'Assassin' },
      { id: 'ladrao-arcano', nome: 'Ladrão Arcano (Aedrim)', aedrim: 'ladino_ladrao_arcano', conjuracao: 'int' }] },

  { id: 'mago', srd: 'wizard', nome: 'Mago', dv: 6, salvaguardas: ['int', 'sab'],
    armaduras: 'Nenhuma', armas: 'Adagas, dardos, fundas, bordões, bestas leves', ferramentas: '',
    pericias: { qtd: 2, de: ['Arcanismo', 'História', 'Intuição', 'Investigação', 'Medicina', 'Religião'] },
    riqueza: { dados: 4, mult: 10 }, conjuracao: 'int',
    nivel1: [
      { nome: 'Conjuração', texto: '3 truques; grimório com 6 magias de 1º círculo; prepara mod. Int + nível; 2 espaços de 1º círculo. Habilidade: Inteligência.' },
      { nome: 'Recuperação Arcana', texto: '1x por dia, no descanso curto, recupera espaços somando até metade do nível de mago (arred. para cima).' }
    ],
    nivelSub: 2, rotuloSub: 'Tradição Arcana',
    subclasses: ['Abjuração', 'Adivinhação', 'Encantamento', 'Evocação', 'Ilusão', 'Necromancia', 'Transmutação'].map(n => ({ id: n.toLowerCase(), nome: 'Escola de ' + n, srd: n === 'Evocação' ? 'evocation' : undefined, en: { Abjuração: 'Abjuration', Adivinhação: 'Divination', Encantamento: 'Enchantment', Evocação: 'Evocation', Ilusão: 'Illusion', Necromancia: 'Necromancy', Transmutação: 'Transmutation' }[n] }))
      .concat([{ id: 'conjuracao', nome: 'Escola de Conjuração (Aedrim)', aedrim: 'mago_escola_de_conjuracao' }]) },

  { id: 'monge', srd: 'monk', nome: 'Monge', dv: 8, salvaguardas: ['for', 'des'], aedrim: 'monge',
    aedrimNota: 'Classe retrabalhada em Aedrim.',
    armaduras: 'Nenhuma', armas: 'Simples, espadas curtas', ferramentas: 'Uma ferramenta de artesão ou instrumento musical',
    pericias: { qtd: 2, de: ['Acrobacia', 'Atletismo', 'Furtividade', 'História', 'Intuição', 'Religião'] },
    riqueza: { dados: 5, mult: 1 }, conjuracao: null, defesaSemArmadura: 'sab',
    nivelSub: 3, rotuloSub: 'Tradição Monástica',
    subclasses: [{ id: 'mao-aberta', nome: 'Caminho da Mão Aberta', srd: 'open-hand', en: 'Way of the Open Hand' }, { id: 'sombra', nome: 'Caminho da Sombra', en: 'Way of Shadow' },
      { id: 'quatro-elementos', nome: 'Tradição dos Quatro Elementos (Aedrim)', aedrim: 'monge_quatro_elementos' }] },

  { id: 'paladino', srd: 'paladin', nome: 'Paladino', dv: 10, salvaguardas: ['sab', 'car'],
    armaduras: 'Todas, escudos', armas: 'Simples, marciais', ferramentas: '',
    pericias: { qtd: 2, de: ['Atletismo', 'Intuição', 'Intimidação', 'Medicina', 'Persuasão', 'Religião'] },
    riqueza: { dados: 5, mult: 10 }, conjuracao: 'car',
    nivel1: [
      { nome: 'Sentido Divino', texto: 'Ação: detecta celestiais, corruptores e mortos-vivos a 18 m. Usos = 1 + mod. Car por descanso longo.' },
      { nome: 'Cura pelas Mãos', texto: 'Reserva de cura = 5 × nível de paladino por descanso longo.' }
    ],
    nivelSub: 3, rotuloSub: 'Juramento Sagrado',
    subclasses: [{ id: 'devocao', nome: 'Juramento de Devoção', srd: 'devotion', en: 'Oath of Devotion' }, { id: 'ancioes', nome: 'Juramento dos Anciões', en: 'Oath of the Ancients' }, { id: 'vinganca', nome: 'Juramento de Vingança', en: 'Oath of Vengeance' }] },
  // Artífice (Caldeirão de Tasha). Não está no SRD: as características e a tabela de truques/espaços vêm do
  // compêndio embutido (js/data/compendio.js → classes.Artificer.base/tabela). Campo livro: a classe só
  // aparece quando o livro extra escolhido é o Caldeirão de Tasha.
  { id: 'artifice', srd: 'artificer', comp: 'Artificer', livro: 'Caldeirão de Tasha para Tudo', nome: 'Artífice', dv: 8, salvaguardas: ['con', 'int'],
    armaduras: 'Leves, médias, escudos', armas: 'Simples', ferramentas: 'Ferramentas de ladrão, ferramentas de funileiro e um tipo de ferramenta de artesão à escolha',
    pericias: { qtd: 2, de: ['Arcanismo', 'História', 'Investigação', 'Medicina', 'Natureza', 'Percepção', 'Prestidigitação'] },
    riqueza: { dados: 5, mult: 10 }, conjuracao: 'int', meioConjurador: true,
    nivel1: [
      { nome: 'Engenhoca Mágica', texto: 'Ação: com ferramentas de ladrão ou de artesão, dá uma pequena propriedade mágica a um objeto Minúsculo (luz, mensagem gravada, som, odor ou imagem).' },
      { nome: 'Conjuração', texto: 'Conjura magias de artífice usando Inteligência; prepara mod. Int + metade do nível de artífice. Precisa de ferramentas como foco.' }
    ],
    nivelSub: 3, rotuloSub: 'Especialista Artífice',
    subclasses: [{ id: 'alquimista', nome: 'Alquimista', en: 'Alchemist' }, { id: 'armeiro', nome: 'Armeiro', en: 'Armorer' }, { id: 'artilheiro', nome: 'Artilheiro', en: 'Artillerist' }, { id: 'ferreiro-batalha', nome: 'Ferreiro de Batalha', en: 'Battle Smith' }]
      .map(s => Object.assign(s, { livro: 'Caldeirão de Tasha para Tudo' })) }
];

// Sempre se pode registrar uma subclasse do livro extra oficial (5e 2014) escolhido pelo jogador.
window.SUBCLASSE_OUTRA = { id: 'outra', nome: 'Outra (livro extra oficial)' };
