/**
 * Armas e Materiais de Aedrim (documento "AEDRIM: Mundo, Deuses e Histórias", versão de 27/12, p. 69–70).
 * Uma arma pode ter UMA técnica de forja (de povo ou região) e UM material. A loja usa estes dados no
 * botão "Forjar" das armas e munições.
 *
 * Campos de cada opção:
 *   preco   { mult } multiplica o preço original (a moeda continua);
 *           { mult, moeda } multiplica o número e troca a moeda ("x1 pc": 5 po vira 5 pc). A troca nunca
 *           aumenta o valor da moeda: uma arma que já custa em pc continua em pc;
 *           { soma } soma esse valor em po (para munição, o valor é por 10 munições).
 *   peso    multiplicador do peso (null = não muda).
 *   pode(e) a técnica ou o material vale para este item? (e = item de equipamentos.js)
 *   ataque / dano   bônus fixo no ataque e no dano; danoExtra: dado extra somado ao dano.
 *   dados   'hobgoblin' (divide o dado em dois menores) ou 'sobe' (o dado sobe um passo).
 *   critico quanto o valor necessário para crítico diminui.
 *   efeito  texto do documento, que vai para a ficha junto com a arma.
 * Ordem do preço (regra do documento): primeiro os multiplicadores, depois a troca de moeda, por último as somas.
 * Os modificadores se aplicam sobre os valores originais da arma; com técnica e material, os multiplicadores
 * se multiplicam entre si (suposição: o documento não dá exemplo da combinação).
 */
(function () {
  const en = e => String(e.nomeEn || '');
  const props = e => e.propsEn || [];
  const tipoDano = e => String(e.dano || '').split(' ').slice(1).join(' ');
  /** Primeiro dado do dano ("1d8 cortante" → 8; "2d6" → 0, porque não é um dado único). */
  const dadoUnico = e => { const m = String(e.dano || '').match(/^1d(\d+)\b/); return m ? Number(m[1]) : 0; };
  const municao = e => e.subEn === 'Ammunition';
  const arma = e => e.cat === 'weapon';
  const machadoOuMartelo = e => /axe|hammer|maul/i.test(en(e));
  // Armas que não são de metal (madeira, couro ou corda): não aceitam Bronze.
  const SEM_METAL = ['Club', 'Greatclub', 'Quarterstaff', 'Sling', 'Shortbow', 'Longbow', 'Whip', 'Net', 'Blowgun'];

  window.FORJA = {
    tecnicas: [
      { id: 'elfica', nome: 'Élfica', preco: { mult: 10 }, peso: 0.75, critico: 1,
        disponivel: 'Armas cortantes ou perfurantes, incluindo arcos',
        pode: e => arma(e) && /cortante|perfurante/.test(tipoDano(e)),
        efeito: 'Lâmina fina, de curvas precisas, feita para achar a brecha da armadura. O valor necessário para um acerto crítico diminui em 1 (20 → 19–20).' },
      { id: 'hobgoblin', nome: 'Hobgoblin', preco: { mult: 3 }, peso: null, dados: 'hobgoblin',
        disponivel: 'Armas de 1d8, 1d10 ou 1d12 de dano',
        pode: e => arma(e) && [8, 10, 12].includes(dadoUnico(e)),
        efeito: 'Aço dobrado muitas vezes, com corte uniforme. Usa dois dados menores (2d4, 1d4+1d6 ou 2d6), mas o crítico soma apenas 1 dado extra (o maior, em caso de dados diferentes).' },
      { id: 'ana', nome: 'Anã', preco: { soma: 50 }, peso: 1.5,
        disponivel: 'Machados e martelos',
        pode: e => arma(e) && machadoOuMartelo(e),
        efeito: 'Peça grossa e densa, em que até um golpe ruim machuca. Resultados 1 no dado de dano contam como 2.' },
      { id: 'profunda', nome: 'Profunda', preco: { mult: 3 }, peso: 0.75,
        disponivel: 'Rapieiras, espadas curtas, virotes e flechas',
        pode: e => ['Rapier', 'Shortsword', 'Crossbow bolt', 'Arrow'].includes(en(e)),
        efeito: 'Metal escuro com sulcos que retêm líquidos. O veneno é aplicado a todos os ataques feitos com a arma por um minuto. Sob luz solar direta, −1 de dano.' },
      { id: 'golias', nome: 'Golias', preco: { mult: 15 }, peso: 10, danoExtra: '1d4 concussão',
        disponivel: 'Armas de duas mãos',
        pode: e => arma(e) && props(e).includes('Two-Handed'),
        efeito: 'Arma bruta, feita para o tamanho de um golias. Exige tamanho Grande, vantagem em testes de Força, a característica Ombros Largos ou 20 de Força. Causa 1d4 de dano contundente extra em ataques feitos com a arma.' },
      { id: 'goblin', nome: 'Goblin', preco: { mult: 1, moeda: 'pc' }, peso: 0.5, ataque: -1, dano: -1,
        disponivel: 'Armas simples',
        pode: e => arma(e) && e.subEn === 'Simple',
        efeito: '−1 no ataque e no dano. Quebra com 1 natural no ataque.' },
      { id: 'orc', nome: 'Orc', preco: { mult: 2 }, peso: 1.25, ataque: -1, dano: 1,
        disponivel: 'Machados, espadas e armas pesadas',
        pode: e => arma(e) && (/axe|sword|scimitar|rapier/i.test(en(e)) || props(e).includes('Heavy')),
        efeito: 'Aço grosseiro de fio serrilhado, feito para rasgar. +1 de dano e −1 no ataque.' },
      { id: 'kobold', nome: 'Kobold', preco: { mult: 1, moeda: 'pp' }, peso: 0.5, dano: -1,
        disponivel: 'Armas leves',
        pode: e => arma(e) && props(e).includes('Light'),
        efeito: 'Pequena, fosca e sem brilho, própria para emboscadas. Vantagem em testes para esconder a arma no corpo. −1 de dano.' },
      { id: 'meia-liga', nome: 'Meia-Liga', preco: { soma: 5 }, peso: 0.75,
        disponivel: 'Armas de arremesso',
        pode: e => arma(e) && props(e).includes('Thrown'),
        efeito: 'Cabo curto e peso bem distribuído. O alcance normal aumenta em 3 metros e o máximo, em 9 metros.' },
      { id: 'nortenha', nome: 'Nortenha', preco: { mult: 1.5 }, peso: 0.75,
        disponivel: 'Arcos curtos e longos',
        pode: e => ['Shortbow', 'Longbow'].includes(en(e)),
        efeito: 'Arco composto de chifre, madeira e tendão, usado nas estepes. Os alcances normal e máximo dobram.' }
    ],
    materiais: [
      { id: 'prata', nome: 'Banho de Prata', preco: { soma: 100 }, peso: null,
        disponivel: 'Armas ou 10 munições',
        pode: e => arma(e) || municao(e),
        efeito: 'Fina camada de prata sobre o aço. Conta como arma de prata. +1d4 de dano contra ínferos, licantropos e mortos-vivos.' },
      { id: 'bronze', nome: 'Bronze', preco: { mult: 2, moeda: 'pp' }, peso: 1.5,
        disponivel: 'Armas de metal',
        pode: e => arma(e) && !SEM_METAL.includes(en(e)),
        efeito: 'Com 1 natural no ataque, entorta: −1 de dano até o conserto.' },
      { id: 'ossos', nome: 'Ossos', preco: { mult: 1, moeda: 'pp' }, peso: 0.25,
        disponivel: 'Qualquer uma',
        pode: e => arma(e) || municao(e),
        efeito: 'Entalhada de grandes carcaças. Com 1 natural, racha (−1 de dano); no segundo, quebra.' },
      { id: 'obsidiana', nome: 'Obsidiana', preco: { mult: 100 }, peso: 0.25, dados: 'sobe',
        disponivel: 'Armas cortantes (até 1d10 de dano) ou 10 munições',
        pode: e => municao(e) || (arma(e) && /cortante/.test(tipoDano(e)) && dadoUnico(e) > 0 && dadoUnico(e) <= 10),
        efeito: 'Vidro vulcânico de fio cruel e frágil. O dado de dano sobe um passo (1d4 → 1d6 → 1d8 → 1d10 → 1d12), mas a arma quebra com 1 natural no ataque.' },
      { id: 'dwifol', nome: 'Dwifol', preco: { soma: 10000 }, peso: 0.5, ataque: 2, dano: 2,
        disponivel: 'Qualquer arma corpo a corpo ou munição',
        pode: e => municao(e) || (arma(e) && e.alcance === 'Melee'),
        efeito: 'Conhecido como o minério dos Deuses, é extremamente raro e emite um brilho dourado. Armas feitas com este metal são indestrutíveis, contam como mágicas e recebem +2 nas rolagens de ataque e dano. Qualquer ataque que acerte um objeto ou constructo é um acerto crítico.' }
    ]
  };
})();
