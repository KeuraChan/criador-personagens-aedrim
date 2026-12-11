/*
 * Versão do site, mostrada na página inicial.
 * Regra de Keura: 1.0.0 = publicação inicial; cada envio para a main soma 1 ao último número (1.0.n).
 * Ao fazer o merge na main: aumente "atual" e acrescente a versão no topo de "historico".
 */
window.VERSAO = {
  atual: '1.0.8',
  historico: [
    { v: '1.0.8', itens: ['Especialização e perícias no LVL UP', 'Outro antecedente', 'Ficha: bloco de magias separado com CD e ataque mágico; espaços de magia em bolinhas', 'Animações ao trocar de etapa', 'Versão do site na página inicial'] },
    { v: '1.0.7', itens: ['Meio-Dragão em quadros (Cromático, Metálico, Gema)', '"Livro do Jogador" no lugar de SRD', 'Outro/Outra em todas as classes', 'Contagem de magias da classe', 'Exemplo do XML da subclasse Outra'] },
    { v: '1.0.6', itens: ['Raças conferidas com o documento atualizado'] },
    { v: '1.0.5', itens: ['Especialização do Ladino e do Bardo'] },
    { v: '1.0.4', itens: ['Deuses de Aedrim com obrigações e bênção'] },
    { v: '1.0.3', itens: ['LVL UP: multiclasse, talento ou atributo, dados sempre rolados'] },
    { v: '1.0.2', itens: ['Ícone do site e barra de etapas'] },
    { v: '1.0.1', itens: ['Prévia dos talentos ao passar o mouse'] },
    { v: '1.0.0', itens: ['Publicação inicial'] }
  ]
};
