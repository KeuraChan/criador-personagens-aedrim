/**
 * acesso-magias.js — "tags" que dizem que magias cada classe e subclasse pode escolher (ideia de Keura, 31/12/2026).
 *
 * Antes cada caso tinha um código próprio em app.js: a lista do Mago escrita à mão em quatro lugares para o
 * Cavaleiro Arcano e o Ladrão Arcano, a lista do Clérigo da Alma Divina em outra tabela... Agora cada regra só
 * diz o que libera, e a função regrasMagia() de app.js lê esta tabela para a criação, a ficha e o LVL UP.
 * Para uma subclasse nova que libera outra lista, escolas ou magias certas, basta acrescentar uma linha aqui.
 *
 * A lista da própria classe (Bardo → bard, Mago → wizard...) não precisa estar aqui: vem de classes.js.
 * As magias de domínio, juramento, círculo e patrono continuam vindo do compêndio (campo subs de cada magia).
 *
 * Campos de cada regra:
 *   classe, sub         de quem é a regra: id da classe e, se for de subclasse, id da subclasse
 *                       (as subclasses dos livros extras têm id 'livro:<nome>', ex.: 'livro:Alma Divina')
 *   nivel               a partir de que nível da classe a regra vale (padrão: 1)
 *   listas              listas de classe inteiras que a regra libera (chaves do Livro do Jogador: 'cleric', 'wizard'...)
 *   escolas             as magias de 1º círculo ou mais têm que ser destas escolas (os truques podem ser de qualquer uma)
 *   restritasNoInicio   no nível em que a regra começa, só esta quantidade de magias precisa ser das escolas;
 *                       as outras magias conhecidas desse nível podem ser de qualquer escola
 *   livres              níveis em que a magia nova pode ser de qualquer escola
 *   fixas               magias que o personagem já conhece; contam no número de truques ou de magias da classe
 *   segredos            níveis em que aprende 2 magias de qualquer classe (Segredos Mágicos do Bardo):
 *                       truques ou magias de um círculo que já conjura
 *   foraDoLimite        as magias dos segredos não contam no número de magias conhecidas
 *   rotulo              texto curto do que a regra muda, mostrado na criação e na ficha
 */
window.ACESSO_MAGIAS = [
  // Alma Divina (Guia de Xanathar), Magia Divina do 1º nível: aprende da lista do Clérigo ou do Feiticeiro.
  // A magia da Afinidade Divina é uma escolha, em escolhas.js.
  { classe: 'feiticeiro', sub: 'livro:Alma Divina', listas: ['cleric'],
    rotulo: 'também a lista do Clérigo, e essas magias viram magias de feiticeiro' },

  // Cavaleiro Arcano (Aedrim): lista do Mago; abjuração ou evocação, menos as livres do 3º nível e as do 8º, 14º e 20º.
  { classe: 'guerreiro', sub: 'cavaleiro-arcano', nivel: 3, listas: ['wizard'], escolas: ['Abjuração', 'Evocação'],
    restritasNoInicio: 2, livres: [8, 14, 20],
    rotulo: 'lista do Mago; as magias de 1º círculo ou mais são de abjuração ou evocação, menos algumas de qualquer escola' },

  // Ladrão Arcano (Aedrim): lista do Mago; encantamento ou ilusão, com as mesmas exceções; já conhece Mãos Mágicas.
  { classe: 'ladino', sub: 'ladrao-arcano', nivel: 3, listas: ['wizard'], escolas: ['Encantamento', 'Ilusão'],
    restritasNoInicio: 2, livres: [8, 14, 20], fixas: ['Mãos Mágicas'],
    rotulo: 'lista do Mago; as magias de 1º círculo ou mais são de encantamento ou ilusão, menos algumas de qualquer escola; já conhece Mãos Mágicas' },

  // Bardo, Segredos Mágicos (Livro do Jogador): no 10º, 14º e 18º nível aprende 2 magias de qualquer classe,
  // truques ou de um círculo que já conjura. Viram magias de bardo e contam no número de magias conhecidas.
  { classe: 'bardo', nivel: 10, segredos: [10, 14, 18],
    rotulo: 'Segredos Mágicos: 2 magias de qualquer classe no 10º, 14º e 18º nível, que contam nas magias conhecidas' },

  // Colégio do Conhecimento, Segredos Mágicos Adicionais (Livro do Jogador): no 6º nível, mais 2 magias de qualquer
  // classe, que viram magias de bardo mas NÃO contam no número de magias conhecidas.
  { classe: 'bardo', sub: 'conhecimento', nivel: 6, segredos: [6], foraDoLimite: true,
    rotulo: 'mais 2 magias de qualquer classe no 6º nível, que não contam nas magias conhecidas' }
];

/**
 * Talentos e traços de raça que deixam escolher magias (antes ficavam escritos em app.js, em FONTES_MAGIA).
 * Essas magias não contam no limite da classe: vão para a ficha como "conjuração secundária".
 *
 * Campos de cada talento ou traço:
 *   classes             o jogador escolhe UMA destas listas (nomes das classes em português)
 *   lista               lista fixa (nome da classe em português)
 *   qualquer            magias de qualquer lista
 *   fixas               magia que o talento já dá
 *   slots               as escolhas: nivel (círculo; 0 = truque), qtd e as tags que filtram as magias:
 *     escolas           só magias destas escolas
 *     ritual            só magias que podem ser conjuradas como ritual
 *     ataque            só magias que pedem jogada de ataque
 *     rotulo            texto da caixa de escolha
 */
window.MAGIAS_DE_TALENTOS = {
  'Iniciado em Magia': { classes: ['Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Mago'], slots: [{ nivel: 0, qtd: 2 }, { nivel: 1, qtd: 1 }] },
  'Conjurador de Rituais': { classes: ['Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Mago'],
    slots: [{ nivel: 1, qtd: 2, ritual: true, rotulo: 'magias de 1º círculo com ritual' }] },
  'Atirador Arcano': { classes: ['Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Mago'],
    slots: [{ nivel: 0, qtd: 1, ataque: true, rotulo: 'truque que exige jogada de ataque' }] },
  'Iniciado Artífice': { lista: 'Artífice', slots: [{ nivel: 0, qtd: 1 }, { nivel: 1, qtd: 1 }] },
  'Tocado pelas Fadas': { qualquer: true, fixas: 'Passo Nebuloso',
    slots: [{ nivel: 1, qtd: 1, escolas: ['Adivinhação', 'Encantamento'], rotulo: 'magia de 1º círculo de adivinhação ou encantamento' }] },
  'Tocado pelas Sombras': { qualquer: true, fixas: 'Invisibilidade',
    slots: [{ nivel: 1, qtd: 1, escolas: ['Ilusão', 'Necromancia'], rotulo: 'magia de 1º círculo de ilusão ou necromancia' }] },
  // Traços de raça
  'Magia do Elfo da Floresta': { lista: 'Druida', slots: [{ nivel: 0, qtd: 1 }] },
  'Magia Natural': { lista: 'Mago', slots: [{ nivel: 0, qtd: 1 }, { nivel: 1, qtd: 1 }] }
};
