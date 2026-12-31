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
    rotulo: 'lista do Mago; as magias de 1º círculo ou mais são de encantamento ou ilusão, menos algumas de qualquer escola; já conhece Mãos Mágicas' }
];
