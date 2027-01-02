/**
 * ficha-aedrim.js — XML simples da "Ficha de Aedrim", o nosso modelo de ficha para o Firecast (pasta firecast/).
 *
 * POR QUE UM FORMATO PRÓPRIO
 *   O XML da ficha D&D 5e (firecast.js) é uma cópia do banco interno do Firecast: ícones, bônus já somados,
 *   ids e o tipo de cada campo. Na nossa ficha quem faz as contas é a própria ficha, então o arquivo só
 *   leva o que define o personagem. Dá para ler e editar à mão:
 *
 *   <fichaAedrim versao="4">
 *     <personagem nome="Morwen" raca="Croaxar" classes="Mago 5 (Evocação)" xp="6500" .../>
 *     <combate ca="12" pv="27" pvMax="27" pvMaxAjuste="+5" dadosVida="5d6" dadosVidaGastos="2d6" deslocamento="9" .../>
 *     <atributos for="8" des="14" con="14" int="17" sab="12" car="10"/>
 *     <salvaguardas proficientes="int sab"><salvaguarda id="con" bonus="1"/></salvaguardas>   (bonus só dela)
 *     <pericias><pericia id="arcanismo" nivel="1" bonus="2"/></pericias>   (0.5 meia, 1 proficiente, 2 especialista; bonus só dela)
 *     <moedas po="10"/>
 *     <armaduras><defesa nome="Brunea" tipo="media" ca="14" emUso="1"/></armaduras>   (tipo: leve, media, pesada, escudo, outro)
 *     <ataques><ataque nome="Adaga" ataque="+5" dano="1d4+2" tipo="perfurante"/></ataques>
 *     <recursos><recurso nome="Recuperação Arcana" max="1" gastos="1" longo="tudo" rolar="1d6">descrição</recurso></recursos>
 *                                       (contadores da aba Combate; curto e longo = o que cada descanso devolve: tudo, metade, 4, =1;
 *                                        sem o atributo = não muda (Desejo Limitado, que volta em 1d4 descansos longos);
 *                                        um número negativo (-1, -1d4) tira usos; proprio="1" = criado pelo jogador na ficha, não pelo site;
 *                                        duracao="10" = turnos no Tracker de Combate ao gastar; concentra="sim" ou "nao" = usa concentração)
 *     <conjuracao classe="Mago" habilidade="int" cd="14" ataque="+6">
 *       <espacos circulo="1" total="4" gastos="1"/>
 *       <pacto total="2" nivel="3" gastos="1"/>                    (Magia de Pacto do Bruxo, fora dos espaços comuns)
 *       <secundaria id="site-1" nome="Iniciado em Magia" habilidade="sab" usos="1" gastos="0" recarga="longo" comEspaco="nao"/>
 *                                                                  (talento ou traço com atributo e usos próprios)
 *       <magia nome="Névoa" nivel="1" preparada="1" concentra="sim" ritual="sim" origem="site-1" ...>
 *         <efeito dados="8d6" tipo="fogo" porCirculo="1d6" aCada="1"/>        (uma linha por rolagem; cura="1", modificador="1", nota="fim do turno")
 *         descrição
 *       </magia>
 *     </conjuracao>
 *     <textos><texto nome="historia">...</texto></textos>
 *     <criador>{json}</criador>   (dados só do site: livro extra, grimório, escolhas da criação)
 *   </fichaAedrim>
 *
 * A versão 2 (ficha 1.4.0) trouxe <armaduras>, <secundaria>, o bônus das perícias, "origem" e "concentra".
 * A ficha 1.6.0 somou <pacto> e os usos de <secundaria>, opcionais.
 * A versão 3 (ficha 1.7.0) trocou "dano" pelas linhas <efeito> e trouxe "ritual". Arquivos das versões 1 e 2 continuam entrando.
 *
 * A versão 4 (ficha 1.8.0) trouxe <recursos>, dadosVidaGastos, o bônus das salvaguardas e "nota" nos efeitos. Num truque, porCirculo
 * são os dados que entram no 5º, no 11º e no 17º nível do personagem; aCada="3,5,7" lista os círculos em que os dados mudam.
 *
 * A ficha 1.12.0 somou <tesouros> e <carga>, opcionais e ainda na versão 4. O site só guarda e devolve.
 * A ficha 1.17.0 somou "duracao" e "concentra" aos recursos, opcionais e ainda na versão 4. O site só guarda e devolve;
 * sem valor, o atributo não vai no arquivo e a ficha mantém o que tem.
 *
 * O outro lado da conversa é firecast/ficha-aedrim/xml-aedrim.lua. Mudou um nome aqui, mude lá também.
 *
 * Exposto como window.FichaAedrim = { exportar, importar, ehAedrim }, com a mesma assinatura de FichaFirecast.
 */
window.FichaAedrim = (function () {
  const U = window.FichaFirecast.util;
  /** Item que a ficha cria para completar a CA; é refeito a cada importação, então não volta para cá. */
  const DEFESA_SITE = 'Defesa calculada no criador';
  const ATRIBUTOS = ['for', 'des', 'con', 'int', 'sab', 'car'];

  /** Elemento com atributos (os vazios são omitidos) e conteúdo já pronto. */
  function el(tag, atributos, conteudo = '') {
    const a = Object.entries(atributos).filter(([, v]) => v !== '' && v !== undefined && v !== null).map(([k, v]) => ` ${k}="${U.esc(v)}"`).join('');
    return `<${tag}${a}${conteudo ? `>${conteudo}</${tag}>` : '/>'}`;
  }
  /** Texto livre dentro de um elemento: as quebras de linha ficam como estão, para o arquivo ser legível. */
  const txt = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r\n?/g, '\n');
  const bloco = (tag, linhas, atributos = {}) => el(tag, atributos, linhas.length ? '\n    ' + linhas.join('\n    ') + '\n  ' : '');

  /** "sim" para a magia marcada; "nao" só quando o jogador tirou a marca que ela teria. */
  const marca = (ajuste, padrao) => ajuste === undefined ? (padrao ? 'sim' : '') : ajuste ? 'sim' : 'nao';

  /** Mesmos parâmetros de FichaFirecast.exportar. */
  function exportar(f, calc, extra) {
    const nivel = Number(f.nivel) || 1, h = f.habConjuracao, m = f.moedas || {};
    const textos = {
      idiomas: f.idiomas, equipamento: f.equipamento, raca: f.caracRaca, classe: U.juntaClasse(f), talentos: f.caracTalentos, tracos: f.caracteristicas,
      personalidade: f.tracosPersonalidade, ideais: f.ideais, vinculos: f.vinculos, fraquezas: f.defeitos, historia: U.juntaHistoria(f), anotacoes: U.juntaAnotacoes(f)
    };
    const partes = [
      el('personagem', { nome: f.nome, jogador: f.jogador, raca: f.raca,
        classes: (window.textoClasses && window.textoClasses(f)) || `${f.classe} ${nivel}${f.subclasse ? ' (' + f.subclasse + ')' : ''}`,
        antecedente: f.antecedente, alinhamento: f.alinhamento, xp: U.xpNum(f.xp), idade: f.idade, altura: f.altura, peso: f.peso }),
      el('combate', { ca: Number(f.ca) || 10, pv: f.pvAtual, pvMax: f.pvMax, pvMaxAjuste: f.pvMaxAjuste || '', pvTemp: f.pvTemp, dadosVida: f.dadosVida, dadosVidaGastos: U.textoDados(extra.dadosVidaGastos) || '0',
        deslocamento: U.br(String(f.deslocamento || '').replace(/\s*m$/, '')), iniciativa: calc.iniciativa, proficiencia: calc.profTxt,
        percepcaoPassiva: calc.percepcaoPassiva, inspiracao: f.inspiracao ? 1 : '' }),
      el('atributos', Object.fromEntries(ATRIBUTOS.map(a => [a, Number(f.atributos[a]) || 10]))),
      el('salvaguardas', { proficientes: calc.salvaguardas.filter(s => s.prof).map(s => s.id).join(' ') },
        calc.salvaguardas.filter(s => s.bonus !== undefined).map(s => el('salvaguarda', { id: s.id, bonus: s.bonus })).join('')),
      bloco('pericias', calc.pericias.filter(p => (p.nivel || p.bonus !== undefined) && U.PER_FC[p.nome]).map(p => el('pericia', { id: U.PER_FC[p.nome], nivel: p.nivel, bonus: p.bonus }))),
      el('moedas', { pc: m.pc, pp: m.pp, pe: m.pe, po: m.po, pl: m.pl }),
      // Tesouros e carga (ficha 1.12.0): o site não usa, só devolve os textos como vieram. Sem dados, os blocos ficam de fora,
      // e a ficha do Firecast mantém o que tem.
      ...(Array.isArray(f.tesouros) ? [bloco('tesouros', f.tesouros.map(q => el('tesouro', { nome: q.nome, quantidade: q.quantidade, valor: q.valor })))] : []),
      ...(f.carga && typeof f.carga === 'object' ? [el('carga', { peso: f.carga.peso, leve: f.carga.leve, maxima: f.carga.maxima, extra: f.carga.extra, tamanho: f.carga.tamanho })] : []),
      bloco('armaduras', (extra.defesas || []).map(d => el('defesa', { nome: d.nome, tipo: d.tipo, ca: d.ca, peso: d.peso, emUso: d.emUso ? 1 : '',
        semArmadura: d.semArmadura ? 1 : '', furtividade: d.furtDesv ? 'desvantagem' : '' }))),
      bloco('ataques', String(f.ataques || '').split('\n').filter(l => l.trim()).map(l => el('ataque', U.lerAtaque(l)))),
      bloco('recursos', (extra.recursos || []).map(q => el('recurso', { nome: q.nome, max: q.max, gastos: q.gastos || 0, curto: q.curto, longo: q.longo,
        rolar: q.dado, duracao: Number(q.duracao) > 0 ? Math.floor(Number(q.duracao)) : '', concentra: ['sim', 'nao'].includes(q.concentra) ? q.concentra : '',
        proprio: q.proprio ? 1 : '' }, txt(q.texto)))),
      bloco('conjuracao', [
        ...(extra.espacos || []).map((q, i) => q ? el('espacos', { circulo: i + 1, total: q, gastos: (extra.gastos || {})[i + 1] || 0 }) : '').filter(Boolean),
        ...(extra.pacto ? [el('pacto', extra.pacto)] : []),
        ...(extra.secundarias || []).map(s => el('secundaria', { id: s.id, nome: s.nome, habilidade: s.habilidade, cdExtra: s.cdExtra, ataqueExtra: s.ataqueExtra,
          ...(s.usos ? { usos: s.usos, gastos: s.gastos || 0, recarga: s.recarga || 'longo', comEspaco: s.comEspaco || 'nao' } : {}) })),
        ...(extra.magias || []).map(g => {
          const d = U.detalhesMagia(g.texto), aj = (extra.ajustes || {})[g.nome] || {}; // aj: o que o jogador mudou no Firecast
          const lista = aj.efeitos || U.efeitosDaMagia(g);
          const efeitos = lista.map(x => el('efeito', { dados: x.dados, tipo: x.tipo, cura: x.cura ? 1 : '',
            modificador: x.modificador ? 1 : '', porCirculo: x.porCirculo, aCada: x.aCada, nota: x.nota }));
          return el('magia', { nome: g.nome, nivel: Math.min(9, g.nivel || 0), preparada: g.marcada && g.nivel ? 1 : '', tempo: g.tempo, alcance: g.alcance,
            componentes: U.fmtComp(g.comp), duracao: g.dur, ataque: d.ataque, resistencia: d.resistencia, origem: g.origem,
            concentra: marca(aj.conc, g.conc), ritual: marca(aj.ritual, g.ritual) }, efeitos.join('') + txt(U.descricaoMagia(g, lista)));
        })
      ], h ? { classe: f.classe, habilidade: h, cd: 8 + calc.pb + U.mod(f.atributos[h]), ataque: U.sinal(calc.pb + U.mod(f.atributos[h])) } : {}),
      bloco('textos', Object.entries(textos).filter(([, v]) => v).map(([nome, v]) => el('texto', { nome }, txt(v)))),
      el('criador', {}, txt(JSON.stringify(extra.dadosCriador || {})))
    ];
    return '<?xml version="1.0" encoding="UTF-8"?>\n<fichaAedrim versao="4">\n  ' + partes.join('\n  ') + '\n</fichaAedrim>\n';
  }

  const ehAedrim = doc => doc.documentElement && doc.documentElement.tagName === 'fichaAedrim';

  /** Devolve { ficha, magias, criador }, como FichaFirecast.importar. */
  function importar(doc) {
    const r = doc.documentElement;
    const um = (pai, tag) => pai ? [...pai.children].find(c => c.tagName === tag) || null : null;
    const todos = (pai, tag) => pai ? [...pai.children].filter(c => c.tagName === tag) : [];
    const a = (e, k) => e ? (e.getAttribute(k) ?? '') : '';
    const num = v => Number(String(v).replace(',', '.')) || 0;

    let criador = null;
    try { const c = um(r, 'criador'); if (c) criador = JSON.parse(c.textContent); } catch (e) { criador = null; }
    if (criador && !Object.keys(criador).length) criador = null; // ficha feita direto no Firecast

    const versao = Number(a(r, 'versao')) || 1;
    const p = um(r, 'personagem'), c = um(r, 'combate'), cj = um(r, 'conjuracao'), mo = um(r, 'moedas');
    const profs = a(um(r, 'salvaguardas'), 'proficientes').split(/\s+/);
    const pers = todos(um(r, 'pericias'), 'pericia');
    const niveis = Object.fromEntries(pers.map(e => [a(e, 'id'), num(a(e, 'nivel'))]));
    const bonus = Object.fromEntries(pers.filter(e => e.hasAttribute('bonus')).map(e => [a(e, 'id'), num(a(e, 'bonus'))]));
    const bonusSalva = Object.fromEntries(todos(um(r, 'salvaguardas'), 'salvaguarda').filter(e => num(a(e, 'bonus'))).map(e => [a(e, 'id'), num(a(e, 'bonus'))]));
    const t = Object.fromEntries(todos(um(r, 'textos'), 'texto').map(e => [a(e, 'nome'), e.textContent]));
    const cl = U.separaClasse(t.classe);
    const ficha = {
      nome: a(p, 'nome'), jogador: a(p, 'jogador'), raca: a(p, 'raca'), antecedente: a(p, 'antecedente'), alinhamento: a(p, 'alinhamento'),
      ...U.lerClasse(a(p, 'classes'), a(c, 'dadosVida')), xp: U.xpNum(a(p, 'xp')), profArquivo: a(c, 'proficiencia'),
      idade: a(p, 'idade'), altura: a(p, 'altura'), peso: a(p, 'peso'),
      atributos: Object.fromEntries(ATRIBUTOS.map(k => [k, num(a(um(r, 'atributos'), k)) || 10])),
      salvaguardas: Object.fromEntries(ATRIBUTOS.map(k => [k, profs.includes(k)])),
      ...(versao >= 4 ? { salvaguardasBonus: bonusSalva } : {}),
      pericias: Object.fromEntries(Object.entries(U.PER_FC).map(([nome, id]) => [nome, niveis[id] || 0])),
      ...(Object.keys(bonus).length ? { periciasBonus: Object.fromEntries(Object.entries(U.PER_FC).filter(([, id]) => bonus[id]).map(([nome, id]) => [nome, bonus[id]])) } : {}),
      ca: num(a(c, 'ca')) || 10, deslocamento: a(c, 'deslocamento') ? a(c, 'deslocamento').replace('.', ',') + ' m' : '',
      pvAtual: num(a(c, 'pv')), pvMax: num(a(c, 'pvMax')), pvMaxAjuste: a(c, 'pvMaxAjuste') || null, pvTemp: num(a(c, 'pvTemp')), dadosVida: a(c, 'dadosVida'), inspiracao: a(c, 'inspiracao') === '1',
      habConjuracao: a(cj, 'habilidade'), moedas: Object.fromEntries(['pc', 'pp', 'pe', 'po', 'pl'].map(k => [k, num(a(mo, k))])),
      ataques: todos(um(r, 'ataques'), 'ataque').map(e => U.textoAtaque(a(e, 'nome'), a(e, 'ataque'), a(e, 'dano'), a(e, 'tipo'), a(e, 'propriedades'))).join('\n'),
      idiomas: t.idiomas || '', equipamento: t.equipamento || '', caracRaca: t.raca || '', caracClasse: cl.caracClasse, caracTalentos: t.talentos || '',
      caracteristicas: t.tracos || '', ...(cl.proficiencias !== null ? { proficiencias: cl.proficiencias } : {}),
      tracosPersonalidade: t.personalidade || '', ideais: t.ideais || '', vinculos: t.vinculos || '', defeitos: t.fraquezas || '',
      historia: t.historia || '', ...U.separaAnotacoes(t.anotacoes)
    };
    const esp = todos(cj, 'espacos');
    if (esp.length) {
      ficha.espacos = Array(9).fill(0); ficha.espacosGastos = {};
      esp.forEach(e => { const n = num(a(e, 'circulo')); if (n < 1 || n > 9) return; ficha.espacos[n - 1] = num(a(e, 'total')); const g = num(a(e, 'gastos')); if (g) ficha.espacosGastos[n] = g; });
    }
    if (um(r, 'armaduras')) ficha.defesas = todos(um(r, 'armaduras'), 'defesa').filter(e => a(e, 'nome') !== DEFESA_SITE).map(e => ({ nome: a(e, 'nome'), tipo: a(e, 'tipo') || 'outro', ca: a(e, 'ca'),
      peso: a(e, 'peso'), emUso: a(e, 'emUso') === '1', semArmadura: a(e, 'semArmadura') === '1', furtDesv: a(e, 'furtividade') === 'desvantagem' }));
    if (versao >= 4) {
      ficha.dadosVidaGastos = U.lerDados(a(c, 'dadosVidaGastos'));
      ficha.recursos = todos(um(r, 'recursos'), 'recurso').map(e => ({ nome: a(e, 'nome').trim(), max: num(a(e, 'max')), gastos: num(a(e, 'gastos')), curto: a(e, 'curto'), longo: a(e, 'longo'), dado: a(e, 'rolar'), proprio: a(e, 'proprio') === '1', texto: e.textContent,
        // da ficha 1.17.0: só entram quando vêm no arquivo
        ...(num(a(e, 'duracao')) > 0 ? { duracao: num(a(e, 'duracao')) } : {}), ...(['sim', 'nao'].includes(a(e, 'concentra')) ? { concentra: a(e, 'concentra') } : {}) }));
    }
    // Tesouros e carga: textos livres ("5 pp", "12,5"), guardados sem conversão para voltar iguais.
    const ts = um(r, 'tesouros'), cg = um(r, 'carga');
    if (ts) ficha.tesouros = todos(ts, 'tesouro').map(e => ({ nome: a(e, 'nome'), quantidade: a(e, 'quantidade'), valor: a(e, 'valor') }));
    if (cg) ficha.carga = Object.fromEntries(['peso', 'leve', 'maxima', 'extra', 'tamanho'].map(k => [k, a(cg, k)]));
    const pc = um(cj, 'pacto');
    if (pc) ficha.pacto = { total: num(a(pc, 'total')), nivel: num(a(pc, 'nivel')), gastos: num(a(pc, 'gastos')) };
    const sec = todos(cj, 'secundaria').map(e => Object.fromEntries(['id', 'nome', 'habilidade', 'cdExtra', 'ataqueExtra', 'usos', 'gastos', 'recarga', 'comEspaco'].map(k => [k, a(e, k)])));
    if (sec.length || versao >= 2) ficha.secundarias = sec;
    const magias = todos(cj, 'magia').map(e => ({ nome: a(e, 'nome').trim(), nivel: num(a(e, 'nivel')), marcada: a(e, 'preparada') === '1', texto: e.textContent,
      tempo: a(e, 'tempo'), alcance: a(e, 'alcance'), comp: a(e, 'componentes'), dur: a(e, 'duracao'),
      conc: a(e, 'concentra') ? a(e, 'concentra') === 'sim' : undefined,
      ritual: a(e, 'ritual') ? a(e, 'ritual') === 'sim' : undefined,
      efeitos: versao >= 3 ? todos(e, 'efeito').map(x => ({ dados: a(x, 'dados'), tipo: a(x, 'tipo'), cura: a(x, 'cura') === '1',
        modificador: a(x, 'modificador') === '1', porCirculo: a(x, 'porCirculo'), aCada: a(x, 'aCada'), nota: a(x, 'nota') })) : undefined, origem: (sec.find(s => s.id === a(e, 'origem')) || {}).nome || '' }));
    return { ficha, magias, criador, versao };
  }

  return { exportar, importar, ehAedrim };
})();
