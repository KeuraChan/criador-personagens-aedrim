/**
 * pdf.js — Geração da ficha em PDF.
 *
 * Usa a biblioteca jsPDF, que desenha o PDF direto no navegador (sem servidor).
 * Por que jsPDF e não window.print()?
 *   - O ambiente onde o site é aberto (artifact do Claude) bloqueia a janela de impressão.
 *   - Gerar o arquivo dá um PDF igual em qualquer navegador e com nome de arquivo próprio.
 *
 * Layout: cabeçalho (nome, classe, raça...), caixas de atributos, caixas de combate,
 * salvaguardas e perícias em 3 colunas e depois seções de texto corrido.
 * Medidas em milímetros numa folha A4 (210 × 297).
 *
 * Exposto como window.FichaPDF = { gerar }.
 */
window.FichaPDF = (function () {

  /**
   * Onde buscar a jsPDF, em ordem. A cópia local (js/vendor) vem primeiro para funcionar
   * sem internet e em redes que bloqueiam CDNs; o cdnjs fica como reserva.
   */
  const FONTES = ['js/vendor/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
  /** Promessa do carregamento em andamento: evita injetar o script duas vezes se o botão for clicado rápido. */
  let carregando = null;
  /** Injeta uma tag <script> e devolve uma Promise que resolve quando ela carregar. */
  const script = src => new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
  /**
   * Carrega a jsPDF sob demanda (só quando o jogador pede o PDF), para não pesar a abertura do site.
   * Tenta cada endereço de FONTES em sequência e para no primeiro que funcionar.
   */
  function carregar() {
    if (window.jspdf) return Promise.resolve();
    if (!carregando) carregando = FONTES.reduce((p, src) => p.then(() => window.jspdf ? null : script(src).catch(() => null)), Promise.resolve())
      .then(() => { if (!window.jspdf) { carregando = null; throw new Error('Não foi possível carregar o gerador de PDF.'); } });
    return carregando;
  }

  /**
   * Prepara o texto para o PDF. As fontes padrão do PDF (Helvetica/Times) só conhecem o alfabeto
   * WinAnsi (Latin-1): acentos do português funcionam, mas travessões, aspas curvas, marcadores e
   * símbolos não. Em vez de embutir uma fonte (o que deixaria o arquivo muito maior), troca esses
   * caracteres por equivalentes simples e remove o resto.
   */
  const limpa = s => String(s ?? '').replace(/[−–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '-').replace(/•/g, '*').replace(/…/g, '...').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');

  /**
   * Monta o PDF da ficha.
   * @param {object} f     a ficha (E.ficha), com os valores digitados pelo jogador
   * @param {object} calc  valores derivados de calcFicha() no app (modificadores, totais, grimório)
   * @returns {Promise<ArrayBuffer>} bytes do PDF, que o app entrega para download
   * Recebe os valores já calculados para que a regra de cálculo fique num só lugar (app.js).
   */
  async function gerar(f, calc) {
    await carregar();
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    // W = largura da página, M = margem; y é o "cursor" vertical que desce conforme desenhamos.
    const W = 210, M = 12; let y = M;
    const vermelho = [158, 31, 50];
    const novaPag = () => { doc.addPage(); y = M; };
    // Antes de desenhar algo de altura h, quebra a página se não couber (285 mm deixa espaço para o rodapé).
    const garante = h => { if (y + h > 285) novaPag(); };
    // Título de seção: texto vermelho com uma linha embaixo, no estilo da ficha oficial.
    const titulo = t => { garante(10); doc.setFont('times', 'bold'); doc.setFontSize(12); doc.setTextColor(...vermelho); doc.text(limpa(t), M, y + 4); doc.setDrawColor(...vermelho); doc.line(M, y + 5.5, W - M, y + 5.5); y += 9; doc.setTextColor(0); };
    // Parágrafo com quebra automática de linha (splitTextToSize) e de página.
    const par = (t, tam = 9) => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(tam);
      const linhas = doc.splitTextToSize(limpa(t), W - 2 * M);
      for (const l of linhas) { garante(4.2); doc.text(l, M, y + 3); y += 4.2; }
      y += 1;
    };

    // Cabeçalho: nome do personagem e uma linha com classe, raça, antecedente, alinhamento e livro extra.
    doc.setFont('times', 'bold'); doc.setFontSize(20); doc.setTextColor(...vermelho);
    doc.text(limpa(f.nome || 'Personagem sem nome'), M, y + 7); y += 10;
    doc.setTextColor(60); doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    const linha1 = [((window.textoClasses && window.textoClasses(f)) ? window.textoClasses(f) + ' (nível de personagem ' + f.nivel + ')' : `${f.classe}${f.subclasse ? ' (' + f.subclasse + ')' : ''} nível ${f.nivel}`), f.raca, f.antecedente, f.alinhamento, f.divindade ? 'Divindade: ' + f.divindade : '', f.livroExtra && f.livroExtra !== 'Nenhum' ? 'Livro extra: ' + f.livroExtra : '', f.jogador ? 'Jogador: ' + f.jogador : ''].filter(Boolean).join('  |  ');
    doc.splitTextToSize(limpa(linha1), W - 2 * M).forEach(l => { doc.text(l, M, y + 3); y += 4.5; });
    y += 2; doc.setTextColor(0);

    // atributos
    // Seis caixas de atributo lado a lado: largura útil menos 5 espaços de 3 mm, dividida por 6.
    const bw = (W - 2 * M - 5 * 3) / 6;
    calc.atributos.forEach((a, i) => {
      const x = M + i * (bw + 3);
      doc.setDrawColor(180); doc.roundedRect(x, y, bw, 20, 2, 2);
      doc.setFontSize(8); doc.setFont('helvetica', 'bold'); doc.text(limpa(a.nome.toUpperCase()), x + bw / 2, y + 4.5, { align: 'center' });
      doc.setFontSize(16); doc.text(a.modTxt, x + bw / 2, y + 12, { align: 'center' });
      doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.text(String(a.valor), x + bw / 2, y + 17.5, { align: 'center' });
    });
    y += 24;

    // Linha de caixas de combate (oito valores rápidos de consulta na mesa).
    const caixas = [['CA', f.ca], ['Iniciativa', calc.iniciativa], ['Deslocamento', f.deslocamento], ['PV máx.', window.pvMaximo ? window.pvMaximo(f) : f.pvMax], ['PV atuais', f.pvAtual], ['Dados de vida', f.dadosVida], ['Proficiência', calc.profTxt], ['Percepção passiva', calc.percepcaoPassiva]];
    const cw = (W - 2 * M - 7 * 2) / 8;
    caixas.forEach(([n, v], i) => {
      const x = M + i * (cw + 2);
      doc.roundedRect(x, y, cw, 14, 2, 2);
      doc.setFontSize(6.5); doc.setFont('helvetica', 'bold'); doc.text(limpa(n.toUpperCase()), x + cw / 2, y + 4, { align: 'center' });
      doc.setFontSize(11); doc.text(limpa(v), x + cw / 2, y + 10.5, { align: 'center' });
    });
    y += 18;

    // Salvaguardas e perícias em 3 colunas. Marcadores em texto porque ● e ◆ não existem em WinAnsi.
    titulo('Salvaguardas e perícias  ([x] proficiente, [M] meia, [E] especialização)');
    doc.setFontSize(8.5); doc.setFont('helvetica', 'normal');
    const itens = calc.salvaguardas.map(s => `${s.prof ? '[x]' : '[ ]'} ${s.totalTxt}  Salvaguarda de ${s.nome}`)
      .concat(calc.pericias.map(p => `${p.nivel === 2 ? '[E]' : p.nivel === 0.5 ? '[M]' : p.nivel ? '[x]' : '[ ]'} ${p.totalTxt}  ${p.nome} (${p.attrAbrev})`));
    const colW = (W - 2 * M) / 3, porCol = Math.ceil(itens.length / 3);
    itens.forEach((t, i) => {
      const c = Math.floor(i / porCol), r = i % porCol;
      doc.text(limpa(t), M + c * colW, y + 3 + r * 4);
    });
    y += porCol * 4 + 3;

    // Seções de texto. Só aparecem as que têm conteúdo, para a ficha de um guerreiro não ter blocos vazios de magia.
    // Recursos da classe e anotações ficam separados do bloco de magias (que traz CD e ataque mágico).
    if (calc.recursos) { titulo('Dados de vida e recursos'); par(calc.recursos); }
    if (f.magias) { titulo('Recursos da classe e anotações'); par(f.magias); }
    if (calc.conjuracao) { titulo('Magias'); par(`CD de magia ${calc.cdMagia} · Ataque mágico ${calc.ataqueMagia} · ${calc.conjuracao.split(' · ')[0]}`); }
    if (calc.espacos) { titulo('Espaços de magia'); par(calc.espacos); }
    if (calc.grimorio) { titulo('Lista de magias  ([P] preparada, [S] sempre preparada)'); par(calc.grimorio); }
    if (f.ataques) { titulo('Ataques'); par(f.ataques); }
    titulo('Proficiências e idiomas'); par(f.proficiencias + '\nIdiomas: ' + f.idiomas);
    titulo('Equipamento'); par(f.equipamento);
    par(`Moedas — PC ${f.moedas.pc}  PP ${f.moedas.pp}  PE ${f.moedas.pe}  PO ${f.moedas.po}  PL ${f.moedas.pl}`);
    // Características separadas como na ficha do Firecast; fichas antigas só têm o campo "caracteristicas".
    [['Características raciais', f.caracRaca], ['Características de classe', f.caracClasse], ['Talentos', f.caracTalentos],
      [f.caracRaca || f.caracClasse ? 'Antecedente e outras características' : 'Características e traços', f.caracteristicas]]
      .forEach(([t, txt]) => { if (txt) { titulo(t); par(txt, 8.5); } });
    titulo('Personalidade');
    par(`Traços: ${f.tracosPersonalidade || '-'}\nIdeais: ${f.ideais || '-'}\nVínculos: ${f.vinculos || '-'}\nDefeitos: ${f.defeitos || '-'}`);
    if (f.aparencia || f.historia) { titulo('Aparência e história'); par([f.aparencia, f.historia].filter(Boolean).join('\n\n')); }
    if (f.notas) { titulo('Notas'); par(f.notas); }

    // Rodapé com numeração em todas as páginas (feito no fim, quando já se sabe o total).
    const pags = doc.getNumberOfPages();
    for (let i = 1; i <= pags; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(120); doc.text(`Aedrim — ficha de personagem — ${i}/${pags}`, W / 2, 292, { align: 'center' }); }
    return doc.output('arraybuffer');
  }
  return { gerar };
})();
