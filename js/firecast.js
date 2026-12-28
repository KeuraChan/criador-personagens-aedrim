/**
 * firecast.js — Exportação e importação da ficha no formato XML do Firecast (ficha "D&D 5e").
 *
 * POR QUE ESTE FORMATO
 *   O Firecast guarda cada ficha como um banco de nós (NDB). O botão "Exportar" da ficha D&D 5e do
 *   Firecast gera um XML <database> e o botão "Importar" lê esse mesmo XML (NDB.importXML). Gerando o
 *   arquivo no mesmo formato, a ficha criada aqui pode ser importada direto no Firecast.
 *   Os nomes dos campos foram tirados do código da ficha oficial (github.com/rrpgfirecast/firecast,
 *   Plugins/Sheets/DnD5e) e de uma ficha real exportada pelo Firecast.
 *
 * COMO O NDB VIRA XML
 *   - Cada nó é um elemento; os valores do nó são ATRIBUTOS (ex.: <atributos forca="16" .../>).
 *   - Listas (recordList) são um elemento com filhos <item> (ex.: equipamentos/ataques/item).
 *   - Todo nó termina com um filho <__ndb__ id="N" t_campo="TIPO"> que informa o tipo de cada atributo:
 *       S = texto, I = inteiro, 6 = número, B = booleano.
 *     O nó raiz também leva idGenerator = maior id usado.
 *
 * DADOS EXTRAS DO CRIADOR
 *   O formato do Firecast não tem lugar para tudo que o criador usa (livro extra, ids de raça/classe,
 *   grimório completo). Esses dados vão num nó extra <criadorAedrim dados="{json}">. O Firecast
 *   guarda nós desconhecidos sem mexer neles, então ao reimportar aqui nada se perde.
 *   Uma ficha feita direto no Firecast (sem esse nó) também é aceita: os campos são lidos um a um.
 *
 * Exposto como window.FichaFirecast = { exportar, importar, ehFirecast, util }. "util" são as conversões
 * que ficha-aedrim.js (o XML simples da Ficha de Aedrim) também usa.
 */
window.FichaFirecast = (function () {
  /** Atributo do criador → nome do campo no Firecast. */
  const ATR_FC = { for: 'forca', des: 'destreza', con: 'constituicao', int: 'inteligencia', sab: 'sabedoria', car: 'carisma' };
  /** Perícia (nome em português) → campo no Firecast. */
  const PER_FC = {
    'Acrobacia': 'acrobacia', 'Adestrar Animais': 'adestrarAnimais', 'Arcanismo': 'arcanismo', 'Atletismo': 'atletismo',
    'Atuação': 'atuacao', 'Enganação': 'enganacao', 'Furtividade': 'furtividade', 'História': 'historia',
    'Intimidação': 'intimidacao', 'Intuição': 'intuicao', 'Investigação': 'investigacao', 'Medicina': 'medicina',
    'Natureza': 'natureza', 'Percepção': 'percepcao', 'Persuasão': 'persuasao', 'Prestidigitação': 'prestidigitacao',
    'Religião': 'religiao', 'Sobrevivência': 'sobrevivencia'
  };
  /**
   * Nível de perícia: o criador usa 0 / 0,5 (meia) / 1 / 2 (especialização);
   * o Firecast usa 0 / 1 / 2 / 3, onde 3 é a meia proficiência (ver templates.xml da ficha).
   */
  const NIVEL_FC = { 0: 0, 1: 1, 2: 2, 0.5: 3 };
  const NIVEL_DE_FC = { 0: 0, 1: 1, 2: 2, 3: 0.5 };
  /** Ícones que a ficha do Firecast mostra em cada caixinha de perícia (a ficha usa essas mesmas URLs). */
  const ICONE = {
    0: 'http://blob.firecast.com.br/blobs/RWKSJIFU_781555/checkbox1_unchecked.png',
    1: 'http://blob.firecast.com.br/blobs/MQFHLDSL_144272.png',
    2: 'http://blob.firecast.com.br/blobs/NLIQSGPU_2605567/checkbox1_double_checked.png',
    3: 'http://blob.firecast.com.br/blobs/HARRKEHM_2605564/checkbox1_half_checked.png'
  };
  const ICONE_SALV = { 0: 'http://blob.firecast.com.br/blobs/RBKNDVWO_2605563/checkbox2_unchecked.png', 1: 'http://blob.firecast.com.br/blobs/OLODVDPF_2605569/checkbox2_checked.png' };
  /** XP mínimo de cada nível (Livro do Jogador), para o campo "experiência" no formato "atual/próximo". */
  const XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
  /** Nomes dos campos de recarga dos contadores, já codificados como o Firecast faz (__EHEX_ + hexadecimal). */
  const RESET_CURTO = '__EHEX_72657365747344657363616E736F20437572746F'; // "resetsDescanso Curto"
  const RESET_LONGO = '__EHEX_72657365747344657363616E736F204C6F6E676F'; // "resetsDescanso Longo"

  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\r?\n/g, '&#10;');
  const sinal = n => (n >= 0 ? '+' : '') + n;
  const mod = v => Math.floor(((Number(v) || 10) - 10) / 2);
  /** Número no padrão brasileiro, como o Firecast grava ("10,5"). */
  const br = n => String(n).replace('.', ',');

  /**
   * Monta um nó NDB. Cada valor é [valor, tipo]; valores vazios são omitidos (o Firecast faz o mesmo).
   * O id é atribuído na hora de serializar, para ficar sequencial no arquivo inteiro.
   */
  const no = (tag, valores = {}, filhos = []) => ({ tag, valores, filhos });
  const S = v => [v, 'S'], I = v => [v, 'I'], N = v => [v, '6'], B = v => [v ? 'True' : 'False', 'B'];

  /** Serializa a árvore de nós. "ctx.id" é o contador global de ids do NDB. */
  function serial(n, ctx, raiz) {
    const vals = Object.entries(n.valores).filter(([, v]) => v[0] !== '' && v[0] !== undefined && v[0] !== null);
    const meuId = ++ctx.id;
    const filhos = n.filhos.map(f => serial(f, ctx, false)).join('');
    const tipos = vals.map(([k, v]) => ` t_${k}="${v[1]}"`).join('');
    const ndb = `<__ndb__ id="${meuId}"${raiz ? ` idGenerator="${ctx.max}"` : ''}${tipos}/>`;
    return `<${n.tag}${vals.map(([k, v]) => ` ${k}="${esc(v[0])}"`).join('')}>${filhos}${ndb}</${n.tag}>`;
  }
  /** Conta os nós para preencher idGenerator do nó raiz antes de serializar. */
  const conta = n => 1 + n.filhos.reduce((t, f) => t + conta(f), 0);

  /**
   * Lê "Rapieira: +6 para acertar, 1d8 perfurante +3 — Acuidade" (texto que o criador gera em Ataques)
   * e devolve os campos de ataque do Firecast. Aceita também o que textoAtaque escreve, com o bônus já no
   * dano ("1d8+3 perfurante"). Linhas que não seguem nenhum dos dois padrões viram só o nome.
   */
  function lerAtaque(linha) {
    const m = linha.match(/^(.+?):\s*([+-]\d+) para acertar,\s*(\S+)\s+(\S+)\s+([+-]\d+)(?:\s*\(verifique a proficiência\))?(?:\s*—\s*(.*))?$/);
    const alcance = props => /distância|munição|arremesso/i.test(props || '') ? 'Distância' : 'Corpo-a-corpo';
    if (!m) {
      const s = linha.match(/^(.+?):\s*(?:([+-]?\d+) para acertar)?(?:,\s*)?(\d\S*)?\s*(.*?)(?:\s*—\s*(.*))?$/);
      if (!s || !(s[2] || s[3])) return { nome: linha.trim() };
      return { nome: s[1].trim(), ataque: s[2] || '', dano: s[3] || '', tipo: s[4], propriedades: s[5] || '', alcance: alcance(s[5]) };
    }
    return { nome: m[1].trim(), ataque: m[2], dano: m[3] + (Number(m[5]) ? m[5] : ''), tipo: m[4], propriedades: m[6] || '', alcance: alcance(m[6]) };
  }

  /**
   * Gera o XML do Firecast.
   * @param {object} f     a ficha (E.ficha)
   * @param {object} calc  valores calculados (calcFicha do app)
   * @param {object} extra { magias:[{nome,nivel,tempo,alcance,comp,dur,texto,marcada}], dv, dadosCriador }
   * @returns {string} XML pronto para "Importar" na ficha D&D 5e do Firecast
   */
  // Marcadores que separam proficiências e características dentro de caracteristicasClasse (lidos de volta na importação).
  const MARCA_PROF = '°PROFICIÊNCIAS°', MARCA_CLASSE = '°CARACTERÍSTICAS DE CLASSE°';
  const juntaClasse = f => [f.proficiencias && MARCA_PROF + '\n' + f.proficiencias, f.caracClasse && MARCA_CLASSE + '\n' + f.caracClasse].filter(Boolean).join('\n\n');
  /** Desfaz juntaClasse. Texto sem marcadores (ficha feita à mão no Firecast) fica todo como característica de classe. */
  function separaClasse(t) {
    const m = String(t || '').match(/^°PROFICIÊNCIAS°\n([\s\S]*?)(?:\n\n°CARACTERÍSTICAS DE CLASSE°\n([\s\S]*))?$/);
    if (m) return { proficiencias: m[1], caracClasse: m[2] || '' };
    const c = String(t || '').match(/^°CARACTERÍSTICAS DE CLASSE°\n([\s\S]*)$/);
    return { proficiencias: null, caracClasse: c ? c[1] : String(t || '') };
  }

  /** História e aparência num texto só. */
  const juntaHistoria = f => [f.historia, f.aparencia && 'Aparência: ' + f.aparencia].filter(Boolean).join('\n\n');
  /** Recursos da classe e notas num texto só, com os marcadores que separaAnotacoes lê de volta. */
  const juntaAnotacoes = f => [f.magias && '°RECURSOS DA CLASSE°\n' + f.magias, f.notas && (f.magias ? '°NOTAS°\n' : '') + f.notas].filter(Boolean).join('\n\n');
  /** Desfaz o texto das anotações: "°RECURSOS DA CLASSE°" volta para o campo de recursos e "°NOTAS°" para as notas. */
  function separaAnotacoes(t) {
    const m = String(t || '').match(/^°RECURSOS DA CLASSE°\n([\s\S]*?)(?:\n\n°NOTAS°\n([\s\S]*))?$/);
    return m ? { magias: m[1], notas: m[2] || '' } : { notas: String(t || '') };
  }

  function exportar(f, calc, extra) {
    const pb = calc.pb, nivel = Number(f.nivel) || 1;
    const at = f.atributos;
    // ----- atributos e modificadores (a ficha do Firecast guarda também a versão em texto "+2")
    const atributos = {};
    Object.entries(ATR_FC).forEach(([id, fc]) => {
      const m = mod(at[id]);
      atributos[fc] = I(Number(at[id]) || 10); atributos['mod' + fc] = N(m); atributos['mod' + fc + 'str'] = S(sinal(m));
    });
    // ----- perícias: nível, bônus total e ícone
    const pericias = {};
    calc.pericias.forEach(p => {
      const k = PER_FC[p.nome]; if (!k) return;
      const n = NIVEL_FC[p.nivel] ?? 0;
      if (n) pericias[k] = N(n);
      pericias[k + 'Icon'] = S(ICONE[n]);
      pericias['bonus' + k] = N(Number(p.totalTxt)); pericias['bonus' + k + 'str'] = S(p.totalTxt);
    });
    // ----- salvaguardas ("resistencias" no Firecast)
    const resist = {};
    calc.salvaguardas.forEach(s => {
      const k = ATR_FC[s.id];
      if (s.prof) resist[k] = N(1);
      resist[k + 'Icon'] = S(ICONE_SALV[s.prof ? 1 : 0]);
      resist['bonus' + k] = N(Number(s.totalTxt)); resist['bonus' + k + 'str'] = S(s.totalTxt);
    });
    // ----- defesa: o Firecast calcula CA = 10 + soma das defesas ativas + Des. Um item com o bônus
    // que falta reproduz exatamente a CA calculada pelo criador.
    const bonusCA = (Number(f.ca) || 10) - 10 - mod(at.des);
    const defesas = no('defesas', {}, [no('item', { nome: S('Defesa calculada no criador'), caBonus: S(sinal(bonusCA)), active: B(true), typeEnum: S('other') })]);
    // ----- ataques
    const ataques = no('ataques', {}, String(f.ataques || '').split('\n').filter(l => l.trim()).map(l => {
      const a = lerAtaque(l);
      return no('item', { nome: S(a.nome), ataque: S(a.ataque), dano: S(a.dano), tipo: S(a.tipo), alcance: S(a.alcance), propriedades: S(a.propriedades) });
    }));
    // ----- magias: listas magias.magias.nivel0 ... nivel9; "marcacao" é a caixinha de preparada
    const porNivel = Array.from({ length: 10 }, () => []);
    (extra.magias || []).forEach(m => porNivel[Math.min(9, m.nivel || 0)].push(m));
    const listas = porNivel.map((l, i) => no('nivel' + i, {}, l.map(m => {
      const auto = detalhesMagia(m.texto);
      return no('item', {
        nome: S(m.nome), tempoDeFormulacao: S(m.tempo), alcance: S(m.alcance), componentes: S(fmtComp(m.comp)), duracao: S(m.dur),
        ataque: S(auto.ataque), resistencia: S(auto.resistencia), damageType: S(auto.dano ? 'Dano' : 'Sem dano'), damageValue: S(auto.dano),
        descricao: S(descricaoMagia(m)), ...(i > 0 ? { marcacao: B(!!m.marcada) } : {})
      });
    })));
    // Espaços por círculo, explícitos: total e quantos já foram gastos (campos espacosTotaisN / espacosGastosN).
    const espacos = {};
    (extra.espacos || []).forEach((q, i) => { if (q) { espacos['espacosTotais' + (i + 1)] = S(String(q)); espacos['espacosGastos' + (i + 1)] = S(String((extra.gastos || {})[i + 1] || 0)); } });
    const h = f.habConjuracao;
    const magias = no('magias', {
      classeConjuradora: S(h ? f.classe : ''), habilidadeDeConjuracao: S(h || ''),
      cdDaMagia: S(h ? String(8 + pb + mod(at[h])) : ''), ...(h ? { bonusAtaque: N(pb + mod(at[h])) } : {}), bonusAtaqueSTR: S(h ? sinal(pb + mod(at[h])) : ''), ...espacos
    }, [no('magias', {}, listas)]);
    // ----- contador de dados de vida, como na ficha de exemplo do Firecast
    const contadores = no('contadores', {}, [no('item', {
      name: S('Dados de Vida'), barColor: S('red'), valCur: N(nivel), valMax: I(nivel), valMaxPrev: N(nivel), valPrev: N(nivel),
      rolagem: S(`1d${extra.dv || 8}${sinal(mod(at.con))}`), selectedResetTime: S('Descanso Longo'), selectedResetVal: S('Recupera Metade (⌃)'),
      [RESET_CURTO]: S('Não Muda'), [RESET_LONGO]: S('Recupera Metade (⌃)')
    })]);

    const m = f.moedas || {};
    const raiz = no('database', {
      nome: S(f.nome), nomeDoJogador: S(f.jogador), raca: S(f.raca), antecedentes: S(f.antecedente), tendencia: S(f.alinhamento),
      classeENivel: S((window.textoClasses && window.textoClasses(f)) || `${f.classe} ${nivel}${f.subclasse ? ' (' + f.subclasse + ')' : ''}`), // multiclasse: "Guerreiro 3 / Mago 2"
      CA: N(Number(f.ca) || 10), caEquip: N(bonusCA), iniciativa: S(calc.iniciativa), deslocamento: S(br(String(f.deslocamento || '').replace(/\s*m$/, ''))),
      PV: S(f.pvAtual), PVMax: S(f.pvMax), PVTemporario: S(f.pvTemp || ''), DadosDeVida: S(f.dadosVida), DadosDeVidaTotal: S(f.dadosVida),
      bonusProficiencia: S(calc.profTxt), sabedoriaPassiva: S(calc.percepcaoPassiva), idiomas: S(f.idiomas), inspiracao: B(!!f.inspiracao),
      critChance: I(20)
    }, [
      no('atributos', atributos),
      no('pericias', pericias),
      no('resistencias', resist),
      // Mesma divisão das fichas de exemplo do Firecast: Raça, Classe (com as proficiências no topo,
      // como as fichas da mesa fazem), Talentos, e "Características e Traços" (antecedente, devoção, CA).
      no('caracteristicas', {
        caracteristicasRaca: S(f.caracRaca), caracteristicasClasse: S(juntaClasse(f)), caracteristicasTalentos: S(f.caracTalentos),
        caracteristicasETracoes: S(f.caracteristicas),
        tracosPersonalidade: S(f.tracosPersonalidade), ideais: S(f.ideais), vinculos: S(f.vinculos), fraquezas: S(f.defeitos),
        idade: S(f.idade), altura: S(f.altura), peso: S(f.peso)
      }),
      no('historia', { texto: S(juntaHistoria(f)) }),
      no('equipamento', { outros: S(f.equipamento) }, [no('dinheiro', { pc: S(m.pc), pp: S(m.pp), pe: S(m.pe), po: S(m.po), pl: S(m.pl) })]),
      no('equipamentos', {}, [defesas, ataques]),
      magias,
      no('experiencia', { valor: S(`${Number(f.xp) || 0}/${XP[Math.min(19, nivel)] ?? ''}`) }),
      // Recursos da classe ficam fora da lista de magias: vão para as anotações, antes das notas do jogador.
      // Com marcadores °...° (o mesmo estilo das fichas da mesa) para a importação separar os dois campos de novo.
      no('outros', { anotacoes: S(juntaAnotacoes(f)) }),
      contadores,
      no('criadorAedrim', { versao: S('1'), dados: S(JSON.stringify(extra.dadosCriador || {})) })
    ]);
    const ctx = { id: 0, max: conta(raiz) };
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + serial(raiz, ctx, true);
  }

  /**
   * Descrição completa da magia no mesmo padrão das fichas do Firecast (ver o exemplo de nível alto):
   * nome em maiúsculas, círculo e escola, tempo, alcance, componentes, duração e depois o texto.
   * Assim o botão 💬 do Firecast mostra a magia inteira no chat, sem precisar abrir o livro.
   */
  /** Componentes no padrão do livro: "VSM" (como vem do SRD) vira "V, S, M". */
  const fmtComp = c => /^[VSM]+$/.test(String(c || '')) ? c.split('').join(', ') : (c || '');
  function descricaoMagia(m) {
    if (m.bruta) return m.texto; // magia que veio do Firecast: a descrição já está no padrão dele
    const escola = String(m.escola || '').toLowerCase();
    return [
      String(m.nome || '').toUpperCase(),
      (m.nivel ? `${m.nivel}° nível de ${escola}` : `Truque de ${escola}`) + (m.ritual ? ' (ritual)' : ''),
      m.tempo && 'Tempo de Conjuração: ' + m.tempo, m.alcance && 'Alcance: ' + m.alcance,
      m.comp && 'Componentes: ' + fmtComp(m.comp), m.dur && 'Duração: ' + m.dur, m.texto
    ].filter(Boolean).join('\n');
  }
  /**
   * Lê do texto da magia o tipo de ataque, a salvaguarda e o primeiro dano, para preencher os campos
   * de rolagem do Firecast. É uma leitura simples por palavras-chave; o jogador pode ajustar no Firecast.
   */
  function detalhesMagia(texto) {
    const t = String(texto || '');
    const ataque = /ataque (?:de magia )?(?:à|a) distância/i.test(t) ? 'Ataque a Distância' : /ataque (?:de magia )?corpo[- ]a[- ]corpo/i.test(t) ? 'Ataque Corpo-a-Corpo' : 'Sem ataque';
    const r = t.match(/(?:teste de resistência|salvaguarda) de (Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)/i);
    const d = t.match(/(\d+d\d+(?:\s*\+\s*\d+)?)\s+(?:de\s+)?dano/i) || t.match(/sofre\s+(\d+d\d+)/i);
    return { ataque, resistencia: r ? r[1][0].toUpperCase() + r[1].slice(1).toLowerCase() : 'Nenhum', dano: d ? d[1].replace(/\s+/g, '') : '' };
  }

  /** Tipos de dano como a Ficha de Aedrim os escreve; "contundente" e "concussão" são o mesmo tipo. */
  const TIPOS_DANO = 'ácido|concussão|contundente|cortante|elétrico|energia|fogo|frio|necrótico|perfurante|psíquico|radiante|trovejante|veneno';
  const nomeTipo = s => ({ contundente: 'concussão' })[s.toLowerCase()] || s.toLowerCase();
  /**
   * Danos e curas que dá para ler na descrição, para a Ficha de Aedrim: uma linha para cada rolagem.
   * @returns {{dados,tipo,cura,modificador,porCirculo,aCada}[]}
   */
  function efeitosMagia(texto) {
    const t = String(texto || ''), junta = s => s.replace(/\s+/g, '');
    const frases = t.split(/[.\n]/), semCirculo = frases.filter(x => !/aumenta|acima d/i.test(x)).join('.');
    const linha = o => ({ dados: '', tipo: '', cura: false, modificador: false, porCirculo: '', aCada: '', ...o });
    const reDano = new RegExp(`(\\d+d\\d+(?:\\s*\\+\\s*\\d+)?)\\s+(?:pontos )?(?:de )?dano(?: (?:de |do tipo )?(${TIPOS_DANO}))?`, 'gi');
    const danos = [...semCirculo.matchAll(reDano)].map(m => ({ m, l: linha({ dados: junta(m[1]), tipo: m[2] ? nomeTipo(m[2]) : '' }) }));
    const r = [];
    const base = detalhesMagia(t).dano;
    if (base) {
      const k = danos.findIndex(x => x.l.dados === base);
      r.push(k < 0 ? linha({ dados: base }) : danos[k].l);
      // "2d8 de dano de concussão e 4d6 de dano de frio": causados juntos, cada um com a sua rolagem
      for (let i = k; k >= 0 && danos[i + 1]; i++) {
        const fim = danos[i].m.index + danos[i].m[0].length;
        if (!/^,? e (?:mais )?$/.test(semCirculo.slice(fim, danos[i + 1].m.index))) break;
        r.push(danos[i + 1].l);
      }
    } else {
      // "recupera pontos de vida iguais a 1d8 + seu modificador de habilidade de conjuração", "dano de energia igual a 1d8 + ..."
      const c = semCirculo.match(new RegExp(`(recuper|cura|dano(?: (?:de )?(${TIPOS_DANO}))?)[^.]*?(\\d+d\\d+(?:\\s*\\+\\s*\\d+)?)([^.]*modificador de habilidade de conjuração)?`, 'i'));
      if (c) r.push(linha({ dados: junta(c[3]), tipo: c[2] ? nomeTipo(c[2]) : '', cura: /^(recuper|cura)/i.test(c[1]), modificador: !!c[4] }));
    }
    // "o dano de frio aumenta em 1d6 para cada dois níveis de espaço acima do 2º": dados a mais e de quantos em quantos círculos
    const f = frases.map(x => ({ x, m: x.match(/(\d+d\d+).*?para cada (dois |três )?.*?acima d/i) })).find(y => y.m);
    if (f) {
      const tipo = (f.x.match(new RegExp(`dano (?:de )?(${TIPOS_DANO})`, 'i')) || [])[1];
      let alvo = tipo && r.find(l => l.tipo === nomeTipo(tipo));
      if (!alvo && tipo) { alvo = danos.map(x => x.l).find(l => l.tipo === nomeTipo(tipo)); if (alvo) r.push(alvo); }
      if (!alvo) { // sem dano escrito como tal (Sono: "Role 5d8"), valem os primeiros dados do texto
        const p = frases.filter(x => !/aumenta|acima d/i.test(x)).find(x => /\d+d\d+/.test(x)) || '';
        alvo = r[0] || linha({ dados: (p.match(/\d+d\d+/) || [''])[0], cura: /recuper|restaur/i.test(p) });
        if (!r.length) r.push(alvo);
      }
      alvo.porCirculo = f.m[1]; alvo.aCada = /dois/i.test(f.m[2] || '') ? '2' : f.m[2] ? '3' : '1';
    }
    return r;
  }

  /**
   * "Guerreiro 3 (Mestre de Batalha)" → classe, nível, subclasse.
   * Sem número (ex.: só "Guerreiro"), o nível vem da quantidade de dados de vida ("3d10" → 3).
   */
  function lerClasse(texto, dadosVida) {
    if (texto.includes('/')) { // multiclasse "Guerreiro 3 / Mago 2 (Evocação)": o nível do personagem é a soma
      const partes = texto.split('/').map(p => lerClasse(p.trim(), ''));
      return { ...partes[0], nivel: partes.reduce((t, p) => t + p.nivel, 0) };
    }
    const m = texto.match(/^(.*?)\s*(\d+)?\s*(?:\((.*)\))?\s*$/) || [];
    return { classe: (m[1] || texto).trim(), nivel: Number(m[2]) || Number(String(dadosVida).split('d')[0]) || 1, subclasse: m[3] || '' };
  }
  /** Inverso de lerAtaque: monta a linha de ataque da ficha a partir dos campos separados. */
  function textoAtaque(nome, ataque, dano, tipo, propriedades) {
    const golpe = [ataque && ataque + ' para acertar', [dano, tipo].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    return nome + (golpe && ': ' + golpe) + (propriedades ? ' — ' + propriedades : '');
  }

  /** Verdadeiro se o texto for um XML do Firecast (raiz <database>). */
  const ehFirecast = doc => doc.documentElement && doc.documentElement.tagName === 'database';

  /**
   * Lê um XML do Firecast.
   * @param {Document} doc XML já interpretado
   * @returns {{ ficha:object, magias:{nome,nivel,marcada}[], criador:object|null }}
   *   ficha: campos no formato do criador; criador: dados extras do nó criadorAedrim, se houver.
   */
  function importar(doc) {
    const r = doc.documentElement;
    // Filho direto com o nome dado. Usa o ÚLTIMO, porque fichas do Firecast às vezes repetem
    // "pericias"/"resistencias" e a versão mais recente fica no fim (ver ficha de exemplo).
    const filho = (el, nome) => el ? [...el.children].filter(c => c.tagName === nome).pop() || null : null;
    const a = (el, k) => el ? (el.getAttribute(k) ?? '') : '';
    const num = v => Number(String(v).replace(',', '.')) || 0;

    let criador = null;
    try { const c = filho(r, 'criadorAedrim'); if (c) criador = JSON.parse(a(c, 'dados')); } catch (e) { criador = null; }

    const atr = filho(r, 'atributos'), per = filho(r, 'pericias'), res = filho(r, 'resistencias');
    const car = filho(r, 'caracteristicas'), eq = filho(r, 'equipamento'), din = filho(eq, 'dinheiro');
    const atributos = {}, salvaguardas = {}, pericias = {};
    Object.entries(ATR_FC).forEach(([id, fc]) => { atributos[id] = num(a(atr, fc)) || 10; salvaguardas[id] = num(a(res, fc)) === 1; });
    Object.entries(PER_FC).forEach(([nome, fc]) => { pericias[nome] = NIVEL_DE_FC[num(a(per, fc))] ?? 0; });

    const cn = a(r, 'classeENivel');
    const xp = a(filho(r, 'experiencia'), 'valor').split('/')[0];
    const ataques = [...(filho(filho(r, 'equipamentos'), 'ataques')?.children || [])].filter(i => i.tagName === 'item')
      .map(i => textoAtaque(a(i, 'nome'), a(i, 'ataque'), a(i, 'dano'), a(i, 'tipo'), a(i, 'propriedades'))).join('\n');

    const mag = filho(r, 'magias'), listas = filho(mag, 'magias');
    const magias = [];
    for (let n = 0; n <= 9; n++) [...(filho(listas, 'nivel' + n)?.children || [])].filter(i => i.tagName === 'item')
      .forEach(i => magias.push({ nome: a(i, 'nome').trim(), nivel: n, marcada: a(i, 'marcacao') === 'True', texto: a(i, 'descricao'),
        tempo: a(i, 'tempoDeFormulacao'), alcance: a(i, 'alcance'), comp: a(i, 'componentes'), dur: a(i, 'duracao') }));
    // Espaços: "Total"/"Gasto" são os textos de exemplo que a ficha do Firecast mostra quando o campo está vazio.
    const espacos = [], gastos = {};
    for (let n = 1; n <= 9; n++) { espacos.push(num(a(mag, 'espacosTotais' + n))); const g = num(a(mag, 'espacosGastos' + n)); if (g) gastos[n] = g; }

    const cl = separaClasse(a(car, 'caracteristicasClasse'));
    const ficha = {
      nome: a(r, 'nome'), jogador: a(r, 'nomeDoJogador'), raca: a(r, 'raca'), antecedente: a(r, 'antecedentes'), alinhamento: a(r, 'tendencia'),
      ...lerClasse(cn, a(r, 'DadosDeVida')), xp: num(xp),
      atributos, salvaguardas, pericias,
      ca: num(a(r, 'CA')) || 10, deslocamento: a(r, 'deslocamento') ? a(r, 'deslocamento').replace('.', ',') + ' m' : '',
      pvMax: num(a(r, 'PVMax')), pvAtual: num(a(r, 'PV')), pvTemp: num(a(r, 'PVTemporario')), dadosVida: a(r, 'DadosDeVida'),
      inspiracao: a(r, 'inspiracao') === 'True', habConjuracao: a(mag, 'habilidadeDeConjuracao'),
      idiomas: a(r, 'idiomas'), ataques,
      caracRaca: a(car, 'caracteristicasRaca'), caracClasse: cl.caracClasse, caracTalentos: a(car, 'caracteristicasTalentos'),
      caracteristicas: a(car, 'caracteristicasETracoes'),
      ...(cl.proficiencias !== null ? { proficiencias: cl.proficiencias } : {}),
      tracosPersonalidade: a(car, 'tracosPersonalidade'), ideais: a(car, 'ideais'), vinculos: a(car, 'vinculos'), defeitos: a(car, 'fraquezas'),
      idade: a(car, 'idade'), altura: a(car, 'altura'), peso: a(car, 'peso'),
      historia: a(filho(r, 'historia'), 'texto'), equipamento: a(eq, 'outros'), ...separaAnotacoes(a(filho(r, 'outros'), 'anotacoes')),
      moedas: { pc: num(a(din, 'pc')), pp: num(a(din, 'pp')), pe: num(a(din, 'pe')), po: num(a(din, 'po')), pl: num(a(din, 'pl')) }
    };
    if (espacos.some(Boolean)) { ficha.espacos = espacos; ficha.espacosGastos = gastos; }
    return { ficha, magias, criador };
  }

  return { exportar, importar, ehFirecast,
    util: { PER_FC, XP, esc, mod, sinal, br, fmtComp, lerAtaque, textoAtaque, lerClasse, juntaClasse, separaClasse, separaAnotacoes, juntaAnotacoes, juntaHistoria, descricaoMagia, detalhesMagia, efeitosMagia } };
})();
