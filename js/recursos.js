/**
 * recursos.js — recursos de classe com usos contados (Fúria, Pontos de Chi, Canalizar Divindade...).
 *
 * POR QUE EXISTE
 *   Na ficha do Firecast esses recursos são os contadores da aba Combate, e cada descanso devolve os usos
 *   certos. O site monta a lista a partir da classe, do nível e dos atributos, e os dois XMLs a levam.
 *
 * COMO FUNCIONA
 *   1. CLASSES e SUBCLASSES trazem o que tem conta própria (tabelas por nível, reservas de dados).
 *   2. O resto sai do texto da característica: "um número de vezes igual ao seu bônus de proficiência...",
 *      "não pode usá-la de novo até terminar um descanso curto ou longo".
 *   3. FORA lista as que falam de descanso, mas não têm usos para contar.
 *   4. Raças e talentos: os usos vêm descritos em dados (campo "recurso" dos traços em js/data/races.js e a
 *      tabela TALENTOS daqui), porque os textos de Aedrim não seguem uma frase fixa.
 *
 * Cada recurso: { nome, max, curto, longo, dado, texto }
 *   curto / longo = o que o descanso devolve: 'tudo', 'metade', '4' (soma 4), '=1' (volta a ser 1) ou '' (nada).
 *   Quem volta num descanso curto também volta no longo; por isso curto:'tudo' dispensa o longo.
 *
 * Exposto como window.Recursos = { daClasse, daRaca, dosTalentos, junta }.
 */
window.Recursos = (function () {
  const porNivel = (tab, n) => Object.entries(tab).reduce((v, [k, q]) => n >= Number(k) ? q : v, 0);
  const um = v => Math.max(1, v);

  /**
   * Recursos com conta própria, por id de classe. Cada função recebe x = { n: nível na classe, mod: {for..car}, pb }
   * e devolve [nome, máximo, recarga, dado?, característica que explica?]. Máximo 0 = ainda não tem.
   */
  const CLASSES = {
    // No 20º nível as fúrias do Bárbaro e as Formas Selvagens do Druida são ilimitadas: não há o que contar.
    barbaro: x => [['Fúria', x.n >= 20 ? 0 : porNivel({ 1: 2, 3: 3, 6: 4, 12: 5, 17: 6 }, x.n), 'longo']],
    bardo: x => [['Inspiração de Bardo', um(x.mod.car), x.n >= 5 ? 'curto' : 'longo', '1d' + porNivel({ 1: 6, 5: 8, 10: 10, 15: 12 }, x.n)]],
    bruxo: x => [[11, 6], [13, 7], [15, 8], [17, 9]].map(([n, c]) => [`Arcana Mística (${c}º círculo)`, x.n >= n ? 1 : 0, 'longo', '', `Arcana Mística (${c}º nível)`]),
    // Intervenção Divina: se a divindade intervém, só volta em 7 dias; se não, no descanso longo. O descanso longo devolve
    // (é o que acontece quase sempre até o 19º nível) e o uso rola o d100 do pedido. No 20º ela sempre intervém: o descanso não devolve.
    clerigo: x => [['Canalizar Divindade', porNivel({ 2: 1, 6: 2, 18: 3 }, x.n), 'curto'],
      ['Aproveitar o Poder Divino', porNivel({ 2: 1, 6: 2, 18: 3 }, x.n), 'longo', '', 'Canalizar Divindade: Aproveitar o Poder Divino', true],
      ['Intervenção Divina', x.n >= 10 ? 1 : 0, x.n >= 20 ? { longo: '' } : 'longo', x.n >= 20 ? '' : '1d100']],
    druida: x => [['Forma Selvagem', x.n >= 20 ? 0 : porNivel({ 2: 2 }, x.n), 'curto']],
    // Consciência Primal (opcional do Tasha): cada magia da tabela uma vez por descanso longo, então um uso por magia já aprendida.
    guardiao: x => [['Consciência Primal', porNivel({ 3: 1, 5: 2, 9: 3, 13: 4, 17: 5 }, x.n), 'longo', '', 'Consciência Primal', true]],
    feiticeiro: x => [['Pontos de Feitiçaria', x.n >= 2 ? x.n : 0, x.n >= 20 ? { curto: '4', longo: 'tudo' } : 'longo', '', 'Fonte de Magia']],
    guerreiro: x => [['Retomar o Fôlego', 1, 'curto', '1d10+' + x.n], ['Surto de Ação', porNivel({ 2: 1, 17: 2 }, x.n), 'curto'],
      ['Indomável', porNivel({ 9: 1, 13: 2, 17: 3 }, x.n), 'longo'], ['Dado de Superioridade (Técnica Superior)', 1, 'curto', '1d6', 'Estilo de Luta: Técnica Superior', true]],
    mago: x => [['Recuperação Arcana', 1, 'longo'], ['Magias Assinatura', x.n >= 20 ? 2 : 0, 'curto']],
    monge: x => [['Pontos de Chi', x.n >= 2 ? x.n : 0, 'curto', '', 'Chi']],
    paladino: x => [['Sentido Divino', um(1 + x.mod.car), 'longo'], ['Cura pelas Mãos', 5 * x.n, 'longo'], ['Canalizar Divindade', x.n >= 3 ? 1 : 0, 'curto']],
    artifice: x => [['Item Armazenador de Magia', x.n >= 11 ? 2 * um(x.mod.int) : 0, 'longo']]
  };
  /**
   * O mesmo para características de subclasse, pelo nome da característica (sem o nome da subclasse na frente).
   * Uma característica que dá dois recursos devolve a lista dos dois.
   */
  const SUBCLASSES = {
    'Atletismo Extraordinário': x => /recuperar fôlego se torna 3/.test(x.texto) ? ['Retomar o Fôlego', 3, 'curto', '1d10+' + x.n] : null,
    'Disparo Arcano': x => /munições/.test(x.texto) ? ['Disparo Arcano', um(Math.floor(x.n / 2) + x.mod.int), x.n >= 10 ? { curto: 'metade', longo: 'tudo' } : 'longo'] : ['Disparo Arcano', 2, 'curto'],
    'Superioridade em Combate': x => ['Dados de Superioridade', porNivel({ 3: 4, 7: 5, 15: 6 }, x.n), 'curto', '1d' + porNivel({ 3: 8, 10: 10, 18: 12 }, x.n)],
    // Guerreiro Psiônico e Lâmina da Alma: além dos dados, recuperar 1 dado com ação bônus uma vez por descanso curto.
    'Poder Psiônico': x => [['Dados de Energia Psiônica', 2 * x.pb, 'longo', '1d' + porNivel({ 3: 6, 5: 8, 11: 10, 17: 12 }, x.n)],
      ['Recuperar Energia Psiônica', 1, 'curto']],
    'Presságio Cósmico': x => ['Presságio Cósmico', x.pb, 'longo', '1d6'],
    // O uso rola quantos descansos longos as magias perdidas ficam sem poder ser conjuradas.
    'Um com a Palavra': () => ['Um com a Palavra', 1, 'longo', '1d6'],
    // Só volta depois de 1d4 descansos longos: o descanso não devolve sozinho, e o uso rola o 1d4 para saber quantos.
    'Desejo Limitado': () => ['Desejo Limitado', 1, { longo: '' }, '1d4'],
    // Cada uma das duas magias uma vez por descanso longo.
    'Maestria Química': () => [['Maestria Química: Restauração Maior', 1, 'longo'], ['Maestria Química: Cura Completa', 1, 'longo']],
    'Espírito de Luta': () => ['Espírito de Luta', 3, 'longo'],
    'Entalhador de Runas': x => ['Runas', porNivel({ 3: 2, 7: 3, 10: 4, 15: 5 }, x.n) * (x.n >= 15 ? 2 : 1), 'curto'],
    'Luz Curativa': x => ['Luz Curativa', 1 + x.n, 'longo', '1d6'],
    'Bálsamo da Corte do Verão': x => ['Bálsamo da Corte do Verão', x.n, 'longo', '1d6'],
    'Presságio': x => ['Presságio', x.n >= 14 ? 3 : 2, 'longo', '1d20'],
    'Proteção Arcana': x => ['Proteção Arcana', 2 * x.n + x.mod.int, 'longo'],
    'Surto de Poder': x => ['Surto de Poder', um(x.mod.int), { longo: '=1' }],
    'Elixir Experimental': x => ['Elixir Experimental', porNivel({ 3: 1, 6: 2, 15: 3 }, x.n), 'longo', '1d6'],
    'Modelo de Armadura': x => ['Campo Defensivo', x.pb, 'longo'],
    'Tranquilidade': () => null
  };
  /** Falam de descanso ou de usos, mas não gastam uso próprio (ou o uso já está em outro recurso). */
  const FORA = /^(Fúria Implacável|Canção do Descanso|Conjuração|Espaços De Magia|Infundir Item|Ler Pensamentos|Canalizar Divindade: .*|Resiliência (Abissal|Celestial)|Sobrecanalizar|Restauração Feiticeira|Fonte de (Inspiração|Magia)|Conjuração Flexível.*|Olhar Hipnótico|Charme Instintivo|Mestre das Runas|Arma (Dedicada|de Fogo Arcana)|Bastião da Lei|Presa do Matador|Guerreiro Amaldiçoado|Ira do Gênio|Receptáculo Santuário|Emissário da Redenção|Mestre Escrivão|Vínculo com Arma|Alma Bestial|Presságio Maior|Bênção da Forja|Defensor de Aço|Companheiro.*|Lar de Luar e Sombra|Mapa Estelar.*Forma|Disparo Sempre Pronto|Mestre Transmutador|Sussurros Psíquicos|Sussurros dos Mortos|Amigo da Morte|Fórmulas de Truques|A Ferramenta Certa.*|Magia do Andarilho Feérico|Defesa Sem Armadura|Fluxo de Chi|Chi|Arcana Mística)$/;

  const HAB = { força: 'for', destreza: 'des', constituição: 'con', inteligência: 'int', sabedoria: 'sab', carisma: 'car' };
  /** "Alquimista: Reagentes Restauradores (x)" → "Reagentes Restauradores"; "Perseverança Do Caçador" → "Perseverança do Caçador". */
  const limpa = (nome, prefixo) => String(nome || '').replace(prefixo ? /^[^:]+:\s*/ : /^$/, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/\.$/, '')
    .replace(/ (D[aeo]s?|Em|E|À|No|Na|Com) /g, s => s.toLowerCase()).trim();

  /** Usos e recarga que dá para ler no texto da característica; null se não houver o que contar. */
  function doTexto(texto, x) {
    const t = String(texto || '');
    const frase = t.split(/(?<=\.)\s/).find(s => /descanso/.test(s) && !/\b(nela|nele|nessa criatura|nesse atacante|recebê-lo)\b/.test(s)
      && (/recuper(a|ando|e)\b/.test(s) && /usos|dados|capacidade/.test(s) || /(não pode|só pode|precisa|deve).*(até|terminar|após|antes)/.test(s) || /Uso: 1 por descanso|gastos são restaurados/.test(s)));
    if (!frase) return null;
    // "Até terminar um descanso", sem dizer qual, vale para os dois (no Livro do Jogador, "finish a rest" = curto ou longo).
    const recarga = /descanso curto/.test(frase) || (/\bdescanso\b/.test(frase) && !/descanso longo/.test(frase)) ? 'curto' : 'longo';
    const q = t.match(/número de vezes(?: por dia)? igual a(?:o)?\s+(1 \+ )?(?:o )?seu (?:modificador de (Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)|bônus de proficiência)/i);
    const max = q ? um((q[1] ? 1 : 0) + (q[2] ? x.mod[HAB[q[2].toLowerCase()]] : x.pb)) : 1;
    return { max, recarga };
  }

  const monta = (nome, max, recarga, dado, texto) => max > 0 ? { nome, max, ...(typeof recarga === 'object' ? { curto: '', longo: '', ...recarga } : { curto: recarga === 'curto' ? 'tudo' : '', longo: 'tudo' }), dado: dado || '', texto: texto || '' } : null;

  /**
   * Recursos de uma classe do personagem.
   * @param {{ classe: string, nivel: number, mod: object, pb: number, daClasse: {nome,nivel,texto}[], daSubclasse: {nome,nivel,texto}[] }} o
   */
  function daClasse(o) {
    const x = { n: o.nivel, mod: o.mod, pb: o.pb }, r = new Map();
    const poe = q => { if (q) r.set(q.nome, q); };
    const fixos = CLASSES[o.classe] ? CLASSES[o.classe](x) : [];
    const textoDe = nome => [...o.daClasse].reverse().find(f => f.nome === nome || limpa(f.nome) === nome)?.texto;
    const doLivro = new Set(fixos.map(f => f[4] || f[0]));
    fixos.forEach(([nome, max, recarga, dado, fonte, opcional]) => {
      if (opcional && !textoDe(fonte)) return; // só para quem adotou a característica opcional
      poe(monta(nome, max, recarga, dado, textoDe(fonte || nome)));
    });
    const le = (f, prefixo) => {
      const nome = limpa(f.nome, prefixo);
      if (prefixo && SUBCLASSES[nome]) { const s = SUBCLASSES[nome]({ ...x, texto: f.texto }); if (s) (Array.isArray(s[0]) ? s : [s]).forEach(q => poe(monta(q[0], q[1], q[2], q[3], f.texto))); return; }
      if (FORA.test(nome) || doLivro.has(nome) || doLivro.has(f.nome)) return;
      const u = doTexto(f.texto, x);
      if (u) poe(monta(nome, u.max, u.recarga, '', f.texto));
    };
    o.daClasse.forEach(f => le(f, false));
    o.daSubclasse.forEach(f => le(f, true));
    return [...r.values()];
  }

  /**
   * Recurso descrito em dados (traços de raça em js/data/races.js e TALENTOS abaixo): { nome?, usos, min?, recarga, nivel?, dado?, texto? }.
   * usos: número, 'pb' ou atributo ('int', 'con'...), que vale o modificador (0 ou menos = sem usos, a não ser que min dê um mínimo).
   * dado: texto com {pb}, {nivel} ou {for}...{car} trocados pelo número, ou tabela por nível do personagem.
   */
  function deDados(q, x, nomePadrao, texto) {
    if (x.n < (q.nivel || 0)) return null;
    const usos = typeof q.usos === 'number' ? q.usos : q.usos === 'pb' ? x.pb : Number(x.mod[q.usos]) || 0;
    const valor = k => k === 'pb' ? x.pb : k === 'nivel' ? x.n : Number(x.mod[k]) || 0;
    const dado = q.dado && typeof q.dado === 'object' ? porNivel(q.dado, x.n)
      : String(q.dado || '').replace(/(\+?)\{(\w+)\}/g, (_, mais, k) => { const v = valor(k); return !mais ? String(v) : v === 0 ? '' : v < 0 ? String(v) : '+' + v; });
    return monta(q.nome || nomePadrao, Math.max(q.min || 0, usos), q.recarga, dado, q.texto || texto);
  }
  /**
   * Opções escolhidas numa escolha de raça, lidas na linha que o site escreve nas características de raça:
   * "Rótulo: opção1, opção2 — detalhes". Só vale o que é uma opção da lista, para a descrição de uma
   * opção não contar como escolha de outra.
   */
  function escolhidas(texto, e) {
    const ops = Array.isArray(e.opcoes) ? e.opcoes : [], ini = e.label + ': ', out = [];
    let resto = (String(texto || '').split(/\r?\n/).map(l => l.trim()).find(l => l.startsWith(ini)) || '').slice(ini.length);
    while (resto) {
      const op = ops.filter(o => resto.startsWith(o)).sort((a, b) => b.length - a.length)[0]; if (!op) break;
      out.push(op); resto = resto.slice(op.length);
      if (!resto.startsWith(', ')) break; resto = resto.slice(2);
    }
    return out;
  }
  /**
   * Recursos da raça e da sub-raça: os traços com "recurso" e as opções escolhidas que têm recurso (recursosEscolhas).
   * @param {{ nivel: number, mod: object, pb: number, raca: object, subraca?: object, texto: string }} o
   *   texto = características de raça da ficha, onde estão as opções escolhidas.
   */
  function daRaca(o) {
    const r = o.raca; if (!r) return [];
    const x = { n: o.nivel, mod: o.mod, pb: o.pb }, lista = [], rec = r.recursosEscolhas || {};
    const poe = (spec, nome, texto) => [].concat(spec || []).forEach(q => { const z = deDados(q, x, nome, texto); if (z) lista.push(z); });
    [...(r.tracos || []), ...(o.subraca?.tracos || [])].forEach(tr => poe(tr.recurso, tr.nome, tr.texto));
    [...(r.escolhas || []), ...(o.subraca?.escolhas || [])].forEach(e => escolhidas(o.texto, e)
      .forEach(op => { if (rec[op]) poe(rec[op], op, (r.detalhesEscolhas || {})[op] || ''); }));
    return lista;
  }
  /**
   * Talentos com usos próprios. Os que dão magias escolhidas no site (Iniciado em Magia, Tocado pelas Fadas...) contam
   * os usos nas conjurações secundárias; aqui ficam as magias fixas do talento, uma por recurso.
   */
  const magia = (talento, nomes, recarga = 'longo') => nomes.map(m => ({ nome: talento + ': ' + m, usos: 1, recarga }));
  const TALENTOS = {
    'Sortudo': { nome: 'Pontos de Sorte', usos: 3, recarga: 'longo', dado: '1d20' },
    'Adepto Marcial': { nome: 'Dado de Superioridade (Adepto Marcial)', usos: 1, recarga: 'curto', dado: '1d6' },
    'Adepto da Metamagia': { nome: 'Pontos de Feitiçaria (Adepto da Metamagia)', usos: 2, recarga: 'longo' },
    'Chef': { nome: 'Petiscos do Chef', usos: 'pb', recarga: 'longo' },
    'Desvanecer': { usos: 1, recarga: 'curto' },
    'Fúria Órquica': { usos: 1, recarga: 'curto' },
    'Segunda Chance': { usos: 1, recarga: 'curto' },
    'Telepático': magia('Telepático', ['Detectar Pensamentos']),
    'Teletransporte Feérico': magia('Teletransporte Feérico', ['Passo Nebuloso'], 'curto'),
    'Alta Magia Drow': magia('Alta Magia Drow', ['Levitação', 'Dissipar Magia']),
    'Magia do Elfo da Floresta': magia('Magia do Elfo da Floresta', ['Passos Largos', 'Passos sem Pegadas']),
    'Magia Svirfneblin': magia('Magia Svirfneblin', ['Cegueira/Surdez', 'Nublar', 'Disfarçar-se'])
  };
  /**
   * Recursos dos talentos que a ficha tem. O site escreve cada talento numa linha das características de talentos
   * ("Talento: Sortudo: ..." ou "Sortudo (Talento): ..."), então é ali que eles são procurados.
   * @param {{ nivel: number, mod: object, pb: number, texto: string }} o
   */
  function dosTalentos(o) {
    const x = { n: o.nivel, mod: o.mod, pb: o.pb }, linhas = String(o.texto || '').split(/\r?\n/), lista = [];
    Object.entries(TALENTOS).forEach(([nome, spec]) => {
      const re = new RegExp('^\\s*(?:Talento:\\s*)?' + nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s*[(:]|\\s*$)');
      const i = linhas.findIndex(l => re.test(l)); if (i < 0) return;
      // A descrição do recurso é o parágrafo do talento inteiro (os itens "•" vêm nas linhas de baixo).
      const fim = linhas.findIndex((l, k) => k > i && !l.trim()), texto = linhas.slice(i, fim < 0 ? linhas.length : fim).join('\n').replace(/^\s*Talento:\s*/, '');
      [].concat(spec).forEach(q => { const z = deDados(q, x, nome, texto); if (z) lista.push(z); });
    });
    return lista;
  }

  /** Junta as listas de uma multiclasse. Mesmo recurso em duas classes (Canalizar Divindade) não soma: vale o maior. */
  function junta(listas) {
    const r = new Map();
    listas.flat().forEach(q => { const a = r.get(q.nome); if (!a || q.max > a.max) r.set(q.nome, q); });
    return [...r.values()];
  }

  return { daClasse, daRaca, dosTalentos, junta };
})();
