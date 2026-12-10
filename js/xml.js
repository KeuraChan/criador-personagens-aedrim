/**
 * xml.js — Exportação e importação da ficha em XML.
 *
 * Por que um formato próprio e "tipado"?
 *   A ficha é um objeto JavaScript (textos, números, booleanos, listas e objetos aninhados).
 *   Um XML comum perde o tipo: "10" volta como texto e uma lista de um item vira um objeto.
 *   Por isso cada elemento leva o atributo t com o tipo original:
 *     t="o" objeto · t="a" lista · t="s" texto · t="n" número · t="b" booleano
 *   Assim a importação recria exatamente o mesmo objeto que foi exportado, sem precisar
 *   de um esquema fixo: um campo novo na ficha já é exportado e importado sem mexer aqui.
 *
 * Exemplo:
 *   <personagemAedrim versao="1">
 *     <nome t="s">Morwen</nome>
 *     <nivel t="n">3</nivel>
 *     <pericias t="o"><Percepção t="n">1</Percepção></pericias>
 *   </personagemAedrim>
 *
 * Chaves que não são nomes XML válidos (ex.: começam com número ou têm espaço) viram
 * <campo k="chave original">, e o atributo k guarda o nome verdadeiro.
 *
 * Exposto como window.FichaXML = { exportar, importar }. Usa uma IIFE (função que se executa
 * na hora) para manter as funções auxiliares privadas, já que o site não usa módulos/bundler.
 */
window.FichaXML = (function () {
  /** Escapa os caracteres especiais do XML para que textos livres (ex.: "<b>" na história) não quebrem o arquivo. */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /** Devolve a chave se ela for um nome de elemento XML válido; senão usa "campo" (o nome real vai no atributo k). */
  const nomeOk = k => /^[A-Za-z_][\w.-]*$/.test(k) ? k : 'campo';

  /**
   * Converte um valor qualquer em texto XML, de forma recursiva.
   * @param {*} valor  valor a serializar (objeto, lista, texto, número, booleano, null)
   * @param {string} tag  nome do elemento a gerar
   * @param {number} ind  nível de indentação, só para deixar o arquivo legível a olho
   * @returns {string} trecho XML
   * Recursão foi escolhida porque a ficha tem profundidade variável (ex.: grimorio.conhecidas[]).
   */
  function serial(valor, tag, ind) {
    const pad = '  '.repeat(ind);
    if (valor === null || valor === undefined) return `${pad}<${tag} t="s"></${tag}>\n`;
    if (Array.isArray(valor)) {
      return `${pad}<${tag} t="a">\n` + valor.map(v => serial(v, 'item', ind + 1)).join('') + `${pad}</${tag}>\n`;
    }
    if (typeof valor === 'object') {
      let out = `${pad}<${tag} t="o">\n`;
      for (const k of Object.keys(valor)) {
        const nt = nomeOk(k);
        // Se a chave foi trocada por "campo", injeta k="chave original" na tag de abertura.
        out += serial(valor[k], nt, ind + 1).replace(new RegExp('^(\\s*)<' + nt + ' '), nt === k ? '$1<' + nt + ' ' : `$1<${nt} k="${esc(k)}" `);
      }
      return out + `${pad}</${tag}>\n`;
    }
    // Valores simples: o tipo vai no atributo t para a importação saber converter de volta.
    const t = typeof valor === 'number' ? 'n' : typeof valor === 'boolean' ? 'b' : 's';
    return `${pad}<${tag} t="${t}">${esc(valor)}</${tag}>\n`;
  }

  /**
   * Gera o arquivo XML completo da ficha.
   * @param {object} ficha  objeto E.ficha do app
   * @returns {string} documento XML com cabeçalho e raiz <personagemAedrim>
   */
  function exportar(ficha) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n<personagemAedrim versao="1" sistema="Aedrim 5e 2014">\n' +
      Object.keys(ficha).map(k => serial(ficha[k], nomeOk(k), 1)).join('') + '</personagemAedrim>\n';
  }

  /**
   * Lê um elemento XML e devolve o valor JavaScript correspondente (inverso de serial).
   * Se o atributo t faltar (XML editado à mão), deduz: tem filhos → objeto, senão → texto.
   */
  function ler(el) {
    const t = el.getAttribute('t') || (el.children.length ? 'o' : 's');
    if (t === 'a') return Array.from(el.children).map(ler);
    if (t === 'o') {
      const o = {};
      for (const c of el.children) o[c.getAttribute('k') || c.tagName] = ler(c);
      return o;
    }
    const txt = el.textContent;
    if (t === 'n') return Number(txt);
    if (t === 'b') return txt === 'true';
    return txt;
  }

  /**
   * Lê o texto de um arquivo XML e devolve o objeto da ficha.
   * Lança Error com mensagem em português se o XML for inválido ou não for uma ficha de Aedrim,
   * para o app mostrar o motivo ao jogador.
   */
  function importar(texto) {
    const doc = new DOMParser().parseFromString(texto, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('O arquivo não é um XML válido.');
    const raiz = doc.documentElement;
    if (raiz.tagName !== 'personagemAedrim') throw new Error('Este XML não é uma ficha de personagem de Aedrim.');
    const o = {};
    for (const c of raiz.children) o[c.getAttribute('k') || c.tagName] = ler(c);
    return o;
  }

  return { exportar, importar };
})();
