/**
 * app.js — Assistente de criação de personagens de Aedrim (D&D 5e 2014).
 *
 * VISÃO GERAL
 *   Página única (SPA) sem framework nem build: abre direto do arquivo index.html.
 *   Foi escolhido JavaScript puro para o site funcionar em qualquer lugar, sem instalar nada,
 *   e para qualquer pessoa conseguir abrir o arquivo e entender/editar.
 *
 * COMO O CÓDIGO ESTÁ ORGANIZADO (de cima para baixo)
 *   1. utilidades ............ funções pequenas (modificador, bônus de proficiência, escape de HTML)
 *   2. estado ................ objeto E com todas as escolhas do jogador, salvo no localStorage
 *   3. cálculos .............. atributos finais, PV, CA, perícias, idiomas, características por nível
 *   4. compêndio pessoal ..... leitura dos XML do Fight Club 5 que o próprio jogador carrega
 *   5. loja e magias ......... compras com a riqueza inicial e a lista de magias
 *   6. validação ............. o que falta em cada passo (bloqueia o botão "Continuar")
 *   7. componentes e telas ... funções que devolvem o HTML de cada passo
 *   8. ficha ................. monta a ficha final editável, cálculos dela e o grimório
 *   9. exportação ............ download de PDF/XML e importação
 *  10. render e eventos ...... desenha a tela atual e trata cliques/digitação
 *
 * PADRÃO "ESTADO → RENDER"
 *   Toda escolha altera o objeto E e chama render(), que redesenha a tela inteira a partir de E.
 *   É mais simples que atualizar pedaços do HTML à mão: a tela nunca fica fora de sincronia com os dados.
 *   Os eventos são "delegados" (um único listener no document para click/change/input) porque o HTML
 *   é recriado a cada render e listeners presos aos elementos se perderiam.
 *
 * ONDE EDITAR REGRAS
 *   Raças → js/data/races.js · Classes → js/data/classes.js · Regras gerais, antecedentes, livros → js/data/rules.js
 *   Textos retrabalhados de Aedrim → js/data/aedrim-classes.js · Dados do SRD → js/data/srd.js (gerado)
 *   Este arquivo só deve mudar quando a LÓGICA mudar.
 *
 * O código fica dentro de um bloco { ... } para que as constantes não virem variáveis globais
 * (evita conflito com outras bibliotecas, como a jsPDF).
 */
{
// ===================== utilidades =====================
/** Atalho para document.querySelector (como no jQuery), usado em todo o arquivo. */
const $ = s => document.querySelector(s);
/** Elemento <main id="app"> onde cada tela é desenhada. */
const app = $('#app');
/**
 * Escapa texto antes de colocá-lo em HTML. OBRIGATÓRIO em todo texto digitado pelo jogador ou vindo de
 * arquivos, porque as telas são montadas com template strings e innerHTML (evita quebrar a página ou injetar código).
 */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Modificador de atributo da 5e: (valor − 10) ÷ 2, arredondado para baixo. */
const mod = v => Math.floor((v - 10) / 2);
/** Formata um número com sinal (+2, −1), como aparece na ficha. */
const sinal = n => (n >= 0 ? '+' : '') + n;
/** Bônus de proficiência pelo nível: +2 no 1º, +1 a cada 4 níveis (fórmula equivale à tabela do Livro do Jogador). */
const prof = nivel => 2 + Math.floor((Math.max(1, nivel) - 1) / 4);
/** Formata metros no padrão brasileiro (vírgula decimal): 7.5 → "7,5 m". */
const m = n => String(n).replace('.', ',') + ' m';
// Atalhos para as listas de rules.js, montados uma vez para não recalcular a cada render.
/** Livro incluído por padrão para todos, além do Livro do Jogador (regra da mesa: opções de classe do Guia do Mestre). */
const LIVRO_PADRAO = 'Guia do Mestre';
const ATR = window.ATRIBUTOS, ATR_NOME = Object.fromEntries(ATR.map(a => [a.id, a.nome]));
const ABREV = { for: 'For', des: 'Des', con: 'Con', int: 'Int', sab: 'Sab', car: 'Car' };
const TODAS_PERICIAS = window.PERICIAS.map(p => p.nome);
/** Chave do rascunho no localStorage. O "v1" permite mudar o formato no futuro sem ler dados antigos errados. */
const CHAVE = 'aedrim-criador-v1';

// ===================== estado =====================
/** Passos do assistente, na ordem. O id é usado em E.passo, nas telas (TELAS) e na validação (pendencias). */
const PASSOS = [
  { id: 'inicio', nome: 'Início' }, { id: 'raca', nome: '1. Raça' }, { id: 'classe', nome: '2. Classe' },
  { id: 'atributos', nome: '3. Atributos' }, { id: 'antecedente', nome: '4. Antecedente' },
  { id: 'pericias', nome: '5. Perícias e idiomas' }, { id: 'riqueza', nome: '6. Riqueza' },
  { id: 'detalhes', nome: '7. Detalhes' }, { id: 'ficha', nome: 'Ficha' }
];

/**
 * Cria o estado inicial de um personagem novo. Tudo que o jogador escolhe fica neste objeto E,
 * que é salvo inteiro no localStorage: fechar a aba não perde o progresso.
 * Guardamos só ids e escolhas (não objetos de raça/classe), para o rascunho continuar válido se os dados mudarem.
 */
const novoEstado = () => ({
  passo: 'inicio', livroExtra: '', racaId: null, subracaId: null, asiOpcao: 0, asiEscolhas: {}, racaEscolhas: {},
  classeId: null, subclasseId: null, subclasseOutra: '', nivel: 1, classeEscolhas: {},
  pontos: { for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 },
  antecedenteId: null, antecedenteEscolhas: [], periciasClasse: [], periciasLivres: [], periciasSub: [], especializacao: [],
  idiomas: [], riqueza: { modo: 'rolar', rolagem: null }, compras: [], lojaCat: 'weapon', lojaMsg: '', compSub: '', compMsg: '', opcionais: [], idiomaLeitura: '', pvRolagens: [],
  detalhes: { nome: '', jogador: '', alinhamento: '', divindade: '', idade: '', altura: '', peso: '', aparencia: '', historia: '', tracos: '', ideais: '', vinculos: '', defeitos: '' },
  ficha: null
});
/** Estado atual. Object.assign sobre novoEstado() garante que campos novos existam mesmo em rascunhos antigos. */
let E = novoEstado();
/**
 * Fichas salvas antes de 28/12 guardam as magias do Mal Elemental com o nome "(Companheiro do Jogador: Mal Elemental)".
 * Com Xanathar como livro extra, elas agora se chamam "(Guia de Xanathar para Todas as Coisas)": troca nos nomes salvos
 * (grimório, ajustes, escolhas da criação) para a ficha continuar achando a magia.
 */
function migrarMagiasEE(est) {
  const XGE = 'Guia de Xanathar para Todas as Coisas';
  if ((est?.ficha?.livroExtra || est?.livroExtra) !== XGE) return est;
  return JSON.parse(JSON.stringify(est).split(' (Companheiro do Jogador: Mal Elemental)').join(' (' + XGE + ')'));
}
try { const s = localStorage.getItem(CHAVE); if (s) { E = Object.assign(novoEstado(), migrarMagiasEE(JSON.parse(s))); localStorage.setItem(CHAVE, JSON.stringify(E)); } } catch (e) { /* sem armazenamento */ }
/** Grava o estado. try/catch porque o navegador pode bloquear o localStorage (modo privado, sandbox). */
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e) { /* ignora */ } };

// Funções de acesso: devolvem o objeto completo a partir do id guardado em E.
const raca = () => window.RACAS.find(r => r.id === E.racaId);
const subraca = () => raca()?.subracas?.find(s => s.id === E.subracaId);
/** Classe escolhida. Classes de livro extra (campo livro, ex.: Artífice) só valem com aquele livro escolhido. */
const classe = () => window.CLASSES.find(c => c.id === E.classeId && (!c.livro || c.livro === E.livroExtra));
/**
 * Subclasses do livro extra escolhido para a classe c (lista em rules.js → SUBCLASSES_LIVROS).
 * Ignora as que já existem na lista base (ex.: uma subclasse de Aedrim com o mesmo nome).
 * O id começa com "livro:" para distinguir das subclasses base sem colisão de nomes.
 */
function subsLivro(c) {
  const base = new Set(c.subclasses.map(x => x.nome.replace(' (Aedrim)', '')));
  // O Guia do Mestre vale para todos por padrão (pedido da mestra); o livro extra soma as dele.
  const livros = [LIVRO_PADRAO, ...(E.livroExtra && E.livroExtra !== LIVRO_PADRAO ? [E.livroExtra] : [])];
  return livros.flatMap(l => ((window.SUBCLASSES_LIVROS[l] || {})[c.id] || []).filter(n => !base.has(n)).map(n => ({ id: 'livro:' + n, nome: n, livro: l, en: (window.SUB_EN_LIVRO || {})[n] })));
}
/** Subclasse escolhida, procurando nas base, nas do livro extra e na opção "Outra". */
const subclasse = () => { const c = classe(); return c && c.subclasses.concat(subsLivro(c), [window.SUBCLASSE_OUTRA]).find(s => s.id === E.subclasseId); };
/**
 * Antecedente "Outro" (Livro do Jogador, Personalizando um Antecedente): o jogador escreve nome, recurso,
 * ferramentas e equipamento, escolhe 2 perícias quaisquer e até 2 idiomas. Precisa do aval do mestre.
 * Monta um objeto no mesmo formato dos antecedentes da lista, para o resto do site tratar igual.
 */
function antecedenteOutro() {
  const o = E.antOutro || {};
  return { id: 'outro', nome: o.nome || 'Outro antecedente', fonte: 'Outro', pericias: [], periciasEscolha: { qtd: 2, de: TODAS_PERICIAS },
    ferramentas: o.ferramentas || '', idiomas: Number(o.idiomas) || 0, equipamento: o.equipamento || '',
    moedas: { po: Math.max(0, Number(o.po) || 0) }, recurso: { nome: o.recursoNome || 'Recurso', texto: o.recursoTexto || '' } };
}
const antecedente = () => E.antecedenteId === 'outro' ? antecedenteOutro() : window.ANTECEDENTES.find(a => a.id === E.antecedenteId);
/** Garante uma lista: escolhas antigas podiam ser um valor solto e as novas são listas. */
const arr = v => Array.isArray(v) ? v : (v ? [v] : []);

// ===================== cálculos =====================
/**
 * Soma os aumentos de atributo da raça e da sub-raça.
 * As escolhas livres ficam em E.asiEscolhas com chaves "r<opção>_<n>" (raça) e "s<opção>_<n>" (sub-raça),
 * para cada select da tela ter uma chave única e estável.
 * @returns {{for:number,des:number,con:number,int:number,sab:number,car:number}}
 */
function bonusRaciais() {
  const b = { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
  const r = raca(); if (!r) return b;
  const op = r.asi[E.asiOpcao] || r.asi[0];
  for (const [k, v] of Object.entries(op.fixo || {})) b[k] += v;
  (op.escolha || []).forEach((esc, i) => {
    for (let j = 0; j < esc.qtd; j++) { const a = E.asiEscolhas['r' + i + '_' + j]; if (a) b[a] += esc.valor; }
  });
  const s = subraca();
  if (s) {
    for (const [k, v] of Object.entries(s.asi || {})) b[k] += v;
    (s.asiEscolha || []).forEach((esc, i) => {
      for (let j = 0; j < esc.qtd; j++) { const a = E.asiEscolhas['s' + i + '_' + j]; if (a) b[a] += esc.valor; }
    });
  }
  return b;
}
/** Valor final = compra de pontos + bônus raciais, limitado a 20 (teto da 5e). */
/** Atributos com compra de pontos e bônus raciais, antes dos aumentos de nível da criação. */
const atributosBase = () => { const b = bonusRaciais(), at = Object.fromEntries(ATR.map(a => [a.id, Math.min(20, E.pontos[a.id] + b[a.id])]));
  // +1 do talento da raça (Humano Variante e afins)
  const tr = valoresEscolha('talento')[0], a = tr ? atrEscolhido(tr, E.talentoRacaAtr) : ''; if (a) at[a] = Math.min(20, at[a] + 1);
  return at; };
/**
 * Aumentos no Valor de Habilidade da criação (pedido de Keura, 28/12): quem começa num nível alto escolhe, em cada
 * nível de aumento da classe (4, 8... e os extras do Guerreiro e do Ladino), +2 em um atributo, +1 em dois ou um talento,
 * como no LVL UP. E.asiCriacao[i] = { tipo: 'atr' | 'tal', modo: '2' | '11', a, b, tal }, na ordem dos níveis.
 */
const niveisAsiCriacao = () => { const c = classe(); return c ? (NIVEIS_ASI[c.id] || NIVEIS_ASI.padrao).filter(k => k <= E.nivel) : []; };
const asiCriacao = i => { E.asiCriacao = arr(E.asiCriacao); return (E.asiCriacao[i] = Object.assign({ tipo: 'atr', modo: '2', a: '', b: '', tal: '' }, E.asiCriacao[i] || {})); };
/** Valores dos atributos depois dos primeiros `ate` aumentos da criação (nenhum passa de 20). */
function atributosComAsi(ate = Infinity) {
  const at = atributosBase();
  niveisAsiCriacao().slice(0, ate).forEach((_, i) => {
    const q = asiCriacao(i), soma = (a, v) => { if (a) at[a] = Math.min(20, at[a] + v); };
    if (q.tipo !== 'atr') { const a = atrEscolhido(q.tal, q.talAtr); if (a) at[a] = Math.min(20, at[a] + 1); return; }
    if (q.modo === '2') soma(q.a, 2); else if (q.b !== q.a) { soma(q.a, 1); soma(q.b, 1); }
  });
  return at;
}
const atributosFinais = () => atributosComAsi();
/** Total gasto na compra de pontos, pela tabela de custos de rules.js (14 e 15 custam mais). */
const pontosGastos = () => ATR.reduce((t, a) => t + window.COMPRA_PONTOS.custo[E.pontos[a.id]], 0);

/** Escolhas extras (perícias, idiomas, traços) da raça + sub-raça, juntas para as telas tratarem igual. */
function escolhasRaca() {
  const r = raca(); const s = subraca();
  return [...(r?.escolhas || []), ...(s?.escolhas || [])];
}
/** Valores preenchidos de uma escolha racial, sem os vazios. */
const valoresEscolha = id => arr(E.racaEscolhas[id]).filter(Boolean);

/**
 * Perícias que o personagem já ganha por raça e antecedente, com a origem (para mostrar ao jogador).
 * Inclui casos especiais de Aedrim, como os traços do Felindrum (Rugido Intimidador, Sentidos Felinos).
 * @returns {{p:string, f:string}[]}
 */
function periciasFixas() {
  const r = raca(), a = antecedente(), out = [];
  (r?.periciasFixas || []).forEach(p => out.push({ p, f: 'Raça' }));
  escolhasRaca().filter(e => e.tipo === 'pericia').forEach(e => valoresEscolha(e.id).forEach(p => out.push({ p, f: 'Raça' })));
  const felinas = valoresEscolha('caracteristicas');
  if (felinas.includes('Rugido Intimidador')) out.push({ p: 'Intimidação', f: 'Raça' });
  felinas.includes('Sentidos Felinos') && arr(E.racaEscolhas.sentidosFelinos).filter(Boolean).forEach(p => out.push({ p, f: 'Raça' }));
  (a?.pericias || []).forEach(p => out.push({ p, f: 'Antecedente' }));
  E.antecedenteEscolhas.filter(Boolean).forEach(p => out.push({ p, f: 'Antecedente' }));
  return out;
}
/** Conta perícias repetidas entre raça e antecedente. Pela regra da 5e, cada repetição vira uma perícia livre. */
function periciasRepetidas() {
  const vistos = new Set(); let rep = 0;
  periciasFixas().forEach(({ p }) => { if (vistos.has(p)) rep++; vistos.add(p); });
  return rep;
}
/**
 * Especialização (Livro do Jogador): quantas proficiências dobram em cada nível DA CLASSE.
 * Ladino: 2 no 1º e mais 2 no 6º (pode ser ferramentas de ladrão); Bardo: 2 no 3º e mais 2 no 10º.
 * Vale também para multiclasse, porque conta o nível na classe e não o do personagem.
 */
const ESPECIALIZACAO = { ladino: { 1: 2, 6: 2 }, bardo: { 3: 2, 10: 2 } };
/** Ferramenta que pode receber a Especialização, por classe. */
const FERR_ESPEC = { ladino: 'Ferramentas de ladrão' };
/** Total de especializações da classe cid até o nível dado. */
const qtdEspecializacao = (cid, nivel) => Object.entries(ESPECIALIZACAO[cid] || {}).reduce((t, [n, q]) => t + (nivel >= Number(n) ? q : 0), 0);
/**
 * Perícias extras que algumas subclasses dão (chave "classe:subclasse"):
 * Colégio do Conhecimento (Bardo 3): 3 perícias quaisquer; Domínio do Conhecimento (Clérigo 1):
 * 2 entre Arcanismo, História, Natureza e Religião, já com o bônus de proficiência dobrado.
 */
const PROF_SUB = {
  'bardo:conhecimento': { nivel: 3, qtd: 3, de: null, nome: 'Proficiências Adicionais' },
  'clerigo:conhecimento': { nivel: 1, qtd: 2, de: ['Arcanismo', 'História', 'Natureza', 'Religião'], dobro: true, nome: 'Bênçãos do Conhecimento' }
};
/** Regra de perícias extras da subclasse escolhida na criação (null se não houver ou se o nível não chegou). */
function profSubCriacao() {
  const c = classe(), sc = subclasse(), ps = c && sc && PROF_SUB[c.id + ':' + sc.id];
  return ps && E.nivel >= ps.nivel ? ps : null;
}
/** Perícias extras da subclasse já escolhidas (só as que valem no nível atual). */
const periciasSubAtivas = () => { const ps = profSubCriacao(); return ps ? arr(E.periciasSub).slice(0, ps.qtd).filter(Boolean) : []; };
/** Conjunto de todas as perícias proficientes (Set remove duplicadas). */
function todasPericias() {
  return new Set([...periciasFixas().map(x => x.p), ...E.periciasClasse, ...E.periciasLivres, ...periciasSubAtivas()].filter(Boolean));
}
/**
 * A Especialização só abre depois que todas as perícias foram escolhidas (classe, substitutas e as da
 * subclasse): assim o jogador escolhe o que dobrar entre as proficiências que realmente terá.
 */
function periciasCompletas() {
  const c = classe(), ps = profSubCriacao();
  return !!c && E.periciasClasse.filter(Boolean).length >= c.pericias.qtd && E.periciasLivres.filter(Boolean).length >= periciasRepetidas()
    && (!ps || periciasSubAtivas().length >= ps.qtd);
}
/** Idiomas fixos (já conhecidos) e quantos idiomas livres o jogador ainda escolhe. */
function idiomasInfo() {
  const r = raca(), s = subraca(), c = classe(), a = antecedente();
  const fixos = [...(r?.idiomasFixos || []), ...(c?.idiomasFixos || [])];
  escolhasRaca().filter(e => e.tipo === 'idioma').forEach(e => valoresEscolha(e.id).forEach(v => fixos.push(v)));
  let livres = (r?.idiomas || 0) + (s?.idiomasExtra || 0) + (a?.idiomas || 0);
  if (valoresEscolha('conhecimento').includes('Um idioma a mais')) livres++;
  if (valoresEscolha('pais').some(v => v.includes('Linguagens Extras'))) livres++;
  return { fixos: [...new Set(fixos)], livres };
}
/**
 * Regra "Inteligência e Leitura" de Aedrim: com INT 8 ou menos o personagem não lê nem escreve;
 * com 9 ou 10 lê e escreve só UMA língua que conheça (o jogador escolhe em E.idiomaLeitura);
 * com 11 ou mais lê e escreve todas. Usa a INT final (com bônus raciais), porque é a que vai na ficha.
 */
function alfabetizacao() {
  const int = atributosFinais().int, id = idiomasInfo();
  const conhecidos = [...id.fixos, ...E.idiomas.filter(Boolean)];
  if (int <= 8) return { int, modo: 'nenhuma', conhecidos, le: [] };
  if (int <= 10) return { int, modo: 'uma', conhecidos, le: conhecidos.includes(E.idiomaLeitura) ? [E.idiomaLeitura] : [] };
  return { int, modo: 'todas', conhecidos, le: conhecidos };
}
/** Texto curto do que o personagem lê e escreve, para o campo Idiomas da ficha. */
function textoAlfabetizacao() {
  const a = alfabetizacao();
  if (a.modo === 'nenhuma') return 'Não lê nem escreve nenhuma língua (Inteligência ' + a.int + ').';
  if (a.modo === 'uma') return 'Lê e escreve apenas ' + (a.le[0] || '(escolha a língua)') + ' (Inteligência ' + a.int + ').';
  return 'Lê e escreve todas as línguas que conhece.';
}
/**
 * Desenho de um dado com o resultado no meio, no formato do dado (d4 triângulo, d6 quadrado, d8 losango,
 * d10 pipa, d12 pentágono, d20 hexágono). Regra de Aedrim: não existe "pegar a média", só rolar,
 * então o resultado aparece como um dado de verdade.
 */
function dadoSVG(lados, valor) {
  const F = {
    4: '<polygon points="50,6 95,90 5,90"/>',
    6: '<rect x="10" y="10" width="80" height="80" rx="10"/>',
    8: '<polygon points="50,3 95,50 50,97 5,50"/><polyline points="5,50 95,50" class="aresta"/>',
    10: '<polygon points="50,3 94,40 50,97 6,40"/><polyline points="6,40 50,58 94,40" class="aresta"/><line x1="50" y1="58" x2="50" y2="97" class="aresta"/>',
    12: '<polygon points="50,4 95,37 78,93 22,93 5,37"/><polygon points="50,24 72,40 64,68 36,68 28,40" class="aresta"/>',
    20: '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27"/><polygon points="50,22 78,70 22,70" class="aresta"/>'
  }[lados] || '<circle cx="50" cy="50" r="45"/>';
  const y = lados === 4 ? 70 : lados === 10 ? 48 : lados === 12 ? 56 : 52;
  const max = valor === lados ? ' max' : valor === 1 ? ' min' : '';
  return `<svg class="dado${max}" viewBox="0 0 100 100" role="img" aria-label="d${lados}: ${valor}">${F}<text x="50" y="${y}" dominant-baseline="middle" text-anchor="middle">${valor}</text></svg>`;
}
/** Vários dados lado a lado, com o tipo embaixo (ex.: 4 × d4). */
const dadosHTML = (lados, valores) => `<div class="dados">${valores.map(v => `<figure>${dadoSVG(lados, v)}<figcaption>d${lados}</figcaption></figure>`).join('')}</div>`;
/** Rola um dado de N lados. */
const rolarDado = lados => 1 + Math.floor(Math.random() * lados);
/** Movimento sem Armadura do Monge: bônus em metros a partir de cada nível (tabela O Monge). */
const MONGE_DESLOC = [[18, 9], [14, 7.5], [10, 6], [6, 4.5], [2, 3]];
/**
 * Bônus permanentes de deslocamento vindos de classe, subclasse, característica opcional e talento
 * (pedido de Keura: o ganho já entra no deslocamento da ficha). Ficam de fora os temporários
 * (fúria, Canção da Lâmina, um turno só...). O Movimento Rápido e o Movimento sem Armadura valem
 * sem armadura pesada / sem armadura; a ficha mostra o valor de quem anda como a classe espera.
 * @param {{c:object, sc:object, nivel:number}[]} lista classes do personagem com o nível em cada uma
 * @param {string} texto texto das características opcionais e talentos (procura Andarilho, Móvel, Agilidade Atarracada)
 * @returns {{total:number, partes:string[]}}
 */
function bonusDeslocamento(lista, texto) {
  const partes = [], soma = (nome, m) => partes.push([nome, m]);
  lista.forEach(({ c, sc, nivel }) => {
    if (!c) return;
    if (c.id === 'barbaro' && nivel >= 5) soma('Movimento Rápido', 3);
    if (c.id === 'monge') { const v = MONGE_DESLOC.find(([n]) => nivel >= n); if (v) soma('Movimento sem Armadura', v[1]); }
    const nm = sc?.nome || '';
    if (/Glória/i.test(nm) && nivel >= 7) soma('Aura de Presteza', 3);
    if (/Batedor/i.test(nm) && nivel >= 9) soma('Mobilidade Superior', 3);
  });
  const t = String(texto || '');
  if (/Andarilho/.test(t)) soma('Explorador Hábil: Andarilho', 1.5);
  if (/(?<!\p{L})Móvel(?!\p{L})/u.test(t)) soma('Talento Móvel', 3);
  if (/Agilidade Atarracada/.test(t)) soma('Agilidade Atarracada', 1.5);
  return { total: partes.reduce((a, [, m]) => a + m, 0), partes: partes.map(([n, m]) => `${n} +${String(m).replace('.', ',')} m`) };
}
/** Bônus de deslocamento do personagem em criação (classe, subclasse, opcionais e talentos escolhidos). */
const bonusDeslocCriacao = () => { const c = classe(); return bonusDeslocamento(c ? [{ c, sc: subclasse(), nivel: E.nivel }] : [], c ? opcionaisEscolhidas(c, E.nivel).map(x => x.nome).concat(valoresEscolha('talento')).join('\n') : valoresEscolha('talento').join('\n')); };
/** Deslocamento em metros, considerando sub-raça, traços que aumentam a velocidade e os bônus de classe e talento. */
function deslocamento() { return deslocamentoRaca() + bonusDeslocCriacao().total; }
/** Só a parte da raça e da sub-raça. */
function deslocamentoRaca() {
  const r = raca(), s = subraca(); if (!r) return 9;
  let d = s?.deslocamentoFixo || r.deslocamento;
  if (s?.deslocamentoBonus) d += s.deslocamentoBonus;
  if (valoresEscolha('caracteristicas').includes('Agilidade Felina')) d = Math.max(d, 10.5);
  if (valoresEscolha('pais').some(v => v.includes('Movimento Ágil'))) d = Math.max(d, 10.5);
  return d;
}
/**
 * Pontos de vida pela regra de média fixa: dado cheio no 1º nível e (metade do dado + 1) nos seguintes,
 * sempre + modificador de Constituição. Somam-se bônus raciais de Aedrim (Anão da Colina, Andarilho do Abismo).
 * A média é usada porque o assistente precisa de um número determinístico; o jogador pode editar na ficha.
 */
function calcularPV(at) {
  const c = classe(), s = subraca(); if (!c) return 0;
  const cm = mod(at.con), n = E.nivel;
  // Nível 1: dado máximo. Níveis seguintes: os dados rolados no passo Classe (Aedrim não usa a média).
  let pv = c.dv + cm + arr(E.pvRolagens).slice(0, n - 1).reduce((t, r) => t + Math.max(1, r + cm), 0);
  if (s?.pvNivel1) pv += s.pvNivel1 + (n - 1) * (s.pvPorNivel || 0);
  if (s?.pvMetadeNivel) pv += Math.ceil(n / 2);
  return Math.max(1, pv);
}
/**
 * Calcula todas as CAs possíveis (armaduras compradas, sem armadura, armadura natural, Defesa sem Armadura)
 * e escolhe a maior, que é o que o jogador usaria. Devolve também uma nota explicando a origem.
 * O Constructo é tratado antes porque a CA dele é fixa e ele não pode usar armaduras.
 * @returns {{ca:number, nota:string}}
 */
function calcularCA(at) {
  const r = raca(), c = classe(), dm = mod(at.des); const op = [];
  const itens = (E.compras || []).map(x => itemSRD(x.nome)).filter(e => e && e.cat === 'armor');
  const escudo = itens.some(e => e.subEn === 'Shield') ? 2 : 0;
  if (r?.caBase) return { ca: r.caBase + escudo, nota: 'Armadura Natural do Constructo' + (escudo ? ' + escudo.' : '.') };
  itens.filter(e => e.subEn !== 'Shield').forEach(e => op.push([e.ca + (e.dexBonus ? (e.dexMax ? Math.min(dm, e.dexMax) : dm) : 0) + escudo, e.nome + (escudo ? ' + escudo.' : '.')]));
  if (escudo) op.push([10 + dm + escudo, 'Sem armadura + escudo.']);
  op.push([10 + dm, 'Sem armadura (10 + Des).']);
  if (r?.caNatural) op.push([r.caNatural + dm, 'Armadura Natural (13 + Des).']);
  if (c?.defesaSemArmadura) op.push([10 + dm + mod(at[c.defesaSemArmadura]), `Defesa sem Armadura (10 + Des + ${ABREV[c.defesaSemArmadura]}).`]);
  op.sort((a, b) => b[0] - a[0]);
  return { ca: op[0][0], nota: op[0][1] };
}
/**
 * Riqueza inicial da classe em peças de ouro (regra de Aedrim: em vez do equipamento de classe).
 * Modo "média": média do d4 (2,5) × dados × multiplicador. Modo "rolar": usa a rolagem guardada em E.
 */
function riquezaClasse() {
  const c = classe(); if (!c) return 0;
  // Aedrim: a riqueza inicial é sempre rolada (sem média). Antes de rolar, a classe não dá ouro.
  return E.riqueza.rolagem ? E.riqueza.rolagem.total * c.riqueza.mult : 0;
}
/** Características das classes/subclasses retrabalhadas de Aedrim até o nível "ate". */
// ===================== escolhas de características por nível (js/data/escolhas.js) =====================
// Pedido de Keura (29/12): toda característica que pede uma escolha num nível (Estilo de Luta Adicional, Invocações,
// Metamagia, Manobras...) é escolhida na criação, para os níveis já alcançados, e no LVL UP, para o nível novo.
const ESC_NIVEL = window.ESCOLHAS_NIVEL || [];
/** Características que só valem para quem as escolhe: saem das listas automáticas e entram pela escolha. */
const OCULTAS_ESC = new Set(ESC_NIVEL.flatMap(e => e.oculta || []));
/** Escolhas da classe e da subclasse (sc pode ser null). */
const escolhasDe = (c, sc) => c ? ESC_NIVEL.filter(e => e.classe === c.id && (!e.sub || e.sub === sc?.id)) : [];
/** Quantas opções da escolha o personagem conhece no nível. */
const qtdEscolha = (e, nivel) => Object.entries(e.qtd).sort((a, b) => a[0] - b[0]).reduce((t, [n, q]) => Number(n) <= nivel ? q : t, 0);
const _opcEsc = {};
/** Opções da escolha, com o texto de cada uma (do Livro do Jogador, do documento de Aedrim ou do compêndio). */
function opcoesEscolha(e) {
  if (_opcEsc[e.id]) return _opcEsc[e.id];
  let l = [];
  if (Array.isArray(e.opcoes)) l = e.opcoes.map(o => {
    let texto = o.texto || '';
    if (!texto && o.srdId) texto = SRD.features[o.srdId]?.texto || '';
    if (!texto && o.aedrim) texto = (window.AEDRIM_EXTRAIDO[o.aedrim[0]]?.features || []).find(f => f.nome === o.aedrim[1])?.texto || '';
    if (!texto && o.comp) texto = (Object.values(COMP?.classes?.[o.comp[0]]?.subs || {}).find(x => x.en === o.comp[1])?.feats || []).find(f => f.nome === o.comp[2])?.texto || '';
    return Object.assign({}, o, { texto });
  });
  else if (e.opcoes.srd) l = Object.entries(SRD.features).filter(([k, f]) => k.startsWith(e.opcoes.srd) && /:/.test(f.nome))
    .map(([, f]) => ({ nome: f.nome.replace(/^[^:]*:\s*/, ''), texto: f.texto, nivelMin: f.nivel })).sort((a, b) => a.nome.localeCompare(b.nome));
  else if (e.opcoes.aedrimFlechas) {
    // As Opções de Disparo Arcano estão num texto só no documento ("Flecha de Explosão. ... Flecha da Sedução. ...").
    const t = (window.AEDRIM_EXTRAIDO.guerreiro_arqueiro_arcano?.features || []).find(f => f.nome === 'Arquearia Melhorada')?.texto || '';
    l = t.split(/(?=Flecha (?:de |da |do )?[A-ZÀ-Ú][a-zà-ú]+\. )/).map(x => x.trim().match(/^(Flecha [^.]+)\. ([\s\S]*)$/)).filter(Boolean).map(m => ({ nome: m[1], texto: m[2] }));
  }
  return (_opcEsc[e.id] = l);
}
/**
 * Opções que valem agora: até o nível alcançado e com os pré-requisitos (estilo do 1º nível, Dádiva do Pacto).
 * ctx = { nivel, estilo, vals: { id: [...] } } com o que o personagem já escolheu.
 */
const opcoesValidas = (e, ctx) => opcoesEscolha(e).filter(o => (!o.nivelMin || o.nivelMin <= ctx.nivel)
  && (!o.requer || (o.requer.escolha === 'estilo' ? ctx.estilo === o.requer.valor : arr(ctx.vals[o.requer.escolha]).includes(o.requer.valor)))
  && (!o.excluiEstilo || o.nome !== ctx.estilo)
  && (!e.requerPacto?.[o.nome] || arr(ctx.vals.pacto).includes(e.requerPacto[o.nome])));
/** Uma linha da ficha para a opção escolhida. */
const linhaEscolha = (e, nome, txt, fonte) => { const o = opcoesEscolha(e).find(x => x.nome === nome);
  return `${e.label}: ${nome}${txt ? ' (' + txt + ')' : ''} (${fonte})${o?.texto ? ': ' + o.texto : ''}`; };
/** Seletores de uma escolha. vals = valores atuais; fixos = já conhecidos de níveis anteriores (só no LVL UP). */
function escolhaSelectsHTML(e, opcs, vals, txts, n, attr, fixos = []) {
  return Array.from({ length: n }, (_, j) => {
    const v = vals[j] || '', outros = vals.filter((x, k) => k !== j && x).concat(fixos), o = opcs.find(x => x.nome === v);
    return `<div class="esc-op"><select ${attr}="${e.id}" data-j="${j}" aria-label="${esc(e.label)} ${j + 1}"><option value="">Escolha…</option>${opcs.map(x =>
      `<option ${x.nome === v ? 'selected' : ''} ${outros.includes(x.nome) ? 'disabled' : ''}>${esc(x.nome)}</option>`).join('')}</select>
      ${o?.livre ? `<input ${attr}-txt="${e.id}" data-j="${j}" value="${esc(txts[j] || '')}" placeholder="${esc(o.livre)}" aria-label="${esc(o.livre)}">` : ''}
      ${o?.texto ? `<p class="nota" style="white-space:pre-line">${esc(o.texto)}</p>` : ''}</div>`;
  }).join('');
}
/** Contexto das escolhas na criação. */
const ctxEscCriacao = () => ({ nivel: E.nivel, estilo: E.classeEscolhas.estilo || '', vals: E.escolhasNivel || {} });
/** Escolhas da criação que valem no nível escolhido (a de subclasse só depois do nível da subclasse). */
const escolhasCriacao = () => { const c = classe(); return c ? escolhasDe(c, E.nivel >= c.nivelSub ? subclasse() : null).filter(e => qtdEscolha(e, E.nivel) > 0) : []; };
/** Painel "Escolhas de características" do passo Classe. */
function escolhasCriacaoHTML() {
  const l = escolhasCriacao(); if (!l.length) return '';
  E.escolhasNivel = E.escolhasNivel || {}; E.escolhasNivelTxt = E.escolhasNivelTxt || {};
  const ctx = ctxEscCriacao();
  return `<div class="painel"><h3 style="margin-top:0">Escolhas de características</h3>
    <p class="nota">Características dos níveis que seu personagem já alcançou e que pedem uma escolha.</p>
    ${l.map(e => { const n = qtdEscolha(e, E.nivel);
      return `<fieldset class="lvl-asi"><legend>${esc(e.label)} <span class="nota">(${n} no nível ${E.nivel})</span></legend>${e.nota ? `<p class="nota">${esc(e.nota)}</p>` : ''}
        ${escolhaSelectsHTML(e, opcoesValidas(e, ctx), arr(E.escolhasNivel[e.id]), arr(E.escolhasNivelTxt[e.id]), n, 'data-escn')}</fieldset>`; }).join('')}</div>`;
}
/** O que falta escolher (para as pendências). */
const faltaEscolhas = (lista, nivelDe, vals, txts, ctx) => lista.flatMap(e => {
  const n = nivelDe(e), v = arr(vals[e.id]).slice(0, n), ok = opcoesValidas(e, ctx).map(o => o.nome);
  const falta = v.filter(x => x && ok.includes(x)).length < n || v.some((x, j) => opcoesEscolha(e).find(o => o.nome === x)?.livre && !String(arr(txts[e.id])[j] || '').trim());
  return falta ? [e.label] : [];
});

function featuresAedrim(chave, ate) {
  const d = window.AEDRIM_EXTRAIDO[chave]; if (!d) return [];
  return d.features.filter(f => f.nivel <= ate && !OCULTAS_ESC.has(f.nome));
}

// ===================== Monge dos Quatro Elementos: disciplinas elementares =====================
// Pedido de Keura: as disciplinas são escolhidas (na criação e no LVL UP) e, quando uma disciplina
// conjura uma magia, a magia entra sozinha nas magias da ficha (como "extra", fora do limite da classe).
const ME = window.MONGE_ELEMENTOS || { qtd: {}, kiMax: {}, truques: { qtd: {}, opcoes: [] }, features: [], disciplinas: [], magias: [] };
/** Valor de uma tabela "a partir do nível" (ex.: { 3: 2, 6: 4 }) para o nível dado. */
const porNivel = (tab, nivel) => Object.entries(tab || {}).reduce((v, [n, q]) => nivel >= Number(n) ? q : v, 0);
const discPorNome = n => ME.disciplinas.find(d => d.nome === n);
/** É a combinação Monge + Tradição dos Quatro Elementos? */
const ehMongeElem = (classeId, subId) => classeId === ME.classe && subId === ME.subclasse;
/** Na criação: a tradição vale no nível escolhido? */
const mongeElemCriacao = () => ehMongeElem(E.classeId, E.subclasseId) && E.nivel >= 3;
/** Disciplinas e truques escolhidos na criação que valem no nível atual (subir/baixar o nível corta o excedente). */
const discCriacao = () => mongeElemCriacao() ? arr(E.disciplinas).filter(n => (discPorNome(n)?.nivel || 99) <= E.nivel).slice(0, porNivel(ME.qtd, E.nivel)) : [];
const telemCriacao = () => mongeElemCriacao() ? arr(E.truquesElem).filter(n => ME.truques.opcoes.includes(n)).slice(0, porNivel(ME.truques.qtd, E.nivel)) : [];
/** Linha da disciplina para o campo Características de classe. */
const linhaDisciplina = d => `Disciplina elemental: ${d.nome} (${d.ki ? d.ki + ' ki' : 'sem custo de ki'}${d.magia ? ', conjura ' + d.magia : ''}): ${d.texto}`;
/** Magias que as disciplinas e o Iniciado no Caminho põem na ficha (extras do grimório). */
/** Magias que vêm de escolhas (truque da Tradição do Arqueiro Arcano): entram como extras do grimório. */
const magiasDeEscolhas = (lista, vals, nivelDe) => lista.filter(e => e.magia).flatMap(e => arr(vals[e.id]).slice(0, nivelDe(e)).filter(Boolean).map(v => ({ nome: magiaDaEscolha(e, v), fonte: e.label })));
/** Nome da magia de um valor escolhido: a própria opção ou, se a opção disser, outra magia (Afinidade "Bem" → Curar Ferimentos). */
const magiaDaEscolha = (e, v) => opcoesEscolha(e).find(o => o.nome === v)?.magia || v;
const extrasDisciplinas = (disc, truques) => truques.map(n => ({ nome: n, fonte: 'Iniciado no Caminho' }))
  .concat(disc.map(discPorNome).filter(d => d && d.magia).map(d => ({ nome: d.magia, fonte: `Disciplina: ${d.nome} (${d.ki} ki)` })));
/**
 * Lista de caixinhas para escolher disciplinas ou truques. sel = escolhidos; max = quantos pode ter;
 * attr = atributo de dados das caixinhas. Ao chegar no máximo, as não marcadas ficam desabilitadas.
 */
function caixasDisciplinas(itens, sel, max, attr) {
  const cheio = sel.length >= max;
  return `<div class="disc-lista">${itens.map(d => { const on = sel.includes(d.nome);
    return `<label class="disc${d.texto ? ' longo' : ''}"><input type="checkbox" ${attr}="${esc(d.nome)}" ${on ? 'checked' : ''} ${!on && cheio ? 'disabled' : ''}>
      <span><b>${esc(d.nome)}</b> <span class="nota">${d.nivel ? d.nivel + 'º nível · ' : ''}${d.ki ? d.ki + ' ki' : d.ki === 0 ? 'sem custo de ki' : ''}${d.magia ? ' · conjura ' + esc(d.magia) : ''}</span>
      ${d.magia || d.truque ? `<button type="button" class="info-mag" data-mag-info="${esc(d.magia || d.nome)}" aria-label="Descrição de ${esc(d.magia || d.nome)}" title="Descrição da magia">i</button>` : ''}
      ${d.texto ? `<br><span class="disc-txt">${esc(d.texto)}</span>` : ''}</span></label>`; }).join('')}</div>`;
}
/** Painel do passo Classe: truques do Iniciado no Caminho e disciplinas elementares. */
function disciplinasCriacaoHTML() {
  if (!mongeElemCriacao()) return '';
  const qd = porNivel(ME.qtd, E.nivel), qt = porNivel(ME.truques.qtd, E.nivel), disc = discCriacao(), tel = telemCriacao();
  return `<div class="painel"><h3 style="margin-top:0">Disciplinas elementares</h3>
    <p class="nota">No nível ${E.nivel}: ${qt} truques do Iniciado no Caminho e ${qd} disciplinas. As magias das disciplinas e os truques entram sozinhos nas magias da ficha.${porNivel(ME.kiMax, E.nivel) ? ' Máximo de ki por magia elemental: ' + porNivel(ME.kiMax, E.nivel) + '.' : ''}</p>
    <h4>Truques do Iniciado no Caminho (${tel.length} de ${qt})</h4>
    ${caixasDisciplinas(ME.truques.opcoes.map(n => ({ nome: n, truque: true })), tel, qt, 'data-telem')}
    <h4>Disciplinas (${disc.length} de ${qd})</h4>
    ${caixasDisciplinas(ME.disciplinas.filter(d => d.nivel <= E.nivel), disc, qd, 'data-disc')}</div>`;
}
// "Ver mais" das notas da ficha: janela grande com rolagem. Destravada, dá para editar ali mesmo
// (o campo tem data-f, então grava como o da ficha); ao fechar, a ficha é redesenhada com o texto novo.
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-nota-ver]'); if (!b) return;
  e.stopImmediatePropagation();
  const campo = b.dataset.notaVer, f = E.ficha, travada = E.travada !== false;
  modal(b.dataset.rot, travada
    ? `<div class="nota-grande">${esc(f[campo]) || '<span class="nota">Nada escrito ainda.</span>'}</div>`
    : `<textarea class="nota-grande" id="nota-grande" data-f="${campo}" aria-label="${esc(b.dataset.rot)}">${esc(f[campo])}</textarea>`);
  $('#modal').classList.add('larga'); $('#nota-grande')?.focus();
  const ao = new MutationObserver(() => { if ($('#modal').hidden) { ao.disconnect(); $('#modal').classList.remove('larga'); if (!travada) render(true); } });
  ao.observe($('#modal'), { attributes: true, attributeFilter: ['hidden'] });
}, true);
// Filtro "Livro" do painel de magias da criação.
document.addEventListener('change', e => { if (e.target.id !== 'mag-livro') return; e.stopImmediatePropagation(); E.magLivro = e.target.value; salvar(); render(true); }, true);
// Caixinhas das disciplinas (criação e LVL UP). Em captura, para não cair no tratador geral de "change".
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset || {};
  if (d.disc === undefined && d.telem === undefined && d.lvlDisc === undefined && d.lvlTelem === undefined) return;
  e.stopImmediatePropagation();
  const troca = (l, n, on) => on ? (l.includes(n) ? l : l.concat([n])) : l.filter(x => x !== n);
  if (d.disc !== undefined) E.disciplinas = troca(discCriacao(), d.disc, t.checked);
  else if (d.telem !== undefined) E.truquesElem = troca(telemCriacao(), d.telem, t.checked);
  else { lerLvl(); if (d.lvlDisc !== undefined) LVL.disc = troca(LVL.disc || [], d.lvlDisc, t.checked); else LVL.telem = troca(LVL.telem || [], d.lvlTelem, t.checked); return abrirLvl(); }
  salvar(); render(true);
}, true);


/** Dados do SRD (js/data/srd.js). */
const SRD = window.SRD;
// Itens da loja: vêm de js/data/equipamentos.js, agrupados por categoria. Aqui viram uma lista só,
// com o nome da categoria em cada item (usado nos filtros da loja).
SRD.equipamento = Object.entries(window.EQUIPAMENTOS || {}).flatMap(([categoria, l]) => l.map(x => Object.assign({ categoria }, x)));
/** Mostra só o Estilo de Luta que o jogador escolheu, em vez de todos os estilos que a classe lista. */
const filtroEstilo = f => !/^Estilo de Luta: /.test(f.nome) || f.nome.toLowerCase().endsWith((E.classeEscolhas.estilo || '§').toLowerCase());
/**
 * Converte a tabela de níveis do SRD em lista de características até o nível "ate".
 * soClasse = true descarta as de subclasse (elas vêm por featuresSub, para não aparecer duas vezes).
 */
function featsSRD(niveis, ate, soClasse) {
  return niveis.filter(l => l.nivel <= ate).flatMap(l => l.feats.map(id => SRD.features[id]).filter(f => f && (!soClasse || !f.sub)).map(f => ({ nome: f.nome, nivel: l.nivel, texto: f.texto })));
}
/** Características da classe. Prioridade: texto de Aedrim → SRD → resumo do 1º nível em classes.js. */
function featuresClasse(c, ate) {
  return featuresBase(c, ate).concat(opcionaisEscolhidas(c, ate));
}
/** Características fixas da classe (sem as opcionais). */
function featuresBase(c, ate) {
  if (c.aedrim) return featuresAedrim(c.aedrim, ate).filter(filtroEstilo);
  // Classe fora do SRD (Artífice): as características vêm do compêndio embutido.
  if (c.comp && COMP?.classes?.[c.comp]?.base) return COMP.classes[c.comp].base.filter(f => f.nivel <= ate);
  return SRD.classes[c.srd] ? featsSRD(SRD.classes[c.srd].niveis, ate, true) : (c.nivel1 || []);
}
/**
 * Características opcionais de classe do livro extra escolhido (ex.: Caldeirão de Tasha).
 * São opcionais pela própria regra do livro, então o jogador marca uma a uma quais adota (E.opcionais).
 */
const opcionaisClasse = c => (COMP?.classes?.[NOME_EN[c?.id]]?.opcionais || []).filter(o => permitido(o.origem));
/** Opcionais que o jogador marcou, até o nível "ate". */
const opcionaisEscolhidas = (c, ate) => opcionaisClasse(c).filter(o => o.nivel <= ate && arr(E.opcionais).includes(o.nome));
/** Características da subclasse. Prioridade: Aedrim → SRD → compêndio pessoal do jogador. */
function featuresSub(sc, ate) {
  if (!sc) return [];
  // Quatro Elementos (Aedrim): as disciplinas são escolhidas (js/data/disciplinas.js); aqui só as regras gerais da tradição.
  if (sc.aedrim === 'monge_quatro_elementos' && window.MONGE_ELEMENTOS) return ME.features.filter(f => f.nivel <= ate);
  if (sc.aedrim) return featuresAedrim(sc.aedrim, ate);
  if (sc.srd && SRD.subclasses[sc.srd]) return featsSRD(SRD.subclasses[sc.srd].niveis, ate, false);
  if (sc.id === 'outra') return (subsExtras(classe()).find(x => x.en === E.subclasseOutra)?.feats || []).filter(f => f.nivel <= ate);
  return featsCompSub(classe(), sc, ate);
}
/**
 * Espaços de magia de "terço de conjurador" (Cavaleiro Arcano e Ladrão Arcano) por nível: iguais no Livro do Jogador e em Aedrim.
 * Fica aqui porque o SRD só traz a tabela das classes conjuradoras completas.
 */
const TERCO = { 3: [2], 4: [3], 5: [3], 6: [3], 7: [4, 2], 8: [4, 2], 9: [4, 2], 10: [4, 3], 11: [4, 3], 12: [4, 3], 13: [4, 3, 2], 14: [4, 3, 2], 15: [4, 3, 2], 16: [4, 3, 3], 17: [4, 3, 3], 18: [4, 3, 3], 19: [4, 3, 3, 1], 20: [4, 3, 3, 1] };
/**
 * Magias conhecidas do terço de conjurador por nível da classe, pelas tabelas de Aedrim (doc v7, p. 50 e 52).
 * Regra de Keura (31/12/2026): vale a tabela de Aedrim, não a do Livro do Jogador. As duas subclasses têm a
 * mesma coluna "Magias": 4 no 3º nível e 16 no 20º (no Livro do Jogador eram 3 e 13).
 */
const TERCO_CONHECIDAS = { 3: 4, 4: 5, 5: 5, 6: 6, 7: 7, 8: 8, 9: 8, 10: 9, 11: 10, 12: 11, 13: 11, 14: 12, 15: 13, 16: 13, 17: 14, 18: 14, 19: 15, 20: 16 };
/**
 * Truques do terço de conjurador (tabelas de Aedrim): quantos sabe no 3º nível e em que níveis ganha mais um.
 * Cavaleiro Arcano: 2, mais um no 8º e no 12º. Ladrão Arcano: 3 (Mãos Mágicas e mais dois), mais um no 10º e no 15º.
 */
const TERCO_TRUQUES = { 'cavaleiro-arcano': { inicio: 2, mais: [8, 12] }, 'ladrao-arcano': { inicio: 3, mais: [10, 15] } };
/** Valores da API medidos em pés: viram metros (5 pés = 1,5 m). */
const PES_KEYS = new Set(['unarmored_movement', 'aura_range']);
/** Tradução dos valores específicos de cada classe que a API devolve em inglês (ex.: rage_count). */
const ROTULO_ESP = { rage_count: 'Fúrias', rage_damage_bonus: 'Dano da fúria', brutal_critical_dice: 'Dados de crítico brutal', bardic_inspiration_die: 'Dado de inspiração', song_of_rest_die: 'Canção de descanso', magical_secrets_max_5: 'Segredos mágicos (até 5º)', magical_secrets_max_7: 'Segredos mágicos (até 7º)', magical_secrets_max_9: 'Segredos mágicos (até 9º)', channel_divinity_charges: 'Canalizar divindade', destroy_undead_cr: 'Destruir mortos-vivos (ND)', wild_shape_max_cr: 'Forma selvagem (ND máx.)', wild_shape_swim: 'Forma selvagem nada', wild_shape_fly: 'Forma selvagem voa', action_surges: 'Surtos de ação', indomitable_uses: 'Indomável', extra_attacks: 'Ataques extras', martial_arts: 'Artes marciais', ki_points: 'Pontos de chi', unarmored_movement: 'Movimento sem armadura', aura_range: 'Alcance da aura', sneak_attack: 'Ataque furtivo', sorcery_points: 'Pontos de feitiçaria', metamagic_known: 'Metamagias', invocations_known: 'Invocações', mystic_arcanum_level_6: 'Arcana mística 6º', mystic_arcanum_level_7: 'Arcana mística 7º', mystic_arcanum_level_8: 'Arcana mística 8º', mystic_arcanum_level_9: 'Arcana mística 9º', arcane_recovery_levels: 'Recuperação arcana (níveis)' };
/**
 * Informações de conjuração e recursos da classe no nível n: espaços por círculo, truques e magias conhecidas,
 * valores específicos (fúrias, chi...) e o maior círculo disponível (maxCirculo).
 * O Monge de Aedrim não usa a tabela do SRD; o Guardião retrabalhado também não usa os valores específicos.
 */
function infoNivel(c, sc, n) {
  const l = SRD.classes[c.srd]?.niveis.find(x => x.nivel === n);
  let espacos = [];
  if (c.id !== 'monge' && l?.magia) espacos = Array.from({ length: 9 }, (_, i) => l.magia['spell_slots_level_' + (i + 1)] || 0);
  if (sc?.conjuracao && n >= 3) espacos = TERCO[n] || [];
  // Cavaleiro Arcano / Ladrão Arcano (Aedrim): truques e magias conhecidas da própria tabela.
  const tt = TERCO_TRUQUES[sc?.id] || TERCO_TRUQUES['cavaleiro-arcano'];
  const terco = sc?.conjuracao && n >= 3 ? { truques: tt.inicio + tt.mais.filter(m => n >= m).length, conhecidas: TERCO_CONHECIDAS[n] } : null;
  // Classe fora do SRD (Artífice): tabela do compêndio, cada nível = [truques, espaços do 1º círculo em diante].
  const tab = !l && c.comp ? COMP?.classes?.[c.comp]?.tabela?.[n] : null;
  if (tab) return { espacos: tab.slice(1), truques: tab[0], conhecidas: undefined, esp: [], maxCirculo: tab.length - 1 };
  const esp = (l?.esp && c.id !== 'guardiao') ? Object.entries(l.esp).filter(([k]) => !/creating_spell_slots|favored/.test(k)).map(([k, v]) => (ROTULO_ESP[k] || k.replace(/_/g, ' ')) + ': ' + (PES_KEYS.has(k) ? String(Math.round(v * 3) / 10).replace('.', ',') + ' m' : v && typeof v === 'object' ? (v.dice_count ? v.dice_count + 'd' + v.dice_value : Object.values(v).join('/')) : v)) : [];
  return { espacos, truques: terco ? terco.truques : l?.magia?.cantrips_known, conhecidas: terco ? terco.conhecidas : l?.magia?.spells_known, esp, maxCirculo: espacos.reduce((m, q, i) => q ? i + 1 : m, 0) };
}
/** "1º círculo: 4 · 2º círculo: 2" a partir da lista de espaços. */
const textoEspacos = e => e.map((q, i) => q ? `${i + 1}º círculo: ${q}` : '').filter(Boolean).join(' · ');
/** Linhas de texto com o resumo de infoNivel, para o campo de espaços de magia da ficha. */
/** Resumo sem a linha de espaços de magia: na ficha os espaços têm um quadro próprio com caixinhas. */
const resumoSemEspacos = (c, sc, n) => resumoNivel(c, sc, n).filter(l => !l.startsWith('Espaços de magia'));
function resumoNivel(c, sc, n) {
  const i = infoNivel(c, sc, n);
  return [i.espacos.some(Boolean) && 'Espaços de magia — ' + textoEspacos(i.espacos), i.truques && 'Truques conhecidos: ' + i.truques, i.conhecidas && 'Magias conhecidas: ' + i.conhecidas, ...i.esp].filter(Boolean);
}

// ===================== compêndio pessoal (arquivos do próprio jogador) =====================
// O conteúdo de livros não abertos (Xanathar, Tasha, Guia do Mestre...) não vem em nenhuma API pública: ele está
// embutido em js/data/compendio.js (gerado por scripts/build_compendio.py). O jogador ainda pode acrescentar
// arquivos XML próprios no formato do Fight Club 5 (<class>, <feat>, <spell>).
// Os arquivos são lidos só no navegador e guardados no localStorage, separados do rascunho do personagem
// (assim valem para todos os personagens e não pesam no XML da ficha).
// Só entra o que as regras de Aedrim permitem: Livro do Jogador + o livro extra escolhido, sem Unearthed Arcana nem cenário.
/** Chave do compêndio no localStorage ("v2": formato com várias fontes mescladas). */
const CHAVE_COMP = 'aedrim-compendio-v2';
/** Compêndio carregado: { classes:{ NomeEn:{ subs } }, feats:[...], magias:[...] } ou null. */
let COMP = null;
try { const c = localStorage.getItem(CHAVE_COMP); if (c) COMP = JSON.parse(c); } catch (e) { /* sem armazenamento */ }
/**
 * Compêndio embutido (js/data/compendio.js): vale quando o jogador não carregou arquivos próprios.
 * É copiado (JSON) porque lerCompendio mescla dentro do objeto recebido, e o original deve ficar intacto.
 */
const compBase = () => window.COMPENDIO_BASE ? JSON.parse(JSON.stringify(window.COMPENDIO_BASE)) : null;
if (!COMP) COMP = compBase();
/** Nome em inglês de cada classe, para achá-la no compêndio (os arquivos são em inglês). */
const NOME_EN = { artifice: 'Artificer', barbaro: 'Barbarian', bardo: 'Bard', bruxo: 'Warlock', clerigo: 'Cleric', druida: 'Druid', feiticeiro: 'Sorcerer', guardiao: 'Ranger', guerreiro: 'Fighter', ladino: 'Rogue', mago: 'Wizard', monge: 'Monk', paladino: 'Paladin' };
/**
 * Livro de origem de cada subclasse do compêndio. O formato do Fight Club 5 não informa o livro das
 * subclasses, então a lista é mantida aqui. Subclasses fora dela ficam bloqueadas (origem desconhecida).
 */
const ORIGEM_SUB = {
  'Livro do Jogador': ['Path of the Berserker', 'Path of the Totem Warrior', 'College of Lore', 'College of Valor', 'Knowledge', 'Life', 'Light', 'Nature', 'Tempest', 'Trickery', 'War', 'Circle of the Land', 'Circle of the Moon', 'Champion', 'Battle Master', 'Eldritch Knight', 'Way of the Open Hand', 'Way of Shadow', 'Way of the Four Elements', 'Oath of Devotion', 'Oath of the Ancients', 'Oath of Vengeance', 'Hunter', 'Beast Master', 'Thief', 'Assassin', 'Arcane Trickster', 'Draconic Bloodline', 'Wild Magic', 'The Archfey', 'The Fiend', 'The Great Old One', 'Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'],
  'Guia do Mestre': ['Death', 'Oathbreaker'],
  'Guia de Xanathar para Todas as Coisas': ['Way of the Sun Soul', 'Mastermind', 'Swashbuckler']
};
/** Tradução do "Source:" dos talentos para o nome do livro usado em rules.js. */
const ORIGEM_FEAT = { "Player's Handbook": 'Livro do Jogador', "Elemental Evil Player's Companion": 'Companheiro do Jogador: Mal Elemental', "Xanathar's Guide to Everything": 'Guia de Xanathar para Todas as Coisas', "Tasha's Cauldron of Everything": 'Caldeirão de Tasha para Tudo', "Dungeon Master's Guide": 'Guia do Mestre', "Mordenkainen's Tome of Foes": 'Tomo de Inimigos de Mordenkainen', "Fizban's Treasury of Dragons": 'Tesouro de Dragões de Fizban' };
/**
 * "Núcleo" do nome de uma subclasse, sem prefixos como "Path of the" ou "College of".
 * Serve para ligar o cabeçalho da subclasse às características dela, que usam só o núcleo no nome
 * (ex.: "College of Lore" → "Lore", que aparece em "Lore: Additional Magical Secrets").
 */
const nucleo = k => k.replace(/\s*\(UA\)\s*$/i, '').replace(/^(The|Path of the|Path of|College of the|College of|Circle of the|Circle of|Way of the|Way of|Oath of the|Oath of|School of)\s+/i, '').trim();
/** Livro de origem de uma subclasse pelo nome em inglês, ou null se for de teste (UA) ou desconhecida. */
const origemSub = en => /\(UA\)/i.test(en) ? null : Object.keys(ORIGEM_SUB).find(k => ORIGEM_SUB[k].includes(en)) || null;
/** Regra de Aedrim: só o Livro do Jogador e o UM livro extra escolhido pelo jogador. */
const permitido = livro => livro === 'Livro do Jogador' || livro === LIVRO_PADRAO || (livro && livro === E.livroExtra);

// Magias: os arquivos marcam o livro com um sufixo no nome, ex.: "Absorb Elements (EE)".
const LIVRO_EE = 'Companheiro do Jogador: Mal Elemental', LIVRO_XGE = 'Guia de Xanathar para Todas as Coisas';
/** Sigla do sufixo → livro. null = proibido (SCAG é livro de cenário; UA é material de teste). */
const SIGLA_LIVRO = { PHB: 'Livro do Jogador', EE: LIVRO_EE, EEPC: LIVRO_EE, XGE: LIVRO_XGE, TCE: 'Caldeirão de Tasha para Tudo', FTD: 'Tesouro de Dragões de Fizban', DMG: 'Guia do Mestre', SCAG: null, UA: null };
/** Escola de magia: sigla do Fight Club 5 → nome em português. */
const ESCOLA = { A: 'Abjuração', C: 'Conjuração', D: 'Adivinhação', EN: 'Encantamento', EV: 'Evocação', I: 'Ilusão', N: 'Necromancia', T: 'Transmutação' };
/** Classe em inglês no arquivo → id usado no SRD (o mesmo de classes.js → srd), para unificar as listas. */
const CLASSE_SRD = { Artificer: 'artificer', Bard: 'bard', Cleric: 'cleric', Druid: 'druid', Paladin: 'paladin', Ranger: 'ranger', Sorcerer: 'sorcerer', Warlock: 'warlock', Wizard: 'wizard' };
/**
 * Deduz o livro pelo nome do arquivo quando a magia não tem sufixo (ex.: "PHB Spells.xml").
 * @returns {string|null|undefined} livro, null se proibido, undefined se não der para saber
 */
function origemArquivo(nomeArq) {
  const n = nomeArq || '';
  if (/SCAG|Sword ?Coast|\bUA\b|Unearthed/i.test(n)) return null;
  if (/\bEE\b|Elemental/i.test(n)) return LIVRO_EE;
  if (/XGE|Xanathar/i.test(n)) return LIVRO_XGE;
  if (/TCE|Tasha/i.test(n)) return SIGLA_LIVRO.TCE;
  if (/FTD|Fizban/i.test(n)) return SIGLA_LIVRO.FTD;
  if (/PHB|Player/i.test(n)) return 'Livro do Jogador';
  return undefined;
}
/**
 * Se uma magia pode ser usada com o livro extra escolhido.
 * O Guia de Xanathar reimprime as magias do Mal Elemental, então elas também valem com Xanathar.
 */
const magiaPermitida = (origem, livro) => origem === 'Livro do Jogador' || origem === LIVRO_PADRAO || (origem && origem === livro) || (origem === LIVRO_EE && livro === LIVRO_XGE);

/**
 * Lê um arquivo de compêndio e MESCLA o conteúdo em "atual" (o jogador pode carregar vários arquivos).
 * Itens com o mesmo nome são substituídos, para recarregar um arquivo não duplicar nada.
 * @param {string} txt       conteúdo do XML
 * @param {object|null} atual compêndio já carregado
 * @param {string} nomeArq   nome do arquivo (ajuda a descobrir o livro das magias)
 * @returns {object} compêndio mesclado
 * @throws {Error} mensagem em português se o XML for inválido ou não tiver nada reconhecível
 */
function lerCompendio(txt, atual, nomeArq) {
  const doc = new DOMParser().parseFromString(txt, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('O arquivo não é um XML válido.');
  const comp = atual || { classes: {}, feats: [] };
  comp.magias = comp.magias || [];
  const origArq = origemArquivo(nomeArq);
  doc.querySelectorAll('compendium > spell').forEach(sp => {
    const g = t => sp.querySelector(':scope > ' + t)?.textContent.trim() || '';
    const bruto = g('name'); if (!bruto) return;
    const m = bruto.match(/^(.*?)\s*\(([A-Za-z]+)\)\s*$/);
    const nomeEn = m ? m[1] : bruto;
    const origem = m && m[2].toUpperCase() in SIGLA_LIVRO ? SIGLA_LIVRO[m[2].toUpperCase()] : (origArq === undefined ? null : origArq);
    const classes = [], subs = [];
    g('classes').split(',').map(x => x.trim()).filter(Boolean).forEach(x => {
      const cm = x.match(/^([A-Za-z]+)\s*(?:\((.+)\))?$/); if (!cm) return;
      const k = CLASSE_SRD[cm[1]];
      if (cm[2]) subs.push({ classe: cm[1], sub: cm[2].trim() });
      else if (k) classes.push(k);
    });
    const textos = [...sp.querySelectorAll(':scope > text')].map(t => t.textContent);
    const item = { nome: nomeEn, nomeEn, nivel: Number(g('level')) || 0, escola: ESCOLA[g('school')] || g('school'), tempo: g('time'), alcance: g('range'), comp: g('components'), dur: g('duration'),
      ritual: /^yes$/i.test(g('ritual')), classes, subs, origem, texto: textos.filter(t => !/^\s*Source:/.test(t)).join('\n').replace(/\n{3,}/g, '\n\n').trim() };
    comp.magias = comp.magias.filter(x => x.nomeEn !== nomeEn).concat([item]);
  });
  doc.querySelectorAll('compendium > class').forEach(c => {
    const nome = c.querySelector(':scope > name')?.textContent.trim(); if (!nome) return;
    const feats = [];
    c.querySelectorAll(':scope > autolevel').forEach(al => {
      const nivel = Number(al.getAttribute('level')) || 1;
      al.querySelectorAll(':scope > feature').forEach(f => feats.push({ nome: f.querySelector(':scope > name')?.textContent.trim() || '', nivel, opcional: f.getAttribute('optional') === 'YES', texto: [...f.querySelectorAll(':scope > text')].map(t => t.textContent).join('\n').replace(/\n{3,}/g, '\n\n').trim() }));
    });
    // Subclasses: cabeçalhos "Categoria: Nome" cujo núcleo aparece no prefixo de outras características.
    const opc = feats.filter(f => f.opcional && f.nome.includes(':')).map(f => ({ f, P: f.nome.split(':')[0].trim(), S: f.nome.split(':').slice(1).join(':').trim() }));
    const cand = opc.filter(x => opc.some(y => y.P !== x.P && nucleo(x.S) && y.P.includes(nucleo(x.S))));
    const conta = {}; cand.forEach(x => conta[x.P] = (conta[x.P] || 0) + 1);
    // Um arquivo com uma subclasse só (caso da "Outra") também vale: basta o cabeçalho + uma característica dela.
    const subs = cand.filter(x => conta[x.P] >= 1).map(x => ({ en: x.S.replace(/\s*\(UA\)\s*$/i, x.S.match(/\(UA\)/i) ? ' (UA)' : ''), cab: x.f, cat: x.P }));
    subs.forEach(sb => {
      const n = nucleo(sb.en);
      sb.feats = [{ nome: sb.cab.nome, nivel: sb.cab.nivel, texto: sb.cab.texto }].concat(opc.filter(y => y.P !== sb.cat && y.P.includes(n) &&
        !subs.some(o => o !== sb && nucleo(o.en).length > n.length && y.P.includes(nucleo(o.en)))).map(y => ({ nome: y.f.nome, nivel: y.f.nivel, texto: y.f.texto })));
      sb.origem = origemSub(sb.en); sb.extra = true; delete sb.cab;
    });
    // Soma às subclasses que já existiam (as do compêndio base continuam valendo).
    const antes = (comp.classes[nome]?.subs || []).filter(x => !subs.some(n => n.en === x.en));
    comp.classes[nome] = { subs: antes.concat(subs) };
  });
  doc.querySelectorAll('compendium > feat').forEach(f => {
    const nome = f.querySelector(':scope > name')?.textContent.trim(); if (!nome) return;
    const textos = [...f.querySelectorAll(':scope > text')].map(t => t.textContent);
    const fonte = (textos.map(t => t.match(/^\s*Source:\s*([^,]+)/)).find(Boolean) || [])[1]?.trim() || '';
    const item = { nome, prereq: f.querySelector(':scope > prerequisite')?.textContent.trim() || '', fonte, origem: /unearthed/i.test(fonte) ? null : (ORIGEM_FEAT[fonte] || null),
      texto: textos.filter(t => !/^\s*Source:/.test(t)).join('\n').replace(/\n{3,}/g, '\n\n').trim() };
    comp.feats = comp.feats.filter(x => x.nome !== nome).concat([item]);
  });
  if (!Object.keys(comp.classes).length && !comp.feats.length && !comp.magias.length) throw new Error('Nada encontrado. Use compêndios no formato do Fight Club 5 (<compendium> com <class>, <feat> ou <spell>).');
  return comp;
}
/** Subclasses que o jogador acrescentou por arquivo XML (opção "Outra"), da classe c. */
const subsExtras = c => (compClasse(c)?.subs || []).filter(x => x.extra);
/** Categoria da subclasse em inglês no Fight Club 5, usada no exemplo de arquivo. */
const CAT_EN = { artifice: 'Artificer Specialist', barbaro: 'Primal Path', bardo: 'Bard College', bruxo: 'Otherworldly Patron', clerigo: 'Divine Domain', druida: 'Druid Circle', feiticeiro: 'Sorcerous Origin', guardiao: 'Ranger Archetype', guerreiro: 'Martial Archetype', ladino: 'Roguish Archetype', mago: 'Arcane Tradition', monge: 'Monastic Tradition', paladino: 'Sacred Oath' };
/**
 * Exemplo de arquivo XML (formato Fight Club 5) com UMA subclasse para a classe c: o cabeçalho
 * "Categoria: Nome" no nível da subclasse e cada característica como "Nome: Característica".
 */
function exemploXML(c) {
  const n = c.nivelSub, en = NOME_EN[c.id] || 'Wizard', cat = CAT_EN[c.id] || 'Subclass', sub = 'Nome da Subclasse';
  return `<?xml version="1.0" encoding="UTF-8"?>
<compendium version="5">
  <class>
    <name>${en}</name>
    <autolevel level="${n}">
      <feature optional="YES">
        <name>${cat}: ${sub}</name>
        <text>Descrição geral da subclasse.</text>
      </feature>
      <feature optional="YES">
        <name>${sub}: Primeira Característica</name>
        <text>O que a característica faz no ${n}º nível.</text>
        <text>Cada parágrafo fica num text separado.</text>
      </feature>
    </autolevel>
    <autolevel level="${Math.min(20, n + 4)}">
      <feature optional="YES">
        <name>${sub}: Segunda Característica</name>
        <text>O que a característica faz neste nível.</text>
      </feature>
    </autolevel>
  </class>
</compendium>`;
}
/** Dados do compêndio da classe c, se houver. */
const compClasse = c => COMP && c && COMP.classes && COMP.classes[NOME_EN[c.id]];
/** Subclasse do compêndio correspondente a sc (pelo nome em inglês), só se for permitida em Aedrim. */
function subComp(c, sc) {
  const cc = compClasse(c); if (!cc || !sc?.en) return null;
  const sb = cc.subs.find(x => x.en === sc.en);
  return sb && permitido(sb.origem) ? sb : null;
}
/** Características da subclasse vindas do compêndio, até o nível "ate". */
const featsCompSub = (c, sc, ate) => (subComp(c, sc)?.feats || []).filter(f => f.nivel <= ate && !OCULTAS_ESC.has(f.nome));
/** Talentos do compêndio permitidos para este personagem, em ordem alfabética. */
const talentosPermitidos = () => (COMP?.feats || []).filter(f => permitido(f.origem)).sort((a, b) => a.nome.localeCompare(b.nome));
/** Painel "Compêndio pessoal" (botão de carregar arquivos e resumo do que foi aceito). */
/**
 * Bloco "Características opcionais" do passo Classe: uma caixa por opção do livro extra.
 * As marcadas entram na ficha no nível certo (e nas subidas de nível seguintes).
 */
function opcionaisHTML(c) {
  const ops = opcionaisClasse(c); if (!ops.length) return '';
  // Só pode marcar a opção quando o personagem já tem o nível dela; as de nível maior aparecem
  // bloqueadas e são oferecidas no LVL UP! quando o nível chegar.
  const caixa = o => {
    const libera = o.nivel <= E.nivel;
    return `<details><summary><label class="${libera ? '' : 'bloq'}"><input type="checkbox" data-opc="${esc(o.nome)}" ${libera && arr(E.opcionais).includes(o.nome) ? 'checked' : ''} ${libera ? '' : 'disabled'}> ${esc(o.nome)} <span class="nota">(nível ${o.nivel}${libera ? '' : '; liberada no LVL UP!'})</span></label></summary><p style="white-space:pre-line">${esc(o.texto)}</p></details>`;
  };
  return `<h3>Características opcionais <span class="nota">(${esc(ops[0].origem)}; marque as que vai usar)</span></h3>
    <div class="opcionais">${ops.map(caixa).join('')}</div>`;
}
function compHTML(c) {
  // Só a contagem de magias, e só das que a classe pode usar (lista da classe, ou do Mago para
  // subclasses conjuradoras como Cavaleiro Arcano e Trapaceiro Arcano).
  const sc = subclasse(), regras = regrasMagia(c, sc, 20), notas = notasDasRegras(regras, sc); // nível 20: o que a subclasse vai liberar
  const resumo = !c ? '' : regras.length
    ? `${magiasDasRegras(regras, 9, 0, true).length} magias disponíveis para ${c.nome}${notas.length ? ' (' + notas.join('; ') + ')' : ''} — Livro do Jogador, Aedrim${E.livroExtra && E.livroExtra !== 'Nenhum' ? ' e ' + E.livroExtra : ''}.`
    : `${c.nome}${sc && sc.id !== 'outra' ? ' (' + sc.nome + ')' : ''} não conjura magias.`;
  // O site já vem com o compêndio base; o painel só serve para acrescentar arquivos de outros livros.
  return `<div class="painel"><h3 style="margin-top:0">Magias disponíveis</h3>
    ${resumo ? `<p class="nota">${esc(resumo)}</p>` : ''}
    ${E.subclasseId === 'outra' ? `<details><summary>Acrescentar arquivos de outros livros (apenas com aprovação do mestre)</summary>
    <p class="nota">Só para a subclasse "Outra": carregue um compêndio XML (formato Fight Club 5) com o conteúdo aprovado pelo mestre.</p>
    <p class="nota"><b>Como o arquivo deve estar:</b> dentro de &lt;class&gt;, o &lt;name&gt; é o nome da classe em inglês (${esc(NOME_EN[c.id] || '')}). Cada &lt;autolevel level="N"&gt; guarda o que se ganha no nível N. A primeira característica, no nível da subclasse (${c.nivelSub}º), é o cabeçalho "${esc(CAT_EN[c.id] || '')}: Nome da Subclasse"; as demais começam com "Nome da Subclasse: ". Todas levam optional="YES".</p>
    <pre class="xml-exemplo">${esc(exemploXML(c))}</pre>
    <button type="button" class="btn" id="comp-aviso">Adicionar arquivo XML</button><input type="file" id="comp-arq" accept=".xml" multiple hidden>
    ${localStorage.getItem(CHAVE_COMP) ? ` <button type="button" class="btn" id="comp-limpar">Voltar ao conteúdo padrão</button>` : ''}
    </details>` : ''}
    ${E.subclasseId === 'outra' && subsExtras(c).length ? `<label for="sub-outra-arq">Subclasse do arquivo</label>${selectHTML('id="sub-outra-arq"', subsExtras(c).map(x => x.en), E.subclasseOutra, 'Escolha…')}
      <p class="nota">As características da subclasse escolhida entram na ficha (no idioma do arquivo).</p>` : ''}
    ${E.compMsg ? `<p class="aviso">${esc(E.compMsg)}</p>` : ''}
  </div>`;
}

// ===================== loja e magias =====================
/**
 * Valor de cada moeda em peças de cobre. Todo o cálculo da loja é feito em cobre (números inteiros)
 * para evitar erros de arredondamento de frações de ouro.
 */
const MOEDA_PC = { pc: 1, pp: 10, pe: 50, po: 100, pl: 1000 };
/** Sigla da API (inglês) → sigla em português. Atenção: "pp" da API é platina, o nosso "pp" é prata. */
const API_MOEDA = { cp: 'pc', sp: 'pp', ep: 'pe', gp: 'po', pp: 'pl' };
/** Categorias da loja (índice da API → nome exibido). */
const CATS = { weapon: 'Armas', armor: 'Armaduras e escudos', 'adventuring-gear': 'Equipamento de aventura', tools: 'Ferramentas', 'mounts-and-vehicles': 'Montarias e veículos' };
/** Item do SRD pelo nome em português. */
const itemSRD = nome => SRD.equipamento.find(e => e.nome === nome);
/** Preço de um item em cobre. */
const custoPc = e => e.custo * (MOEDA_PC[e.moeda] || 100); // moeda já em português (equipamentos.js)
/** Formata um valor em cobre como "12 po 5 pp". */
const fmtPc = v => { const po = Math.floor(v / 100), pp = Math.floor(v % 100 / 10), pc = v % 10; return [po && po + ' po', pp && pp + ' pp', pc && pc + ' pc'].filter(Boolean).join(' ') || '0 po'; };
/** Descrição curta do item na loja (tipo, dano, CA, propriedades, peso). */
const descItem = e => [e.sub, e.alcance, e.dano, e.ca != null && ('CA ' + e.ca + (e.dexBonus ? (e.dexMax ? ' + Des (máx. ' + e.dexMax + ')' : ' + Des') : '')), e.forMin ? 'For mín. ' + e.forMin : '', e.furtDesv ? 'desvantagem em Furtividade' : '', e.props && e.props.length && e.props.join(', ')].filter(Boolean).join(' · ');
/** Alcance da arma em português (o arquivo guarda o original da API: 'Melee'/'Ranged'). */
const ALCANCE_PT = { Melee: 'Corpo a corpo', Ranged: 'À distância' };
/** Detalhes do item na tabela da loja: dano, CA, propriedades... (sem peso, que tem coluna própria). */
const detalheItem = e => [ALCANCE_PT[e.alcance] || e.alcance, e.dano, e.ca != null && ('CA ' + e.ca + (e.dexBonus ? (e.dexMax ? ' + Des (máx. ' + e.dexMax + ')' : ' + Des') : '')), e.forMin ? 'For mín. ' + e.forMin : '', e.furtDesv ? 'desvantagem em Furtividade' : '', e.props && e.props.length && e.props.join(', ')].filter(Boolean).join(' · ');
const fmtPeso = kg => kg ? String(kg).replace('.', ',') + ' kg' : '—';
const fmtPreco = e => `${String(e.custo).replace('.', ',')} ${e.moeda}`;

// ===================== loja (tabela com filtros) =====================
// A mesma tabela serve ao passo Riqueza (compra com o orçamento inicial) e à ficha pronta
// (botão "Abrir loja", que desconta das moedas da ficha). Os filtros ficam guardados por contexto.
const LOJA_F = { criacao: { q: '', cat: '', pagavel: false, prof: true }, ficha: { q: '', cat: '', pagavel: true, prof: true }, consulta: { q: '', cat: '', pagavel: false, prof: false } };

// ----- proficiência nos itens da loja -----
// Pelas regras, qualquer um pode comprar qualquer item; a proficiência só muda o uso (bônus no ataque,
// desvantagens com armadura, somar a proficiência no teste da ferramenta). Por isso a loja não bloqueia
// nem avisa (pedido de Keura): só o filtro "Só com proficiência", que vem ligado e pode ser desmarcado.
/** Kits de aventura que são ferramentas (pedem proficiência). Os outros kits (escalada, primeiros-socorros, refeição) não pedem. */
const KITS_COM_PROF = ['Disguise Kit', "Poisoner's Kit", 'Forgery Kit', 'Herbalism Kit'];
/** O item pede proficiência? Armas, armaduras, ferramentas e os kits acima. */
const precisaProf = e => e.cat === 'weapon' || e.cat === 'armor' || e.cat === 'tools' || KITS_COM_PROF.includes(e.nomeEn);
/** Texto sem acentos, em minúsculas e com cada palavra no singular simples ("espadas longas" → "espada longa"), para comparar nomes. */
const normProf = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(\w{3,})s\b/g, '$1');
/** Nomes que o singular simples não resolve (bordões → bordão). */
const NOME_PROF_EXTRA = { Quarterstaff: 'bordoe' };
/**
 * O texto de proficiências dá proficiência neste item?
 * Armas: "simples"/"marciais" ou o nome da arma. Armaduras: leves/médias/pesadas/todas e escudos.
 * Ferramentas: o nome, ou a escolha genérica ainda sem item ("um instrumento musical", "ferramenta de artesão",
 * "kit de jogo"): nesse caso qualquer item do grupo conta, porque é ele que o jogador vai escolher.
 */
function temProfItem(e, texto) {
  if (!precisaProf(e)) return true;
  const t = normProf(texto), tem = n => n && new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t);
  if (e.cat === 'weapon') return (e.subEn === 'Martial' ? /marcia/.test(t) : /simple/.test(t)) || tem(normProf(e.nome)) || tem(NOME_PROF_EXTRA[e.nomeEn]);
  if (e.cat === 'armor') {
    // Só o trecho de armaduras de cada linha (do "armadura" até "arma"), para "besta leve" não contar como armadura leve.
    const ta = (t.match(/armadura[^\n]*/g) || []).map(l => l.split(/\barma\b/)[0]).join('\n');
    if (e.subEn === 'Shield') return /escudo/.test(ta);
    return /\btoda/.test(ta) || ({ Light: /\bleve/, Medium: /\bmedia/, Heavy: /\bpesada/ }[e.subEn] || /$^/).test(ta);
  }
  if (tem(normProf(e.nome))) return true;
  return ({ "Artisan's Tools": /artesao/, 'Musical Instrument': /instrumento/, 'Gaming Sets': /(kit|conjunto) de jogo/ }[e.subEn] || /$^/).test(t);
}
/** Texto de proficiências do personagem em criação (as mesmas linhas que vão para a ficha). */
function profsCriacao() {
  const c = classe(), a = antecedente(), r = raca(), s = subraca(); if (!c) return '';
  const rp = r?.proficiencias || {}, sp = s?.proficiencias || {};
  return [
    'Armaduras: ' + [c.armaduras, ...(rp.armaduras || []), ...(sp.armaduras || [])].filter(Boolean).join(', '),
    'Armas: ' + [c.armas, ...(rp.armas || []), ...(sp.armas || []), ...valoresEscolha('armas')].filter(Boolean).join(', '),
    'Ferramentas: ' + [c.ferramentas, a?.ferramentas, ...(rp.ferramentas || []), ...(sp.ferramentas || []), ...valoresEscolha('ferramenta')].filter(Boolean).join(', ')
  ].join('\n');
}
/** Proficiências usadas pela loja em cada contexto. */
const profsLoja = ctx => ctx === 'ficha' ? String(E.ficha?.proficiencias || '') : ctx === 'consulta' ? '' : profsCriacao();
function itensLoja(ctx, saldo) {
  const f = LOJA_F[ctx], q = f.q.trim().toLowerCase(), profs = profsLoja(ctx);
  return SRD.equipamento.filter(e => (!f.cat || e.categoria === f.cat) && (!f.pagavel || custoPc(e) <= saldo)
    && (!f.prof || temProfItem(e, profs))
    && (!q || e.nome.toLowerCase().includes(q) || (e.nomeEn || '').toLowerCase().includes(q)));
}
function tabelaLojaHTML(ctx, saldo) {
  const l = itensLoja(ctx, saldo), compra = ctx !== 'consulta'; // na consulta (aba do topo) não há compra
  return `<p class="nota">${l.length} ite${l.length === 1 ? 'm' : 'ns'}.</p><div class="loja-tab"><table>
    <thead><tr><th>Item</th><th>Categoria</th><th>Preço</th><th>Peso</th><th>Detalhes</th>${compra ? '<th>Qtd.</th><th></th>' : ''}</tr></thead>
    <tbody>${l.map(e => { const caro = custoPc(e) > saldo; return `<tr${caro ? ' class="caro"' : ''}><td><b>${esc(e.nome)}</b></td><td>${esc(e.categoria)}</td><td class="num">${fmtPreco(e)}</td><td class="num">${fmtPeso(e.peso)}</td><td class="det">${esc(detalheItem(e))}</td>
      ${compra ? `<td><input type="number" min="1" value="1" class="loja-q" aria-label="Quantidade de ${esc(e.nome)}"></td>
      <td><button type="button" class="btn mini" data-loja-comprar="${esc(e.nome)}" data-ctx="${ctx}" ${caro ? 'title="Dinheiro insuficiente"' : ''}>Comprar</button></td>` : ''}</tr>`; }).join('') || `<tr><td colspan="${compra ? 7 : 5}" class="nota">Nenhum item com esses filtros.</td></tr>`}</tbody></table></div>`;
}
function filtrosLojaHTML(ctx) {
  const f = LOJA_F[ctx];
  return `<div class="loja-filtros">
    <div style="flex:2 1 200px"><label for="lf-q-${ctx}">Buscar</label><input id="lf-q-${ctx}" type="search" data-lf="q" data-ctx="${ctx}" value="${esc(f.q)}" placeholder="Ex.: corda, espada longa" autocomplete="off"></div>
    <div style="flex:1 1 200px"><label for="lf-cat-${ctx}">Categoria</label><select id="lf-cat-${ctx}" data-lf="cat" data-ctx="${ctx}"><option value="">Todas</option>${Object.keys(window.EQUIPAMENTOS || {}).map(k => `<option ${k === f.cat ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
    ${ctx === 'consulta' ? '' : `<label class="lf-pag"><input type="checkbox" data-lf="pagavel" data-ctx="${ctx}" ${f.pagavel ? 'checked' : ''}> Só o que posso pagar</label>
    <label class="lf-pag"><input type="checkbox" data-lf="prof" data-ctx="${ctx}" ${f.prof ? 'checked' : ''}> Só com proficiência</label>`}
  </div>`;
}
/** Saldo da ficha em cobre (todas as moedas). */
const saldoFichaPc = f => Object.entries(f.moedas || {}).reduce((t, [k, v]) => t + (Number(v) || 0) * (MOEDA_PC[k] || 0), 0);
/** Paga um valor com as moedas da ficha: mantém platina e electro enquanto der e devolve o troco em ouro, prata e cobre. */
function pagarComMoedas(f, valorPc) {
  let resto = saldoFichaPc(f) - valorPc; if (resto < 0) return false;
  const m = f.moedas, pl = Math.min(Number(m.pl) || 0, Math.floor(resto / 1000)); resto -= pl * 1000;
  const pe = Math.min(Number(m.pe) || 0, Math.floor(resto / 50)); resto -= pe * 50;
  f.moedas = { pc: resto % 10, pp: Math.floor(resto % 100 / 10), pe, po: Math.floor(resto / 100), pl };
  return true;
}
/** Janela "Loja" da ficha pronta. */
function abrirLojaFicha() {
  const saldo = saldoFichaPc(E.ficha);
  modal('Loja', `<p class="pontos" id="loja-saldo"><b>${fmtPc(saldo)}</b> nas moedas da ficha</p>
    <p class="nota">Itens e preços do Livro do Jogador. A compra desconta das moedas, entra no Equipamento e, se for arma, nos Ataques.</p>
    ${filtrosLojaHTML('ficha')}<div id="loja-res-ficha">${tabelaLojaHTML('ficha', saldo)}</div>`);
  $('#lf-q-ficha').focus();
}
const atualizaLoja = ctx => { const r = $('#loja-res-' + ctx); if (!r) return; const saldo = ctx === 'ficha' ? saldoFichaPc(E.ficha) : ctx === 'consulta' ? Infinity : orcamentoPc() - gastoPc(); r.innerHTML = tabelaLojaHTML(ctx, saldo); };
/** Aba "Catálogo de itens" do topo: a tabela da loja só para consulta (sem comprar). */
function abrirCatalogoItens() {
  modal('Catálogo de itens', `<p class="nota">Itens, preços e pesos do Livro do Jogador. Para comprar, use a loja do passo Riqueza ou o botão "Abrir loja" da ficha.</p>
    ${filtrosLojaHTML('consulta')}<div id="loja-res-consulta">${tabelaLojaHTML('consulta', Infinity)}</div>`);
  $('#lf-q-consulta').focus();
}
// Filtros: atualizam só a tabela (sem redesenhar a tela), para a busca não perder o foco a cada letra.
document.addEventListener('input', e => {
  const t = e.target; if (t.dataset?.lf === undefined) return;
  const f = LOJA_F[t.dataset.ctx]; f[t.dataset.lf] = t.type === 'checkbox' ? t.checked : t.value;
  e.stopImmediatePropagation(); atualizaLoja(t.dataset.ctx);
}, true);
document.addEventListener('change', e => { if (e.target.dataset?.lf !== undefined || e.target.classList?.contains('loja-q')) e.stopImmediatePropagation(); }, true);
// Comprar (registrado em captura para não cair no tratador geral de cliques).
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-loja-comprar]'); if (!b) return;
  e.stopImmediatePropagation();
  const it = itemSRD(b.dataset.lojaComprar), q = Math.max(1, Number(b.closest('tr').querySelector('.loja-q').value) || 1); if (!it) return;
  if (b.dataset.ctx === 'criacao') {
    E.lojaMsg = '';
    // Nada é bloqueado por regra de uso (pedido de Keura): só falta de dinheiro impede a compra; o resto vira aviso.
    if (custoPc(it) * q > orcamentoPc() - gastoPc()) E.lojaMsg = 'Dinheiro insuficiente para ' + q + '× ' + it.nome + '.';
    else {
      const x = E.compras.find(c => c.nome === it.nome); if (x) x.qtd += q; else E.compras.push({ nome: it.nome, qtd: q, custoPc: custoPc(it) });
      if (raca()?.semArmadura && it.cat === 'armor' && it.subEn !== 'Shield') E.lojaMsg = 'Comprado, mas atenção: Constructos Menores não podem usar armaduras leves, médias ou pesadas (apenas escudo).';
    }
    salvar(); render(true); return;
  }
  const f = E.ficha;
  if (!pagarComMoedas(f, custoPc(it) * q)) { $('#loja-saldo').innerHTML = `<b>${fmtPc(saldoFichaPc(f))}</b> nas moedas da ficha <span class="aviso">Dinheiro insuficiente para ${q}× ${esc(it.nome)}.</span>`; return; }
  f.equipamento = (String(f.equipamento || '').replace(/\s+$/, '') + (f.equipamento ? '\n' : '') + q + '× ' + it.nome);
  if (it.cat === 'armor' && f.defesas && !f.defesas.some(d => d.nome === it.nome)) f.defesas.push(defesaDoItem(it));
  if (it.cat === 'weapon') f.ataques = (String(f.ataques || '').replace(/\s+$/, '') + (f.ataques ? '\n' : '') + linhaAtaque(it, f.atributos, prof(Number(f.nivel) || 1), [f.proficiencias].join(', ')));
  salvar(); render(true);
  $('#loja-saldo').innerHTML = `<b>${fmtPc(saldoFichaPc(f))}</b> nas moedas da ficha · comprado: ${q}× ${esc(it.nome)}`;
  atualizaLoja('ficha');
}, true);
/** Dinheiro total em cobre: riqueza da classe + moedas do antecedente (regra de Aedrim). */
function orcamentoPc() { const a = antecedente(); let t = riquezaClasse() * 100; Object.entries(a?.moedas || {}).forEach(([k, v]) => t += v * MOEDA_PC[k]); return t; }
/** Quanto já foi gasto na loja, em cobre. */
const gastoPc = () => (E.compras || []).reduce((t, c) => t + c.custoPc * c.qtd, 0);
/**
 * Linhas de ataque das armas compradas: bônus para acertar e dano.
 * Armas de acuidade (Finesse) usam o maior entre For e Des; armas à distância usam Des.
 * A proficiência é conferida pelo nome em inglês (nomeEn/subEn/propsEn), porque os textos de
 * proficiência da classe e da raça estão em português e podem citar a arma pelo nome (ex.: "rapieiras").
 */
function ataquesTexto(at, c) {
  const pb = prof(E.nivel);
  const r = raca(), sr = subraca();
  const lista = [c.armas, ...(r?.proficiencias?.armas || []), ...(sr?.proficiencias?.armas || []), ...valoresEscolha('armas')].join(', ');
  return (E.compras || []).map(x => itemSRD(x.nome)).filter(e => e && e.cat === 'weapon').map(e => linhaAtaque(e, at, pb, lista)).join('\n');
}
/** Linha de ataque de uma arma: bônus para acertar e dano, conferindo a proficiência no texto das proficiências. */
function linhaAtaque(e, at, pb, profTexto) {
  {
    const fin = (e.propsEn || []).includes('Finesse'), dist = e.alcance === 'Ranged';
    const attr = dist ? 'des' : fin ? (mod(at.des) >= mod(at.for) ? 'des' : 'for') : 'for';
    const temProf = temProfItem(e, profTexto);
    return `${e.nome}: ${sinal(mod(at[attr]) + (temProf ? pb : 0))} para acertar, ${e.dano} ${sinal(mod(at[attr]))}${temProf ? '' : ' (verifique a proficiência)'}${e.props?.length ? ' — ' + e.props.join(', ') : ''}`;
  }
}
/**
 * Lista completa de magias disponíveis: SRD (em português) + magias de Aedrim + magias do compêndio
 * do jogador que não estão no SRD e são permitidas pelo livro extra.
 * Para magias que estão nos dois, fica a versão traduzida do SRD, mas com as listas de subclasse do
 * compêndio (magias de domínio, juramento e patrono), que o SRD não traz.
 */
function listaMagias(todosLivros = false, semDaFicha = false) {
  // semDaFicha: sem as magias próprias da ficha aberta (a importação compara só com os livros).
  // todosLivros: só a consulta (aba "Lista de magias") usa, para ver as magias de todas as expansões.
  const aed = { Bardo: 'bard', Bruxo: 'warlock', Clérigo: 'cleric', Druida: 'druid', Feiticeiro: 'sorcerer', Guardi: 'ranger', Mago: 'wizard', Paladino: 'paladin' };
  // Escola com maiúscula (o documento tem "transmutação" numa magia), para os filtros e as tags por escola acharem.
  const extras = window.AEDRIM_EXTRAIDO.magias.map(x => ({ nome: x.nome + ' (Aedrim)', livro: 'Aedrim', nivel: x.nivel || 0, escola: x.escola ? x.escola[0].toUpperCase() + x.escola.slice(1) : x.escola, classes: Object.entries(aed).filter(([k]) => x.classes.includes(k)).map(([, v]) => v), texto: x.texto }));
  const livro = E.ficha?.livroExtra || E.livroExtra;
  const comp = COMP?.magias || [];
  const porEn = {}; comp.forEach(x => porEn[x.nomeEn] = x);
  // Listas de classe que só valem com o livro escolhido (ex.: Tasha põe o Artífice e as listas expandidas).
  const comLivro = (cls, x) => [...new Set(cls.concat(todosLivros ? Object.values(x?.classesLivro || {}).flat() : [], x?.classesLivro?.[livro] || [], x?.classesLivro?.[LIVRO_PADRAO] || []))];
  const srd = SRD.magias.map(x => Object.assign({ livro: 'Livro do Jogador' }, x, porEn[x.nomeEn] ? { subs: porEn[x.nomeEn].subs, classes: comLivro(x.classes, porEn[x.nomeEn]) } : {}));
  const temSRD = new Set(SRD.magias.map(x => x.nomeEn));
  const doMonge = ME.magias.filter(x => !temSRD.has(x.nomeEn)).map(x => Object.assign({ livro: 'Aedrim' }, x)), enMonge = new Set(doMonge.map(x => x.nomeEn));
  // Magias do Mal Elemental reimpressas no Guia de Xanathar (pedido de Keura): com Xanathar escolhido, aparecem como
  // de Xanathar (nome e livro). Na consulta (todosLivros) ficam com os dois livros, para o filtro achar por qualquer um.
  const livroDe = x => x.origem === LIVRO_EE && livro === LIVRO_XGE ? LIVRO_XGE : x.origem;
  const doComp = comp.filter(x => !temSRD.has(x.nomeEn) && !enMonge.has(x.nomeEn) && !x.noSRD && (todosLivros || magiaPermitida(x.origem, livro))).map(x => Object.assign({}, x, { livro: livroDe(x), livros: todosLivros && x.origem === LIVRO_EE ? [LIVRO_EE, LIVRO_XGE] : undefined, classes: comLivro(x.classes, x), nome: x.origem === 'Livro do Jogador' ? x.nome : x.nome + ' (' + livroDe(x) + ')' }));
  // Magias trazidas de uma ficha do Firecast que não existem nas listas acima (texto e nome do próprio jogador).
  const nomes = new Set(srd.concat(extras, doComp, doMonge).map(x => x.nome));
  const daFicha = (semDaFicha ? [] : E.ficha?.magiasExtras || []).filter(x => !nomes.has(x.nome)).map(x => Object.assign({ classes: [], escola: '', livro: LIVRO_JOGADOR }, x));
  return srd.concat(extras, doComp, doMonge, daFicha);
}

/** "Livro" das magias criadas pelo jogador ou trazidas de uma ficha do Firecast. */
const LIVRO_JOGADOR = 'Criadas pelo jogador';
/** Livros que aparecem numa lista de magias, na ordem: Livro do Jogador, Aedrim, os outros e as do jogador. */
const livrosDe = lista => { const ordem = ['Livro do Jogador', 'Aedrim']; const l = [...new Set(lista.flatMap(x => x.livros || [x.livro]).filter(Boolean))];
  return l.sort((a, b) => (ordem.indexOf(a) + 1 || 50) - (ordem.indexOf(b) + 1 || 50) || (a === LIVRO_JOGADOR) - (b === LIVRO_JOGADOR) || a.localeCompare(b)); };

// ===================== validação por passo =====================
/**
 * O que ainda falta escolher num passo. Lista vazia = passo completo.
 * Centralizar aqui permite usar a mesma regra para: desativar "Continuar", mostrar a mensagem do que falta,
 * marcar o passo como feito na barra e bloquear pular passos.
 * @param {string} passo id do passo (PASSOS)
 * @returns {string[]} mensagens em português
 */
function pendencias(passo) {
  const p = [];
  if (passo === 'raca') {
    if (!E.livroExtra) p.push('Escolha o livro extra (ou nenhum).');
    const r = raca(); if (!r) return [...p, 'Escolha uma raça.'];
    if (r.subracas && !subraca()) p.push('Escolha uma sub-raça.');
    const op = r.asi[E.asiOpcao];
    (op.escolha || []).forEach((esc, i) => { for (let j = 0; j < esc.qtd; j++) if (!E.asiEscolhas['r' + i + '_' + j]) p.push('Escolha os atributos do aumento racial.'); });
    (subraca()?.asiEscolha || []).forEach((esc, i) => { for (let j = 0; j < esc.qtd; j++) if (!E.asiEscolhas['s' + i + '_' + j]) p.push('Escolha o atributo da sub-raça.'); });
    escolhasRaca().forEach(e => { if (valoresEscolha(e.id).length < e.qtd) p.push(`Complete: ${e.label}.`); });
    { const tr = valoresEscolha('talento')[0]; if (tr && atrDoTalento(tr).length > 1 && !atrEscolhido(tr, E.talentoRacaAtr)) p.push(`Escolha o atributo que ${tr} aumenta.`); }
    if (valoresEscolha('caracteristicas').includes('Sentidos Felinos') && arr(E.racaEscolhas.sentidosFelinos).filter(Boolean).length < 2) p.push('Escolha as 2 perícias de Sentidos Felinos.');
  }
  if (passo === 'classe') {
    const c = classe(); if (!c) return ['Escolha uma classe.'];
    if (c.nivelSub <= E.nivel && !E.subclasseId) p.push(`Escolha: ${c.rotuloSub}.`);
    if (E.nivel > 1 && arr(E.pvRolagens).length < E.nivel - 1) p.push('Role os dados de vida dos níveis acima do 1º.');
    if (E.subclasseId === 'outra' && !E.subclasseOutra.trim()) p.push('Escreva o nome da subclasse e o livro.');
    (c.escolhas || []).forEach(e => { if (!E.classeEscolhas[e.id]) p.push(`Escolha: ${e.label}.`); });
    faltaEscolhas(escolhasCriacao(), e => qtdEscolha(e, E.nivel), E.escolhasNivel || {}, E.escolhasNivelTxt || {}, ctxEscCriacao()).forEach(l => p.push(`Escolha: ${l}.`));
    if (mongeElemCriacao()) {
      if (telemCriacao().length < porNivel(ME.truques.qtd, E.nivel)) p.push('Escolha os truques do Iniciado no Caminho.');
      if (discCriacao().length < porNivel(ME.qtd, E.nivel)) p.push('Escolha as disciplinas elementares.');
    }
  }
  if (passo === 'atributos' && pontosGastos() > window.COMPRA_PONTOS.total) p.push('Você gastou mais de 27 pontos.');
  if (passo === 'atributos') niveisAsiCriacao().forEach((k, i) => { const q = asiCriacao(i);
    if (q.tipo === 'tal' ? !q.tal || (atrDoTalento(q.tal).length > 1 && !atrEscolhido(q.tal, q.talAtr)) : (!q.a || (q.modo === '11' && (!q.b || q.b === q.a)))) p.push(`Escolha o Aumento no Valor de Habilidade do nível ${k}.`); });
  if (passo === 'antecedente') {
    const a = antecedente(); if (!a) return ['Escolha um antecedente.'];
    if (a.periciasEscolha && E.antecedenteEscolhas.filter(Boolean).length < a.periciasEscolha.qtd) p.push('Escolha as perícias do antecedente.');
    if (a.id === 'outro' && (!(E.antOutro?.nome || '').trim() || !(E.antOutro?.recursoNome || '').trim())) p.push('Escreva o nome e o recurso do antecedente.');
  }
  if (passo === 'pericias') {
    const c = classe();
    if (c && E.periciasClasse.filter(Boolean).length < c.pericias.qtd) p.push(`Escolha ${c.pericias.qtd} perícias de classe.`);
    if (E.periciasLivres.filter(Boolean).length < periciasRepetidas()) p.push('Escolha a perícia substituta.');
    const ps = profSubCriacao(), qEx = c ? qtdEspecializacao(c.id, E.nivel) : 0;
    if (ps && periciasSubAtivas().length < ps.qtd) p.push(`Escolha as perícias de ${ps.nome}.`);
    if (qEx && E.especializacao.slice(0, qEx).filter(Boolean).length < qEx) p.push('Escolha as perícias de Especialização.');
    p.push(...pendenciasMagia());
    if (E.idiomas.filter(Boolean).length < idiomasInfo().livres) p.push('Escolha todos os idiomas.');
    else if (alfabetizacao().modo === 'uma' && !alfabetizacao().le.length) p.push('Escolha a língua que o personagem sabe ler e escrever.');
  }
  if (passo === 'riqueza' && !E.riqueza.rolagem) p.push('Role a riqueza inicial da classe.');
  if (passo === 'detalhes' && !E.detalhes.nome.trim()) p.push('Dê um nome ao personagem.');
  return p;
}
/** Um passo só pode ser aberto se todos os anteriores estiverem completos (a ficha, se já existir, sempre pode). */
const passoLiberado = id => {
  const i = PASSOS.findIndex(p => p.id === id);
  if (id === 'ficha') return !!E.ficha || PASSOS.slice(1, 8).every(p => !pendencias(p.id).length);
  for (let k = 1; k < i; k++) if (pendencias(PASSOS[k].id).length) return false;
  return true;
};

// ===================== componentes =====================
// Pequenas funções que devolvem HTML repetido em várias telas.
/** Lista de traços { nome, texto } em <ul>. */
/**
 * Texto de característica com formatação: quebras de linha viram linhas separadas e blocos de linhas
 * "a | b" (como a tabela d100 do Surto de Magia Selvagem no compêndio) viram uma tabela de verdade.
 * A primeira linha do bloco é o cabeçalho.
 */
function textoRico(t) {
  const linhas = String(t || '').split('\n'), out = [];
  for (let i = 0; i < linhas.length; i++) {
    if (linhas[i].includes(' | ') && (linhas[i + 1] || '').includes(' | ')) {
      const bloco = []; while (i < linhas.length && linhas[i].includes(' | ')) bloco.push(linhas[i++].split(' | ').map(c => c.trim())); i--;
      const [cab, ...corpo] = bloco;
      out.push(`<div class="tabela-rolagem"><table class="tab-traco"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${corpo.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (linhas[i].trim()) out.push(`<span class="linha-traco">${esc(linhas[i])}</span>`);
  }
  return out.join('');
}
const tracosHTML = l => `<ul class="tracos">${l.map(t => `<li><b>${esc(t.nome)}.</b> ${textoRico(t.texto)}</li>`).join('')}</ul>`;
/** Cartão clicável de escolha (raça, classe, antecedente...). data-grupo diz ao listener de clique o que foi escolhido. */
const cartao = (grupo, id, titulo, sub, ativo) => `<button type="button" class="cartao" data-grupo="${grupo}" data-id="${esc(id)}" aria-pressed="${ativo}"><b>${esc(titulo)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
/** <select> com opção vazia; "desab" desativa opções já usadas em outro select (ex.: não repetir perícia). */
const selectHTML = (attrs, opcoes, valor, vazio = 'Escolha…', desab = []) =>
  `<select ${attrs}><option value="">${esc(vazio)}</option>${opcoes.map(o => `<option ${o === valor ? 'selected' : ''} ${desab.includes(o) && o !== valor ? 'disabled' : ''}>${esc(o)}</option>`).join('')}</select>`;
/** Botões Voltar/Continuar; Continuar fica desativado e mostra o motivo enquanto houver pendências. */
const navegacao = (ant, prox, rotulo = 'Continuar') => {
  const pend = pendencias(E.passo);
  return `<div class="navegar"><button type="button" class="btn" data-ir="${ant}">Voltar</button>
    <div>${pend.length ? `<p class="nota" style="margin:0 0 6px">${esc(pend[0])}</p>` : ''}<button type="button" class="btn pri" data-ir="${prox}" ${pend.length ? 'disabled' : ''}>${esc(rotulo)}</button></div></div>`;
};
/** Painel lateral "Seu personagem", atualizado a cada render para o jogador ver o efeito das escolhas. */
function resumoHTML() {
  const at = atributosFinais(), r = raca(), s = subraca(), c = classe(), sc = subclasse(), a = antecedente();
  return `<aside class="resumo"><h3>Seu personagem</h3><dl>
    <dt>Raça</dt><dd>${esc(r ? r.nome + (s ? ' — ' + s.nome : '') : '—')}</dd>
    <dt>Classe</dt><dd>${esc(c ? c.nome + ' ' + E.nivel + (sc ? ' — ' + (sc.id === 'outra' ? E.subclasseOutra || 'outra' : sc.nome) : '') : '—')}</dd>
    <dt>Livro extra</dt><dd>${esc(E.livroExtra || '—')}</dd>
    <dt>Antecedente</dt><dd>${esc(a?.nome || '—')}</dd>
    ${ATR.map(x => `<dt>${x.nome}</dt><dd>${at[x.id]} (${sinal(mod(at[x.id]))})</dd>`).join('')}
    ${c ? `<dt>PV</dt><dd>${calcularPV(at)}</dd><dt>CA</dt><dd>${calcularCA(at).ca}</dd>` : ''}
    <dt>Deslocamento</dt><dd>${m(deslocamento())}${bonusDeslocCriacao().partes.length ? ` <span class="nota">(${esc(bonusDeslocCriacao().partes.join(', '))})</span>` : ''}</dd>
  </dl></aside>`;
}

// ===================== telas =====================
// Cada função devolve o HTML de um passo a partir do estado E. Nenhuma delas altera E:
// as mudanças acontecem só nos listeners de evento, o que deixa o fluxo fácil de seguir.
/** Tela inicial: criar novo, continuar rascunho ou importar ficha XML (arquivo ou colado). */
/** Selo da versão do site (js/versao.js). O que mudou em cada versão fica no CHANGELOG.md do repositório. */
const versaoHTML = () => window.VERSAO ? `<p class="versao">Versão ${esc(String(window.VERSAO))}</p>` : '';
function telaInicio() {
  const temRascunho = E.racaId || E.classeId || E.ficha;
  return `<section class="inicio">
    <div>
      <h2>Forje um herói para Aedrim</h2>
      <p>Crie um personagem seguindo as regras de Aedrim: raças do mundo, classes retrabalhadas, compra de pontos e riqueza inicial da classe com o equipamento do antecedente. No fim, você recebe uma ficha editável que pode exportar em PDF ou XML.</p>
      <div class="escolhas">
        <button type="button" class="btn pri grande" id="novo">Criar novo personagem<small>Passo a passo: raça, classe, atributos, antecedente, perícias, riqueza.</small></button>
        ${temRascunho ? `<button type="button" class="btn grande" id="continuar">Continuar de onde parei<small>${esc(E.detalhes.nome || 'Rascunho salvo neste navegador')}</small></button>` : ''}
        <label class="btn grande" for="arquivo" style="margin:0;font-weight:600">Importar ficha (XML)<small>Abra um arquivo exportado por este criador.</small></label>
        <input type="file" id="arquivo" accept=".xml,text/xml,application/xml" hidden>
        <button type="button" class="btn" id="colar">Colar XML em vez de abrir arquivo</button>
        <button type="button" class="btn grande" id="inicio-ficha-fc">⬇ Baixar a Ficha de Aedrim para o Firecast<small>O plugin da ficha, com o passo a passo para instalar.</small></button>
      </div>
      ${versaoHTML()}
    </div>
    <svg class="ilustra" viewBox="0 0 400 400" role="img" aria-label="Brasão de Aedrim: uma espada sobre um tomo aberto">
      <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d2384f"/><stop offset="1" stop-color="#6d1422"/></linearGradient></defs>
      <circle cx="200" cy="200" r="180" fill="none" stroke="var(--line)" stroke-width="2"/>
      <circle cx="200" cy="200" r="150" fill="var(--bg3)"/>
      <path d="M80 250 Q200 210 200 250 Q200 210 320 250 L320 300 Q200 260 200 300 Q200 260 80 300 Z" fill="var(--bg2)" stroke="var(--ink)" stroke-width="3"/>
      <path d="M200 250 L200 300" stroke="var(--ink)" stroke-width="3"/>
      <g stroke="var(--mut)" stroke-width="2">${[0, 1, 2].map(i => `<path d="M100 ${262 + i * 10} Q150 ${248 + i * 10} 190 ${262 + i * 10}"/><path d="M210 ${262 + i * 10} Q250 ${248 + i * 10} 300 ${262 + i * 10}"/>`).join('')}</g>
      <path d="M192 60 L208 60 L212 220 L200 240 L188 220 Z" fill="url(#g1)" stroke="var(--ink)" stroke-width="3"/>
      <rect x="160" y="210" width="80" height="12" rx="4" fill="var(--ink)"/>
      <rect x="194" y="222" width="12" height="40" fill="var(--ink)"/>
      <circle cx="200" cy="270" r="10" fill="#d2384f" stroke="var(--ink)" stroke-width="3"/>
    </svg>
  </section>`;
}

/**
 * Ancestral Dracônico do Meio-Dragão em três etapas: tipo (Cromático, Metálico ou Gema, cada quadro com a
 * sua Herança Ancestral), depois a cor/material, e por fim o elemento e o que ele muda nos traços da raça.
 */
function dragaoHTML(r) {
  const val = arr(E.racaEscolhas.ancestral)[0] || '';
  const tipo = E.racaEscolhas.dragaoTipo || (val.match(/\(([^)]+)\)$/) || [])[1] || '';
  const d = r.dragoes[tipo];
  const [cor, dano] = val ? val.split(' (')[0].split(' — ') : [];
  return `<div class="dragao-escolha"><label>Ancestral Dracônico: tipo de dragão</label>
    <div class="cartoes dragao-tipos">${Object.entries(r.dragoes).map(([t, x]) => `<button type="button" class="cartao" data-grupo="dragaoTipo" data-id="${esc(t)}" aria-pressed="${t === tipo}"><b>${esc(t)}</b><small>${esc(x.cores.map(c => c[0]).join(', '))}</small></button>`).join('')}</div>
    ${d ? `<label>${tipo === 'Gema' ? 'Material' : 'Cor'} do dragão</label><div class="cartoes mini-cartoes">${d.cores.map(([c, dn]) => cartao('dragao', `${c} — ${dn} (${tipo})`, c, dn, val === `${c} — ${dn} (${tipo})`)).join('')}</div>` : ''}
    ${d ? `<div class="painel-dados dragao-elemento">${val ? `<b>Elemento: ${esc(dano)}</b> (dragão ${esc(cor.toLowerCase())}, ${esc(tipo)})` : `<b>${esc(tipo)}</b>: escolha ${tipo === 'Gema' ? 'o material' : 'a cor'} para ver o elemento.`}
      <ul class="tracos">${val ? `<li><b>Arma de Sopro:</b> cone de 4,5 m, salvaguarda de Destreza, dano ${esc(dano.toLowerCase())} (1d10; 2d10 no 5º, 3d10 no 11º, 4d10 no 17º nível).</li>
      <li><b>Resistência a Dano:</b> ${esc(dano.toLowerCase())}.</li>` : ''}
      <li><b>Herança Ancestral (${esc(tipo)}, 5º nível):</b> ${esc(d.heranca)}</li></ul></div>` : ''}</div>`;
}
/** Passo 1: livro extra, raça, sub-raça, aumentos de atributo e escolhas raciais. O livro é escolhido aqui porque afeta subclasses, talentos e magias. */
/** Resumo de lore de Aedrim da raça ou classe (js/data/lore.js); sem texto, mostra o aviso de "em breve". */
function loreHTML(tipo, id) {
  const l = (window.LORE?.[tipo] || {})[id];
  // Raças: o trecho "como Aventureiros" do documento vem por último, em destaque.
  const av = tipo === 'racas' ? window.LORE?.aventura?.[id] : null;
  const corpo = l ? l.map(p => `<p>${esc(p)}</p>`).join('') : `<p class="nota">${esc(window.LORE_PENDENTE || '')}</p>`;
  return `<div class="lore">${corpo}${av ? `<p class="lore-aventura"><b>Como aventureiro:</b> ${esc(av)}</p>` : ''}</div>`;
}
function telaRaca() {
  const r = raca(), s = subraca();
  let det = '';
  if (r) {
    const op = r.asi[E.asiOpcao] || r.asi[0];
    const asiOps = r.asi.length > 1 ? `<label>Aumento de atributo</label><div class="cartoes">${r.asi.map((o, i) => cartao('asi', i, o.label, '', i === E.asiOpcao)).join('')}</div>` : `<p><b>Aumento de atributo:</b> ${esc(op.label)}</p>`;
    const escAtr = (lista, pref) => lista.map((esc1, i) => Array.from({ length: esc1.qtd }, (_, j) => {
      const k = pref + i + '_' + j;
      const usados = Object.entries(E.asiEscolhas).filter(([kk, v]) => kk.startsWith(pref + i) && kk !== k).map(([, v]) => v);
      const outros = pref === 'r' ? Object.entries(E.asiEscolhas).filter(([kk]) => kk.startsWith('r') && !kk.startsWith('r' + i)).map(([, v]) => v) : [];
      const bloqueados = [...usados, ...outros, ...(esc1.exceto || [])];
      return `<div><label for="asi-${k}">+${esc1.valor} em</label><select id="asi-${k}" data-asi="${k}"><option value="">Escolha…</option>${ATR.map(a => `<option value="${a.id}" ${E.asiEscolhas[k] === a.id ? 'selected' : ''} ${bloqueados.includes(a.id) ? 'disabled' : ''}>${a.nome}</option>`).join('')}</select></div>`;
    }).join('')).join('');
    const escolhaHTML = e => {
      const vals = arr(E.racaEscolhas[e.id]);
      if (e.id === 'ancestral' && r.dragoes) return dragaoHTML(r);
      if (e.id === 'talento' && talentosPermitidos().length) return `<div class="tal-escolha"><label>${esc(e.label)}</label>${selectHTML(`data-re="talento" data-j="0"`, talentosPermitidos().map(t => t.nome), vals[0])}${talentosHTML(vals[0], 'raca', E.talentoRacaAtr || '')}</div>`;
      if (e.opcoes === 'texto') return Array.from({ length: e.qtd }, (_, j) => `<div><label for="re-${e.id}-${j}">${esc(e.label)}${e.qtd > 1 ? ' ' + (j + 1) : ''}</label><input id="re-${e.id}-${j}" data-re="${e.id}" data-j="${j}" value="${esc(vals[j] || '')}"></div>`).join('');
      const ops = e.opcoes === 'pericias' ? TODAS_PERICIAS : e.opcoes;
      return Array.from({ length: e.qtd }, (_, j) => `<div><label>${esc(e.label)}${e.qtd > 1 ? ' ' + (j + 1) : ''}</label>${selectHTML(`data-re="${e.id}" data-j="${j}"`, ops, vals[j], 'Escolha…', vals.filter((_, k) => k !== j))}</div>`).join('');
    };
    const detalhesEsc = Object.entries(r.detalhesEscolhas || {}).filter(([k]) => !r.dragoes && escolhasRaca().some(e => valoresEscolha(e.id).includes(k))).map(([k, v]) => ({ nome: k, texto: v }));
    const felinas = valoresEscolha('caracteristicas');
    const sentidos = felinas.includes('Sentidos Felinos') ? [0, 1].map(j => `<div><label>Sentidos Felinos: perícia ${j + 1}</label>${selectHTML(`data-re="sentidosFelinos" data-j="${j}"`, ['Atletismo', 'Acrobacia', 'Furtividade', 'Percepção', 'Sobrevivência'], arr(E.racaEscolhas.sentidosFelinos)[j], 'Escolha…', arr(E.racaEscolhas.sentidosFelinos).filter((_, k) => k !== j))}</div>`).join('') : '';
    const supos = [r.deslocamentoSuposto && 'O documento não informa o deslocamento desta raça; usei 9 m.', r.idiomasSupostos && 'O documento não informa os idiomas desta raça; usei 1 idioma à escolha.'].filter(Boolean);
    det = `<div class="painel">
      <h3 style="margin-top:0">${esc(r.nome)}</h3>
      ${loreHTML('racas', r.id)}
      <p class="nota">Tamanho ${esc(s?.tamanho || r.tamanho)} · Deslocamento ${m(deslocamentoRaca())}${r.natacao ? ' · Natação ' + m(r.natacao) : ''}${(s?.visaoEscuro || r.visaoEscuro) ? ' · Visão no escuro ' + m(s?.visaoEscuro || r.visaoEscuro) : ''}</p>
      ${supos.map(t => `<p class="aviso">Suposição: ${esc(t)}</p>`).join('')}
      ${asiOps}<div class="linha">${escAtr(op.escolha || [], 'r')}</div>
      ${tracosHTML(r.tracos)}
      ${r.subracas ? `<h3>Sub-raça</h3><div class="cartoes">${r.subracas.map(x => cartao('subraca', x.id, x.nome, Object.entries(x.asi || {}).map(([k, v]) => sinal(v) + ' ' + ABREV[k]).join(', ') || (x.asiEscolha ? '+1 à escolha' : ''), x.id === E.subracaId)).join('')}</div>` : ''}
      ${s ? `<div class="linha">${escAtr(s.asiEscolha || [], 's')}</div>${tracosHTML(s.tracos)}` : ''}
      ${escolhasRaca().length ? `<h3>Escolhas da raça</h3><div class="linha">${escolhasRaca().map(escolhaHTML).join('')}${sentidos}</div>` : ''}
      ${detalhesEsc.length ? tracosHTML(detalhesEsc) : ''}
    </div>`;
  }
  return `<div class="grade"><section>
    <div class="painel" style="margin-top:0"><label for="livro" style="margin-top:0">Livro extra oficial deste personagem (apenas um)</label>
      ${selectHTML('id="livro"', ['Nenhum', ...window.LIVROS_EXTRAS], E.livroExtra, 'Escolha…')}
      <p class="nota">Permitidos: Livro do Jogador, material de Aedrim e um único livro extra oficial da 5e (2014). Livros de cenário não são permitidos (ex.: Silvery Barbs, de Strixhaven). O conteúdo de fora do Livro do Jogador e de Aedrim só pode vir deste livro.</p></div>
    <h2>Escolha sua raça</h2>
    <p>Somente as raças presentes em Aedrim estão disponíveis, com as modificações do mundo.</p>
    <div class="cartoes">${window.RACAS.map(x => cartao('raca', x.id, x.nome, x.asi[0].label + (x.asi.length > 1 ? ' ou outra' : ''), x.id === E.racaId)).join('')}</div>
    ${det}
    ${navegacao('inicio', 'classe')}
  </section>${resumoHTML()}</div>`;
}

/** Passo 2: classe, nível, subclasse (base, de Aedrim ou do livro extra), escolhas de classe e características por nível. */
/** Título da opção "Outra" no gênero do rótulo da subclasse: "Outra Tradição Arcana", "Outro Colégio de Bardo". */
const nomeOutra = c => (/^(Tradição|Origem)/.test(c.rotuloSub) ? 'Outra ' : 'Outro ') + c.rotuloSub;
function telaClasse() {
  const c = classe(), sc = subclasse();
  let det = '';
  if (c) {
    const feats = featuresClasse(c, E.nivel);
    const resumo = resumoNivel(c, sc, E.nivel);
    const temLivro = E.livroExtra && E.livroExtra !== 'Nenhum';
    // "Outra" é sempre a última opção, no gênero do rótulo da subclasse (Outra Tradição, Outro Colégio...).
    const subs = c.subclasses.concat(subsLivro(c), [{ id: 'outra', nome: nomeOutra(c) }]);
    const subFeats = featuresSub(sc, 20);
    det = `<div class="painel">
      <h3 style="margin-top:0">${esc(c.nome)} ${c.aedrim ? '<span class="tag">Retrabalhada em Aedrim</span>' : ''}</h3>
      ${loreHTML('classes', c.id)}
      ${c.aedrimNota ? `<p class="aviso">${esc(c.aedrimNota)}</p>` : ''}
      <p class="nota">Dado de vida d${c.dv} · Salvaguardas: ${c.salvaguardas.map(s => ATR_NOME[s]).join(', ')} · Riqueza inicial: ${c.riqueza.dados}d4${c.riqueza.mult > 1 ? ' × ' + c.riqueza.mult : ''} po${c.conjuracao ? ' · Conjuração: ' + ATR_NOME[c.conjuracao] : ''}</p>
      <p><b>Armaduras:</b> ${esc(c.armaduras)}<br><b>Armas:</b> ${esc(c.armas)}${c.ferramentas ? `<br><b>Ferramentas:</b> ${esc(c.ferramentas)}` : ''}<br><b>Perícias:</b> escolha ${c.pericias.qtd} ${c.pericias.de === 'qualquer' ? 'quaisquer' : 'entre ' + esc(c.pericias.de.join(', '))}</p>
      <div class="linha">
        <div><label for="nivel">Nível</label><select id="nivel">${Array.from({ length: 20 }, (_, i) => `<option ${i + 1 === E.nivel ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></div>
        ${(c.escolhas || []).map(e => `<div><label>${esc(e.label)}</label>${selectHTML(`data-ce="${e.id}"`, e.opcoes, E.classeEscolhas[e.id])}</div>`).join('')}
      </div>
      ${resumo.length ? `<p><b>No nível ${E.nivel}:</b> ${esc(resumo.join(' · '))}</p>` : ''}
      ${pvRolagensHTML(c)}
      ${!c.aedrim && c.nivel1 ? `<details><summary>Resumo do 1º nível em português</summary>${tracosHTML(c.nivel1)}</details>` : ''}
      <h3>Características até o nível ${E.nivel}</h3>
      ${!c.aedrim ? '<p class="nota">Texto do Livro do Jogador (já incluído no site, traduzido).</p>' : ''}
      <details open><summary>${feats.length} características</summary>${tracosHTML(feats.map(f => ({ nome: f.nome + ' (nível ' + f.nivel + ')', texto: f.texto })))}</details>
      ${opcionaisHTML(c)}
      <h3>${esc(c.rotuloSub)} <span class="nota">(a partir do ${c.nivelSub}º nível${c.nivelSub > E.nivel ? '; liberada no LVL UP!' : ''})</span></h3>
      ${c.nivelSub > E.nivel ? `<p class="nota">A subclasse só pode ser escolhida a partir do ${c.nivelSub}º nível. As opções ficam aqui para consulta; a escolha é feita no ⬆ LVL UP! quando o personagem chegar a esse nível.</p>` : ''}
      <div class="cartoes${c.nivelSub > E.nivel ? ' bloq' : ''}">${subs.map(x => cartao('subclasse', x.id, x.nome, x.aedrim ? 'Retrabalhada em Aedrim' : x.livro ? x.livro : x.id === 'outra' ? 'Confirme com seu mestre' : 'Livro do Jogador', x.id === E.subclasseId)).join('')}</div>
      ${E.subclasseId === 'outra' ? `<label for="sub-outra">Nome da subclasse${temLivro ? ' (' + esc(E.livroExtra) + ')' : ' e o livro'}</label><input id="sub-outra" value="${esc(E.subclasseOutra)}" placeholder="${temLivro ? 'Nome da subclasse neste livro' : 'Nome da subclasse — livro'}">` : ''}
      ${sc && !sc.aedrim && !sc.srd && sc.id !== 'outra' ? (subComp(c, sc) ? `<p class="nota">Características de ${esc(sc.nome)} (${esc(subComp(c, sc).origem)}), do compêndio embutido.</p>` : `<p class="nota">${esc(sc.livro || 'Livro do Jogador')}: este conteúdo não é aberto, então nenhuma API traz o texto. Carregue seu compêndio abaixo ou registre as características na ficha a partir do livro.</p>`) : ''}
      ${subFeats.length ? `<details ${E.nivel >= c.nivelSub ? 'open' : ''}><summary>Características de ${esc(sc.id === 'outra' ? E.subclasseOutra || sc.nome : sc.nome)}${sc.srd ? ' (Livro do Jogador)' : ''}</summary>${tracosHTML(subFeats.map(f => ({ nome: f.nome + ' (nível ' + f.nivel + ')', texto: f.texto })))}</details>` : ''}
    </div>${disciplinasCriacaoHTML()}${escolhasCriacaoHTML()}${compHTML(c)}`;
  }
  return `<div class="grade"><section>
    <h2>Escolha sua classe</h2>
    <p>Lembrete de Aedrim: você não recebe o equipamento inicial da classe, apenas a riqueza inicial dela.</p>
    <div class="cartoes">${window.CLASSES.filter(x => !x.livro || x.livro === E.livroExtra).map(x => cartao('classe', x.id, x.nome, 'd' + x.dv + (x.aedrim || x.aedrimNota ? ' · Aedrim' : '') + (x.livro ? ' · ' + x.livro : ''), x.id === E.classeId)).join('')}</div>
    ${det}
    ${navegacao('raca', 'atributos')}
  </section>${resumoHTML()}</div>`;
}

/** Escolhas de Aumento no Valor de Habilidade dos níveis já alcançados na criação (mesmas opções do LVL UP). */
function asiCriacaoHTML() {
  const niveis = niveisAsiCriacao(), c = classe(); if (!niveis.length) return '';
  const tal = talentosPermitidos();
  const opt = (antes, sel, inc) => '<option value="">Escolha…</option>' + ATR.map(a => { const bloq = antes[a.id] + inc > 20;
    return `<option value="${a.id}" ${a.id === sel ? 'selected' : ''} ${bloq ? 'disabled' : ''}>${a.nome} (${antes[a.id]}${bloq ? ', máximo 20' : ''})</option>`; }).join('');
  return `<h3 style="margin-top:18px">Aumento no Valor de Habilidade</h3>
    <p class="nota">Seu personagem começa no nível ${E.nivel}: em cada nível de aumento da classe, escolha atributos ou um talento, como no LVL UP.</p>
    ${niveis.map((k, i) => {
      const q = asiCriacao(i), antes = atributosComAsi(i), inc = q.modo === '2' ? 2 : 1;
      return `<fieldset class="lvl-asi"><legend>${esc(c.nome)} ${k}</legend>
        <div class="linha" role="radiogroup">
          <label><input type="radio" name="asic-tipo-${i}" data-asic-tipo="${i}" value="atr" ${q.tipo === 'atr' ? 'checked' : ''}> Aumentar atributos</label>
          ${tal.length ? `<label><input type="radio" name="asic-tipo-${i}" data-asic-tipo="${i}" value="tal" ${q.tipo === 'tal' ? 'checked' : ''}> Escolher um talento</label>` : ''}</div>
        ${q.tipo === 'atr' ? `<select data-asic-modo="${i}" aria-label="Tipo de aumento do nível ${k}"><option value="2" ${q.modo === '2' ? 'selected' : ''}>+2 em um atributo</option><option value="11" ${q.modo === '11' ? 'selected' : ''}>+1 em dois atributos</option></select>
          <div class="linha"><select data-asic-a="${i}" aria-label="Primeiro atributo do nível ${k}">${opt(antes, q.a, inc)}</select>${q.modo === '11' ? `<select data-asic-b="${i}" aria-label="Segundo atributo do nível ${k}">${opt(antes, q.b, 1)}</select>` : ''}</div>`
        : talentosHTML(q.tal, 'asi' + i, q.talAtr, antes)}</fieldset>`;
    }).join('')}
    <p class="nota">Nenhum atributo passa de 20: as opções que passariam ficam bloqueadas.</p>`;
}
/** Passo 3: compra de pontos (27 pontos, 8 a 15). Os botões "+" ficam desativados quando o próximo valor custa mais do que resta. */
function telaAtributos() {
  const b = bonusRaciais(), base = atributosBase(), at = atributosFinais(), resta = window.COMPRA_PONTOS.total - pontosGastos();
  const cst = window.COMPRA_PONTOS.custo;
  return `<div class="grade"><section>
    <h2>Compra de pontos</h2>
    <p>Distribua 27 pontos. Cada atributo começa em 8 e vai até 15 antes dos bônus raciais. Custos: 9 = 1, 10 = 2, 11 = 3, 12 = 4, 13 = 5, 14 = 7, 15 = 9.</p>
    <div class="pontos"><b>${resta}</b> pontos restantes</div>
    <div class="atrs">${ATR.map(a => {
      const v = E.pontos[a.id];
      const podeSubir = v < 15 && cst[v + 1] - cst[v] <= resta;
      return `<div class="atr"><h4>${a.nome}</h4>
        <div class="ctl"><button type="button" data-pt="${a.id}" data-d="-1" aria-label="Diminuir ${a.nome}" ${v <= 8 ? 'disabled' : ''}>−</button><span class="val">${v}</span><button type="button" data-pt="${a.id}" data-d="1" aria-label="Aumentar ${a.nome}" ${podeSubir ? '' : 'disabled'}>+</button></div>
        <div class="bon">Raça ${sinal(b[a.id])}${at[a.id] !== base[a.id] ? ` · Aumento ${sinal(at[a.id] - base[a.id])}` : ''}</div>
        <div class="tot">${at[a.id]}</div><span class="mod">${sinal(mod(at[a.id]))}</span></div>`;
    }).join('')}</div>
    <div class="linha" style="margin-top:14px"><button type="button" class="btn" id="pt-reset">Recomeçar (tudo 8)</button><button type="button" class="btn" id="pt-padrao">Sugerir 15, 14, 13, 12, 10, 8</button></div>
    ${asiCriacaoHTML()}
    ${at.int <= 10 ? `<p class="aviso">Regra de Aedrim: com Inteligência ${at.int}, ${at.int <= 8 ? 'seu personagem não sabe ler nem escrever.' : 'seu personagem lê e escreve apenas uma língua.'}</p>` : ''}
    ${navegacao('classe', 'antecedente')}
  </section>${resumoHTML()}</div>`;
}

/** Passo 4: antecedente (Aedrim e Livro do Jogador), com escolhas de perícia quando houver. */
function telaAntecedente() {
  const a = antecedente();
  const grupos = ['Aedrim', 'Livro do Jogador'];
  return `<div class="grade"><section>
    <h2>Escolha seu antecedente</h2>
    <p>Você começa com o equipamento do antecedente.</p>
    ${grupos.map(g => `<h3>${g}</h3><div class="cartoes">${window.ANTECEDENTES.filter(x => x.fonte === g).map(x => cartao('antecedente', x.id, x.nome, (x.pericias.join(', ') || 'Perícias à escolha'), x.id === E.antecedenteId)).join('')}</div>`).join('')}
    <h3>Outro</h3><div class="cartoes">${cartao('antecedente', 'outro', 'Outro antecedente', 'Confirme com seu mestre', E.antecedenteId === 'outro')}</div>
    ${a ? `<div class="painel"><h3 style="margin-top:0">${esc(a.nome)}</h3>
      ${a.id === 'outro' ? antOutroHTML() : `<p><b>Perícias:</b> ${esc(a.pericias.join(', ') || '—')}${a.ferramentas ? `<br><b>Ferramentas:</b> ${esc(a.ferramentas)}` : ''}${a.idiomas ? `<br><b>Idiomas:</b> ${a.idiomas} à escolha` : ''}<br><b>Equipamento:</b> ${esc(a.equipamento)}; ${esc(Object.entries(a.moedas).map(([k, v]) => v + ' ' + k).join(', '))}</p>`}
      ${a.periciasEscolha ? `<div class="linha">${Array.from({ length: a.periciasEscolha.qtd }, (_, j) => `<div><label>Perícia ${j + 1}</label>${selectHTML(`data-ae="${j}"`, a.periciasEscolha.de, E.antecedenteEscolhas[j], 'Escolha…', E.antecedenteEscolhas.filter((_, k) => k !== j))}</div>`).join('')}</div>` : ''}
      ${a.id === 'outro' ? '' : tracosHTML([a.recurso])}</div>` : ''}
    ${navegacao('atributos', 'pericias')}
  </section>${resumoHTML()}</div>`;
}

/**
 * Campos do antecedente "Outro". Regra do Livro do Jogador: 2 perícias, um total de 2 entre idiomas e
 * ferramentas, um recurso e um pacote de equipamento. O ouro fica a critério do mestre.
 */
function antOutroHTML() {
  const o = E.antOutro || {}, campo = (k, rot, extra = '') => `<div><label for="ao-${k}">${rot}</label><input id="ao-${k}" data-ao="${k}" value="${esc(o[k] || '')}" ${extra}></div>`;
  return `<p class="aviso">Antecedente fora da lista: confirme com seu mestre. Pela regra do Livro do Jogador, ele dá 2 perícias, um total de 2 idiomas e/ou ferramentas, um recurso e um pacote de equipamento.</p>
    <div class="linha">${campo('nome', 'Nome do antecedente')}${campo('ferramentas', 'Ferramentas (se houver)')}
      <div><label for="ao-idiomas">Idiomas à escolha</label><select id="ao-idiomas" data-ao="idiomas">${[0, 1, 2].map(n => `<option ${Number(o.idiomas || 0) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
    <div class="linha">${campo('recursoNome', 'Nome do recurso')}${campo('po', 'Peças de ouro', 'type="number" min="0"')}</div>
    <label for="ao-recursoTexto">O que o recurso faz</label><textarea id="ao-recursoTexto" data-ao="recursoTexto">${esc(o.recursoTexto || '')}</textarea>
    <label for="ao-equipamento">Equipamento</label><textarea id="ao-equipamento" data-ao="equipamento">${esc(o.equipamento || '')}</textarea>`;
}
/** Aviso da regra Inteligência e Leitura no painel de idiomas (com a escolha da língua quando INT é 9 ou 10). */
function alfaHTML() {
  const a = alfabetizacao();
  const regra = '<b>Inteligência e Leitura (Aedrim):</b> com Inteligência 8 ou menos o personagem não lê nem escreve nenhuma língua; com 9 ou 10 lê e escreve apenas uma das línguas que conhece; com 11 ou mais lê e escreve todas.';
  if (a.modo === 'nenhuma') return `<p class="aviso">${regra}<br>Sua Inteligência é ${a.int}: o personagem <b>não é alfabetizado</b> em nenhuma língua.</p>`;
  if (a.modo === 'todas') return `<p class="aviso">${regra}<br>Sua Inteligência é ${a.int}: o personagem lê e escreve todas as línguas que conhece.</p>`;
  return `<p class="aviso">${regra}<br>Sua Inteligência é ${a.int}: escolha a <b>única</b> língua que o personagem sabe ler e escrever.</p>
      <div class="linha"><div><label for="idioma-leitura">Lê e escreve</label>${selectHTML('id="idioma-leitura"', a.conhecidos, a.le[0] || '', 'Escolha…')}</div></div>`;
}
/** Texto de um talento para a prévia (pré-requisito + descrição). */
const talentoPrevia = t => t ? `<b>${esc(t.nome)}</b> <span class="nota">(${esc(t.origem)})</span>${t.prereq ? `<p class="nota">Pré-requisito: ${esc(t.prereq)}</p>` : ''}<p style="white-space:pre-line">${esc(t.texto)}</p>` : '<p class="nota">Passe o mouse sobre um talento para ver o que ele faz; clique para escolher.</p>';
/**
 * +1 de atributo dos talentos "meio talento" (pedido de Keura, 28/12: somar ao escolher o talento). Tirado dos
 * modificadores dos XML dos livros (o texto traduzido de alguns, como Ator e Robusto, não traz a linha do +1).
 * '*' = qualquer atributo (Resiliente). Talento fora da tabela não dá atributo.
 */
const TALENTO_ATR = {"Agilidade Atarracada": "for des", "Armadura Leve": "for des", "Armadura Média": "for des", "Armadura Pesada": "for", "Atirador": "des", "Atleta": "for des", "Ator": "car", "Brigão de Taverna": "for con", "Chamas de Flegetos": "int car", "Chef": "con sab", "Constituição Infernal": "con", "Couro Dracônico": "for con car", "Desvanecer": "des int", "Esmagador": "for con", "Fortitude Anã": "con", "Fúria Órquica": "for con", "Linguista": "int", "Medo Dracônico": "for con car", "Mente Afiada": "int", "Mestre de Armas": "for des", "Mestre em Armadura Pesada": "for", "Observador": "int sab", "Perfurador": "for des", "Precisão Élfica": "des int sab car", "Resiliente": "*", "Retalhador": "for des", "Robusto": "con", "Segunda Chance": "des con car", "Telecinético": "int sab car", "Telepático": "int sab car", "Teletransporte Feérico": "int car", "Tocado pelas Fadas": "int sab car", "Tocado pelas Sombras": "int sab car"};
/** Atributos que o talento pode aumentar em 1 (lista vazia se nenhum). */
const atrDoTalento = t => { const v = t && TALENTO_ATR[t.nome || t]; return !v ? [] : v === '*' ? ATR.map(a => a.id) : v.split(' '); };
/** Atributo que o talento aumenta: o único possível, ou o escolhido se estiver entre as opções. */
const atrEscolhido = (t, sel) => { const l = atrDoTalento(t); return l.length === 1 ? l[0] : l.includes(sel) ? sel : ''; };
/** Texto "+1 Força" para a linha do talento na ficha. */
const txtTalAtr = (t, sel) => { const a = atrEscolhido(t, sel); return a ? ` (+1 ${ATR_NOME[a]})` : ''; };
/** Seletor do atributo do talento escolhido (some quando o talento não dá atributo). antes: valores atuais, para travar o 20. */
function talAtrHTML(t, alvo, sel, antes) {
  const l = atrDoTalento(t); if (!l.length) return '';
  if (l.length === 1) return `<p class="nota tal-atr">${esc(t.nome)} aumenta ${ATR_NOME[l[0]]} em 1 (até 20).</p>`;
  return `<div class="tal-atr"><label for="tal-atr-${alvo}">${esc(t.nome)}: +1 em</label><select id="tal-atr-${alvo}" data-tal-atr="${alvo}"><option value="">Escolha…</option>${l.map(a => { const v = antes ? antes[a] : null, bloq = v !== null && v >= 20;
    return `<option value="${a}" ${a === sel ? 'selected' : ''} ${bloq ? 'disabled' : ''}>${ATR_NOME[a]}${v !== null ? ` (${v}${bloq ? ', máximo 20' : ''})` : ''}</option>`; }).join('')}</select></div>`;
}
/**
 * Lista de talentos com prévia ao passar o mouse (Humano Variante e afins).
 * Por que não só o <select>: a lista nativa não mostra descrição no hover. A prévia é trocada
 * direto no DOM (evento mouseover), sem re-renderizar a tela, para não perder a rolagem da lista.
 */
function talentosHTML(escolhido, alvo = 'raca', atrSel = '', antes = null) {
  const tal = talentosPermitidos();
  return `${talAtrHTML(tal.find(t => t.nome === escolhido), alvo, atrSel, antes)}<div class="tal-picker">
      <div class="tal-lista" role="listbox" aria-label="Talentos">${tal.map(t => `<button type="button" role="option" class="tal-item" data-tal="${esc(t.nome)}" data-tal-alvo="${alvo}" aria-selected="${t.nome === escolhido}">${esc(t.nome)}${t.prereq ? ' <span class="nota">*</span>' : ''}</button>`).join('')}</div>
      <div class="tal-prev">${talentoPrevia(tal.find(t => t.nome === escolhido))}</div>
    </div><p class="nota">* tem pré-requisito.</p>`;
}
/**
 * Pontos de vida dos níveis 2 em diante na criação: em Aedrim não há média, então cada nível acima do 1º
 * pede um dado de vida rolado (o 1º nível é o dado máximo). Os dados ficam em E.pvRolagens; subir o nível
 * só acrescenta dados, baixar corta os excedentes (assim não dá para "rolar de novo" mudando o nível).
 */
function pvRolagensHTML(c) {
  if (E.nivel <= 1) return '';
  const r = arr(E.pvRolagens).slice(0, E.nivel - 1), falta = E.nivel - 1 - r.length;
  return `<div class="painel-dados"><b>Pontos de vida:</b> 1º nível = ${c.dv} (dado máximo) + Constituição; do 2º ao ${E.nivel}º nível, 1d${c.dv} + Constituição por nível (regra de Aedrim: sempre rolado, sem média).
    ${r.length ? dadosHTML(c.dv, r) : ''}
    ${falta ? `<button type="button" class="btn pri" id="pv-rolar">Rolar ${falta}d${c.dv}</button>` : ''}</div>`;
}
/** Painel das perícias extras da subclasse (Colégio do Conhecimento, Domínio do Conhecimento). */
function profSubHTML(c, fixSet, escolhidas) {
  const ps = profSubCriacao(), sc = subclasse(); if (!ps) return '';
  const sel = arr(E.periciasSub);
  // Com "dobro" (Domínio do Conhecimento) vale escolher uma perícia que já tem: ela passa a contar em dobro.
  const ops = (ps.de || TODAS_PERICIAS).filter(p => ps.dobro || !(fixSet.has(p) || escolhidas.includes(p) || E.periciasLivres.includes(p)));
  return `<div class="painel"><h3 style="margin-top:0">${esc(ps.nome)} (${esc(sc.nome)}): escolha ${ps.qtd}</h3>
    ${ps.dobro ? '<p class="nota">Você ganha proficiência nessas perícias e o bônus de proficiência é dobrado nelas.</p>' : ''}
    <div class="linha">${Array.from({ length: ps.qtd }, (_, j) => `<div><label>Perícia ${j + 1}</label>${selectHTML(`data-ps="${j}"`, ops, sel[j], 'Escolha…', sel.filter((_, k) => k !== j))}</div>`).join('')}</div></div>`;
}
/**
 * Painel da Especialização. Fica bloqueado até todas as perícias estarem escolhidas; depois oferece
 * só as proficiências do personagem (e as ferramentas de ladrão, no Ladino).
 */
function especializacaoHTML(c, proficientes) {
  const q = qtdEspecializacao(c.id, E.nivel); if (!q) return '';
  const pronto = periciasCompletas(), ps = profSubCriacao();
  const ops = [...proficientes].filter(p => !(ps?.dobro && periciasSubAtivas().includes(p))).concat(FERR_ESPEC[c.id] ? [FERR_ESPEC[c.id]] : []);
  const sel = E.especializacao.slice(0, q);
  return `<div class="painel"><h3 style="margin-top:0">Especialização (${q})</h3>
    <p class="nota">${pronto ? `Escolha ${q} proficiência(s) para dobrar o bônus de proficiência.` : 'Escolha primeiro todas as perícias acima; depois você escolhe quais delas terão o bônus de proficiência dobrado.'}</p>
    <div class="linha">${Array.from({ length: q }, (_, j) => `<div><label>Especialização ${j + 1}</label>${selectHTML(`data-ex="${j}" ${pronto ? '' : 'disabled'}`, ops, pronto ? sel[j] : '', 'Escolha…', sel.filter((_, k) => k !== j))}</div>`).join('')}</div></div>`;
}
// ===================== magias no passo 5 =====================
/** Classe (em português) → lista de magias usada nos dados. */
const LISTA_CLASSE = { Bardo: 'bard', Bruxo: 'warlock', Clérigo: 'cleric', Druida: 'druid', Feiticeiro: 'sorcerer', Mago: 'wizard', Artífice: 'artificer' };
/** Texto de magia que pede jogada de ataque (tag "ataque" dos talentos, como o Atirador Arcano). */
const ATAQUE_MAGICO = /ataque (à distância|corpo a corpo) com magia|ataque mágico (à distância|corpo a corpo)/i;
/** As tags de uma escolha de talento (escolas, ritual, ataque) viram o filtro das magias. */
const filtroDasTags = sl => x => (!sl.escolas || sl.escolas.includes(x.escola)) && (!sl.ritual || x.ritual) && (!sl.ataque || ATAQUE_MAGICO.test(x.texto || ''));
/**
 * Talentos e traços de raça que deixam escolher magias, da tabela de tags (js/data/acesso-magias.js).
 * Cada "slot" diz o círculo (0 = truque), quantas escolher e o filtro feito com as tags.
 * "classes" = listas que o jogador escolhe (uma só); "lista" = lista fixa.
 */
const FONTES_MAGIA = Object.fromEntries(Object.entries(window.MAGIAS_DE_TALENTOS || {}).map(([nome, r]) =>
  [nome, Object.assign({}, r, { slots: r.slots.map(sl => Object.assign({}, sl, { filtro: filtroDasTags(sl) })) })]));
/** Fontes de magia extra deste personagem: talento racial (Humano Variante...) e Magia Natural do Elfo do Sol. */
function fontesMagiaCriacao() {
  const l = valoresEscolha('talento').filter(n => FONTES_MAGIA[n]).map(n => ({ id: 'tal:' + n, nome: n, tipo: 'Talento' }));
  const s = subraca();
  if ((raca()?.id === 'elfo' && s?.id === 'sol') || valoresEscolha('pais').some(v => v.includes('Magia Natural'))) l.push({ id: 'raca:Magia Natural', nome: 'Magia Natural', tipo: 'Raça' });
  return l.map(x => Object.assign(x, { regra: FONTES_MAGIA[x.nome] }));
}
/**
 * Quantas magias a classe escolhe na criação, no nível atual:
 * truques da tabela; magias conhecidas (Bardo, Bruxo, Feiticeiro, Guardião, terço de conjurador);
 * Mago: 6 no grimório + 2 por nível; Clérigo, Druida, Paladino e Artífice só escolhem truques
 * (conhecem toda a lista e preparam na ficha).
 */
function limitesMagiaClasse() {
  const c = classe(), sc = subclasse(); if (!c) return null;
  // As listas vêm das tags (js/data/acesso-magias.js): a da classe e as da subclasse (Cavaleiro Arcano só a partir do 3º nível).
  const regras = regrasMagia(c, sc, E.nivel); if (!regras.length) return null;
  const info = infoNivel(c, sc, E.nivel);
  if (!info.maxCirculo && !info.truques) return null;
  const todas = ['clerigo', 'druida', 'paladino', 'artifice'].includes(c.id);
  const magias = todas ? 0 : c.id === 'mago' ? 6 + 2 * (E.nivel - 1) : Number(info.conhecidas) || 0;
  // Magias que as tags já dão (Mãos Mágicas do Ladrão Arcano) contam no número; as "de qualquer escola" têm caixa própria.
  const fixas = fixasDasRegras(regras), fixT = fixas.filter(x => x.nivel === 0).length, fixM = fixas.length - fixT;
  const livres = todas ? 0 : Math.min(Math.max(0, magias - fixM), qtdLivres(regras, c, sc, E.nivel));
  // Segredos Mágicos do Bardo: os do 10º, 14º e 18º saem do número de magias conhecidas; os do Colégio do Conhecimento vêm a mais.
  const segredos = todas ? 0 : Math.min(Math.max(0, magias - fixM - livres), qtdSegredos(regras, E.nivel)), segredosFora = todas ? 0 : qtdSegredos(regras, E.nivel, true);
  return { regras, lista: listaPrincipal(regras), fixas: fixas.map(x => x.nome), truques: Math.max(0, (Number(info.truques) || 0) - fixT),
    magias: Math.max(0, magias - fixM - livres - segredos), livres, segredos, segredosFora, maxCirculo: info.maxCirculo, todas, rotulo: c.id === 'mago' ? 'Magias no grimório' : 'Magias conhecidas' };
}
/** Magias de uma lista até o círculo max (só as permitidas para o personagem). */
const magiasDaLista = (lista, max, min = 0) => listaMagias().filter(x => x.nivel >= min && x.nivel <= max && (!lista || x.classes.includes(lista)));
// ===================== tags de acesso a magias (js/data/acesso-magias.js) =====================
// Ideia de Keura (31/12): em vez de um código para cada caso, cada classe e subclasse diz numa tabela o que libera
// (listas, escolas, magias certas). As funções abaixo leem a tabela para a criação, a ficha e o LVL UP.
const ACESSO = window.ACESSO_MAGIAS || [];
/**
 * Regras de magia da classe num nível: a lista da própria classe (classes.js) e as tags da classe e da subclasse.
 * Lista vazia = a classe não conjura nesse nível (Guerreiro sem Cavaleiro Arcano, Cavaleiro Arcano antes do 3º nível).
 */
function regrasMagia(c, sc, nivel) {
  if (!c) return [];
  const base = c.conjuracao && c.srd ? [{ classe: c.id, listas: [c.srd] }] : [];
  return base.concat(ACESSO.filter(r => r.classe === c.id && (!r.sub || r.sub === sc?.id) && nivel >= (r.nivel || 1)));
}
/** Lista principal das regras (a que a ficha guarda em f.listaMagias): a da classe ou a da primeira tag. */
const listaPrincipal = regras => regras.find(r => arr(r.listas).length)?.listas[0] || '';
/** A magia entra pela regra? Está numa das listas e, se for de 1º círculo ou mais, numa das escolas (a não ser que "livre"). */
const naRegra = (r, x, livre = false) => arr(r.listas).some(l => x.classes.includes(l)) && (livre || !r.escolas || x.nivel === 0 || r.escolas.includes(x.escola));
/** Magias que as regras deixam escolher, do círculo min ao max. livre = sem o limite de escola. */
const magiasDasRegras = (regras, max, min = 0, livre = false) => listaMagias().filter(x => x.nivel >= min && x.nivel <= max && regras.some(r => naRegra(r, x, livre)));
/**
 * Quantas magias de 1º círculo ou mais podem ser de qualquer escola no nível: as do nível em que a regra começa,
 * menos as que precisam ser das escolas (restritasNoInicio), e uma em cada nível de "livres" (8º, 14º e 20º).
 */
const qtdLivres = (regras, c, sc, nivel) => regras.filter(r => r.escolas).reduce((t, r) => t
  + (r.restritasNoInicio != null ? Math.max(0, (Number(infoNivel(c, sc, r.nivel || 1).conhecidas) || 0) - r.restritasNoInicio) : 0)
  + arr(r.livres).filter(n => n <= nivel).length, 0);
/**
 * Magias de qualquer classe dos Segredos Mágicos do Bardo até o nível: 2 em cada nível da lista "segredos".
 * fora = false: só as que contam nas magias conhecidas (10º, 14º e 18º); true: só as que não contam (Colégio do Conhecimento).
 */
const qtdSegredos = (regras, nivel, fora = false) => regras.filter(r => r.segredos && !!r.foraDoLimite === fora)
  .reduce((t, r) => t + 2 * arr(r.segredos).filter(n => n <= nivel).length, 0);
/** Magias que as regras já dão (contam no número da classe), como objetos da lista de magias. */
const fixasDasRegras = regras => [...new Set(regras.flatMap(r => arr(r.fixas)))].map(n => listaMagias().find(x => x.nome === n)).filter(Boolean);
/** Textos das tags (rotulo) que valem, com o nome da subclasse na frente: para avisos na criação e na ficha. */
const notasDasRegras = (regras, sc) => regras.filter(r => r.rotulo).map(r => `${r.sub && sc ? sc.nome.replace(' (Aedrim)', '') + ': ' : ''}${r.rotulo}`);
/** Escolhas guardadas: E.magiasEscolha = { classe: { truques:[], magias:[] }, '<fonte>': { lista, truques:[], magias:[] } } */
const escMag = id => { E.magiasEscolha = E.magiasEscolha || {}; return E.magiasEscolha[id] = Object.assign({ truques: [], magias: [], lista: '' }, E.magiasEscolha[id]); };
/** O que ainda falta escolher de magias (vazio = completo). */
function pendenciasMagia() {
  const p = [], lc = limitesMagiaClasse();
  if (lc) { const e = escMag('classe');
    if (e.truques.length < lc.truques) p.push(`Escolha ${lc.truques} truque(s) da classe.`);
    if (e.magias.length < lc.magias) p.push(`Escolha ${lc.magias} magia(s) da classe.`);
    if (escMag('classe-livre').magias.length < lc.livres) p.push(`Escolha ${lc.livres} magia(s) de qualquer escola.`);
    if (escMag('classe-segredos').magias.length < lc.segredos + lc.segredosFora) p.push(`Escolha ${lc.segredos + lc.segredosFora} magia(s) dos Segredos Mágicos.`); }
  fontesMagiaCriacao().forEach(f => { const e = escMag(f.id);
    if (f.regra.classes && !e.lista) p.push(`${f.nome}: escolha a lista de magias.`);
    f.regra.slots.forEach(sl => { if ((sl.nivel ? e.magias : e.truques).length < sl.qtd) p.push(`${f.nome}: escolha ${sl.rotulo || (sl.nivel ? 'a magia de 1º círculo' : 'o(s) truque(s)')}.`); }); });
  return p;
}
/** Lista de caixas de magia com contador; as não marcadas travam quando o limite é atingido. */
function caixasMagia(fonte, tipo, opcoes, sel, max, titulo) {
  const cheio = sel.length >= max;
  // Filtro "Livro" do painel: esconde as de outros livros, mas nunca as já marcadas.
  opcoes = opcoes.filter(x => !E.magLivro || x.livro === E.magLivro || sel.includes(x.nome));
  return `<div class="mag-escolha"><h4>${esc(titulo)} <span class="nota">(${sel.length} de ${max})</span></h4>
    <div class="mag-lista">${opcoes.map(x => { const on = sel.includes(x.nome);
      return `<label title="${esc((x.texto || '').slice(0, 300))}"><input type="checkbox" data-magc="${esc(fonte)}" data-magt="${tipo}" value="${esc(x.nome)}" ${on ? 'checked' : ''} ${!on && cheio ? 'disabled' : ''}> <button type="button" class="info-mag" data-mag-info="${esc(x.nome)}" aria-label="Descrição de ${esc(x.nome)}" title="Descrição">i</button><span class="mag-txt"><span class="mag-nome" data-mag-desc="${esc(x.nome)}">${esc(x.nome)}</span> <span class="nota">${x.nivel ? x.nivel + 'º · ' : ''}${esc(x.escola || '')}${x.ritual ? ' · ritual' : ''}</span></span></label>`; }).join('') || '<p class="nota">Nenhuma magia disponível.</p>'}</div></div>`;
}
/** Painel "Magias" do passo 5: as da classe e as de talentos/traços de raça. */
function magiasPassoHTML() {
  const lc = limitesMagiaClasse(), fontes = fontesMagiaCriacao(); if (!lc && !fontes.length) return '';
  const livros = livrosDe(listaMagias());
  if (E.magLivro && !livros.includes(E.magLivro)) E.magLivro = '';
  let h = '<div class="painel"><h3 style="margin-top:0">Magias</h3>'
    + `<div class="linha"><div><label for="mag-livro">Livro</label><select id="mag-livro"><option value="">Todos os livros do personagem</option>${livros.map(l => `<option ${E.magLivro === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>`
    + '<p class="nota">Toque no ⓘ ou aperte e segure sobre uma magia para ler a descrição inteira; passando o mouse aparece o começo. Você pode trocar as magias depois, na ficha.</p>';
  if (lc) { const e = escMag('classe'), el = escMag('classe-livre'), es = escMag('classe-segredos'), c = classe();
    const listas = [...new Set(lc.regras.flatMap(r => arr(r.listas)))].map(nomeLista), escolas = [...new Set(lc.regras.flatMap(r => arr(r.escolas)))];
    // Fora das caixas: as magias que já vêm de escolhas (Afinidade Divina), as fixas das tags e as marcadas na outra caixa.
    const fora = new Set(magiasDeEscolhas(escolhasCriacao(), E.escolhasNivel || {}, x => qtdEscolha(x, E.nivel)).map(x => x.nome).concat(lc.fixas));
    const sem = (l, ja = []) => l.filter(x => !fora.has(x.nome) && !ja.includes(x.nome));
    notasDasRegras(lc.regras, subclasse()).forEach(t => h += `<p class="nota">${esc(t)}.</p>`);
    if (lc.fixas.length) h += `<p class="nota">Já conhece: ${esc(lc.fixas.join(', '))}.</p>`;
    const titulo = `${listas.length > 1 || listas[0] !== c.nome ? listas.join(' ou ') : c.nome}`;
    if (lc.truques) h += caixasMagia('classe', 't', sem(magiasDasRegras(lc.regras, 0), es.magias), e.truques, lc.truques, `Truques de ${titulo}`);
    if (lc.magias) h += caixasMagia('classe', 'm', sem(magiasDasRegras(lc.regras, lc.maxCirculo, 1), el.magias.concat(es.magias)), e.magias, lc.magias,
      `${lc.rotulo} (até o ${lc.maxCirculo}º círculo${escolas.length ? ', de ' + escolas.join(' ou ').toLowerCase() : ''}${listas.length > 1 ? ', listas do ' + listas.join(' e do ') : ''})`);
    if (lc.livres) h += caixasMagia('classe-livre', 'm', sem(magiasDasRegras(lc.regras, lc.maxCirculo, 1, true), e.magias), el.magias, lc.livres, `Magias de qualquer escola (até o ${lc.maxCirculo}º círculo)`);
    // Segredos Mágicos do Bardo: magias de qualquer classe, truques ou até o círculo que conjura, menos as já marcadas acima.
    if (lc.segredos + lc.segredosFora) h += caixasMagia('classe-segredos', 'm', sem(listaMagias().filter(x => x.nivel <= lc.maxCirculo), e.truques.concat(e.magias, el.magias)), es.magias,
      lc.segredos + lc.segredosFora, `Segredos Mágicos: magias de qualquer classe (truques ou até o ${lc.maxCirculo}º círculo)`);
    if (lc.todas && lc.maxCirculo) h += `<p class="nota">${esc(c.nome)} conhece toda a lista da classe: as magias preparadas são marcadas na ficha.</p>`; }
  fontes.forEach(f => { const r = f.regra, e = escMag(f.id);
    h += `<h4 style="margin-bottom:4px">${esc(f.nome)} <span class="nota">(${f.tipo})</span></h4>`;
    if (r.fixas) h += `<p class="nota">Também aprende ${esc(r.fixas)}.</p>`;
    if (r.classes) h += `<div class="linha"><div><label>Lista de magias</label>${selectHTML(`data-magl="${esc(f.id)}"`, r.classes, e.lista)}</div></div>`;
    const lista = r.qualquer ? '' : LISTA_CLASSE[r.lista || e.lista];
    if (r.classes && !e.lista) return;
    r.slots.forEach(sl => h += caixasMagia(f.id, sl.nivel ? 'm' : 't', magiasDaLista(lista, sl.nivel, sl.nivel).filter(x => !sl.filtro || sl.filtro(x)), sl.nivel ? e.magias : e.truques, sl.qtd, sl.rotulo ? sl.rotulo[0].toUpperCase() + sl.rotulo.slice(1) : (sl.nivel ? 'Magia de 1º círculo' : 'Truques'))); });
  return h + '</div>';
}
/** Passo 5: perícias da classe, perícias livres por repetição, especialização e idiomas. */
function telaPericias() {
  const c = classe(), fixas = periciasFixas(), fixSet = new Set(fixas.map(x => x.p)), rep = periciasRepetidas();
  const lista = c.pericias.de === 'qualquer' ? TODAS_PERICIAS : c.pericias.de;
  const escolhidas = E.periciasClasse.filter(Boolean);
  const proficientes = [...todasPericias()];
  const id = idiomasInfo();
  return `<div class="grade"><section>
    <h2>Perícias e idiomas</h2>
    <div class="painel"><h3 style="margin-top:0">Já garantidas</h3>
      <p>${fixas.length ? fixas.map(x => `${esc(x.p)} <span class="nota">(${x.f})</span>`).join(', ') : 'Nenhuma.'}</p>
      ${rep ? `<p class="aviso">Uma perícia se repetiu entre raça e antecedente. Pela regra da 5e, escolha ${rep} perícia(s) substituta(s) à sua escolha.</p><div class="linha">${Array.from({ length: rep }, (_, j) => `<div><label>Perícia substituta ${j + 1}</label>${selectHTML(`data-pl="${j}"`, TODAS_PERICIAS.filter(p => !fixSet.has(p) && !escolhidas.includes(p)), E.periciasLivres[j], 'Escolha…', E.periciasLivres.filter((_, k) => k !== j))}</div>`).join('')}</div>` : ''}
    </div>
    <div class="painel"><h3 style="margin-top:0">Perícias de ${esc(c.nome)} (escolha ${c.pericias.qtd})</h3>
      <div class="checks">${lista.map(p => {
        const tem = fixSet.has(p) || E.periciasLivres.includes(p), marc = escolhidas.includes(p);
        return `<label><input type="checkbox" data-pc="${esc(p)}" ${marc ? 'checked' : ''} ${tem || (!marc && escolhidas.length >= c.pericias.qtd) ? 'disabled' : ''}> ${esc(p)}${tem ? ' <span class="nota">(já tem)</span>' : ''}</label>`;
      }).join('')}</div>
    </div>
    ${profSubHTML(c, fixSet, escolhidas)}${especializacaoHTML(c, proficientes)}
    ${magiasPassoHTML()}
    <div class="painel"><h3 style="margin-top:0">Idiomas</h3>
      <p>${id.fixos.length ? 'Já conhecidos: ' + esc(id.fixos.join(', ')) + '. ' : ''}Escolha ${id.livres} idioma(s) de Aedrim.</p>
      <p class="aviso">Suposição: Badüris é o idioma comum de Aedrim e vem sugerido na primeira escolha; troque se o mestre definir outra regra.</p>
      <div class="linha">${Array.from({ length: id.livres }, (_, j) => `<div><label>Idioma ${j + 1}</label>${selectHTML(`data-id="${j}"`, window.IDIOMAS.filter(x => !id.fixos.includes(x)), E.idiomas[j], 'Escolha…', E.idiomas.filter((_, k) => k !== j))}</div>`).join('')}</div>
      ${alfaHTML()}
    </div>
    ${navegacao('antecedente', 'riqueza')}
  </section>${resumoHTML()}</div>`;
}

/** Passo 6: riqueza inicial (rolada) e loja para gastá-la. */
function telaRiqueza() {
  const c = classe(), a = antecedente(), r = E.riqueza;
  return `<div class="grade"><section>
    <h2>Riqueza e equipamento</h2>
    <p class="aviso">Regra de Aedrim: você começa com o equipamento do antecedente e a riqueza inicial da classe. Você não recebe o equipamento inicial da classe.</p>
    <div class="painel"><h3 style="margin-top:0">Riqueza de ${esc(c.nome)}: ${c.riqueza.dados}d4${c.riqueza.mult > 1 ? ' × ' + c.riqueza.mult : ''} po</h3>
      <p class="nota">Regra de Aedrim: a riqueza inicial é sempre rolada, sem a opção de usar a média. A rolagem vale uma vez.</p>
      ${r.rolagem ? dadosHTML(4, r.rolagem.dados) + `<p>${r.rolagem.dados.join(' + ')} = ${r.rolagem.total}${c.riqueza.mult > 1 ? ' × ' + c.riqueza.mult : ''}</p>` : `<button type="button" class="btn pri" id="rolar">Rolar ${c.riqueza.dados}d4</button>`}
      <p class="pontos"><b>${riquezaClasse()}</b> po da classe</p>
    </div>
    <div class="painel"><h3 style="margin-top:0">Equipamento de ${esc(a.nome)}</h3><p>${esc(a.equipamento)}</p><p><b>Moedas:</b> ${esc(Object.entries(a.moedas).map(([k, v]) => v + ' ' + k).join(', '))}</p>
    </div>
    ${lojaHTML()}
    ${navegacao('pericias', 'detalhes')}
  </section>${resumoHTML()}</div>`;
}

/** Loja do passo Riqueza: tabela com filtros, carrinho e saldo do orçamento inicial. */
function lojaHTML() {
  const orc = orcamentoPc(), resta = orc - gastoPc();
  return `<div class="painel"><h3 style="margin-top:0">Loja</h3>
    <p class="nota">Itens e preços do Livro do Jogador, por categoria. Use a riqueza da classe e as moedas do antecedente.</p>
    <p class="pontos"><b>${fmtPc(resta)}</b> disponíveis de ${fmtPc(orc)}</p>
    ${E.lojaMsg ? `<p class="aviso">${esc(E.lojaMsg)}</p>` : ''}
    ${filtrosLojaHTML('criacao')}<div id="loja-res-criacao">${tabelaLojaHTML('criacao', resta)}</div>
    <h4>Comprado</h4>
    ${E.compras.length ? `<ul class="tracos">${E.compras.map((x, i) => `<li style="display:flex;gap:10px;align-items:center;justify-content:space-between"><span>${x.qtd}× ${esc(x.nome)} <span class="nota">${fmtPc(x.custoPc * x.qtd)}</span></span><button type="button" class="btn" data-remover="${i}">Remover</button></li>`).join('')}</ul>` : '<p class="nota">Nada comprado ainda.</p>'}
  </div>`;
}

/** Passo 7: nome, alinhamento, aparência e personalidade. */
function telaDetalhes() {
  const d = E.detalhes;
  const campo = (k, rot, tipo = 'input') => tipo === 'textarea' ? `<div><label for="d-${k}">${rot}</label><textarea id="d-${k}" data-det="${k}">${esc(d[k])}</textarea></div>` : `<div><label for="d-${k}">${rot}</label><input id="d-${k}" data-det="${k}" value="${esc(d[k])}"></div>`;
  return `<div class="grade"><section>
    <h2>Detalhes do personagem</h2>
    <div class="linha">${campo('nome', 'Nome do personagem')}${campo('jogador', 'Jogador')}<div><label for="d-al">Alinhamento</label>${selectHTML('id="d-al" data-det="alinhamento"', window.ALINHAMENTOS, d.alinhamento)}</div></div>
    <div class="linha">${campo('idade', 'Idade')}${campo('altura', 'Altura')}${campo('peso', 'Peso')}</div>
    <div class="linha">${campo('tracos', 'Traços de personalidade', 'textarea')}${campo('ideais', 'Ideais', 'textarea')}</div>
    <div class="linha">${campo('vinculos', 'Vínculos', 'textarea')}${campo('defeitos', 'Defeitos', 'textarea')}</div>
    ${campo('aparencia', 'Aparência', 'textarea')}${campo('historia', 'História', 'textarea')}
    ${deusHTML(d.divindade)}
    ${navegacao('riqueza', 'ficha', E.ficha ? 'Gerar ficha de novo' : 'Gerar ficha')}
    ${E.ficha ? '<p class="nota">Gerar de novo substitui a ficha atual pelas escolhas do assistente (edições feitas na ficha serão perdidas).</p>' : ''}
  </section>${resumoHTML()}</div>`;
}

/** Rótulos dos tipos de item de devoção (window.DEVOCAO, gerado do documento de Aedrim). */
const ROTULO_DEVOCAO = { obrigacao: 'Obrigação', bencao: 'Bênção', ambos: 'Bênção e Obrigação' };
/** Obrigações e bênção de um deus pelo nome ([] se não houver, como nos Deuses Menores). */
const devocaoDe = n => (n && window.DEVOCAO && window.DEVOCAO[n]) || [];
/**
 * Bloco com as obrigações e a bênção do deus escolhido. Os Deuses Menores não têm essas regras no
 * documento, então o jogador é orientado a combinar com o mestre.
 */
function devocaoHTML(g) {
  const l = devocaoDe(g.nome);
  if (!l.length) return '<p class="nota">O documento de Aedrim não define obrigações nem bênção para este deus; combine com o mestre.</p>';
  return `<div class="devocao">${l.map(x => `<div class="devocao-item ${x.tipo}"><h4>${ROTULO_DEVOCAO[x.tipo]}: ${esc(x.nome)}</h4>${x.texto.map(t => `<p>${esc(t)}</p>`).join('')}</div>`).join('')}
    <p class="nota">Ao seguir este deus, o personagem assume as obrigações acima e recebe a bênção; elas vão para as características da ficha.</p></div>`;
}

/** Deus escolhido (maior ou menor) pelo nome. */
const deusPorNome = n => [...window.DEUSES.maiores, ...window.DEUSES.menores].find(x => x.nome === n);
/**
 * Pergunta do passo Detalhes: o personagem segue um dos deuses de Aedrim? Lista os Deuses Maiores
 * (com domínios e tendência) e os Menores, e mostra o resumo do escolhido.
 */
function deusHTML(sel) {
  const op = x => `<option value="${esc(x.nome)}" ${x.nome === sel ? 'selected' : ''}>${esc(x.nome)}${x.dominios ? ` — ${esc(x.dominios)} (${x.tendencia})` : ` — ${esc(x.resumo.replace(/\.$/, ''))}`}</option>`;
  const g = deusPorNome(sel);
  return `<div class="painel"><h3 style="margin-top:0">Seu personagem segue um dos deuses de Aedrim?</h3>
    <label for="d-divindade">Divindade</label>
    <select id="d-divindade" data-det="divindade"><option value="" ${!sel ? 'selected' : ''}>Não segue nenhum deus</option>
      <optgroup label="Deuses Maiores">${window.DEUSES.maiores.map(op).join('')}</optgroup>
      <optgroup label="Deuses Menores">${window.DEUSES.menores.map(op).join('')}</optgroup></select>
    ${g ? `<p class="nota"><b>${esc(g.nome)}</b>${g.dominios ? ` · Domínios: ${esc(g.dominios)} · Tendência: ${g.tendencia}` : ' (Deus Menor)'}. ${esc(g.resumo)}</p>${devocaoHTML(g)}` : ''}
    ${classe()?.id === 'clerigo' || classe()?.id === 'paladino' ? '<p class="nota">Clérigos e paladinos costumam servir a um deus; confirme com o mestre se o domínio ou juramento combina com a divindade.</p>' : ''}</div>`;
}

// ===================== construção da ficha =====================
/**
 * Grimório inicial da ficha: as magias escolhidas no passo 5 (classe) e as de talentos/raça em "extras",
 * que aparecem na lista mas não contam no limite da classe.
 */
function grimorioCriacao() {
  const lc = limitesMagiaClasse(), e = escMag('classe');
  const conhecidas = lc ? [...new Set([...lc.fixas, ...e.truques.slice(0, lc.truques), ...e.magias.slice(0, lc.magias), ...escMag('classe-livre').magias.slice(0, lc.livres),
    ...escMag('classe-segredos').magias.slice(0, lc.segredos + lc.segredosFora)])] : [];
  const extras = [];
  fontesMagiaCriacao().forEach(f => { const x = escMag(f.id);
    const nomes = [...x.truques, ...x.magias].concat(f.regra.fixas ? [listaMagias().find(m => m.nome === f.regra.fixas)?.nome || f.regra.fixas] : []);
    nomes.forEach(n => extras.push({ nome: n, fonte: `${f.nome}${x.lista ? ' — ' + x.lista : ''}` })); });
  return { conhecidas, preparadas: [], extras };
}
/**
 * Converte as escolhas do assistente (E) numa ficha "plana" (E.ficha) com valores prontos e editáveis.
 * Depois disso a ficha é independente do assistente: o jogador pode editar tudo à mão e exportar.
 * O campo "criacao" guarda os ids originais para recursos que precisam saber a classe/subclasse (ex.: grimório).
 */
function construirFicha() {
  const r = raca(), s = subraca(), c = classe(), sc = subclasse(), a = antecedente(), at = atributosFinais(), d = E.detalhes;
  const pericias = {}; TODAS_PERICIAS.forEach(p => pericias[p] = 0);
  todasPericias().forEach(p => { if (p in pericias) pericias[p] = 1; });
  const espec = E.especializacao.slice(0, qtdEspecializacao(c.id, E.nivel)).filter(Boolean);
  espec.forEach(p => { if (p in pericias) pericias[p] = 2; });
  if (profSubCriacao()?.dobro) periciasSubAtivas().forEach(p => { if (p in pericias) pericias[p] = 2; });
  // Bardo 2º nível+: Versatilidade (Jack of All Trades) = meia proficiência (arredondada para baixo) nas perícias sem proficiência.
  if (c.id === 'bardo' && E.nivel >= 2) Object.keys(pericias).forEach(p => { if (!pericias[p]) pericias[p] = 0.5; });
  const salv = Object.fromEntries(ATR.map(x => [x.id, c.salvaguardas.includes(x.id)]));
  const id = idiomasInfo();
  const ca = calcularCA(at);
  // Características separadas como na ficha do Firecast: raciais, de classe, talentos e o resto
  // (antecedente, devoção, nota da CA). Cada grupo vira um campo próprio na ficha e no XML.
  const G = { raca: [], classe: [], talentos: [], outros: [] };
  let feats = G.raca;
  const add = (fonte, l, g = feats) => l.forEach(t => g.push(`${t.nome} (${fonte}): ${t.texto}`));
  add(r.nome, r.tracos); if (s) add(s.nome, s.tracos);
  escolhasRaca().forEach(e => { const v = valoresEscolha(e.id); if (v.length) feats.push(`${e.label}: ${v.join(', ')}${r.detalhesEscolhas ? v.map(x => r.detalhesEscolhas[x] ? ' — ' + r.detalhesEscolhas[x] : '').join('') : ''}`); });
  feats = G.classe;
  add(c.nome, featuresClasse(c, E.nivel).map(f => ({ nome: f.nome + ' [nível ' + f.nivel + ']', texto: f.texto })));
  Object.entries(E.classeEscolhas).forEach(([k, v]) => v && feats.push(`${(c.escolhas || []).find(e => e.id === k)?.label || k}: ${v}`));
  escolhasCriacao().forEach(e => arr((E.escolhasNivel || {})[e.id]).slice(0, qtdEscolha(e, E.nivel)).forEach((v, j) => v && feats.push(linhaEscolha(e, v, arr((E.escolhasNivelTxt || {})[e.id])[j], e.sub ? (sc?.nome || c.nome) : c.nome))));
  if (E.nivel >= c.nivelSub) add(sc?.nome || c.rotuloSub, featuresSub(sc, E.nivel).map(f => ({ nome: f.nome + ' [nível ' + f.nivel + ']', texto: f.texto })));
  if (mongeElemCriacao()) { const t = telemCriacao(); if (t.length) feats.push('Truques do Iniciado no Caminho: ' + t.join(', ')); discCriacao().map(discPorNome).filter(Boolean).forEach(d => feats.push(linhaDisciplina(d))); }
  niveisAsiCriacao().forEach((k, i) => { const q = asiCriacao(i);
    if (q.tipo === 'tal') { const t = talentosPermitidos().find(x => x.nome === q.tal); if (t) G.talentos.push(`Talento: ${t.nome}${txtTalAtr(t, q.talAtr)}${t.prereq ? ' (pré-requisito: ' + t.prereq + ')' : ''}: ${t.texto}`); }
    else if (q.a) G.talentos.push(`Aumento no Valor de Habilidade (${c.nome} ${k}): ${q.modo === '2' ? '+2 ' + ATR_NOME[q.a] : '+1 ' + ATR_NOME[q.a] + ', +1 ' + ATR_NOME[q.b]}`); });
  valoresEscolha('talento').forEach(n => { const t = talentosPermitidos().find(x => x.nome === n); if (t) add('Talento', [{ nome: t.nome + txtTalAtr(t, E.talentoRacaAtr), texto: (t.prereq ? 'Pré-requisito: ' + t.prereq + '. ' : '') + t.texto }], G.talentos); });
  feats = G.outros;
  add('Antecedente', [a.recurso]);
  // Devoção: obrigações e bênção do deus escolhido entram como características (para consulta na mesa).
  devocaoDe(d.divindade).forEach(x => feats.push(`${ROTULO_DEVOCAO[x.tipo]}: ${x.nome} (${d.divindade}): ${x.texto.join(' ')}`));
  const profs = [];
  const rp = Object.assign({}, r.proficiencias), sp = s?.proficiencias || {};
  profs.push('Armaduras: ' + [c.armaduras, ...(rp.armaduras || []), ...(sp.armaduras || [])].filter(Boolean).join(', '));
  profs.push('Armas: ' + [c.armas, ...(rp.armas || []), ...(sp.armas || [])].filter(Boolean).join(', '));
  const ferr = [c.ferramentas, a.ferramentas, ...(rp.ferramentas || []), ...(sp.ferramentas || []), ...valoresEscolha('ferramenta')].filter(Boolean);
  if (ferr.length) profs.push('Ferramentas: ' + ferr.join(', '));
  espec.filter(p => !(p in pericias)).forEach(p => profs.push('Especialização (bônus de proficiência dobrado): ' + p));
  const hab = c.conjuracao || (sc?.conjuracao && E.nivel >= c.nivelSub ? sc.conjuracao : '');
  const moedas = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
  const restaPc = orcamentoPc() - gastoPc();
  moedas.po = Math.floor(restaPc / 100); moedas.pp = Math.floor(restaPc % 100 / 10); moedas.pc = restaPc % 10;
  const info = infoNivel(c, sc, E.nivel);
  const nomeSub = sc ? (sc.id === 'outra' ? E.subclasseOutra : sc.nome.replace(' (Aedrim)', '') + (sc.livro ? ' — ' + sc.livro : '')) : '';
  return {
    nome: d.nome, jogador: d.jogador, classe: c.nome, subclasse: nomeSub, nivel: E.nivel, raca: r.nome + (s ? ' — ' + s.nome : ''),
    antecedente: a.nome, alinhamento: d.alinhamento, divindade: d.divindade || '', xp: xpDoNivel(E.nivel), livroExtra: E.livroExtra,
    atributos: at, salvaguardas: salv, pericias,
    ca: ca.ca, deslocamento: m(deslocamento()), deslocamentoBonus: bonusDeslocCriacao().total, pvMax: calcularPV(at), pvAtual: calcularPV(at), pvTemp: 0, dadosVida: E.nivel + 'd' + c.dv,
    inspiracao: false, habConjuracao: hab || (mongeElemCriacao() ? 'sab' : ''), // Quatro Elementos: CD de ki = CD de magia com Sabedoria
    ataques: ataquesTexto(at, c), magias: resumoSemEspacos(c, sc, E.nivel).join('\n'),
    espacos: Array.from({ length: 9 }, (_, i) => info.espacos[i] || 0), espacosGastos: {},
    listaMagias: hab ? listaPrincipal(regrasMagia(c, sc, E.nivel)) || c.srd || '' : '', maxCirculo: info.maxCirculo,
    equipamento: a.equipamento + (E.compras.length ? '\n' + E.compras.map(x => x.qtd + '× ' + x.nome).join(', ') : ''),
    moedas, grimorio: (g => (g.extras = g.extras.concat(extrasDisciplinas(discCriacao(), telemCriacao()), magiasDeEscolhas(escolhasCriacao(), E.escolhasNivel || {}, e => qtdEscolha(e, E.nivel))), g))(grimorioCriacao()),
    proficiencias: profs.join('\n'),
    idiomas: [...id.fixos, ...E.idiomas.filter(Boolean)].join(', ') + '. ' + textoAlfabetizacao(),
    caracRaca: G.raca.join('\n\n'), caracClasse: G.classe.join('\n\n'), caracTalentos: G.talentos.join('\n\n'),
    caracteristicas: G.outros.join('\n\n') + (ca.nota ? '\n\nCA: ' + ca.nota : ''),
    tracosPersonalidade: d.tracos, ideais: d.ideais, vinculos: d.vinculos, defeitos: d.defeitos,
    idade: d.idade, altura: d.altura, peso: d.peso, aparencia: d.aparencia, historia: d.historia, notas: '',
    criacao: { racaId: E.racaId, subracaId: E.subracaId, classeId: E.classeId, subclasseId: (E.nivel >= c.nivelSub && E.subclasseId) || '', subclasseOutra: E.subclasseOutra || '', antecedenteId: E.antecedenteId, pontos: E.pontos, disciplinas: discCriacao(), truquesElem: telemCriacao(), opcionais: arr(E.opcionais), classeEscolhas: Object.assign({}, E.classeEscolhas), escolhasNivel: JSON.parse(JSON.stringify(E.escolhasNivel || {})), escolhasNivelTxt: JSON.parse(JSON.stringify(E.escolhasNivelTxt || {})) }
  };
}

/**
 * Valores derivados da ficha (modificadores, salvaguardas, perícias, CD de magia...).
 * São recalculados sempre a partir dos campos editáveis, em vez de guardados, para nunca ficarem
 * desatualizados quando o jogador muda um atributo. Usado pela tela e pelo PDF.
 * Perícias: 0 = sem proficiência, 0.5 = meia (Bardo), 1 = proficiente, 2 = especialização.
 */
function calcFicha(f) {
  const pb = prof(Number(f.nivel) || 1);
  const atributos = ATR.map(a => ({ id: a.id, nome: a.nome, valor: Number(f.atributos[a.id]) || 0, modTxt: sinal(mod(Number(f.atributos[a.id]) || 0)) }));
  const mm = id => mod(Number(f.atributos[id]) || 0);
  const salvaguardas = ATR.map(a => ({ id: a.id, nome: a.nome, prof: !!f.salvaguardas[a.id], bonus: f.salvaguardasBonus?.[a.id],
    totalTxt: sinal(mm(a.id) + (f.salvaguardas[a.id] ? pb : 0) + (Number(f.salvaguardasBonus?.[a.id]) || 0)) })); // bonus: valor avulso só desta salvaguarda
  const pericias = window.PERICIAS.map(p => {
    // bonus: valor avulso só desta perícia (item, talento...); undefined = nunca preenchido
    const n = Number(f.pericias[p.nome]) || 0, bonus = f.periciasBonus?.[p.nome], total = mm(p.attr) + Math.floor(n * pb) + (Number(bonus) || 0);
    return { nome: p.nome, attr: p.attr, attrAbrev: ABREV[p.attr], nivel: n, bonus, total, totalTxt: sinal(total) };
  });
  const perc = pericias.find(p => p.nome === 'Percepção');
  const h = f.habConjuracao;
  return {
    pb, profTxt: sinal(pb), atributos, salvaguardas, pericias, iniciativa: sinal(mm('des')),
    percepcaoPassiva: 10 + perc.total,
    grimorio: textoGrimorio(f),
    recursos: [...dadosVidaDaFicha(f).map(x => ({ nome: 'Dados de vida d' + x.dado, max: x.total, gastos: x.gastos })), ...recursosDaFicha(f)].map(q => `${q.nome}: ${q.max - q.gastos} de ${q.max}`).join('   '),
    espacos: espacosDaFicha(f).map((q, i) => q ? `${i + 1}º: ${q}${(f.espacosGastos || {})[i + 1] ? ' (' + f.espacosGastos[i + 1] + ' gastos)' : ''}` : '').filter(Boolean).join('   '),
    conjuracao: h ? `Habilidade: ${ATR_NOME[h]} · CD ${8 + pb + mm(h)} · Ataque ${sinal(pb + mm(h))}` : '',
    cdMagia: h ? String(8 + pb + mm(h)) : '—', ataqueMagia: h ? sinal(pb + mm(h)) : '—'
  };
}

/** Ficha final editável. Cada campo tem data-f/data-atr/... que diz ao listener qual campo de E.ficha atualizar. */
function telaFicha() {
  const f = E.ficha;
  if (!f) return '<p>Nenhuma ficha. Volte ao início.</p>';
  const k = calcFicha(f);
  // A ficha abre travada (só leitura) para evitar mudanças sem querer durante o jogo.
  // E.travada só é false depois que o jogador clica em "Destravar para editar".
  const travada = E.travada !== false;
  const inp = (campo, rot, extra = '') => `<div><label for="f-${campo}">${rot}</label><input id="f-${campo}" data-f="${campo}" value="${esc(f[campo])}" ${extra}></div>`;
  /**
   * Notas com "Ver mais" (pedido de Keura): travada, mostra o texto com quebras de linha e corta o
   * excesso; destravada, é o campo de texto normal. Nos dois casos "Ver mais" abre uma janela grande.
   */
  const notaHTML = (campo, rot, h) => travada
    ? `<div><label>${rot}</label><div class="nota-previa" id="f-${campo}" style="max-height:${h + 40}px">${esc(f[campo]) || '<span class="nota">Nada escrito ainda.</span>'}</div>
       <div data-livre><button type="button" class="link-ver" data-nota-ver="${campo}" data-rot="${esc(rot)}">ver mais...</button></div></div>`
    : `<div><label for="f-${campo}">${rot}</label><textarea id="f-${campo}" data-f="${campo}" style="min-height:${h}px">${esc(f[campo])}</textarea>
       <div><button type="button" class="link-ver" data-nota-ver="${campo}" data-rot="${esc(rot)}">ver mais...</button></div></div>`;
  const ta = (campo, rot, h = 110) => `<div><label for="f-${campo}">${rot}</label><textarea id="f-${campo}" data-f="${campo}" style="min-height:${h}px">${esc(f[campo])}</textarea></div>`;
  // Barra: exportações agrupadas num menu (<details> funciona sem JavaScript extra e com teclado);
  // cadeado e LVL UP! ficam no canto direito, sempre à mão durante o jogo.
  return `<div class="barra">
      <details class="menu" id="menu-exp"><summary class="btn pri">Exportar ▾</summary>
        <div class="menu-itens" role="menu">
          <button type="button" class="btn" role="menuitem" id="exp-pdf">PDF</button>
          <button type="button" class="btn" role="menuitem" id="ver-xml" title="Na Ficha de Aedrim do Firecast, use Colar do site">Copiar para o Firecast</button>
          <button type="button" class="btn" role="menuitem" id="exp-aedrim" title="Use Importar arquivo na Ficha de Aedrim do Firecast">XML da Ficha de Aedrim</button>
          <button type="button" class="btn" role="menuitem" id="exp-xml" title="Use Importar na ficha D&amp;D 5e do Firecast">XML da ficha D&amp;D 5e</button>
        </div></details>
      <button type="button" class="btn" data-ir="detalhes">Voltar ao assistente</button>
      <button type="button" class="btn" id="nova">Nova ficha</button>
      <span class="nota" id="status" role="status"></span>
      <div class="canto">
        <button type="button" class="btn icone" id="travar" aria-pressed="${travada ? 'true' : 'false'}" aria-label="${travada ? 'Ficha travada: clique para destravar' : 'Ficha destravada: clique para travar'}" title="${travada ? 'Destravar ficha' : 'Travar ficha'}">${travada ? '🔒' : '🔓'}</button>
        <button type="button" class="btn lvlup" id="lvlup" ${(Number(f.nivel) || 1) >= 20 ? 'disabled' : ''} title="Subir de nível"><span aria-hidden="true">⬆</span> LVL UP!</button>
      </div>
    </div>
    ${avisoProblemasHTML(f)}
    <article class="ficha${travada ? ' travada' : ''}" id="ficha">
      <div class="cab">
        <div class="nm">${inp('nome', 'Nome do personagem')}${inp('jogador', 'Jogador')}</div>
        <div class="campos">${mcs(f).length ? classesHTML(f) : inp('classe', 'Classe') + inp('subclasse', 'Subclasse')}${inp('nivel', mcs(f).length ? 'Nível de personagem' : 'Nível', 'type="number" min="1" max="20"')}${inp('raca', 'Raça')}${inp('antecedente', 'Antecedente')}${inp('alinhamento', 'Alinhamento')}${comboHTML(f, 'divindade', 'Divindade', opcoesDeuses())}${inp('xp', 'XP', 'type="number" min="0"')}${comboHTML(f, 'livroExtra', 'Livro extra', ['Nenhum', ...window.LIVROS_EXTRAS].map(l => ({ v: l, t: l })))}</div>
      </div>
      <div class="corpo">
        <div>
          ${k.atributos.map(a => `<div class="fatr"><span>${a.nome}</span><div class="m" data-mod="${a.id}">${a.modTxt}</div><input type="number" min="1" max="30" data-atr="${a.id}" value="${a.valor}" aria-label="${a.nome}"></div>`).join('')}
          <div class="caixinha"><label>Percepção passiva</label><b data-k="pp">${k.percepcaoPassiva}</b></div>
        </div>
        <div>
          <div class="trio">
            <div class="caixinha"><label for="f-ca">CA</label><input id="f-ca" data-f="ca" value="${esc(f.ca)}"></div>
            <div class="caixinha"><label>Iniciativa</label><b data-k="ini" style="font-size:20px">${k.iniciativa}</b></div>
            <div class="caixinha"><label for="f-deslocamento">Deslocamento</label><input id="f-deslocamento" data-f="deslocamento" value="${esc(f.deslocamento)}"></div>
          </div>
          <div class="trio quatro">
            <div class="caixinha"><label for="f-pvMax">PV máx.</label><input id="f-pvMax" data-f="pvMax" value="${esc(f.pvMax)}"></div>
            <div class="caixinha"><label for="f-pvMaxAjuste">Ajuste</label><input id="f-pvMaxAjuste" data-f="pvMaxAjuste" value="${esc(f.pvMaxAjuste || '')}" placeholder="+0" title="Magias e efeitos que mudam o PV máximo: +5, -10 ou =40 (vale no lugar do máximo). Apague para voltar ao original."></div>
            <div class="caixinha"><label for="f-pvAtual" data-k="rotPV">${rotuloPV(f)}</label><input id="f-pvAtual" data-f="pvAtual" value="${esc(f.pvAtual)}"></div>
            <div class="caixinha"><label for="f-pvTemp">PV temp.</label><input id="f-pvTemp" data-f="pvTemp" value="${esc(f.pvTemp)}"></div>
          </div>
          <div class="trio">
            <div class="caixinha"><label for="f-dadosVida">Dados de vida</label><input id="f-dadosVida" data-f="dadosVida" value="${esc(f.dadosVida)}"></div>
            <div class="caixinha"><label>Proficiência</label><b data-k="pb" style="font-size:20px">${k.profTxt}</b></div>
            <div class="caixinha"><label for="f-insp">Inspiração</label><input id="f-insp" type="checkbox" data-fb="inspiracao" ${f.inspiracao ? 'checked' : ''} style="width:24px;min-height:24px;margin:8px auto 0;display:block;accent-color:var(--acc)"></div>
          </div>
          <div class="lista"><h4>Salvaguardas</h4>${k.salvaguardas.map(s => `<div class="it"><input type="checkbox" data-salv="${s.id}" ${s.prof ? 'checked' : ''} aria-label="Proficiente em ${s.nome}"><span class="n" data-st="${s.id}">${s.totalTxt}</span>${s.nome}<input class="per-bonus" type="number" data-salvb="${s.id}" value="${Number(s.bonus) || ''}" placeholder="+0" title="Bônus só desta salvaguarda" aria-label="Bônus na salvaguarda de ${s.nome}"></div>`).join('')}</div>
          <div class="lista"><h4>Perícias</h4>${k.pericias.map(p => `<div class="it"><select data-per="${esc(p.nome)}" aria-label="Proficiência em ${esc(p.nome)}"><option value="0" ${p.nivel === 0 ? 'selected' : ''}>—</option><option value="0.5" ${p.nivel === 0.5 ? 'selected' : ''}>Meia</option><option value="1" ${p.nivel === 1 ? 'selected' : ''}>Prof.</option><option value="2" ${p.nivel === 2 ? 'selected' : ''}>Esp.</option></select><span class="n" data-sk="${esc(p.nome)}">${p.totalTxt}</span>${esc(p.nome)} <span class="a">(${p.attrAbrev})</span><input class="per-bonus" type="number" data-perb="${esc(p.nome)}" value="${Number(p.bonus) || ''}" placeholder="+0" title="Bônus só desta perícia" aria-label="Bônus em ${esc(p.nome)}"></div>`).join('')}</div>
        </div>
        <div class="col3">
          ${ta('ataques', 'Ataques e armas', 90)}
          ${talentosPermitidos().length ? `<div class="linha" style="margin-bottom:10px"><div style="flex:2 1 220px"><label for="tal-sel">Adicionar talento (ex.: no lugar de um aumento de atributo)</label>${selectHTML('id="tal-sel"', talentosPermitidos().map(t => t.nome), '')}</div><div style="flex:0 0 auto"><button type="button" class="btn" id="tal-add">Adicionar</button></div></div>` : ''}
          ${ta('equipamento', 'Equipamento')}
          <div data-livre style="margin:-4px 0 10px"><button type="button" class="btn" id="abrir-loja">🛒 Abrir loja</button></div>
          <label>Moedas</label><div class="moedas">${['pc', 'pp', 'pe', 'po', 'pl'].map(x => `<div><label for="m-${x}" style="text-align:center">${x.toUpperCase()}</label><input id="m-${x}" type="number" min="0" data-moeda="${x}" value="${esc(f.moedas[x])}"></div>`).join('')}</div>
          ${ta('proficiencias', 'Proficiências', 90)}
          ${inp('idiomas', 'Idiomas')}
        </div>
      </div>
      <!-- Magias ao lado das anotações, em largura total: a lista se espalha em colunas por círculo
           em vez de virar uma tira estreita e comprida na terceira coluna. -->
      <div class="anot-magias">
        <div class="anot">
          ${recursosHTML(f)}
          ${notaHTML('magias', 'Recursos da classe e anotações', 140)}
          ${notaHTML('notas', 'Notas', 100)}
        </div>
        <section class="bloco-magias" aria-label="Magias">
          <h4>Magias</h4>
          <div class="trio">
            <div class="caixinha"><label for="f-hab">Habilidade</label><select id="f-hab" data-f="habConjuracao"><option value="">Nenhuma</option>${ATR.map(a => `<option value="${a.id}" ${f.habConjuracao === a.id ? 'selected' : ''}>${a.nome}</option>`).join('')}</select></div>
            <div class="caixinha"><label>CD de magia</label><b data-k="cd" class="grande-num">${k.cdMagia}</b></div>
            <div class="caixinha"><label>Ataque mágico</label><b data-k="atkm" class="grande-num">${k.ataqueMagia}</b></div>
          </div>
          ${espacosHTML(f)}
          ${seletorMagias(f)}
        </section>
      </div>
      <!-- Características separadas como na ficha do Firecast (Raça, Classe, Talentos e Características e Traços). -->
      <h4 class="titulo-carac">Características e traços</h4>
      <div class="carac4">
        ${ta('caracRaca', 'Raciais', 180)}
        ${ta('caracClasse', 'De classe', 180)}
        ${ta('caracTalentos', 'Talentos', 120)}
        ${ta('caracteristicas', 'Antecedente e outros (devoção, CA…)', 120)}
      </div>
      <div class="linha">${ta('tracosPersonalidade', 'Traços de personalidade', 80)}${ta('ideais', 'Ideais', 80)}${ta('vinculos', 'Vínculos', 80)}${ta('defeitos', 'Defeitos', 80)}</div>
      <div class="linha">${inp('idade', 'Idade')}${inp('altura', 'Altura')}${inp('peso', 'Peso')}</div>
      <div class="linha">${ta('aparencia', 'Aparência', 80)}${ta('historia', 'História', 80)}</div>
      <details style="margin-top:12px"><summary>Regras de Aedrim para consulta</summary>${tracosHTML(window.REGRAS_AEDRIM)}</details>
    </article>`;
}

// ===================== grimório (magias conhecidas e preparadas) =====================
// Modos de magia:
//   'todas'      Clérigo, Druida e Paladino conhecem toda a lista da classe e só marcam as preparadas (pedido do mestre).
//   'grimorio'   Mago escolhe as magias do grimório e marca as preparadas.
//   'conhecidas' demais conjuradores só escolhem as magias conhecidas.
/** Classe da ficha: pelo id guardado na criação ou, em fichas importadas antigas, pelo nome. */
function classeDaFicha(f) {
  const id = f.criacao?.classeId;
  // Pelo nome aceita também "Druida dos esporos" (classe seguida da subclasse, como muitos escrevem no Firecast).
  return window.CLASSES.find(c => c.id === id) || classePorNome(f.classe);
}
/** Classe pelo nome escrito na ficha, sem ligar para acentos ("Clerigo" = Clérigo) nem para a subclasse depois do nome. */
function classePorNome(t) {
  const sem = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), nome = sem(t);
  return window.CLASSES.find(c => nome && (nome === sem(c.nome) || nome.startsWith(sem(c.nome) + ' ')));
}
/** Subclasse da ficha. Troca E.livroExtra temporariamente porque subsLivro() lê o livro do estado. */
function subDaFicha(f, c) {
  const id = f.criacao?.subclasseId; if (!c || !id) return null;
  const livro = E.livroExtra; E.livroExtra = f.livroExtra || livro;
  const sc = c.subclasses.concat(subsLivro(c), [window.SUBCLASSE_OUTRA]).find(s => s.id === id); E.livroExtra = livro; return sc || null;
}
/** Qual dos três modos de magia se aplica à ficha. */
function modoMagias(f) {
  const c = classeDaFicha(f);
  if (c && ['clerigo', 'druida', 'paladino', 'artifice'].includes(c.id)) return 'todas';
  if (c && c.id === 'mago') return 'grimorio';
  return 'conhecidas';
}
/** Garante que f.grimorio exista e esteja no formato certo (fichas antigas ou XML editado à mão). */
const grim = f => (f.grimorio = f.grimorio && typeof f.grimorio === 'object' ? f.grimorio : { conhecidas: [], preparadas: [] }, f.grimorio.conhecidas = arr(f.grimorio.conhecidas).filter(Boolean), f.grimorio.preparadas = arr(f.grimorio.preparadas).filter(Boolean), f.grimorio);
/**
 * Calcula tudo que o grimório precisa: magias disponíveis, conhecidas, sempre preparadas e limites.
 * - Disponíveis: da lista da classe (ou da subclasse) até o maior círculo do nível atual.
 * - Sempre preparadas: magias de domínio/juramento/círculo da subclasse (não contam no limite).
 * - Limite de preparadas: modificador + nível (Paladino: + metade do nível), mínimo 1.
 * O nível vem da ficha, então mudar o nível na ficha atualiza a lista na hora.
 */
function dadosGrimorio(f) {
  const g = grim(f), c = classeDaFicha(f), sc = subDaFicha(f, c), modo = modoMagias(f);
  const info = c ? infoNivel(c, sc, Math.min(20, nivelPrincipal(f))) : {}; // multiclasse: o grimório é o da classe principal
  const max = c ? info.maxCirculo : (f.maxCirculo === undefined || f.maxCirculo === '' ? 9 : Number(f.maxCirculo));
  const nucSub = sc?.en ? nucleo(sc.en).toLowerCase() : '';
  const enClasse = c ? NOME_EN[c.id] : '';
  const daSub = x => !!nucSub && (x.subs || []).some(s => s.classe === enClasse && nucleo(s.sub).toLowerCase() === nucSub);
  const todas = listaMagias(), porNome = Object.fromEntries(todas.map(x => [x.nome, x]));
  // Listas pelas tags (js/data/acesso-magias.js): a da classe e as da subclasse. Ficha importada sem a subclasse
  // ligada: procura a subclasse pelo nome escrito. Sem classe reconhecida, vale a lista guardada na ficha.
  const nvR = c ? Math.min(20, nivelPrincipal(f)) : 0, scR = sc || (c && f.subclasse ? subPorNome(c, f.subclasse) : null);
  let regras = c ? regrasMagia(c, scR, nvR) : [];
  if (!regras.length && f.listaMagias) regras = [{ listas: [f.listaMagias] }];
  let conhecidas = g.conhecidas.map(n => porNome[n] || { nome: n, nivel: 0, escola: '', texto: '', avulsa: true });
  // Cavaleiro Arcano e Ladrão Arcano: enquanto sobrar vaga "de qualquer escola", o Adicionar magia mostra a lista toda.
  const livres = c && regras.some(r => r.escolas) ? qtdLivres(regras, c, scR, nvR) : 0;
  const foraEscola = livres ? conhecidas.filter(x => x.nivel > 0 && !regras.some(r => naRegra(r, x))).length : 0;
  // Segredos Mágicos do Bardo: as magias conhecidas de fora das listas da classe são as dos segredos. Enquanto sobrar
  // vaga, o Adicionar magia mostra as magias de todas as classes. As do Colégio do Conhecimento não contam no limite.
  const segDentro = c ? qtdSegredos(regras, nvR) : 0, segFora = c ? qtdSegredos(regras, nvR, true) : 0, segredos = segDentro + segFora;
  if (segredos) conhecidas = conhecidas.map(x => !x.avulsa && !regras.some(r => naRegra(r, x, true)) && !daSub(x) ? Object.assign({}, x, { segredo: true }) : x);
  const nSegredos = conhecidas.filter(x => x.segredo).length;
  const disponiveis = todas.filter(x => x.nivel <= max && (!regras.length || regras.some(r => naRegra(r, x, livres > foraEscola)) || daSub(x) || segredos > nSegredos));
  const sempre = new Set(modo === 'conhecidas' ? [] : disponiveis.filter(x => x.nivel > 0 && daSub(x)).map(x => x.nome));
  // Magias de talentos e traços de raça: aparecem na lista, mas não contam no limite da classe.
  arr(g.extras).forEach(x => { if (!conhecidas.some(y => y.nome === x.nome)) conhecidas.push(Object.assign({}, porNome[x.nome] || { nome: x.nome, nivel: 0, escola: '', texto: '', avulsa: true }, { extra: x.fonte })); });
  if (modo === 'todas') { const ja = new Set(g.conhecidas); conhecidas = conhecidas.concat(disponiveis.filter(x => x.nivel > 0 && !ja.has(x.nome)).map(x => Object.assign({ auto: true }, x))); }
  conhecidas.sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome));
  const mh = f.habConjuracao ? mod(Number(f.atributos[f.habConjuracao]) || 10) : 0, nv = nivelPrincipal(f);
  const limPrep = modo === 'conhecidas' ? null : Math.max(1, mh + (['paladino', 'artifice'].includes(c?.id) ? Math.floor(nv / 2) : nv));
  const prep = new Set(g.preparadas);
  // Truque dos Segredos Mágicos conta nas magias conhecidas, não nos truques (regra do Livro do Jogador).
  return { g, modo, disponiveis, conhecidas, sempre, prep, info, limPrep, notas: notasDasRegras(regras, scR), livres, foraEscola, segredos, nSegredos,
    nTruques: conhecidas.filter(x => x.nivel === 0 && !x.extra && !x.segredo).length,
    nMagias: conhecidas.filter(x => (x.nivel > 0 || x.segredo) && !x.auto && !x.extra).length - Math.min(segFora, nSegredos),
    nPrep: conhecidas.filter(x => x.nivel > 0 && prep.has(x.nome) && !sempre.has(x.nome)).length };
}
/**
 * Espaços de magia da ficha (9 círculos). Fichas novas guardam a lista em f.espacos; fichas antigas
 * ou importadas sem ela têm os espaços lidos do texto "1º círculo: 4 · 2º círculo: 2".
 */
function espacosDaFicha(f) {
  if (Array.isArray(f.espacos)) return Array.from({ length: 9 }, (_, i) => Number(f.espacos[i]) || 0);
  const e = Array(9).fill(0);
  String(f.magias || '').replace(/(\d)º círculo: (\d+)/g, (_, c, q) => { e[c - 1] = Number(q); return ''; });
  return e.some(Boolean) ? e : espacosCalculados(f); // sem nada guardado: a tabela da classe
}
/** A única classe conjuradora da ficha é o Bruxo? */
const pactoSoBruxo = f => { const l = classesDaFicha(f).filter(x => conjuradorTipo(x.c, x.sc)); return l.length === 1 && l[0].c.id === 'bruxo'; };
/**
 * Magia de Pacto do Bruxo: { total, nivel, gastos, puro }, ou null. Quem só é Bruxo guarda esses espaços no quadro
 * comum (f.espacos), no círculo do pacto; na multiclasse eles ficam à parte, em f.pacto.
 */
function pactoDaFicha(f) {
  const l = classesDaFicha(f), b = l.find(x => x.c.id === 'bruxo');
  // Sem Bruxo: vale o pacto que veio da Ficha de Aedrim (lá qualquer classe pode ter "Espaços de pacto", pedido de Keura).
  if (!b) { const p = f.pacto; return p && Number(p.total) > 0 ? { total: Number(p.total), nivel: Math.max(1, Number(p.nivel) || 1), gastos: Number(p.gastos) || 0, puro: false } : null; }
  const t = infoNivel(b.c, b.sc, b.nivel), puro = pactoSoBruxo(f);
  if (puro) {
    const e = espacosDaFicha(f), nivel = e[t.maxCirculo - 1] ? t.maxCirculo : e.reduce((m, q, i) => q ? i + 1 : m, 0);
    return nivel ? { total: e[nivel - 1], nivel, gastos: Number((f.espacosGastos || {})[nivel]) || 0, puro } : null;
  }
  const p = f.pacto || {};
  return { total: p.total ?? t.espacos[t.maxCirculo - 1], nivel: p.nivel || t.maxCirculo, gastos: Number(p.gastos) || 0, puro };
}
/**
 * Quadro de espaços de magia: cada círculo mostra o total e uma caixinha por espaço para marcar os gastos.
 * As caixinhas ficam em data-livre para funcionar com a ficha travada. O total só muda destravado.
 */
function espacosHTML(f) {
  const e = espacosDaFicha(f), g = f.espacosGastos || {};
  if (!e.some(Boolean) && !f.habConjuracao && E.travada !== false) return '';
  // Travada: só os círculos que o personagem tem. Destravada (modo edição): os 9, para ajustar o máximo de cada um.
  const linhas = e.map((q, i) => ({ c: i + 1, q })).filter(x => x.q || E.travada === false), p = pactoDaFicha(f);
  const pacto = p && !p.puro ? `<div class="it esp"><span class="ec" title="Magia de Pacto: servem para qualquer magia">Pacto ${p.nivel}º</span>
      <span class="caixas" data-livre>${Array.from({ length: p.total }, (_, j) => `<input type="checkbox" data-pacto ${j < p.gastos ? 'checked' : ''} aria-label="Espaço de pacto ${j + 1} gasto">`).join('')}</span></div>` : '';
  return `<div class="lista espacos"><h4>Espaços de magia</h4>
    <div class="esp-grade">${linhas.map(({ c, q }) => `<div class="it esp"><span class="ec">${c}º</span>
      <input type="number" min="0" max="9" id="esp-${c}" data-esp="${c}" value="${q}" aria-label="Total de espaços de ${c}º círculo">
      <span class="caixas" data-livre>${Array.from({ length: q }, (_, j) => `<input type="checkbox" data-slot="${c}" ${j < (Number(g[c]) || 0) ? 'checked' : ''} aria-label="Espaço ${j + 1} de ${c}º círculo gasto">`).join('')}</span></div>`).join('')}${pacto}</div>
    </div>`;
}
// ===================== dados de vida e recursos de classe =====================
// A ficha guarda só o que muda na mesa: dadosVidaGastos { 10: 2 }, recursosGastos { 'Fúria': 1 }, recursosExtra (usos a mais que o
// jogador deu a um recurso no Firecast) e recursosProprios (contadores criados por ele lá). O resto js/recursos.js calcula.
/** Dados de vida por tipo: [{ dado, total, gastos }], do maior para o menor. */
function dadosVidaDaFicha(f) {
  const t = window.FichaFirecast.util.lerDados(f.dadosVida || textoDadosVida(f));
  return Object.keys(t).sort((a, b) => b - a).map(d => ({ dado: d, total: t[d], gastos: Math.min(t[d], Number((f.dadosVidaGastos || {})[d]) || 0) }));
}
/** Recursos que as classes da ficha dão neste nível, sem os gastos. */
function recursosCalculados(f) {
  const nivel = Number(f.nivel) || 1, pb = prof(nivel), m = Object.fromEntries(ATR.map(a => [a.id, mod(Number(f.atributos[a.id]) || 10)]));
  const { r, s } = racaDaFicha(f);
  return window.Recursos.junta([
    ...classesDaFicha(f).map(x => comContextoDaFicha(f, () => {
      E.classeId = x.c.id;
      return window.Recursos.daClasse({ classe: x.c.id, nivel: x.nivel, mod: m, pb, daClasse: featuresClasse(x.c, x.nivel),
        daSubclasse: x.sc && x.nivel >= x.c.nivelSub ? featuresSub(x.sc, x.nivel) : [] });
    })),
    // Raça e talentos usam o nível do personagem (soma das classes), como o bônus de proficiência.
    window.Recursos.daRaca({ nivel, mod: m, pb, raca: r, subraca: s, texto: f.caracRaca }),
    window.Recursos.dosTalentos({ nivel, mod: m, pb, texto: f.caracTalentos })
  ]);
}
/**
 * Raça e sub-raça da ficha: as escolhidas no assistente (f.criacao) ou, numa ficha importada, as do nome
 * escrito no campo Raça ("Elfo — Elfo da Lua" ou só "Elfo da Lua").
 */
function racaDaFicha(f) {
  const r = window.RACAS.find(x => x.id === f.criacao?.racaId);
  if (r) return { r, s: (r.subracas || []).find(x => x.id === f.criacao?.subracaId) };
  const partes = String(f.raca || '').split(/\s+—\s+/);
  return racaPorNome(partes[partes.length - 1]);
}
/**
 * Todos os recursos da ficha, com os gastos: os das classes e os que o jogador criou no Firecast.
 * Duração e concentração (ficha do Firecast 1.17.0) dos recursos de classe ficam em f.recursosAjustes; o site só guarda e devolve.
 */
function recursosDaFicha(f) {
  const gastos = f.recursosGastos || {}, extra = f.recursosExtra || {}, ajustes = f.recursosAjustes || {};
  const daClasse = recursosCalculados(f).map(q => ({ ...q, ...ajustes[q.nome], max: q.max + (Number(extra[q.nome]) || 0) }));
  return daClasse.concat(arr(f.recursosProprios).filter(q => !daClasse.some(x => mesmoNome(x.nome, q.nome))).map(q => ({ ...q, proprio: true })))
    .map(q => ({ ...q, gastos: Math.min(q.max, Number(gastos[q.nome]) || 0) }));
}
/** Mesmo recurso, apesar de acentos, artigos ou da tradução: "Recuperar Fôlego" e "Retomar o Fôlego". */
const mesmoNome = (a, b) => { const n = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\brecuperar\b/, 'retomar').split(/[^a-z0-9]+/).filter(p => p && !/^(o|a|os|as|de|do|da|dos|das)$/.test(p)).join(' '); return n(a) === n(b); };
/** PV máximo em uso: "+5" ou "-10" soma ao máximo; "=40" vale no lugar dele. O pvMax original não muda (igual ao pvMaximo da ficha do Firecast). */
function pvMaximo(f) {
  const t = String(f.pvMaxAjuste || '').replace(/−/g, '-').replace(/\s/g, ''), base = Number(f.pvMax) || 0, exato = t.match(/^=(\d+)/), delta = t.match(/^[+-]?\d+/);
  return exato ? Number(exato[1]) : Math.max(0, base + (delta ? Number(delta[0]) : 0));
}
const rotuloPV = f => { const m = pvMaximo(f); return m !== (Number(f.pvMax) || 0) ? `PV (máx. ${m})` : 'PV atuais'; };
/** Guarda os recursos que vieram do Firecast. "proprio" só existe no XML da nossa ficha; no antigo não dá para saber. */
function guardaRecursos(f, lista) {
  const daClasse = recursosCalculados(f), temClasse = classesDaFicha(f).length > 0;
  f.recursosGastos = {}; f.recursosExtra = {}; f.recursosProprios = []; f.recursosAjustes = {};
  lista.forEach(q => {
    const c = daClasse.find(x => mesmoNome(x.nome, q.nome));
    if (!c && q.proprio === false && temClasse) return; // recurso do site que o personagem não tem mais
    if (q.gastos) f.recursosGastos[c ? c.nome : q.nome] = q.gastos;
    // Duração em turnos e "usa concentração" (ficha 1.17.0): só quando vieram no arquivo.
    const aj = Object.fromEntries([['duracao', q.duracao], ['concentra', q.concentra]].filter(([, v]) => v !== undefined && v !== ''));
    if (!c) f.recursosProprios.push({ nome: q.nome, max: q.max, curto: q.curto, longo: q.longo, dado: q.dado, texto: q.texto, ...aj });
    else if (Object.keys(aj).length) f.recursosAjustes[c.nome] = aj;
    // Só o que passa da tabela é ajuste do jogador; a menos quer dizer que o atributo ou o nível subiu depois.
    if (c && q.max > c.max) f.recursosExtra[c.nome] = q.max - c.max;
  });
}
/**
 * Aplica um descanso na ficha: 'curto' ou 'longo'. Igual ao descanso da ficha do Firecast (1.17.0.1): com o longo em
 * "não muda", o que volta no curto volta inteiro no longo, menos um curto que tira usos ("-1") ou dá um valor exato ("=1"),
 * que vale igual no longo.
 */
function descansar(f, qual) {
  const longo = qual === 'longo', gastos = f.recursosGastos = f.recursosGastos || {};
  // "2", "1d4", "-1", "-1d4+1": cada parte com o próprio sinal; os dados são rolados.
  const conta = t => (String(t).replace(/−/g, '-').replace(/\s/g, '').match(/[+-]?[^+-]+/g) || []).reduce((s, p) => {
    const sinal = p[0] === '-' ? -1 : 1, m = p.replace(/^[+-]/, '').match(/^(\d*)d(\d+)$/i);
    return s + sinal * (m ? Array.from({ length: Number(m[1]) || 1 }, () => rolarDado(Number(m[2]))).reduce((a, b) => a + b, 0) : Number(p.replace(/^[+-]/, '')) || 0);
  }, 0);
  recursosDaFicha(f).forEach(q => {
    const regra = (longo && q.longo) || q.curto; if (!regra) return;
    const resta = q.max - q.gastos, doCurtoNoLongo = longo && !q.longo && regra[0] !== '=' && !/^\s*[-−]/.test(regra);
    const novo = regra === 'tudo' || doCurtoNoLongo ? q.max : regra === 'metade' ? resta + Math.floor(q.max / 2) : regra === 'metade+' ? resta + Math.ceil(q.max / 2)
      : regra[0] === '=' ? conta(regra.slice(1)) : resta + conta(regra);
    gastos[q.nome] = q.max - Math.max(0, Math.min(q.max, novo));
  });
  if (f.pacto) f.pacto.gastos = 0;
  arr(f.secundarias).forEach(s => { if (s.recarga === 'curto' || (longo && s.recarga !== 'nao')) s.gastos = 0; });
  if (!longo) { if (pactoSoBruxo(f)) f.espacosGastos = {}; return; } // só Bruxo: todos os espaços são de pacto
  f.espacosGastos = {}; f.pvAtual = pvMaximo(f); f.pvTemp = 0;
  // Livro do Jogador: volta metade do total de dados de vida (no mínimo 1), aqui começando pelos maiores.
  const dv = dadosVidaDaFicha(f); let volta = Math.max(1, Math.floor(dv.reduce((t, x) => t + x.total, 0) / 2));
  f.dadosVidaGastos = {};
  dv.forEach(x => { const n = Math.min(x.gastos, volta); volta -= n; if (x.gastos - n) f.dadosVidaGastos[x.dado] = x.gastos - n; });
}
/** Quadro com uma bolinha por dado de vida e por uso de recurso (marcada = gasto) e os botões de descanso. */
function recursosHTML(f) {
  const caixas = (attr, chave, total, gastos, nome) => total > 12
    ? `<span data-livre><input type="number" min="0" max="${total}" ${attr}n="${esc(chave)}" value="${gastos}" aria-label="${esc(nome)}: gastos"> <span class="nota">gastos de ${total}</span></span>`
    : `<span class="caixas" data-livre>${Array.from({ length: total }, (_, j) => `<input type="checkbox" ${attr}="${esc(chave)}" ${j < gastos ? 'checked' : ''} aria-label="${esc(nome)}: ${j + 1}º gasto">`).join('')}</span>`;
  const rec = recursosDaFicha(f), dv = dadosVidaDaFicha(f);
  return `<div class="lista espacos recursos"><h4>Dados de vida e recursos</h4>
    <div class="esp-grade">${dv.map(x => `<div class="it esp"><span class="ec">Dados de vida d${x.dado}</span>${caixas('data-dvg', x.dado, x.total, x.gastos, 'Dados de vida d' + x.dado)}</div>`).join('')}
    ${rec.map(q => `<div class="it esp"><span class="ec">${esc(q.nome)}${q.texto ? ` <button type="button" class="info-mag" data-livre data-rec-info="${esc(q.nome)}" aria-label="Descrição de ${esc(q.nome)}" title="Descrição">i</button>` : ''}</span>${caixas('data-rec', q.nome, q.max, q.gastos, q.nome)}</div>`).join('')}</div>
    <div data-livre><button type="button" class="btn mini" id="descanso-curto">Descanso curto</button> <button type="button" class="btn mini" id="descanso">Descanso longo</button></div></div>`;
}
/** A classe da ficha conjura magias (tem habilidade ou lista de magias)? */
const conjuraPelaClasse = f => !!(f.habConjuracao || f.listaMagias);
/** A ficha tem magias para mostrar/exportar: conjura pela classe ou o jogador adicionou magias à mão (talento, item, mestre). */
const temMagias = f => conjuraPelaClasse(f) || grim(f).conhecidas.length > 0 || arr(f.grimorio.extras).length > 0;
/*
 * Ícones das magias da ficha (pedido de Keura, 30/12): "Ver" e "Remover" ficavam espremidos ao lado de "Preparada",
 * então viraram um olho (ver a descrição) e uma lixeira vermelha (remover). SVG em linha, na cor do texto do botão;
 * pointer-events:none no CSS faz o clique cair no próprio botão (os tratadores leem e.target.dataset).
 * Keura (30/12, depois): "Preparada" virou só a bolinha, à esquerda do nome, com a palavra no hover (title); olho, lixeira e bolinha
 * olho e lixeira ficam em colunas de largura fixa (.mag-acoes) à direita, alinhadas em todas as magias, e o nome quebra a linha.
 */
const ICONE_OLHO = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M1.5 12C4.5 6.5 8 4.5 12 4.5S19.5 6.5 22.5 12C19.5 17.5 16 19.5 12 19.5S4.5 17.5 1.5 12Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const ICONE_LIXO = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M9 1.5h6l.9 2.5H21a1.5 1.5 0 0 1 0 3H3a1.5 1.5 0 0 1 0-3h5.1Zm1 1.4-.4 1.1h4.8l-.4-1.1ZM4.3 8.5h15.4l-1.3 13a1.5 1.5 0 0 1-1.5 1.5H7.1a1.5 1.5 0 0 1-1.5-1.5ZM8.6 11a.9.9 0 0 0-.9.9v7.2a.9.9 0 0 0 1.8 0v-7.2a.9.9 0 0 0-.9-.9Zm3.4 0a.9.9 0 0 0-.9.9v7.2a.9.9 0 0 0 1.8 0v-7.2A.9.9 0 0 0 12 11Zm3.4 0a.9.9 0 0 0-.9.9v7.2a.9.9 0 0 0 1.8 0v-7.2a.9.9 0 0 0-.9-.9Z"/></svg>';
/**
 * HTML do bloco de magias da ficha: contadores, lista por círculo com "Preparada", e seletor para adicionar.
 * Pedido de Keura (28/12): toda magia de 1º círculo ou mais tem a bolinha "Preparada", em qualquer classe e também nas de
 * talentos e traços. Só Clérigo, Druida, Paladino, Artífice e Mago contam o limite de preparadas.
 * Pedido de Keura: com a ficha destravada, qualquer personagem pode adicionar magias, mesmo sem conjurar pela classe.
 */
function seletorMagias(f) {
  if (!temMagias(f) && E.travada !== false) return '';
  const d = dadosGrimorio(f);
  const prepara = d.modo !== 'conhecidas';
  const cont = !conjuraPelaClasse(f) ? `Sem conjuração pela classe: magias adicionadas à mão (${d.conhecidas.length}).` : [
    `Truques: ${d.nTruques}${d.info.truques ? ' de ' + d.info.truques : ''}`,
    d.modo === 'todas' ? 'Magias conhecidas: toda a lista da classe' : `Magias ${d.modo === 'grimorio' ? 'no grimório' : 'conhecidas'}: ${d.nMagias}${d.info.conhecidas ? ' de ' + d.info.conhecidas : ''}`,
    prepara ? `Preparadas: ${d.nPrep} de ${d.limPrep}${d.sempre.size ? ' (+' + d.sempre.size + ' sempre preparadas)' : ''}` : ''
  ].filter(Boolean).join(' · ');
  const circ = [...new Set(d.conhecidas.map(x => x.nivel))];
  const linha = x => {
    const sem = d.sempre.has(x.nome), p = sem || d.prep.has(x.nome);
    return `<div class="it mag"><span class="slot slot-prep">${x.nivel > 0 ? `<label class="mp" data-livre title="${sem ? 'Sempre preparada' : p ? 'Preparada' : 'Não preparada'}"><input type="checkbox" data-mag-prep="${esc(x.nome)}" ${p ? 'checked' : ''} ${sem ? 'disabled' : ''} aria-label="${p ? 'Preparada' : 'Não preparada'}: ${esc(x.nome)}"></label>` : ''}</span><span class="mn"><span class="mag-nome" data-mag-desc="${esc(x.nome)}">${esc(x.nome)}</span>${x.ritual ? ' <span class="a">(ritual)</span>' : ''}${pedeConcentracao(x) ? ' <span class="a">(concentração)</span>' : ''}${sem ? ' <span class="a">(sempre preparada)</span>' : ''}${x.extra ? ` <span class="a">(${esc(x.extra)})</span>` : ''}${x.segredo ? ' <span class="a">(Segredos Mágicos)</span>' : ''}</span>
      <span class="mag-acoes">${x.avulsa ? '<span class="slot"></span>' : `<span class="slot" data-livre><button type="button" class="btn mini ico ver" data-mag-ver="${esc(x.nome)}" aria-label="Ver ${esc(x.nome)}" title="Ver">${ICONE_OLHO}</button></span>`}
      <span class="slot slot-rem">${x.auto ? '' : `<button type="button" class="btn mini ico rem" data-mag-rem="${esc(x.nome)}" aria-label="Remover ${esc(x.nome)}" title="Remover">${ICONE_LIXO}</button>`}</span></span></div>`;
  };
  return `<div class="lista grim"><h4>Magias ${d.modo === 'grimorio' ? 'do grimório' : 'conhecidas'}</h4><p class="nota">${esc(cont)}</p>
    ${d.notas.map(t => `<p class="nota">${esc(t)}.</p>`).join('')}${d.livres ? `<p class="nota">Magias de qualquer escola: ${Math.min(d.foraEscola, d.livres)} de ${d.livres}.</p>` : ''}${d.segredos ? `<p class="nota">Magias de outras classes (Segredos Mágicos): ${Math.min(d.nSegredos, d.segredos)} de ${d.segredos}.</p>` : ''}
    ${d.modo === 'todas' ? '<p class="nota">Sua classe conhece todas as magias da lista dela até o círculo que você alcança. Escolha os truques e marque as magias preparadas do dia.</p>' : ''}
    ${circ.length ? `<div class="circulos">${circ.sort((a, b) => a - b).map(n => { const l = d.conhecidas.filter(x => x.nivel === n); return `<div class="circulo${l.length > 6 ? ' larga' : ''}"><h5>${n ? n + 'º círculo' : 'Truques'}</h5><div class="itens">${l.map(linha).join('')}</div></div>`; }).join('')}</div>` : '<p class="nota">Nenhuma magia escolhida ainda.</p>'}
    <div class="linha" style="margin-top:8px"><button type="button" class="btn" id="mag-busca">+ Adicionar magia…</button></div></div>`;
}

// ===================== busca de magias (janela "Adicionar magia") =====================
// Abre com os filtros nas magias que o personagem pode pegar (lista da classe/subclasse, até o círculo
// que alcança, sem as que já tem). O jogador pode afrouxar os filtros para pegar qualquer magia
// (ex.: com permissão do mestre, por talento ou item).
// livro: '' = todos os livros do personagem; 'todas' = todas as expansões (só na consulta); ou o nome de um livro.
const BM = { q: '', lista: 'pode', circ: 'pode', escola: '', ritual: false, livro: '' };
/** Fonte da busca: na consulta com "todas as expansões" ou um livro fora dos do personagem, a lista completa. */
const fonteBusca = () => BM.consulta && BM.livro && !livrosDe(listaMagias()).includes(BM.livro) ? listaMagias(true) : listaMagias();
/** Select "Livro" da busca de magias. Na consulta ganha "Todas as expansões" e os livros que o personagem não usa. */
function livroBuscaHTML() {
  const doPers = livrosDe(listaMagias()), outros = BM.consulta ? livrosDe(listaMagias(true)).filter(l => !doPers.includes(l)) : [];
  return `<div><label for="bm-livro">Livro</label><select id="bm-livro"><option value="">${BM.consulta ? 'Livros do personagem' : 'Todos os livros do personagem'}</option>
    ${doPers.map(l => `<option ${BM.livro === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    ${BM.consulta ? `<option value="todas" ${BM.livro === 'todas' ? 'selected' : ''}>Todas as expansões</option>${outros.length ? `<optgroup label="Outras expansões">${outros.map(l => `<option ${BM.livro === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</optgroup>` : ''}` : ''}</select></div>`;
}
/** Nome da lista de magias (chave do Livro do Jogador, ex.: 'wizard') para mostrar no filtro. */
const nomeLista = k => (window.CLASSES.find(c => c.srd === k) || {}).nome || k;
function resultadosBusca(f) {
  // Consulta (aba do topo): não depende de ficha; mostra todas as magias com os filtros.
  const d = BM.consulta ? null : dadosGrimorio(f), ja = new Set(d ? d.conhecidas.filter(x => !x.auto).map(x => x.nome) : []);
  const pode = new Set(d ? d.disponiveis.filter(x => d.modo !== 'todas' || x.nivel === 0).map(x => x.nome) : []);
  const max = d?.info?.maxCirculo ?? 9, q = BM.q.trim().toLowerCase();
  return fonteBusca().filter(x => !ja.has(x.nome) && (!BM.livro || BM.livro === 'todas' || (x.livros || [x.livro]).includes(BM.livro))
    && (BM.lista === 'pode' ? pode.has(x.nome) : BM.lista === 'todas' || x.classes.includes(BM.lista))
    && (BM.circ === 'pode' ? x.nivel <= max : BM.circ === 'todos' || x.nivel === Number(BM.circ))
    && (!BM.escola || x.escola === BM.escola) && (!BM.ritual || x.ritual)
    && (!q || x.nome.toLowerCase().includes(q) || (x.nomeEn || '').toLowerCase().includes(q)))
    .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome));
}
function listaBuscaHTML(f) {
  const r = resultadosBusca(f);
  return `<p class="nota">${r.length} magia${r.length === 1 ? '' : 's'} encontrada${r.length === 1 ? '' : 's'}${r.length > 200 ? ' (mostrando as 200 primeiras; refine a busca)' : ''}.</p>
    <div class="bm-res">${r.slice(0, 200).map(x => `<div class="bm-it"><button type="button" class="info-mag" data-mag-info="${esc(x.nome)}" aria-label="Descrição de ${esc(x.nome)}" title="Descrição">i</button>
      <span class="bm-n">${esc(x.livros?.includes(BM.livro) ? x.nome.replace(' (' + x.livro + ')', ' (' + BM.livro + ')') : x.nome)} <span class="nota">${x.nivel ? x.nivel + 'º' : 'Truque'} · ${esc(x.escola || '')}${x.ritual ? ' · ritual' : ''}${x.livro ? ' · ' + esc(x.livros?.includes(BM.livro) ? BM.livro : x.livro) : ''}</span></span>
      ${BM.consulta ? '' : `<button type="button" class="btn mini" data-bm-add="${esc(x.nome)}">Adicionar</button>`}</div>`).join('') || '<p class="nota">Nenhuma magia com esses filtros.</p>'}</div>`;
}
function abrirBuscaMagias() {
  const f = E.ficha, d = dadosGrimorio(f), max = d.info?.maxCirculo ?? 9;
  // Sem conjuração pela classe não há "as que posso pegar": a busca já abre em todas as listas e círculos.
  const livre = !conjuraPelaClasse(f);
  Object.assign(BM, { q: '', lista: livre ? 'todas' : 'pode', circ: livre ? 'todos' : 'pode', escola: '', ritual: false, consulta: false, livro: '' });
  // Só as listas que têm magias: Bárbaro, Guerreiro, Ladino e Monge não têm lista própria (as subclasses
  // conjuradoras deles, como Cavaleiro Arcano e Ladrão Arcano, usam a lista do Mago, que continua aqui).
  const todasMag = listaMagias(), listas = [...new Set(window.CLASSES.map(c => c.srd).filter(Boolean))].filter(k => todasMag.some(x => x.classes.includes(k)));
  const escolas = [...new Set(listaMagias().map(x => x.escola).filter(Boolean))].sort();
  modal('Adicionar magia', `<div class="bm-filtros">
      <div style="flex:2 1 220px"><label for="bm-q">Buscar pelo nome</label><input id="bm-q" type="search" placeholder="Ex.: Bola de Fogo" autocomplete="off"></div>
      <div><label for="bm-lista">Lista</label><select id="bm-lista"><option value="pode">As que posso pegar</option><option value="todas" ${BM.lista === 'todas' ? 'selected' : ''}>Todas as listas</option>${listas.map(k => `<option value="${esc(k)}">${esc(nomeLista(k))}</option>`).join('')}</select></div>
      <div><label for="bm-circ">Círculo</label><select id="bm-circ"><option value="pode">Até o ${max}º (que você alcança)</option><option value="todos" ${BM.circ === 'todos' ? 'selected' : ''}>Qualquer</option><option value="0">Truques</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}">${n}º círculo</option>`).join('')}</select></div>
      ${livroBuscaHTML()}
      <div><label for="bm-esc">Escola</label><select id="bm-esc"><option value="">Todas</option>${escolas.map(e => `<option>${esc(e)}</option>`).join('')}</select></div>
      <label class="bm-rit"><input type="checkbox" id="bm-rit"> Só rituais</label>
    </div>
    <div><button type="button" class="btn mini nm-abrir" id="nm-abrir" aria-expanded="false" title="Criar uma magia do zero">+ Nova Magia</button></div>
    <form id="nm-form" class="nm-form" hidden>
      <p class="nota">Para magias que não estão em nenhum livro do site (do mestre, de um item, de outro material). Ela entra nas magias da ficha e vai junto no XML e no PDF.</p>
      <div class="linha">
        <div style="flex:2 1 220px"><label for="nm-nome">Nome *</label><input id="nm-nome" required autocomplete="off"></div>
        <div><label for="nm-nivel">Círculo</label><select id="nm-nivel"><option value="0">Truque</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}">${n}º círculo</option>`).join('')}</select></div>
        <div><label for="nm-escola">Escola</label><select id="nm-escola">${escolas.map(e => `<option>${esc(e)}</option>`).join('')}</select></div>
      </div>
      <div class="linha">
        <div><label for="nm-tempo">Tempo de conjuração</label><input id="nm-tempo" placeholder="1 ação"></div>
        <div><label for="nm-alcance">Alcance</label><input id="nm-alcance" placeholder="18 metros"></div>
        <div><label for="nm-comp">Componentes</label><input id="nm-comp" placeholder="V, S, M (uma pena)"></div>
        <div><label for="nm-dur">Duração</label><input id="nm-dur" placeholder="Instantânea"></div>
      </div>
      <div class="linha"><label><input type="checkbox" id="nm-ritual"> Ritual</label><label><input type="checkbox" id="nm-conc"> Concentração</label></div>
      <label for="nm-texto">Descrição *</label><textarea id="nm-texto" required style="min-height:140px" placeholder="O que a magia faz, dano, testes de resistência, em níveis superiores…"></textarea>
      <p class="aviso" id="nm-msg" hidden></p>
      <div class="linha"><button type="submit" class="btn pri">Criar e adicionar à ficha</button></div>
    </form>
    <p class="nota">${livre ? 'O personagem não conjura pela classe: todas as magias estão liberadas (por talento, item ou permissão do mestre).' : 'Os filtros começam nas magias que o personagem pode pegar. Mudar a lista ou o círculo permite qualquer magia: confirme com seu mestre.'}</p>
    <div id="bm-lista-res">${listaBuscaHTML(f)}</div>`);
  $('#bm-q').focus();
}
// Eventos da janela de busca: registrados uma vez só (o corpo da janela é reaproveitado por outras janelas).
const atualBusca = () => { const r = $('#bm-lista-res'); if (r) r.innerHTML = listaBuscaHTML(E.ficha); };
/** Aba "Lista de magias" do topo: a mesma busca, para consulta (todas as listas e círculos, sem adicionar). */
function abrirListaMagias() {
  Object.assign(BM, { q: '', lista: 'todas', circ: 'todos', escola: '', ritual: false, consulta: true, livro: '' });
  // Só as listas que têm magias: Bárbaro, Guerreiro, Ladino e Monge não têm lista própria (as subclasses
  // conjuradoras deles, como Cavaleiro Arcano e Ladrão Arcano, usam a lista do Mago, que continua aqui).
  const todasMag = listaMagias(true), listas = [...new Set(window.CLASSES.map(c => c.srd).filter(Boolean))].filter(k => todasMag.some(x => x.classes.includes(k)));
  const escolas = [...new Set(listaMagias().map(x => x.escola).filter(Boolean))].sort();
  modal('Lista de magias', `<div class="bm-filtros">
      <div style="flex:2 1 220px"><label for="bm-q">Buscar pelo nome</label><input id="bm-q" type="search" placeholder="Ex.: Bola de Fogo" autocomplete="off"></div>
      <div><label for="bm-lista">Lista</label><select id="bm-lista"><option value="todas" selected>Todas as listas</option>${listas.map(k => `<option value="${esc(k)}">${esc(nomeLista(k))}</option>`).join('')}</select></div>
      <div><label for="bm-circ">Círculo</label><select id="bm-circ"><option value="todos" selected>Qualquer</option><option value="0">Truques</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}">${n}º círculo</option>`).join('')}</select></div>
      ${livroBuscaHTML()}
      <div><label for="bm-esc">Escola</label><select id="bm-esc"><option value="">Todas</option>${escolas.map(e => `<option>${esc(e)}</option>`).join('')}</select></div>
      <label class="bm-rit"><input type="checkbox" id="bm-rit"> Só rituais</label>
    </div>
    <p class="nota">Livro do Jogador, Aedrim${(E.ficha?.livroExtra || E.livroExtra) && (E.ficha?.livroExtra || E.livroExtra) !== 'Nenhum' ? ' e ' + esc(E.ficha?.livroExtra || E.livroExtra) : ''}. Clique no i para ver a descrição.</p>
    <div id="bm-lista-res">${listaBuscaHTML(E.ficha)}</div>`);
  $('#bm-q').focus();
}
// Botões da aba de consulta do topo (fora do #app, então têm tratador próprio).
/** Arquivo do plugin da Ficha de Aedrim para o Firecast (gerado na pasta firecast/ do repositório e copiado para downloads/). */
const ARQ_FICHA_FC = 'downloads/Ficha-de-Aedrim.rpk';
/**
 * "(v1.17.0.1)" do plugin (window.VERSAO_FICHA, em js/versao.js), ao lado do botão de baixar. Vazio se faltar.
 * Pedido de Keura (02/01/2027): a versão fica discreta, só ali; saiu do aviso da janela e dos outros textos.
 */
const versaoFichaTxt = () => window.VERSAO_FICHA ? `(v${esc(String(window.VERSAO_FICHA))})` : '';
/**
 * Aba "Ficha do Firecast" (pedido de Keura, 28/12): baixa o plugin e mostra, com as imagens de img/firecast/,
 * o caminho para instalar: Configurações → Plugins → Instalar um plugin → escolher o arquivo → Abrir.
 */
function abrirDownloadFicha() {
  modal('Ficha de Aedrim para o Firecast', `<div class="dl-ficha">
    <p>A Ficha de Aedrim é um plugin do Firecast com o mesmo formato que este site exporta: o XML do menu "Exportar" (ou o "Copiar para o Firecast") abre nela sem perder nada, e o que você muda lá volta para cá pela importação.</p>
    <p><a class="btn pri" id="dl-ficha-baixar" href="${ARQ_FICHA_FC}" download="Ficha-de-Aedrim.rpk">⬇ Baixar a Ficha de Aedrim (.rpk)</a>${versaoFichaTxt() ? ` <span class="nota dl-ficha-v">${versaoFichaTxt()}</span>` : ''} <span class="nota" id="dl-ficha-msg"></span></p>
    <h4>Como instalar</h4>
    <ol>
      <li>No Firecast, clique em <b>Configurações</b> (a engrenagem, à esquerda).</li>
      <li>Abra <b>Plugins</b>.</li>
      <li>Clique em <b>+ Instalar um plugin</b>.</li>
    </ol>
    <figure><img src="img/firecast/passo1.png" alt="Firecast: Configurações, Plugins e o botão Instalar um plugin, marcados com setas 1, 2 e 3" loading="lazy"></figure>
    <ol start="4">
      <li>Na janela que abrir, ache o arquivo <b>Ficha-de-Aedrim.rpk</b> que você baixou (se veio num .zip, descompacte antes).</li>
      <li>Clique em <b>Abrir</b>. A ficha aparece na lista como "Ficha de Aedrim".</li>
    </ol>
    <figure><img src="img/firecast/passo2.png" alt="Janela Abrir do Windows com o arquivo Ficha-de-Aedrim.rpk e o botão Abrir, marcados com setas 4 e 5" loading="lazy"></figure>
    <p class="nota">Para atualizar, instale o arquivo novo do mesmo jeito: o Firecast troca a versão antiga.</p>
  </div>`);
}
$('#baixar-ficha-fc').addEventListener('click', abrirDownloadFicha);
document.addEventListener('click', async e => {
  if (e.target.id !== 'dl-ficha-baixar') return;
  // Aberto direto do computador, o link baixa o arquivo sozinho. No visualizador do Claude o download
  // passa pela capacidade downloads (que entrega um .zip, porque não aceita .rpk).
  if (!downloadsNS) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const msg = $('#dl-ficha-msg');
  try {
    const r = await fetch(ARQ_FICHA_FC); if (!r.ok) throw new Error(r.status);
    const ok = await baixar('Ficha-de-Aedrim.rpk', new Uint8Array(await r.arrayBuffer()), 'application/octet-stream');
    if (msg) msg.textContent = ok ? 'Pronto. Se veio um .zip, descompacte para obter o .rpk.' : 'Não foi possível baixar.';
  } catch (err) { if (msg) msg.textContent = 'Não foi possível baixar o arquivo da ficha.'; }
}, true);
$('#consulta-itens').addEventListener('click', abrirCatalogoItens);
$('#consulta-magias').addEventListener('click', abrirListaMagias);
$('#modal-corpo').addEventListener('input', e => {
  const t = e.target; if (!$('#bm-lista-res')) return;
  if (t.id === 'bm-q') BM.q = t.value; else if (t.id === 'bm-lista') BM.lista = t.value; else if (t.id === 'bm-circ') BM.circ = t.value; else if (t.id === 'bm-livro') BM.livro = t.value;
  else if (t.id === 'bm-esc') BM.escola = t.value; else if (t.id === 'bm-rit') BM.ritual = t.checked; else return; // campos da "Nova magia" (nm-*) não mexem na busca
  atualBusca();
});
// "Nova magia": mostra/esconde o formulário e grava a magia criada em f.magiasExtras (vai junto no XML e no PDF).
$('#modal-corpo').addEventListener('click', e => {
  if (e.target.id !== 'nm-abrir') return;
  const fm = $('#nm-form'); fm.hidden = !fm.hidden; e.target.setAttribute('aria-expanded', String(!fm.hidden)); if (!fm.hidden) $('#nm-nome').focus();
});
$('#modal-corpo').addEventListener('submit', e => {
  if (e.target.id !== 'nm-form') return;
  e.preventDefault();
  const f = E.ficha, v = id => $('#' + id).value.trim(), msg = $('#nm-msg');
  const nome = v('nm-nome'), texto = v('nm-texto');
  const erro = !nome ? 'Escreva o nome da magia.' : !texto ? 'Escreva a descrição da magia.'
    : listaMagias(true).some(x => x.nome.toLowerCase() === nome.toLowerCase()) ? 'Já existe uma magia com esse nome. Use outro nome ou adicione a existente pela busca.' : '';
  if (erro) { msg.textContent = erro; msg.hidden = false; return; }
  const nova = { nome, nivel: Number(v('nm-nivel')) || 0, escola: v('nm-escola'), tempo: v('nm-tempo'), alcance: v('nm-alcance'), comp: v('nm-comp'), dur: v('nm-dur'),
    ritual: $('#nm-ritual').checked, conc: $('#nm-conc').checked, texto, classes: [], livro: LIVRO_JOGADOR };
  f.magiasExtras = arr(f.magiasExtras).filter(x => x.nome !== nome).concat([nova]);
  const g = grim(f); if (!g.conhecidas.includes(nome)) g.conhecidas.push(nome);
  salvar(); render(true);
  e.target.reset(); e.target.hidden = true; $('#nm-abrir').setAttribute('aria-expanded', 'false'); msg.hidden = true;
  atualBusca(); status(nome + ' criada e adicionada à ficha.');
});
$('#modal-corpo').addEventListener('click', e => {
  const b = e.target.closest('[data-bm-add]'); if (!b) return;
  e.stopPropagation();
  const g = grim(E.ficha); if (!g.conhecidas.includes(b.dataset.bmAdd)) g.conhecidas.push(b.dataset.bmAdd);
  salvar(); render(true); atualBusca(); status(b.dataset.bmAdd + ' adicionada.');
});
/** Texto do grimório para o PDF. No modo "todas" lista só truques e preparadas, para não imprimir a lista inteira da classe. */
function textoGrimorio(f) {
  if (!temMagias(f)) return '';
  const d = dadosGrimorio(f);
  const lista = d.modo === 'todas' ? d.conhecidas.filter(x => x.nivel === 0 || d.prep.has(x.nome) || d.sempre.has(x.nome)) : d.conhecidas;
  if (!lista.length) return '';
  const circ = [...new Set(lista.map(x => x.nivel))];
  const marca = x => d.modo === 'conhecidas' || !x.nivel ? '' : d.sempre.has(x.nome) ? '[S] ' : d.prep.has(x.nome) ? '[P] ' : '[ ] ';
  return (d.modo === 'todas' ? 'Conhece toda a lista da classe; abaixo, truques e magias preparadas.\n' : '') +
    circ.map(n => `${n ? n + 'º círculo' : 'Truques'}: ` + lista.filter(x => x.nivel === n).map(x => marca(x) + x.nome).join(', ')).join('\n');
}

/**
 * Atualiza só os números calculados da ficha enquanto o jogador digita, sem render() completo,
 * para não tirar o foco do campo que está sendo editado.
 */
function atualizarCalculos() {
  const k = calcFicha(E.ficha);
  const gEl = app.querySelector('.grim'); if (gEl) { const novo = seletorMagias(E.ficha); if (novo) gEl.outerHTML = novo; }
  const rEl = app.querySelector('.recursos'); if (rEl) rEl.outerHTML = recursosHTML(E.ficha); // os usos dependem dos atributos
  k.atributos.forEach(a => { const el = app.querySelector(`[data-mod="${a.id}"]`); if (el) el.textContent = a.modTxt; });
  k.salvaguardas.forEach(s => { const el = app.querySelector(`[data-st="${s.id}"]`); if (el) el.textContent = s.totalTxt; });
  k.pericias.forEach(p => { const el = app.querySelector(`[data-sk="${CSS.escape(p.nome)}"]`); if (el) el.textContent = p.totalTxt; });
  const set = (sel, v) => { const el = app.querySelector(sel); if (el) el.textContent = v; };
  set('[data-k="rotPV"]', rotuloPV(E.ficha)); set('[data-k="pp"]', k.percepcaoPassiva); set('[data-k="ini"]', k.iniciativa); set('[data-k="pb"]', k.profTxt); set('[data-k="cd"]', k.cdMagia); set('[data-k="atkm"]', k.ataqueMagia);
}

// ===================== exportação =====================
/** Mensagem curta na barra da ficha (ex.: "Arquivo salvo"). Usa role=status para leitores de tela anunciarem. */
const status = t => { const el = $('#status'); if (el) el.textContent = t; };
/**
 * Quando o site roda como artifact do Claude, downloads comuns são bloqueados e é preciso usar a API
 * claude.use('downloads'). Fora dele, window.claude não existe e usamos o link de download normal.
 */
let downloadsNS;
if (window.claude && typeof window.claude.use === 'function') {
  window.claude.use('downloads').then(ns => { downloadsNS = ns; }).catch(() => { downloadsNS = null; });
}
/** Tabela do CRC-32 (usado no cabeçalho de cada arquivo dentro de um .zip). */
const CRC_TAB = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
/**
 * Monta um .zip com UM arquivo, sem compressão (método "stored").
 * Por que existe: o visualizador do Claude só deixa baixar algumas extensões, e .xml não está entre elas
 * (.zip está). Então, dentro do visualizador, o XML do Firecast é entregue num .zip com o .xml dentro.
 * Sem compressão o código fica curto e não precisa de biblioteca; uma ficha tem poucos KB.
 */
function zipUmArquivo(nome, texto) {
  const dados = typeof texto === 'string' ? new TextEncoder().encode(texto) : texto, nomeB = new TextEncoder().encode(nome); // texto ou bytes (o plugin .rpk)
  let crc = 0xFFFFFFFF; for (const b of dados) crc = CRC_TAB[(crc ^ b) & 0xFF] ^ (crc >>> 8); crc = (crc ^ 0xFFFFFFFF) >>> 0;
  const local = new DataView(new ArrayBuffer(30)), central = new DataView(new ArrayBuffer(46)), fim = new DataView(new ArrayBuffer(22));
  // cabeçalho local: assinatura, versão 20, flag 0x0800 (nome em UTF-8), método 0, CRC e tamanhos
  [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [14, crc, 4], [18, dados.length, 4], [22, dados.length, 4], [26, nomeB.length, 2]].forEach(([o, v, t]) => t === 4 ? local.setUint32(o, v, true) : local.setUint16(o, v, true));
  [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [16, crc, 4], [20, dados.length, 4], [24, dados.length, 4], [28, nomeB.length, 2], [42, 0, 4]].forEach(([o, v, t]) => t === 4 ? central.setUint32(o, v, true) : central.setUint16(o, v, true));
  const tamCentral = 46 + nomeB.length, inicioCentral = 30 + nomeB.length + dados.length;
  [[0, 0x06054b50, 4], [8, 1, 2], [10, 1, 2], [12, tamCentral, 4], [16, inicioCentral, 4]].forEach(([o, v, t]) => t === 4 ? fim.setUint32(o, v, true) : fim.setUint16(o, v, true));
  return new Blob([local.buffer, nomeB, dados, central.buffer, nomeB, fim.buffer], { type: 'application/zip' });
}
/** Extensões que o visualizador do Claude aceita baixar (lista da própria plataforma). */
const EXT_PERMITIDAS = /\.(pdf|txt|json|md|csv|html|zip|png|jpe?g|svg)$/i;
/**
 * Salva um arquivo: tenta a API do artifact e, se não houver (site aberto do próprio computador),
 * cria um link temporário com Blob. Dentro do visualizador, extensões não aceitas (o .xml) vão num .zip.
 */
async function baixar(nome, dados, tipo) {
  if (downloadsNS) {
    let arq = nome, conteudo = dados;
    if (!EXT_PERMITIDAS.test(nome)) { arq = nome.replace(/\.[^.]+$/, '') + '.zip'; conteudo = zipUmArquivo(nome, dados); }
    try {
      await downloadsNS.save({ filename: arq, data: conteudo });
      status(arq === nome ? 'Arquivo salvo: ' + nome : `Arquivo salvo: ${arq}. Descompacte para obter ${nome} e importe no Firecast.`); return true;
    } catch (e) {
      status(e && e.code === 'declined' ? 'Download cancelado.' : 'Não foi possível baixar aqui (' + (e && e.code || 'erro') + '). Use "Copiar XML".'); return false;
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([dados], { type: tipo }));
    const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    status('Download iniciado: ' + nome); return true;
  } catch (e) { status('Não foi possível baixar aqui. Use "Copiar XML".'); return false; }
}
/** Nome de arquivo seguro a partir do nome do personagem (sem acentos nem espaços). */
const nomeArquivo = ext => (E.ficha.nome || 'personagem').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '_').toLowerCase() + '.' + ext;

/** Aviso por cima da janela aberta (a janela de baixo continua como estava). */
function aviso(titulo, html) { $('#modal2-titulo').textContent = titulo; $('#modal2-corpo').innerHTML = html; $('#modal2').hidden = false; }
/** Janela modal simples (sem alert/prompt, que são bloqueados em alguns ambientes). */
function modal(titulo, html) {
  $('#modal-titulo').textContent = titulo; $('#modal-corpo').innerHTML = html; $('#modal').hidden = false;
}
$('#modal-fechar').addEventListener('click', () => { $('#modal').hidden = true; });
// Fechar janelas clicando fora delas (no fundo escuro) ou com Esc. O clique só conta se começou e
// terminou no fundo: arrastar uma seleção de texto de dentro para fora não fecha a janela.
// As rolagens do LVL UP ficam guardadas em E.lvlRolagens, então fechar sem querer não permite rolar de novo.
let inicioCliqueFundo = null;
['modal', 'modal2'].forEach(id => {
  const m = $('#' + id);
  m.addEventListener('mousedown', e => { inicioCliqueFundo = e.target === m ? m : null; });
  m.addEventListener('click', e => { if (e.target === m && inicioCliqueFundo === m) m.hidden = true; inicioCliqueFundo = null; });
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const topo = ['modal2', 'modal'].map(id => $('#' + id)).find(m => !m.hidden); // fecha só a de cima
  if (topo) { topo.hidden = true; e.preventDefault(); }
});

// ----- Descrição da magia: só ao apertar e segurar sobre a linha da magia (pedido de Keura).
// Um clique simples continua marcando a caixinha. Usa a janela secundária (aviso) para funcionar
// também por cima de outra janela aberta.
function mostrarDescricaoMagia(nome) {
  const x = listaMagias().find(y => y.nome === nome) || listaMagias(true).find(y => y.nome === nome) || arr(E.ficha?.magiasExtras).find(y => y.nome === nome); if (!x) return false;
  aviso(x.nome, `<p class="nota">${x.nivel ? x.nivel + 'º círculo' : 'Truque'}${x.escola ? ' · ' + esc(x.escola) : ''}${x.ritual ? ' (ritual)' : ''}${x.tempo ? ' · ' + esc(x.tempo) + ' · ' + esc(x.alcance) + ' · ' + esc(x.comp) + ' · ' + esc(x.dur) : ''}${x.origem ? ' · ' + esc(x.origem) : ''}</p><p style="white-space:pre-line">${esc(window.FichaFirecast.util.semLinhaDados(x.texto) || 'Sem descrição.')}</p>`);
  return true;
}
let seguraTimer = 0, seguraAbriu = false;
document.addEventListener('click', e => {
  // Botão "i" ao lado do nome: abre a descrição sem marcar a caixinha.
  const i = e.target.closest?.('[data-mag-info]');
  if (i) { e.preventDefault(); e.stopPropagation(); seguraAbriu = false; mostrarDescricaoMagia(i.dataset.magInfo); return; }
  // O clique que termina um "segurar" não marca a caixinha.
  if (seguraAbriu) { seguraAbriu = false; if (e.target.closest?.('.mag-lista label, .grim .mag')) { e.preventDefault(); e.stopPropagation(); } }
}, true);
// Segurar (toque longo ou botão do mouse pressionado) por meio segundo abre a descrição.
document.addEventListener('pointerdown', e => {
  const linha = e.target.closest?.('.mag-lista label, .grim .mag'); if (!linha) return;
  const n = linha.querySelector('[data-mag-desc]'); if (!n) return;
  clearTimeout(seguraTimer); seguraAbriu = false;
  seguraTimer = setTimeout(() => { seguraAbriu = mostrarDescricaoMagia(n.dataset.magDesc); }, 500);
});
['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(ev => document.addEventListener(ev, () => clearTimeout(seguraTimer), true));
// Sem o menu de contexto do navegador ao segurar o dedo sobre o nome.
document.addEventListener('contextmenu', e => { if (e.target.closest?.('.mag-lista label, .grim .mag')) e.preventDefault(); });
// Prévia do talento ao passar o mouse (ou focar pelo teclado) na lista de talentos.
['mouseover', 'focusin'].forEach(ev => document.addEventListener(ev, e => {
  const b = e.target.closest?.('[data-tal]'), prev = b?.closest('.tal-picker')?.querySelector('.tal-prev'); if (!b || !prev) return;
  prev.innerHTML = talentoPrevia(talentosPermitidos().find(t => t.nome === b.dataset.tal));
}));
// Ao sair da lista, a prévia volta para o talento escolhido.
document.addEventListener('mouseout', e => {
  const l = e.target.closest?.('.tal-lista'), prev = l?.closest('.tal-picker')?.querySelector('.tal-prev'); if (!l || !prev || l.contains(e.relatedTarget)) return;
  const sel = l.querySelector('[aria-selected="true"]');
  prev.innerHTML = talentoPrevia(talentosPermitidos().find(t => t.nome === sel?.dataset.tal));
});

/**
 * Importa uma ficha XML. Mescla sobre uma ficha vazia para que campos que não existiam em versões
 * antigas do criador recebam valores padrão em vez de ficarem undefined.
 */
function importarTexto(txt) {
  try {
    const doc = new DOMParser().parseFromString(txt, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('O arquivo não é um XML válido.');
    // XML da Ficha de Aedrim (<fichaAedrim>), da ficha D&D 5e do Firecast (<database>) ou o formato antigo do criador (<personagemAedrim>).
    const f = window.FichaAedrim.ehAedrim(doc) ? fichaDeFirecast(doc, window.FichaAedrim)
      : window.FichaFirecast.ehFirecast(doc) ? fichaDeFirecast(doc) : window.FichaXML.importar(txt);
    const base = construirVazia();
    E = novoEstado();
    E.ficha = Object.assign(base, f, { moedas: Object.assign(base.moedas, f.moedas || {}), atributos: Object.assign(base.atributos, f.atributos || {}), pericias: Object.assign(base.pericias, f.pericias || {}), salvaguardas: Object.assign(base.salvaguardas, f.salvaguardas || {}) });
    E = migrarMagiasEE(E);
    E.detalhes.nome = E.ficha.nome || '';
    E.travada = true;
    E.passo = 'ficha'; salvar(); render();
    status('Ficha importada.');
  } catch (e) { modal('Não foi possível importar', `<p>${esc(e.message)}</p>`); }
}
// ===================== Firecast =====================
/** A magia pede concentração? Vale a marca dos dados ou, sem ela, o texto da duração. */
const pedeConcentracao = x => x.conc ?? /^\s*concentra/i.test(x.dur || '');
/** Armadura ou escudo da loja no formato da lista de armaduras da Ficha de Aedrim. */
const defesaDoItem = e => ({ nome: e.nome, tipo: { Light: 'leve', Medium: 'media', Heavy: 'pesada', Shield: 'escudo' }[e.subEn], ca: e.subEn === 'Shield' ? '+' + e.ca : String(e.ca),
  peso: String(e.peso).replace('.', ','), emUso: false, furtDesv: !!e.furtDesv });
/**
 * Armaduras, escudos e defesas naturais que vão para o Inventário da Ficha de Aedrim.
 * Se a ficha já voltou do Firecast, vale a lista de lá. Senão, ela sai do texto do equipamento, da raça e da
 * classe, e fica em uso a combinação que dá a CA da ficha. Se nenhuma der, todas vão guardadas e a Ficha de
 * Aedrim completa a CA com um item de ajuste.
 */
function defesasDaFicha(f) {
  if (f.defesas) return f.defesas;
  let texto = String(f.equipamento || '');
  const itens = SRD.equipamento.filter(e => e.cat === 'armor').sort((a, b) => b.nome.length - a.nome.length).filter(e => { // "couro batido" antes de "couro"
    const re = new RegExp('(?<!\\p{L})' + e.nome + '(?!\\p{L})', 'giu'), tem = re.test(texto);
    texto = texto.replace(re, ''); return tem;
  });
  const dm = mod(Number(f.atributos.des) || 10), r = window.RACAS.find(x => x.id === f.criacao?.racaId), c = classeDaFicha(f);
  const escudo = itens.find(e => e.subEn === 'Shield');
  const corpo = itens.filter(e => e !== escudo).map(e => ({ d: defesaDoItem(e), total: e.ca + (e.dexBonus ? (e.dexMax ? Math.min(dm, e.dexMax) : dm) : 0) }));
  if (r?.caBase) corpo.push({ d: { nome: 'Armadura natural', tipo: 'pesada', ca: String(r.caBase) }, total: r.caBase });
  if (r?.caNatural) corpo.push({ d: { nome: 'Armadura natural', tipo: 'outro', ca: String(r.caNatural), semArmadura: true }, total: r.caNatural + dm });
  if (c?.defesaSemArmadura) corpo.push({ d: { nome: 'Defesa sem armadura', tipo: 'outro', ca: c.defesaSemArmadura.toUpperCase(), semArmadura: true }, total: 10 + dm + mod(Number(f.atributos[c.defesaSemArmadura]) || 10) });
  const es = escudo && Object.assign(defesaDoItem(escudo), { ca: '+' + escudo.ca }), alvo = Number(f.ca) || 10;
  const opcoes = [...corpo, { total: 10 + dm }];
  const com = es && opcoes.find(o => o.total + escudo.ca === alvo), sem = com ? null : opcoes.find(o => o.total === alvo);
  if (com) es.emUso = true;
  if ((com || sem)?.d) (com || sem).d.emUso = true;
  return corpo.map(o => o.d).concat(es || []);
}
/** Usos por descanso longo de cada fonte, e se depois deles dá para gastar espaços (texto de cada talento). */
const USOS_FONTE = {
  'Iniciado em Magia': { usos: 1, comEspaco: 'nao' }, 'Magia Natural': { usos: 1, comEspaco: 'nao' }, 'Iniciado Artífice': { usos: 1, comEspaco: 'sim' },
  'Tocado pelas Fadas': { usos: 2, comEspaco: 'sim' }, 'Tocado pelas Sombras': { usos: 2, comEspaco: 'sim' } // um por magia, e são duas
};
/**
 * Conjurações secundárias: cada talento ou traço que dá magias (grimorio.extras) vira uma fonte com o atributo
 * dele. As que voltaram do Firecast ficam em f.secundarias. As disciplinas do Monge usam a conjuração principal.
 */
function secundariasDaFicha(f) {
  const l = arr(f.secundarias).map(s => ({ ...s }));
  arr(grim(f).extras).forEach(({ fonte }) => {
    if (!fonte || l.some(s => s.nome === fonte)) return;
    const [talento, lista] = fonte.split(' — '), regra = FONTES_MAGIA[talento]; if (!regra) return;
    const classeLista = window.CLASSES.find(c => c.nome === (lista || regra.lista));
    // "Tocado pelas Fadas/Sombras": o atributo é o que o talento aumentou; vai o maior dos três, e dá para trocar na ficha.
    const maior = ['int', 'sab', 'car'].reduce((a, b) => (Number(f.atributos[b]) || 0) > (Number(f.atributos[a]) || 0) ? b : a);
    l.push({ id: 'site-' + (l.length + 1), nome: fonte, habilidade: classeLista?.conjuracao || maior, ...USOS_FONTE[talento] });
  });
  // Dois ids iguais só aconteceriam misturando fontes do site e do Firecast; renumera por garantia.
  l.forEach((s, i) => { if (!s.id || l.findIndex(x => x.id === s.id) < i) s.id = 'site-x' + (i + 1); });
  return l;
}
/**
 * Gera o XML no formato do Firecast para a ficha f.
 * Este arquivo junta o que só o app sabe calcular (magias com detalhes, dado de vida) e passa para
 * firecast.js, que cuida apenas do formato. A ficha inteira vai junto em "dadosCriador" para que a
 * reimportação aqui recupere grimório, livro extra e ids de criação.
 */
function xmlFirecast(f, formato = window.FichaFirecast) {
  const calc = calcFicha(f), dv = dadosVidaDaFicha(f), secundarias = secundariasDaFicha(f);
  let magias = [];
  if (temMagias(f)) {
    const d = dadosGrimorio(f);
    // No modo "todas" (Clérigo, Druida, Paladino) a lista inteira da classe seria enorme no Firecast:
    // vão os truques, as preparadas e as sempre preparadas, como numa ficha de papel.
    // No modo "todas" vão também as que o jogador pôs na lista de propósito (g.conhecidas).
    const lista = d.modo === 'todas' ? d.conhecidas.filter(x => !x.auto || d.prep.has(x.nome) || d.sempre.has(x.nome)) : d.conhecidas;
    magias = lista.map(x => ({ nome: x.nome, nivel: x.nivel, escola: x.escola, ritual: x.ritual, bruta: x.bruta, tempo: x.tempo, alcance: x.alcance, comp: x.comp, dur: x.dur, texto: x.texto,
      conc: pedeConcentracao(x), origem: secundarias.find(s => s.nome === x.extra)?.id,
      marcada: d.prep.has(x.nome) || d.sempre.has(x.nome) }));
  }
  // Na Ficha de Aedrim o pacto tem lugar próprio: sai dos espaços comuns do Bruxo.
  const pacto = formato === window.FichaAedrim ? pactoDaFicha(f) : null, espacos = espacosDaFicha(f);
  if (pacto?.puro) espacos[pacto.nivel - 1] = 0;
  return formato.exportar(f, calc, { magias, dadosVida: Object.fromEntries(dv.map(x => [x.dado, x.total])), dadosVidaGastos: Object.fromEntries(dv.map(x => [x.dado, x.gastos])), recursos: recursosDaFicha(f),
    espacos, pacto: pacto && { total: pacto.total, nivel: pacto.nivel, gastos: pacto.gastos }, gastos: f.espacosGastos || {}, defesas: defesasDaFicha(f), secundarias, ajustes: f.magiasAjustes, dadosCriador: f });
}
/**
 * Converte um XML do Firecast numa ficha do criador.
 * Se o arquivo veio deste criador, parte dos dados guardados em criadorAedrim e sobrepõe os campos que
 * costumam mudar durante o jogo no Firecast (PV, XP, dinheiro, atributos...). Assim o que foi editado no
 * Firecast vale, e o que o Firecast não conhece (grimório, livro extra) não se perde.
 */
/**
 * Acha a magia do livro por um nome escrito à mão. Compara sem acentos, maiúsculas, pontuação e "(ritual)",
 * e também sem um prefixo curto separado por traço ou ponto ("BRUXO - ", "D. "). Só liga quando há UMA magia com
 * aquele nome: na dúvida, a magia fica como do jogador (melhor que ligar à errada).
 */
function magiaDoLivroPorNome(lista) {
  const chave = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\((?:ritual|r|concentracao|c)\)/g, '').replace(/\([^)]*\)\s*$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const porChave = new Map();
  lista.forEach(x => { const k = chave(x.nome); porChave.set(k, porChave.has(k) && porChave.get(k) !== x ? null : x); });
  return nome => {
    const k = chave(nome), semPrefixo = chave(String(nome || '').replace(/^\s*[A-Za-zÀ-ÿ]{1,10}\s*(?:[-–—:]\s*|\.\s+)/, ''));
    return porChave.get(k) || (semPrefixo !== k && porChave.get(semPrefixo)) || null;
  };
}
/** A descrição veio do jogador ou é só o que o site monta para magia sem texto ("NOME\nTruque de ")? */
const textoProprio = (t, nome) => String(t || '').replace(String(nome || '').toUpperCase(), '').replace(/(?:Truque de|\d+º círculo de)\s*\S*\s*$/i, '').trim().length > 20;
function fichaDeFirecast(doc, formato = window.FichaFirecast) {
  const { ficha, magias, criador, versao } = formato.importar(doc);
  const recursos = ficha.recursos; delete ficha.recursos; // guardados abaixo, com a classe já definida
  const JOGO = ['profArquivo', 'tesouros', 'carga', 'pacto', 'periciasBonus', 'salvaguardasBonus', 'dadosVidaGastos', 'defesas', 'secundarias', 'espacos', 'espacosGastos', 'nome', 'jogador', 'alinhamento', 'nivel', 'xp', 'pvAtual', 'pvMax', 'pvMaxAjuste', 'pvTemp', 'dadosVida', 'ca', 'inspiracao', 'atributos', 'salvaguardas', 'pericias',
    'moedas', 'equipamento', 'idiomas', 'ataques', 'magias', 'caracRaca', 'caracClasse', 'caracTalentos', 'caracteristicas', 'proficiencias', 'tracosPersonalidade', 'ideais', 'vinculos', 'defeitos', 'idade', 'altura', 'peso', 'notas'];
  const f = criador && typeof criador === 'object' ? Object.assign({}, criador) : Object.assign({}, ficha);
  if (criador) JOGO.forEach(k => { if (ficha[k] !== undefined && ficha[k] !== '') f[k] = ficha[k]; });
  if (f.profArquivo !== undefined) f.nivelArquivo = Number(f.nivel) || 1; // o bônus do arquivo vale para este nível
  f.classe = String(f.classe || '').replace(/\s*[-–—:,]+$/, ''); // "Bruxo -" de uma importação antiga de "Bruxo - 4 / Clérigo 4"
  // "Bruxo - 1 / Clerigo - 3" escrito no Firecast: as outras classes viram multiclasse (Keura, 30/12: antes só a primeira ficava).
  const outras = arr(f.outrasClasses); delete f.outrasClasses;
  if (outras.length && !arr(f.multiclasses).length) f.multiclasses = multiDeOutras(outras);
  if (ficha.pacto && pactoSoBruxo(f)) { // só Bruxo: os espaços do pacto voltam para o quadro comum
    const { total, nivel, gastos } = ficha.pacto;
    f.espacos = ficha.espacos ? [...ficha.espacos] : Array(9).fill(0); f.espacosGastos = { ...(ficha.espacosGastos || {}) };
    if (nivel) { f.espacos[nivel - 1] = total; if (gastos) f.espacosGastos[nivel] = gastos; }
    delete f.pacto;
  }
  if (recursos) guardaRecursos(f, recursos);
  // Magias que o criador não conhece (escritas à mão no Firecast) ficam guardadas com a descrição do arquivo.
  // Compara só com as listas dos livros: as magias próprias da ficha que estava aberta (E.ficha.magiasExtras) não contam.
  // Antes contavam, e reimportar a mesma ficha perdia as magias escritas à mão, que voltavam como truques (Keura, 30/12).
  const conhecidasAqui = new Set(listaMagias(false, true).map(x => x.nome));
  // Keura (30/12, "Reconhecer e manter meu texto"): um nome escrito de outro jeito ("D. Benção", "BRUXO - Amizade",
  // "Detectar Magia (ritual)") é ligado à magia do livro. Fica o nome e a descrição do jogador; do livro vêm o círculo,
  // a escola, ritual, concentração e o que faltar (tempo, alcance, componentes, duração, e a descrição se veio vazia).
  const doLivro = magiaDoLivroPorNome(listaMagias(false, true));
  const novas = magias.filter(m => !conhecidasAqui.has(m.nome)).map(m => {
    const b = doLivro(m.nome), texto = textoProprio(m.texto, m.nome) ? m.texto : (b?.texto || m.texto);
    const nova = { nome: m.nome, nivel: m.nivel, texto, tempo: m.tempo, alcance: m.alcance, comp: m.comp, dur: m.dur, conc: m.conc, ritual: m.ritual, bruta: true };
    return b ? Object.assign(nova, { nivel: b.nivel, escola: b.escola, ritual: !!(b.ritual || m.ritual), conc: pedeConcentracao(b), tempo: m.tempo || b.tempo,
      alcance: m.alcance || b.alcance, comp: m.comp || b.comp, dur: m.dur || b.dur, ligada: b.nome }) : nova;
  });
  if (novas.length) f.magiasExtras = (f.magiasExtras || []).filter(x => !novas.some(n => n.nome === x.nome)).concat(novas);
  // Danos, ritual e concentração que o jogador mudou lá: guarda só o que difere do que o site leria na descrição.
  if (magias.some(m => m.efeitos)) {
    f.magiasAjustes = {};
    const porNome = new Map([...listaMagias(), ...arr(f.magiasExtras)].map(x => [x.nome, x]));
    const U = window.FichaFirecast.util, iguais = (a, b) => { const t = l => JSON.stringify(l.map(e => [e.dados, e.tipo, !!e.cura, !!e.modificador, e.porCirculo, e.aCada, e.nota || ''])); return t(a) === t(b); };
    magias.forEach(m => {
      const x = porNome.get(m.nome) || m, a = {};
      // Na versão 3 os dados vinham só da leitura do texto: o que bate com ela não é ajuste do jogador.
      if (!iguais(m.efeitos, U.efeitosDaMagia(x)) && !(versao < 4 && iguais(m.efeitos, U.efeitosMagia(x.texto)))) a.efeitos = m.efeitos;
      if (m.ritual !== undefined && m.ritual !== !!x.ritual) a.ritual = m.ritual;
      if (m.conc !== undefined && m.conc !== !!pedeConcentracao(x)) a.conc = m.conc;
      if (Object.keys(a).length) f.magiasAjustes[m.nome] = a;
    });
  }
  // Grimório: as marcadas no Firecast são as preparadas; nomes novos entram como conhecidos.
  const g = grim(f);
  if (magias.length) {
    // Todas as magias listadas no Firecast entram como conhecidas, mesmo no modo "todas": assim a lista
    // que o jogador montou lá volta igual na próxima exportação.
    // As de talentos e traços ficam em "extras", com o nome da fonte, fora do limite da classe.
    g.extras = arr(g.extras);
    magias.forEach(m => {
      const extra = g.extras.find(x => x.nome === m.nome);
      if (m.origem) { if (extra) extra.fonte = m.origem; else if (!g.conhecidas.includes(m.nome)) g.extras.push({ nome: m.nome, fonte: m.origem }); }
      else if (!extra && !g.conhecidas.includes(m.nome)) g.conhecidas.push(m.nome);
    });
    g.preparadas = magias.filter(m => m.marcada).map(m => m.nome);
  }
  return f;
}

// ===================== subir de nível =====================
/** XP mínimo de cada nível (Livro do Jogador, cap. 1). Índice 0 = nível 1. */
const XP_NIVEL = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
/** Pedido de Keura (28/12): a ficha tem sempre pelo menos o XP do nível, na criação e no LVL UP, para já sair certa na exportação. */
const xpDoNivel = n => XP_NIVEL[Math.min(20, Math.max(1, Number(n) || 1)) - 1];
/** Níveis em que a classe ganha Aumento no Valor de Habilidade (Guerreiro e Ladino têm extras). */
const NIVEIS_ASI = { padrao: [4, 8, 12, 16, 19], guerreiro: [4, 6, 8, 12, 14, 16, 19], ladino: [4, 8, 10, 12, 16, 19] };
/** Dado de vida da ficha: pela classe ou, em fichas importadas sem classe conhecida, lendo "3d10". */
const dadoVidaFicha = f => classeDaFicha(f)?.dv || Number(String(f.dadosVida || '').split('d')[1]) || 8;
/**
 * Executa fn com E apontando para a classe/livro da ficha. As funções de características (featuresClasse,
 * featuresSub) foram escritas para o assistente e leem E.classeId/E.livroExtra; em vez de duplicá-las,
 * trocamos esses campos por um instante e restauramos em seguida.
 */
function comContextoDaFicha(f, fn) {
  const antes = { classeId: E.classeId, livroExtra: E.livroExtra, opcionais: E.opcionais, subclasseOutra: E.subclasseOutra };
  const c = classeDaFicha(f);
  if (c) E.classeId = c.id;
  E.subclasseOutra = f.criacao?.subclasseOutra || '';
  if (f.livroExtra) E.livroExtra = f.livroExtra;
  E.opcionais = arr(f.criacao?.opcionais);
  try { return fn(); } finally { E.classeId = antes.classeId; E.livroExtra = antes.livroExtra; E.opcionais = antes.opcionais; E.subclasseOutra = antes.subclasseOutra; }
}
// ===================== multiclasse =====================
// A ficha guarda a classe principal em criacao.classeId e as outras em f.multiclasses:
// [{ classeId, nome, nivel, subclasseId, subclasse }]. f.nivel é o nível do PERSONAGEM (soma de todas),
// usado no bônus de proficiência; o nível da classe principal é f.nivel menos as outras.
/** Pré-requisitos de multiclasse (Livro do Jogador). Cada grupo interno é "um destes"; todos os grupos valem.
 *  Bruxo pede Inteligência porque em Aedrim o Bruxo conjura com INT. */
const MULTI_REQ = { barbaro: [['for']], bardo: [['car']], bruxo: [['int']], clerigo: [['sab']], druida: [['sab']], feiticeiro: [['car']],
  guardiao: [['des'], ['sab']], guerreiro: [['for', 'des']], ladino: [['des']], mago: [['int']], monge: [['des'], ['sab']], paladino: [['for'], ['car']], artifice: [['int']] };
/** Proficiências que a classe dá quando entra por multiclasse (Livro do Jogador, tabela de multiclasse). */
const MULTI_PROF = { barbaro: 'Escudos, armas simples e armas marciais', bardo: 'Armaduras leves, uma perícia à escolha e um instrumento musical à escolha',
  bruxo: 'Armaduras leves e armas simples', clerigo: 'Armaduras leves, armaduras médias e escudos', druida: 'Armaduras leves, armaduras médias e escudos (druidas não usam metal)',
  feiticeiro: '', guardiao: 'Armaduras leves, armaduras médias, escudos, armas simples, armas marciais e uma perícia da lista da classe',
  guerreiro: 'Armaduras leves, armaduras médias, escudos, armas simples e armas marciais', ladino: 'Armaduras leves, uma perícia da lista da classe e ferramentas de ladrão',
  mago: '', monge: 'Armas simples e espadas curtas', paladino: 'Armaduras leves, armaduras médias, escudos, armas simples e armas marciais',
  artifice: 'Armaduras leves, armaduras médias, escudos, ferramentas de ladrão e ferramentas de funileiro' };
const mcs = f => arr(f.multiclasses);
/**
 * Campo "Classes" da ficha com multiclasse (Keura, 30/12: listar todas as classes do personagem, não só a principal).
 * A classe principal continua editável (nome e subclasse); as outras mostram nome, nível e subclasse, e mudam pelo LVL UP.
 */
/**
 * Transforma as classes lidas de um texto ("Clérigo 3 (Vida)") nas entradas de multiclasse da ficha.
 * antigas: as entradas que a ficha já tinha; a de mesma classe é mantida (guarda escolhas feitas no LVL UP).
 */
function multiDeOutras(outras, antigas = []) {
  const sem = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return outras.map(o => {
    const c = classePorNome(o.classe), alvo = sem(o.subclasse);
    // "Vida" acha "Domínio da Vida"; "Domínio da Vida" acha ele mesmo (sem ligar para acentos)
    const sc = c && alvo ? c.subclasses.find(x => sem(x.nome) === alvo) || c.subclasses.find(x => sem(x.nome).includes(alvo)) : null;
    const velha = antigas.find(m => c && m.classeId === c.id) || {};
    return Object.assign({}, velha, { classeId: c?.id || '', nome: c?.nome || o.classe, nivel: o.nivel, subclasseId: sc?.id || (alvo ? '' : velha.subclasseId || ''), subclasse: sc?.nome || o.subclasse || (alvo ? '' : velha.subclasse || '') });
  });
}
// ===================== conferência da ficha importada e correção pelo assistente =====================
// Pedido de Keura (30/12): se a classe foi reconhecida mas algo não bate (subclasse, antecedente, raça, idiomas,
// dados de vida, bônus de proficiência), a ficha mostra um aviso e deixa corrigir pelo assistente, mantendo
// PV, anotações, inventário, magias e o resto do que o jogador já tem.
const semAcento = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** Raça e sub-raça pelo nome escrito ("Elfo das Profundezas" pode ser o nome da sub-raça). */
function racaPorNome(t) {
  const n = semAcento(t); if (!n) return {};
  for (const r of window.RACAS) {
    const s = (r.subracas || []).find(x => semAcento(x.nome) === n); if (s) return { r, s };
    if (semAcento(r.nome) === n) return { r };
  }
  return {};
}
const antecedentePorNome = t => window.ANTECEDENTES.find(a => semAcento(a.nome) === semAcento(t));
/** Subclasse pelo nome escrito ("Vida" acha "Domínio da Vida"). */
const subPorNome = (c, t) => { const n = semAcento(t); if (!c || !n) return null;
  const l = subsParaEscolha(c); return l.find(x => semAcento(x.nome) === n) || l.find(x => semAcento(x.nome).includes(n)) || null; };
/**
 * Lista do que não bate na ficha, um objeto por problema: { id, texto, tipo, ... }. O id identifica o problema
 * para "Ignorar" (f.avisosIgnorados). Só para fichas que não nasceram no assistente (sem f.criacao.classeId).
 */
function problemasFicha(f) {
  if (!f || f.criacao?.classeId) return [];
  const p = [], ign = arr(f.avisosIgnorados), nivel = Number(f.nivel) || 1, add = o => { if (!ign.includes(o.id)) p.push(o); };
  const c = classeDaFicha(f);
  if (!c) add({ id: 'classe', tipo: 'classe', texto: f.classe ? `A classe "${f.classe}" não foi reconhecida.` : 'Falta a classe.' });
  if (c && nivelPrincipal(f) >= c.nivelSub && !(f.criacao?.subclasseId || subPorNome(c, f.subclasse)))
    add({ id: 'sub', tipo: 'sub', alvo: -1, texto: f.subclasse ? `A subclasse "${f.subclasse}" não foi reconhecida.` : `Falta a subclasse de ${c.nome} (vem no ${c.nivelSub}º nível).` });
  mcs(f).forEach((m, i) => { const x = window.CLASSES.find(k => k.id === m.classeId);
    if (!x) add({ id: 'mclasse:' + i, tipo: 'classe', alvo: i, texto: `A classe "${m.nome}" da multiclasse não foi reconhecida.` });
    else if (m.nivel >= x.nivelSub && !m.subclasseId) add({ id: 'sub:' + i, tipo: 'sub', alvo: i, texto: m.subclasse ? `A subclasse "${m.subclasse}" de ${x.nome} não foi reconhecida.` : `Falta a subclasse de ${x.nome} (vem no ${x.nivelSub}º nível).` }); });
  const { r, s } = racaPorNome(f.raca);
  if (!r) add({ id: 'raca', tipo: 'raca', texto: f.raca ? `A raça "${f.raca}" não foi reconhecida.` : 'Falta a raça.' });
  const a = antecedentePorNome(f.antecedente);
  if (!a) add({ id: 'antecedente', tipo: 'antecedente', texto: f.antecedente ? `O antecedente "${f.antecedente}" não foi reconhecido.` : 'Falta o antecedente.' });
  if (r && a) {
    const esperado = (r.idiomasFixos || []).length + (r.idiomas || 0) + (s?.idiomasExtra || 0) + (a.idiomas || 0), tem = idiomasNaFicha(f).length;
    if (esperado && tem < esperado) add({ id: 'idiomas', tipo: 'idiomas', falta: esperado - tem, texto: `A ficha tem ${tem} idioma(s) de Aedrim reconhecido(s); pela raça e pelo antecedente seriam ${esperado}.` });
  }
  const U = window.FichaFirecast.util, tem = U.lerDados(f.dadosVida || ''), deve = U.lerDados(textoDadosVida(f));
  const txt = o => Object.keys(o).sort((x, y) => y - x).map(d => `${o[d]}d${d}`).join(' + ') || '—';
  if (f.dadosVida && txt(tem) !== txt(deve)) add({ id: 'dv', tipo: 'dv', valor: txt(deve), texto: `Dados de vida: a ficha tem ${txt(tem)}; pelas classes e níveis seriam ${txt(deve)}.` });
  const pa = parseInt(String(f.profArquivo || '').replace('+', ''), 10);
  if (!isNaN(pa) && Number(f.nivelArquivo) === nivel && pa !== prof(nivel)) add({ id: 'prof', tipo: 'prof', texto: `Bônus de proficiência: a ficha tinha +${pa}; no nível ${nivel} é +${prof(nivel)}.` });
  return p;
}
/** Idiomas de Aedrim que aparecem no texto da ficha ("Élfico (Arhönimön)" acha "Élfico"; o XML pode juntar as linhas). */
const idiomasNaFicha = f => { const t = semAcento(f.idiomas);
  return window.IDIOMAS.filter(x => { const n = semAcento(x).replace(/\s*\(.*\)\s*/, ''), alt = (semAcento(x).match(/\(([^)]*)\)/) || [])[1]; return (n && t.includes(n)) || (alt && t.includes(alt)); }); };
/**
 * Card de avisos, preso no canto inferior direito (Keura, 30/12): cada problema tem "Corrigir", que abre só a
 * correção daquela parte, e "Ignorar", que esconde o aviso nesta ficha.
 */
function avisoProblemasHTML(f) {
  const p = problemasFicha(f); if (!p.length) return '';
  return `<aside class="avisos-ficha" role="alert" aria-label="Avisos da ficha"><b>⚠ Dados que não batem</b>
    ${p.map(x => `<div class="aviso-item"><p>${esc(x.texto)}</p><div><button type="button" class="btn mini pri" data-corrigir="${esc(x.id)}">Corrigir</button>
      <button type="button" class="btn mini" data-ignorar="${esc(x.id)}">Ignorar</button></div></div>`).join('')}</aside>`;
}
/**
 * Subclasses para a correção (Keura, 30/12: com as do livro extra). Usa o livro extra da FICHA (subsLivro lê o do
 * assistente). Sem livro extra na ficha, mostra as de todos os livros extras, com o nome do livro; escolher uma
 * delas grava o livro na ficha.
 */
function subsParaEscolha(c, f = E.ficha) {
  const antes = E.livroExtra, livro = f?.livroExtra && f.livroExtra !== 'Nenhum' ? f.livroExtra : '';
  try {
    if (livro) { E.livroExtra = livro; return c.subclasses.concat(subsLivro(c)).filter(x => x.id !== 'outra'); }
    E.livroExtra = '';
    const base = c.subclasses.concat(subsLivro(c)).filter(x => x.id !== 'outra'), ids = new Set(base.map(x => x.id));
    const dosLivros = window.LIVROS_EXTRAS.flatMap(l => { E.livroExtra = l; return subsLivro(c).filter(x => x.livro === l && !ids.has(x.id)).map(x => (ids.add(x.id), Object.assign({}, x, { rotulo: `${x.nome} (${l})` }))); });
    return base.concat(dosLivros);
  } finally { E.livroExtra = antes; }
}
/** Abre a correção de um problema: uma janela pequena só com o que falta. */
function abrirCorrigir(id) {
  const f = E.ficha, x = problemasFicha(f).find(y => y.id === id); if (!x) return;
  const sel = (opcs, rot) => `<label for="corr-sel">${esc(rot)}</label><select id="corr-sel"><option value="">Escolha…</option>${opcs.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select>`;
  let html = `<p>${esc(x.texto)}</p>`;
  if (x.tipo === 'sub') { const c = x.alvo < 0 ? classeDaFicha(f) : window.CLASSES.find(k => k.id === mcs(f)[x.alvo].classeId);
    html += sel(subsParaEscolha(c).map(s => [s.id, s.rotulo || s.nome]), c.rotuloSub || 'Subclasse') + '<p class="nota">As características da subclasse até o nível dela entram em Características de classe.</p>'; }
  else if (x.tipo === 'classe') html += sel(window.CLASSES.filter(k => !k.livro || k.livro === f.livroExtra).map(k => [k.id, k.nome]), 'Classe');
  else if (x.tipo === 'raca') { html += sel(window.RACAS.flatMap(r => (r.subracas || []).length ? r.subracas.map(s => [r.id + '|' + s.id, `${r.nome} — ${s.nome}`]) : [[r.id, r.nome]]), 'Raça') + '<p class="nota">Os traços da raça entram em Características de raça.</p>'; }
  else if (x.tipo === 'antecedente') html += sel(window.ANTECEDENTES.map(a => [a.id, a.nome]), 'Antecedente') + '<p class="nota">A característica do antecedente entra em Características e traços.</p>';
  else if (x.tipo === 'idiomas') { const tem = idiomasNaFicha(f);
    html += Array.from({ length: x.falta }, (_, j) => `<label>Idioma ${j + 1}</label><select data-corr-idioma><option value="">Escolha…</option>${window.IDIOMAS.filter(i => !tem.includes(i)).map(i => `<option>${esc(i)}</option>`).join('')}</select>`).join(''); }
  else if (x.tipo === 'dv') html += `<p>A ficha passa a ter <b>${esc(x.valor)}</b>.</p>`;
  else if (x.tipo === 'prof') html += '<p>O site já usa o bônus certo do nível. Confirmar só tira este aviso.</p>';
  modal('Corrigir', html + `<p style="margin-top:12px"><button type="button" class="btn pri" id="corr-ok" data-prob="${esc(id)}">Aplicar</button></p>`);
}
/** Aplica a correção escolhida na janela. */
function aplicarCorrigir(id) {
  const f = E.ficha, x = problemasFicha(f).find(y => y.id === id); if (!x) return;
  const v = $('#corr-sel')?.value || '';
  const linhas = (fonte, l) => l.map(t => `${t.nome} (${fonte}): ${t.texto}`).join('\n\n');
  const junta = (campo, txt) => { if (txt) f[campo] = (String(f[campo] || '').replace(/\s+$/, '') + (f[campo] ? '\n\n' : '') + txt); };
  if (['sub', 'classe', 'raca', 'antecedente'].includes(x.tipo) && !v) return aviso('Falta escolher', '<p>Escolha uma opção.</p>');
  if (x.tipo === 'sub') {
    const m = x.alvo < 0 ? null : mcs(f)[x.alvo], c = m ? window.CLASSES.find(k => k.id === m.classeId) : classeDaFicha(f), sc = subsParaEscolha(c).find(s => s.id === v), nv = m ? m.nivel : nivelPrincipal(f);
    if (sc.livro && sc.livro !== LIVRO_PADRAO && (!f.livroExtra || f.livroExtra === 'Nenhum')) f.livroExtra = sc.livro; // subclasse de outro livro: ele vira o livro extra da ficha
    if (m) { m.subclasseId = sc.id; m.subclasse = sc.nome; } else { f.subclasse = sc.nome; f.criacao = Object.assign({}, f.criacao, { subclasseId: sc.id }); }
    const feats = comContextoDaFicha(f, () => { E.classeId = c.id; return featuresSub(sc, nv); });
    junta('caracClasse', linhas(sc.nome, feats.map(t => ({ nome: t.nome + ' [nível ' + t.nivel + ']', texto: t.texto }))));
  } else if (x.tipo === 'classe') { const c = window.CLASSES.find(k => k.id === v);
    if (x.alvo >= 0) Object.assign(mcs(f)[x.alvo], { classeId: c.id, nome: c.nome }); else f.classe = c.nome;
  } else if (x.tipo === 'raca') { const [ri, si] = v.split('|'), r = window.RACAS.find(k => k.id === ri), s = r.subracas?.find(k => k.id === si);
    f.raca = s ? s.nome : r.nome; junta('caracRaca', [linhas(r.nome, r.tracos || []), s ? linhas(s.nome, s.tracos || []) : ''].filter(Boolean).join('\n\n'));
  } else if (x.tipo === 'antecedente') { const a = window.ANTECEDENTES.find(k => k.id === v);
    f.antecedente = a.nome; if (a.recurso) junta('caracteristicas', linhas('Antecedente', [a.recurso]));
  } else if (x.tipo === 'idiomas') { const novos = [...document.querySelectorAll('#modal [data-corr-idioma]')].map(s => s.value).filter(Boolean);
    if (!novos.length) return aviso('Falta escolher', '<p>Escolha pelo menos um idioma.</p>');
    f.idiomas = [String(f.idiomas || '').trim(), ...novos].filter(Boolean).join('\n');
  } else if (x.tipo === 'dv') f.dadosVida = x.valor;
  else if (x.tipo === 'prof') { delete f.profArquivo; delete f.nivelArquivo; }
  $('#modal').hidden = true; salvar(); render(); status('Ficha corrigida.');
}

/**
 * Campo de texto com seta que abre a lista (Keura, 30/12): Divindade e Livro extra usam as mesmas listas do
 * assistente, mas o campo continua aceitando qualquer texto. A lista é própria (não datalist), porque o datalist
 * do navegador só mostrava as opções parecidas com o que já estava escrito.
 */
let comboAberto = '';
const opcoesDeuses = () => [{ v: '', t: 'Não segue nenhum deus' },
  ...window.DEUSES.maiores.map(d => ({ v: d.nome, t: `${d.nome} — ${d.dominios} (${d.tendencia})`, grupo: 'Deuses Maiores' })),
  ...window.DEUSES.menores.map(d => ({ v: d.nome, t: `${d.nome} — ${d.resumo.replace(/\.$/, '')}`, grupo: 'Deuses Menores' }))];
function comboHTML(f, campo, rot, opcoes) {
  let grupo = '';
  const lista = comboAberto === campo ? `<div class="combo-lista" role="listbox">${opcoes.map(o => {
    const cab = o.grupo && o.grupo !== grupo ? `<div class="combo-grupo">${esc(grupo = o.grupo)}</div>` : '';
    return cab + `<button type="button" role="option" data-combo-op="${esc(campo)}" data-valor="${esc(o.v)}" ${o.v === f[campo] ? 'aria-selected="true"' : ''}>${esc(o.t)}</button>`; }).join('')}</div>` : '';
  return `<div class="combo"><label for="f-${campo}">${rot}</label><div class="combo-campo"><input id="f-${campo}" data-f="${campo}" value="${esc(f[campo])}">
    <button type="button" class="combo-seta" data-combo="${esc(campo)}" aria-label="Abrir lista de ${esc(rot)}" aria-expanded="${comboAberto === campo}">▾</button></div>${lista}</div>`;
}
function classesHTML(f) {
  // Keura (30/12): um campo só, com o nível de cada classe na frente do nome ("Bruxo 1 / Clérigo 3 (Domínio da Vida)").
  // Ao editar, o texto é lido do mesmo jeito que na importação (lerClasse) e refaz classe principal e multiclasse.
  return `<div class="classes-ficha"><label for="f-classes">Classes</label><input id="f-classes" data-classes value="${esc(window.textoClasses(f))}"></div>`;
}
const nivelPrincipal = f => Math.max(1, (Number(f.nivel) || 1) - mcs(f).reduce((t, m) => t + (Number(m.nivel) || 0), 0));
/** Texto do que falta para a classe cid (vazio = atende). */
function faltaRequisito(f, cid) {
  return (MULTI_REQ[cid] || []).filter(g => !g.some(a => (Number(f.atributos[a]) || 10) >= 13))
    .map(g => g.map(a => ATR_NOME[a]).join(' ou ') + ' 13').join(' e ');
}
/** "Guerreiro 3 / Mago 2" (ou só o nome da classe principal, sem multiclasse). Usado na ficha, PDF e Firecast. */
window.pvMaximo = pvMaximo; // usado no PDF
window.textoClasses = f => mcs(f).length ? [`${f.classe} ${nivelPrincipal(f)}${f.subclasse ? ' (' + f.subclasse + ')' : ''}`, ...mcs(f).map(m => `${m.nome} ${m.nivel}${m.subclasse ? ' (' + m.subclasse + ')' : ''}`)].join(' / ') : '';
/** Dados de vida somados por tipo: "5d10 + 2d6". */
function textoDadosVida(f) {
  const c = classeDaFicha(f), t = {};
  t[dadoVidaFicha(f)] = nivelPrincipal(f);
  mcs(f).forEach(m => { const x = window.CLASSES.find(k => k.id === m.classeId); if (x) t[x.dv] = (t[x.dv] || 0) + m.nivel; });
  return Object.entries(t).sort((a, b) => b[0] - a[0]).map(([d, q]) => `${q}d${d}`).join(' + ');
}
/** Tipo de conjurador para somar espaços de multiclasse: 1 = completo, 1/2, 1/3 (subclasse), 'pacto' (Bruxo). */
function conjuradorTipo(c, sc) {
  if (c.id === 'bruxo') return 'pacto';
  if (['bardo', 'clerigo', 'druida', 'feiticeiro', 'mago'].includes(c.id)) return 1;
  if (['paladino', 'guardiao'].includes(c.id)) return 0.5;
  if (c.id === 'artifice') return 'art';
  if (sc?.conjuracao) return 1 / 3;
  return 0;
}
/** Todas as classes da ficha com nível e subclasse: [{ c, sc, nivel, nome }]. */
function classesDaFicha(f) {
  const c = classeDaFicha(f); if (!c) return [];
  const l = [{ c, sc: subDaFicha(f, c), nivel: nivelPrincipal(f), principal: true }];
  mcs(f).forEach(m => { const x = window.CLASSES.find(k => k.id === m.classeId); if (x) l.push({ c: x, sc: m.subclasseId ? subDaFicha({ criacao: { subclasseId: m.subclasseId }, livroExtra: f.livroExtra }, x) : null, nivel: m.nivel, m }); });
  return l;
}
/**
 * Espaços de magia da ficha. Uma classe conjuradora: a tabela dela. Duas ou mais (sem contar o Bruxo):
 * regra de multiclasse, soma do nível de conjurador (completo + metade + terço) na tabela do conjurador completo.
 * A Magia de Pacto do Bruxo fica à parte e vira uma linha no campo de magias.
 */
// Antes esta função tinha o mesmo nome de espacosDaFicha (a que lê os espaços guardados na ficha) e a
// substituía: o total editado à mão era ignorado e voltava sempre ao valor da tabela da classe.
function espacosCalculados(f) {
  const l = classesDaFicha(f).map(x => ({ ...x, tipo: conjuradorTipo(x.c, x.sc) })).filter(x => x.tipo && x.tipo !== 'pacto' && (x.tipo !== 1 / 3 || x.nivel >= 3));
  if (l.length === 1) return infoNivel(l[0].c, l[0].sc, l[0].nivel).espacos;
  if (!l.length) return pactoSoBruxo(f) ? (b => infoNivel(b.c, b.sc, b.nivel).espacos)(classesDaFicha(f).find(x => x.c.id === 'bruxo')) : Array(9).fill(0);
  const nc = l.reduce((t, x) => t + (x.tipo === 'art' ? Math.ceil(x.nivel / 2) : Math.floor(x.nivel * x.tipo)), 0);
  const mago = window.CLASSES.find(k => k.id === 'mago');
  return nc ? infoNivel(mago, null, Math.min(20, nc)).espacos : Array(9).fill(0);
}
/** Linhas geradas para o campo de magias: resumo de cada classe (as de multiclasse com o nome na frente). */
function linhasMagiasGeradas(f) {
  return classesDaFicha(f).flatMap(x => resumoSemEspacos(x.c, x.sc, x.nivel).map(l => x.principal ? l : `${x.c.nome}: ${l}`)
    .concat(x.c.id === 'bruxo' && classesDaFicha(f).length > 1 ? [`${x.c.nome} (Magia de Pacto) — ${textoEspacos(infoNivel(x.c, x.sc, x.nivel).espacos)}`] : []));
}
/** O que o personagem ganha ao chegar no nível k da classe c (características da classe e da subclasse). */
function ganhosClasse(f, c, k, sc, novaSub) {
  if (!c) return [];
  return comContextoDaFicha(f, () => {
    E.classeId = c.id;
    const l = featuresClasse(c, k).filter(x => x.nivel === k).map(x => ({ ...x, fonte: c.nome }));
    if (sc && k >= c.nivelSub) featuresSub(sc, k).filter(x => novaSub ? x.nivel <= k : x.nivel === k).forEach(x => l.push({ ...x, fonte: sc.nome }));
    return l;
  });
}
/** Compatibilidade: ganhos do nível da classe principal. */
const ganhosDoNivel = (f, n, sc) => ganhosClasse(f, classeDaFicha(f), n - mcs(f).reduce((t, m) => t + m.nivel, 0), sc, !f.criacao?.subclasseId);

/** Estado da janela LVL UP (entre re-desenhos): classe que sobe, dado rolado, escolhas de aumento/talento. */
let LVL = {};
const novoLvl = () => ({ alvo: 'principal', nova: '', asiTipo: 'atr', modo: '2', a: '', b: '', tal: '', sub: '', prof: [], ex: [], esc: {}, escTxt: {} });
/** Onde a ficha guarda as escolhas de características da classe que sobe (classe principal ou entrada de multiclasse). */
const lojaEscolhas = (f, m, principal) => principal ? (f.criacao?.escolhasNivel || {}) : (m?.escolhasNivel || {});
/**
 * Escolhas de características que o LVL UP pede: as que a classe (ou a subclasse) passa a conhecer neste nível.
 * Fichas antigas, feitas antes das escolhas existirem, recebem aqui também as que faltavam.
 */
function escolhasLvl(f, c, k, sc, m, principal) {
  const loja = lojaEscolhas(f, m, principal);
  const estilo = (principal ? f.criacao?.classeEscolhas?.estilo : '') || (String(f.caracClasse || '').match(/Estilo de Luta: ([^\n(]+?)\s*(?:\n|$)/) || [])[1] || '';
  return escolhasDe(c, k >= c.nivelSub ? sc : null).map(e => {
    const fixos = arr(loja[e.id]).filter(Boolean), n = qtdEscolha(e, k) - fixos.length;
    return { e, n, fixos, ctx: { nivel: k, estilo, vals: Object.assign({}, loja, ...Object.entries(LVL.esc || {}).map(([id, v]) => ({ [id]: arr(loja[id]).concat(v) }))) } };
  }).filter(x => x.n > 0);
}
/** Classes cuja multiclasse dá uma perícia à escolha (Livro do Jogador). */
const MULTI_PERICIA = { bardo: 1, ladino: 1, guardiao: 1 };
/** A ficha já tem Especialização nas ferramentas de ladrão? (fica anotada nas proficiências) */
const temEspecFerr = (f, ferr) => String(f.proficiencias || '').includes('Especialização (bônus de proficiência dobrado): ' + ferr);
/**
 * Perícias a escolher na subida de nível: as novas proficiências (multiclasse, subclasse) e quantas
 * Especializações a classe ganha neste nível. novaSub = a subclasse está sendo escolhida agora.
 */
function periciasDoLvl(f, c, k, sc, nova, novaSub) {
  const slots = [];
  if (nova && MULTI_PERICIA[c.id]) slots.push({ rotulo: 'Multiclasse em ' + c.nome, de: Array.isArray(c.pericias.de) ? c.pericias.de : null });
  const ps = sc && PROF_SUB[c.id + ':' + sc.id];
  if (ps && (k === ps.nivel || (novaSub && k >= ps.nivel))) for (let i = 0; i < ps.qtd; i++) slots.push({ rotulo: ps.nome, de: ps.de, dobro: ps.dobro });
  return { slots, qEx: (ESPECIALIZACAO[c.id] || {})[k] || 0 };
}
/**
 * Disciplinas elementares no LVL UP (Monge dos Quatro Elementos): o que muda ao chegar no nível k.
 * Devolve null se nada muda. LVL.disc/LVL.telem começam com o que a ficha já tem; o jogador marca as
 * novas e pode trocar UMA disciplina conhecida (regra da tradição). Truques não são trocados.
 */
function discDoLvl(f, c, k, sc, novaSub) {
  if (!c || !sc || !ehMongeElem(c.id, sc.id) || k < 3) return null;
  const qd = porNivel(ME.qtd, k), qt = porNivel(ME.truques.qtd, k);
  const mudaD = novaSub || qd !== porNivel(ME.qtd, k - 1), mudaT = novaSub || qt !== porNivel(ME.truques.qtd, k - 1);
  if (!mudaD && !mudaT) return null;
  const conhecidas = arr(f.criacao?.disciplinas), truques = arr(f.criacao?.truquesElem);
  if (!Array.isArray(LVL.disc)) LVL.disc = conhecidas.slice();
  if (!Array.isArray(LVL.telem)) LVL.telem = truques.slice();
  return { qd, qt, mudaD, mudaT, conhecidas, truques, removidas: conhecidas.filter(n => !LVL.disc.includes(n)) };
}
function discLvlHTML(dl, k) {
  if (!dl) return '';
  let h = `<fieldset class="lvl-asi"><legend>Disciplinas elementares (Monge ${k})</legend>`;
  if (dl.mudaT) h += `<h4>Truques do Iniciado no Caminho (${LVL.telem.length} de ${dl.qt})</h4>${caixasDisciplinas(ME.truques.opcoes.map(n => ({ nome: n, truque: true })), LVL.telem, dl.qt, 'data-lvl-telem')}`;
  if (dl.mudaD) h += `<h4>Disciplinas (${LVL.disc.length} de ${dl.qd})</h4>
    <p class="nota">As que você já conhece vêm marcadas. Você pode desmarcar uma delas para trocar por outra.${porNivel(ME.kiMax, k) ? ' Máximo de ki por magia elemental: ' + porNivel(ME.kiMax, k) + '.' : ''}</p>
    ${caixasDisciplinas(ME.disciplinas.filter(d => d.nivel <= k), LVL.disc, dl.qd, 'data-lvl-disc')}`;
  return h + '</fieldset>';
}
/** O que falta escolher nas disciplinas da janela LVL UP. */
const faltaDiscLvl = dl => !dl ? [] : [
  dl.mudaT && (LVL.telem.length < dl.qt || dl.truques.some(n => !LVL.telem.includes(n))) && 'escolha os truques do Iniciado no Caminho',
  dl.mudaD && LVL.disc.length < dl.qd && 'escolha as disciplinas elementares',
  dl.mudaD && dl.removidas.length > 1 && 'troque no máximo uma disciplina conhecida'].filter(Boolean);
/** HTML das escolhas de perícia/Especialização da janela LVL UP (a Especialização só abre após as perícias). */
function periciasLvlHTML(f, c, k, pl) {
  if (!pl.slots.length && !pl.qEx) return '';
  const prof = p => Number(f.pericias?.[p]) >= 1;
  const novas = LVL.prof.slice(0, pl.slots.length);
  let h = '';
  if (pl.slots.length) h += `<fieldset class="lvl-asi"><legend>Novas perícias</legend><div class="linha">${pl.slots.map((sl, j) => {
    const ops = (sl.de || TODAS_PERICIAS).filter(p => sl.dobro ? Number(f.pericias?.[p]) < 2 : !prof(p));
    return `<div><label>${esc(sl.rotulo)}${sl.dobro ? ' (dobro)' : ''}</label>${selectHTML(`data-lp="${j}"`, ops, novas[j], 'Escolha…', novas.filter((_, x) => x !== j))}</div>`; }).join('')}</div></fieldset>`;
  if (pl.qEx) {
    const pronto = novas.filter(Boolean).length >= pl.slots.length;
    const dobradas = pl.slots.map((sl, j) => sl.dobro && novas[j]).filter(Boolean);
    const ops = TODAS_PERICIAS.filter(p => (prof(p) && Number(f.pericias[p]) < 2) || (novas.includes(p) && !dobradas.includes(p)))
      .concat(FERR_ESPEC[c.id] && !temEspecFerr(f, FERR_ESPEC[c.id]) ? [FERR_ESPEC[c.id]] : []);
    const ex = LVL.ex.slice(0, pl.qEx);
    h += `<fieldset class="lvl-asi"><legend>Especialização (${esc(c.nome)} ${k}): escolha ${pl.qEx}</legend>
      <p class="nota">${pronto ? 'O bônus de proficiência é dobrado nas proficiências escolhidas.' : 'Escolha primeiro as novas perícias acima.'}</p>
      <div class="linha">${Array.from({ length: pl.qEx }, (_, j) => `<div><label>Especialização ${j + 1}</label>${selectHTML(`data-lx="${j}" ${pronto ? '' : 'disabled'}`, ops, ex[j], 'Escolha…', ex.filter((_, x) => x !== j))}</div>`).join('')}</div></fieldset>`;
  }
  return h;
}
/**
 * Dados de vida já rolados para o próximo nível, por classe. Ficam guardados no estado (E.lvlRolagens,
 * presos ao nível que vai ser alcançado) para que fechar a janela ou trocar de classe e voltar não permita
 * rolar de novo.
 */
function rolagensLvl() {
  const n = (Number(E.ficha?.nivel) || 1) + 1;
  if (!E.lvlRolagens || E.lvlRolagens.nivel !== n || E.lvlRolagens.ficha !== E.ficha?.nome) E.lvlRolagens = { nivel: n, ficha: E.ficha?.nome, mapa: {} };
  return E.lvlRolagens.mapa;
}
const chaveLvl = () => LVL.alvo === 'nova' ? 'nova:' + LVL.nova : LVL.alvo;
const rolLvl = () => rolagensLvl()[chaveLvl()];
/** Lê da janela os campos que não guardam estado sozinhos (para re-desenhar sem perder a escolha). */
function lerLvl() {
  ['sub', 'a', 'b'].forEach(k => { const el = $('#lvl-' + k) || $('#asi-' + k); if (el) LVL[k] = el.value; });
  const sub = $('#lvl-sub'); if (sub) LVL.sub = sub.value;
}
const abrirLvl = () => { const n = (Number(E.ficha.nivel) || 1) + 1; modal('Subir para o nível ' + n, levelUpHTML(E.ficha)); };
/** Classe que sobe nesta janela, o nível novo dela e a entrada de multiclasse (se houver). */
function alvoLvl(f) {
  if (LVL.alvo === 'principal') { const c = classeDaFicha(f); return { c, k: nivelPrincipal(f) + 1, principal: true }; }
  if (LVL.alvo === 'nova') { const c = window.CLASSES.find(x => x.id === LVL.nova); return { c, k: 1, nova: true }; }
  const m = mcs(f).find(x => x.classeId === LVL.alvo); const c = m && window.CLASSES.find(x => x.id === m.classeId);
  return { c, k: (m?.nivel || 0) + 1, m };
}
/** Opções de atributo para o aumento: desabilita o que passaria de 20. */
function optAtr(f, sel, inc) {
  return '<option value="">Escolha…</option>' + ATR.map(a => { const v = Number(f.atributos[a.id]) || 10, bloq = v + inc > 20;
    return `<option value="${a.id}" ${a.id === sel ? 'selected' : ''} ${bloq ? 'disabled' : ''}>${a.nome} (${v}${bloq ? ', máximo 20' : ''})</option>`; }).join('');
}
/**
 * HTML da janela "Subir de nível": qual classe sobe (a principal, uma multiclasse ou uma nova), PV pelo
 * dado rolado (Aedrim não usa média), subclasse no nível dela, aumento de atributo OU talento nos níveis de
 * ASI da classe que sobe, características opcionais e as novidades do nível.
 */
function levelUpHTML(f) {
  const n = (Number(f.nivel) || 1) + 1, cp = classeDaFicha(f);
  const { c, k, m, nova, principal } = alvoLvl(f);
  // 1. qual classe sobe
  const usadas = new Set([cp?.id, ...mcs(f).map(x => x.classeId)]);
  const faltaAtual = classesDaFicha(f).map(x => faltaRequisito(f, x.c.id) && `${x.c.nome} (classe atual) precisa de ${faltaRequisito(f, x.c.id)}`).filter(Boolean);
  const disponiveis = window.CLASSES.filter(x => !usadas.has(x.id) && (!x.livro || x.livro === f.livroExtra || x.livro === E.livroExtra));
  let html = `<div class="linha"><div><label for="lvl-classe">Classe que sobe de nível</label><select id="lvl-classe">
      <option value="principal" ${LVL.alvo === 'principal' ? 'selected' : ''}>${esc(cp?.nome || f.classe)} (${nivelPrincipal(f)} → ${nivelPrincipal(f) + 1})</option>
      ${mcs(f).map(x => `<option value="${x.classeId}" ${LVL.alvo === x.classeId ? 'selected' : ''}>${esc(x.nome)} (${x.nivel} → ${x.nivel + 1})</option>`).join('')}
      <option value="nova" ${LVL.alvo === 'nova' ? 'selected' : ''}>Nova classe (multiclasse)…</option></select></div>
</div>
    ${nova ? `<label>Nova classe</label><div class="cartoes mini-cartoes">${disponiveis.map(x => {
      // Bloqueada: contorno vermelho; o clique abre um aviso com o motivo em vez de escolher.
      const motivo = [faltaRequisito(f, x.id) && `${x.nome} precisa de ${faltaRequisito(f, x.id)}`, ...faltaAtual].filter(Boolean);
      return `<button type="button" class="cartao${motivo.length ? ' bloqueada' : ''}" data-nova="${x.id}" ${motivo.length ? `data-motivo="${esc(motivo.join('|'))}"` : ''} aria-pressed="${x.id === LVL.nova}"><b>${esc(x.nome)}</b><small>d${x.dv}${motivo.length ? ' · bloqueada' : ''}</small></button>`; }).join('')}</div>` : ''}`;
  if (nova) html += `<p class="nota">Multiclasse (Livro do Jogador): é preciso ter 13 no atributo principal da classe nova e das classes atuais. As classes bloqueadas aparecem com contorno vermelho; clique nelas para ver o motivo.</p>`;
  if (!c) return html + `<button type="button" class="btn pri" id="lvl-ok" disabled>Subir para o nível ${n}</button>`;
  // 2. pontos de vida: só rolando
  html += `<div class="painel-dados"><b>Pontos de vida:</b> 1d${c.dv} + Constituição (regra de Aedrim: sempre rolado, sem média).
    ${rolLvl() ? dadosHTML(c.dv, [rolLvl()]) : `<div><button type="button" class="btn pri" id="lvl-rolar">Rolar 1d${c.dv}</button></div>`}</div>`;
  if (nova && MULTI_PROF[c.id]) html += `<p><b>Proficiências da multiclasse:</b> ${esc(MULTI_PROF[c.id])}.</p>`;
  // 3. subclasse, se a classe que sobe chega ao nível dela agora
  const temSub = principal ? f.criacao?.subclasseId : m?.subclasseId;
  const precisaSub = k >= c.nivelSub && !temSub;
  const subs = comContextoDaFicha(f, () => c.subclasses.concat(subsLivro(c)));
  if (precisaSub) html += `<div><label for="lvl-sub">${esc(c.rotuloSub)}</label><select id="lvl-sub">${subs.map(x => `<option value="${esc(x.id)}" ${x.id === LVL.sub ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>
      <p class="nota">As características da subclasse escolhida entram na ficha.</p></div>`;
  const sc = precisaSub ? subs.find(x => x.id === (LVL.sub || subs[0]?.id)) : principal ? subDaFicha(f, c) : m?.subclasseId ? subs.find(x => x.id === m.subclasseId) : null;
  // 3b. novas perícias e Especialização deste nível
  const pl = periciasDoLvl(f, c, k, sc, nova, precisaSub);
  html += periciasLvlHTML(f, c, k, pl);
  const dl = discDoLvl(f, c, k, sc, precisaSub);
  html += discLvlHTML(dl, k);
  // 4. aumento de atributo OU talento
  const asi = (NIVEIS_ASI[c.id] || NIVEIS_ASI.padrao).includes(k), tal = talentosPermitidos();
  if (asi) {
    const inc = LVL.modo === '2' ? 2 : 1;
    html += `<fieldset class="lvl-asi"><legend>Aumento no Valor de Habilidade (${esc(c.nome)} ${k})</legend>
      <div class="linha" role="radiogroup">
        <label><input type="radio" name="asi-tipo" value="atr" ${LVL.asiTipo === 'atr' ? 'checked' : ''}> Aumentar atributos</label>
        ${tal.length ? `<label><input type="radio" name="asi-tipo" value="tal" ${LVL.asiTipo === 'tal' ? 'checked' : ''}> Escolher um talento</label>` : ''}</div>
      ${LVL.asiTipo === 'atr' ? `<select id="asi-modo" aria-label="Tipo de aumento"><option value="2" ${LVL.modo === '2' ? 'selected' : ''}>+2 em um atributo</option><option value="11" ${LVL.modo === '11' ? 'selected' : ''}>+1 em dois atributos</option></select>
        <div class="linha"><select id="asi-a" aria-label="Primeiro atributo">${optAtr(f, LVL.a, inc)}</select>${LVL.modo === '11' ? `<select id="asi-b" aria-label="Segundo atributo">${optAtr(f, LVL.b, 1)}</select>` : ''}</div>
        <p class="nota">Nenhum atributo passa de 20: as opções que passariam ficam bloqueadas.</p>`
      : talentosHTML(LVL.tal, 'lvl', LVL.talAtr, Object.fromEntries(ATR.map(a => [a.id, Number(f.atributos[a.id]) || 10])))}</fieldset>`;
  }
  // 4b. escolhas de características deste nível (Estilo de Luta Adicional, Invocações, Metamagia...)
  const escL = escolhasLvl(f, c, k, sc, m, principal);
  if (escL.length) html += `<fieldset class="lvl-asi"><legend>Escolhas de características</legend>${escL.map(({ e, n, fixos, ctx }) =>
    `<p style="margin:6px 0 2px"><b>${esc(e.label)}</b>${n > 1 ? ` <span class="nota">(${n} novas)</span>` : ''}${fixos.length ? ` <span class="nota">· já conhece: ${esc(fixos.join(', '))}</span>` : ''}</p>${e.nota ? `<p class="nota">${esc(e.nota)}</p>` : ''}
    ${escolhaSelectsHTML(e, opcoesValidas(e, ctx), arr(LVL.esc?.[e.id]), arr(LVL.escTxt?.[e.id]), n, 'data-lesc', fixos)}`).join('')}</fieldset>`;
  const faltaEsc = escL.some(({ e, n, fixos, ctx }) => { const v = arr(LVL.esc?.[e.id]).slice(0, n), ok = opcoesValidas(e, ctx).map(o => o.nome);
    return v.filter(x => x && ok.includes(x) && !fixos.includes(x)).length < n || v.some((x, j) => opcoesEscolha(e).find(o => o.nome === x)?.livre && !String(arr(LVL.escTxt?.[e.id])[j] || '').trim()); });
  // 5. características opcionais do livro que já podem ser adotadas na classe que sobe
  const opcLvl = comContextoDaFicha(f, () => opcionaisClasse(c).filter(o => o.nivel <= k && !arr(E.opcionais).includes(o.nome)));
  if (opcLvl.length) html += `<fieldset class="lvl-asi"><legend>Características opcionais (${esc(opcLvl[0].origem)})</legend>
      ${opcLvl.map(o => `<label><input type="checkbox" class="lvl-opc" value="${esc(o.nome)}"> ${esc(o.nome)} <span class="nota">(nível ${o.nivel})</span></label>`).join('<br>')}</fieldset>`;
  // 6. novidades
  const ganhos = ganhosClasse(f, c, k, sc, precisaSub);
  html += `<h4>Novidades de ${esc(c.nome)} ${k}</h4>
    ${ganhos.length ? `<ul class="tracos">${ganhos.map(g => `<li><b>${esc(g.nome)}</b> (${esc(g.fonte)})</li>`).join('')}</ul>` : '<p class="nota">Nenhuma característica nova listada para este nível.</p>'}`;
  const falta = [!rolLvl() && 'role o dado de vida', faltaEsc && 'faça as escolhas de características', asi && LVL.asiTipo === 'tal' && !LVL.tal && 'escolha o talento', asi && LVL.asiTipo === 'tal' && LVL.tal && atrDoTalento(LVL.tal).length > 1 && !atrEscolhido(LVL.tal, LVL.talAtr) && 'escolha o atributo do talento', asi && LVL.asiTipo === 'atr' && (!LVL.a || (LVL.modo === '11' && (!LVL.b || LVL.b === LVL.a))) && 'escolha os atributos',
    LVL.prof.slice(0, pl.slots.length).filter(Boolean).length < pl.slots.length && 'escolha as novas perícias',
    LVL.ex.slice(0, pl.qEx).filter(Boolean).length < pl.qEx && 'escolha a Especialização', ...faltaDiscLvl(dl)].filter(Boolean);
  return html + `${falta.length ? `<p class="nota">Falta: ${falta.join(', ')}.</p>` : ''}<button type="button" class="btn pri" id="lvl-ok" ${falta.length ? 'disabled' : ''}>Subir para o nível ${n}</button>`;
}
/**
 * Aplica a subida de nível na ficha. A ordem importa: primeiro o aumento de atributo (se a Constituição
 * mudar de modificador, os PV de todos os níveis mudam), depois PV, características e magias.
 * @returns {string} mensagem para a barra de status
 */
function aplicarLevelUp(f) {
  const n = (Number(f.nivel) || 1) + 1; if (n > 20) return 'O nível máximo é 20.';
  const { c, k, m, nova, principal } = alvoLvl(f); if (!c || !rolLvl()) return 'Nada mudou.';
  const conAntes = mod(Number(f.atributos.con) || 10), magiasAntes = new Set(linhasMagiasGeradas(f));
  const extras = [], talentosLvl = []; // talentosLvl: talento ou aumento de atributo, vão para o campo Talentos
  // 1. classe nova / subclasse
  let entrada = m;
  if (nova) { entrada = { classeId: c.id, nome: c.nome, nivel: 0, subclasseId: '', subclasse: '' }; f.multiclasses = mcs(f).concat([entrada]);
    if (MULTI_PROF[c.id]) { f.proficiencias = (f.proficiencias || '').replace(/\s+$/, '') + `\nMulticlasse (${c.nome}): ${MULTI_PROF[c.id]}`; extras.push(`Multiclasse em ${c.nome}: proficiências — ${MULTI_PROF[c.id]}`); } }
  const selSub = $('#lvl-sub');
  const subs = comContextoDaFicha(f, () => c.subclasses.concat(subsLivro(c)));
  const novaSub = !!selSub;
  if (selSub) {
    const sc = subs.find(x => x.id === selSub.value);
    if (principal) { f.criacao = Object.assign({}, f.criacao, { subclasseId: selSub.value, classeId: c.id }); if (sc) f.subclasse = sc.nome.replace(' (Aedrim)', ''); }
    else { entrada.subclasseId = selSub.value; entrada.subclasse = sc ? sc.nome.replace(' (Aedrim)', '') : ''; }
  }
  const sc = principal ? subDaFicha(f, c) : entrada.subclasseId ? subs.find(x => x.id === entrada.subclasseId) : null;
  // 2. aumento de atributo ou talento (limite 20)
  if ((NIVEIS_ASI[c.id] || NIVEIS_ASI.padrao).includes(k)) {
    if (LVL.asiTipo === 'tal') {
      const t = talentosPermitidos().find(x => x.nome === LVL.tal);
      const at1 = t ? atrEscolhido(t, LVL.talAtr) : ''; if (at1) f.atributos[at1] = Math.min(20, (Number(f.atributos[at1]) || 10) + 1);
      if (t) talentosLvl.push(`Talento: ${t.nome}${txtTalAtr(t, LVL.talAtr)}${t.prereq ? ' (pré-requisito: ' + t.prereq + ')' : ''}: ${t.texto}`);
    } else if (LVL.a) {
      const soma = (a, v) => { f.atributos[a] = Math.min(20, (Number(f.atributos[a]) || 10) + v); };
      if (LVL.modo === '2') soma(LVL.a, 2); else { soma(LVL.a, 1); soma(LVL.b, 1); }
      talentosLvl.push(`Aumento no Valor de Habilidade (${c.nome} ${k}): ${LVL.modo === '2' ? '+2 ' + ATR_NOME[LVL.a] : '+1 ' + ATR_NOME[LVL.a] + ', +1 ' + ATR_NOME[LVL.b]}`);
    }
  }
  // 2a. escolhas de características deste nível: ficam guardadas na ficha e entram em Características de classe
  const escL = escolhasLvl(f, c, k, sc, entrada === m ? m : entrada, principal);
  if (escL.length) {
    const dono = principal ? (f.criacao = Object.assign({}, f.criacao)) : entrada;
    const loja = dono.escolhasNivel = Object.assign({}, dono.escolhasNivel), lojaTxt = dono.escolhasNivelTxt = Object.assign({}, dono.escolhasNivelTxt);
    escL.forEach(({ e, n }) => arr(LVL.esc?.[e.id]).slice(0, n).forEach((v, j) => { if (!v) return; const tx = arr(LVL.escTxt?.[e.id])[j] || '';
      loja[e.id] = arr(loja[e.id]).concat([v]); lojaTxt[e.id] = arr(lojaTxt[e.id]).concat([tx]);
      extras.push(linhaEscolha(e, v, tx, e.sub ? (sc?.nome || c.nome) : c.nome));
      if (e.magia) { const g = grim(f), nm = magiaDaEscolha(e, v); g.extras = arr(g.extras); if (!g.extras.some(y => y.nome === nm)) g.extras.push({ nome: nm, fonte: e.label }); } }));
  }
  // 2b. características opcionais marcadas
  const opcNovas = [...document.querySelectorAll('.lvl-opc:checked')].map(x => x.value);
  if (opcNovas.length) {
    f.criacao = Object.assign({}, f.criacao, { opcionais: arr(f.criacao?.opcionais).concat(opcNovas) });
    comContextoDaFicha(f, () => opcionaisClasse(c).filter(o => opcNovas.includes(o.nome) && o.nivel < k))
      .forEach(o => extras.push(`${o.nome} [nível ${o.nivel}] (opcional, ${o.origem}): ${o.texto}`));
  }
  // 2c. novas perícias (multiclasse/subclasse) e Especialização
  const pl = periciasDoLvl(f, c, k, sc, nova, novaSub);
  f.pericias = f.pericias || {};
  const novas = LVL.prof.slice(0, pl.slots.length);
  novas.forEach((p, j) => { if (p) f.pericias[p] = pl.slots[j].dobro ? 2 : Math.max(1, Number(f.pericias[p]) || 0); });
  if (novas.length) extras.push(`Novas perícias (${[...new Set(pl.slots.map(x => x.rotulo))].join(', ')}): ${novas.join(', ')}`);
  const ex = LVL.ex.slice(0, pl.qEx).filter(Boolean);
  ex.forEach(p => { if (p in f.pericias || TODAS_PERICIAS.includes(p)) f.pericias[p] = 2;
    else f.proficiencias = (f.proficiencias || '').replace(/\s+$/, '') + '\nEspecialização (bônus de proficiência dobrado): ' + p; });
  if (ex.length) extras.push(`Especialização (${c.nome} ${k}): ${ex.join(', ')}`);
  // 2d. disciplinas elementares (Monge dos Quatro Elementos): novas, trocada e magias que entram na ficha
  const dl = discDoLvl(f, c, k, sc, novaSub);
  if (dl) {
    const novasD = LVL.disc.filter(n => !dl.conhecidas.includes(n)), novosT = LVL.telem.filter(n => !dl.truques.includes(n));
    f.criacao = Object.assign({}, f.criacao, { disciplinas: LVL.disc.slice(), truquesElem: LVL.telem.slice() });
    if (novosT.length) extras.push('Truques do Iniciado no Caminho: ' + novosT.join(', '));
    dl.removidas.forEach(n => extras.push(`Disciplina elemental trocada: ${n} saiu.`));
    novasD.map(discPorNome).filter(Boolean).forEach(d => extras.push(linhaDisciplina(d)));
    const g = grim(f), fora = new Set(dl.removidas.map(n => `Disciplina: ${n} (${discPorNome(n)?.ki} ki)`));
    g.extras = arr(g.extras).filter(x => !fora.has(x.fonte));
    extrasDisciplinas(novasD, novosT).forEach(x => { if (!g.extras.some(y => y.nome === x.nome) && !g.conhecidas.includes(x.nome)) g.extras.push(x); });
    if (!f.habConjuracao) f.habConjuracao = 'sab';
  }
  // 3. pontos de vida: dado rolado + Con, mínimo 1; se o modificador de Con subiu, ajusta os níveis anteriores
  const conDepois = mod(Number(f.atributos.con) || 10);
  let ganho = Math.max(1, rolLvl() + conDepois) + (conDepois - conAntes) * (n - 1);
  const s = window.RACAS.find(r => r.id === f.criacao?.racaId)?.subracas?.find(x => x.id === f.criacao?.subracaId);
  if (s?.pvPorNivel) ganho += s.pvPorNivel;
  if (s?.pvMetadeNivel) ganho += Math.ceil(n / 2) - Math.ceil((n - 1) / 2);
  f.pvMax = (Number(f.pvMax) || 0) + ganho; f.pvAtual = (Number(f.pvAtual) || 0) + ganho;
  f.nivel = n; if (entrada) entrada.nivel = k;
  f.xp = Math.max(window.FichaFirecast.util.xpNum(f.xp), xpDoNivel(n)); // pedido de Keura: sobe com o XP mínimo do nível; o que já passa dele fica
  f.dadosVida = textoDadosVida(f);
  // 4. características novas
  const ganhos = ganhosClasse(f, c, k, sc, novaSub);
  const linhas = ganhos.map(g => `${g.nome} [${c.nome} ${g.nivel}] (${g.fonte}): ${g.texto}`).concat(extras);
  const junta = (campo, l) => { if (l.length) f[campo] = ((f[campo] || '').replace(/\s+$/, '') + `\n\n— Nível ${n} (${c.nome} ${k}) —\n` + l.join('\n\n')).replace(/^\s+/, ''); };
  junta('caracClasse', linhas); junta('caracTalentos', talentosLvl);
  // 4b. deslocamento: soma só a diferença do bônus de classe/talento, para não desfazer o que o jogador editou à mão
  const bd = bonusDeslocamento(classesDaFicha(f), [f.caracClasse, f.caracTalentos].join('\n')).total, dd = bd - (Number(f.deslocamentoBonus) || 0);
  if (dd) { const atual = parseFloat(String(f.deslocamento || '9').replace(',', '.')) || 9; f.deslocamento = String(atual + dd).replace('.', ',') + ' m'; extras.push(`Deslocamento: ${dd > 0 ? '+' : ''}${String(dd).replace('.', ',')} m (agora ${f.deslocamento}).`); }
  f.deslocamentoBonus = bd;
  // 5. Bardo no 2º nível: Versatilidade = meia proficiência nas perícias sem proficiência
  if (c.id === 'bardo' && k === 2) Object.keys(f.pericias).forEach(p => { if (!Number(f.pericias[p])) f.pericias[p] = 0.5; });
  // 6. magias: troca as linhas geradas e mantém as anotações do jogador; espaços pela regra de multiclasse
  const notas = String(f.magias || '').split('\n').filter(l => l.trim() && !magiasAntes.has(l) && !l.startsWith('Espaços de magia'));
  f.magias = linhasMagiasGeradas(f).concat(notas).join('\n');
  if (classesDaFicha(f).some(x => x.c.id === 'bruxo')) delete f.pacto; // o pacto da multiclasse volta à tabela; sem Bruxo, o pacto da ficha fica
  f.espacos = espacosCalculados(f); // subir de nível volta à tabela da classe (multiclasse incluída)
  const cp = classeDaFicha(f); f.maxCirculo = cp ? infoNivel(cp, subDaFicha(f, cp), nivelPrincipal(f)).maxCirculo : f.maxCirculo;
  const hab = c.conjuracao || (sc?.conjuracao && k >= c.nivelSub ? sc.conjuracao : '');
  if (hab && !f.habConjuracao) { f.habConjuracao = hab; f.listaMagias = listaPrincipal(regrasMagia(c, sc, k)) || c.srd || ''; }
  return `Subiu para o nível ${n} (${c.nome} ${k}): +${ganho} PV${linhas.length ? ', ' + linhas.length + ' novidade(s) em Características' : ''}.`;
}

/** Ficha vazia com todos os campos: base para a importação. */
function construirVazia() {
  const pericias = {}; TODAS_PERICIAS.forEach(p => pericias[p] = 0);
  return { nome: '', jogador: '', classe: '', subclasse: '', nivel: 1, raca: '', antecedente: '', alinhamento: '', xp: 0,
    atributos: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, salvaguardas: Object.fromEntries(ATR.map(a => [a.id, false])), pericias,
    ca: 10, deslocamento: '9 m', pvMax: 0, pvAtual: 0, pvTemp: 0, dadosVida: '', inspiracao: false, habConjuracao: '', ataques: '', magias: '',
    grimorio: { conhecidas: [], preparadas: [] }, equipamento: '', moedas: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 }, proficiencias: '', idiomas: '', caracRaca: '', caracClasse: '', caracTalentos: '', caracteristicas: '',
    livroExtra: '', tracosPersonalidade: '', ideais: '', vinculos: '', defeitos: '', idade: '', altura: '', peso: '', aparencia: '', historia: '', notas: '' };
}

// ===================== render e eventos =====================
/** Barra de passos no topo: marca o atual, os concluídos e desativa os ainda bloqueados. */
function renderPassos() {
  $('#passos').innerHTML = PASSOS.map(p => {
    const ok = p.id !== 'inicio' && p.id !== 'ficha' && !pendencias(p.id).length && PASSOS.findIndex(x => x.id === p.id) < PASSOS.findIndex(x => x.id === E.passo);
    return `<button type="button" data-ir="${p.id}" ${p.id === E.passo ? 'aria-current="step"' : ''} class="${ok ? 'feito' : ''}" ${passoLiberado(p.id) ? '' : 'disabled'}>${p.nome}</button>`;
  }).join('');
}
/** Qual função desenha cada passo. */
const TELAS = { inicio: telaInicio, raca: telaRaca, classe: telaClasse, atributos: telaAtributos, antecedente: telaAntecedente, pericias: telaPericias, riqueza: telaRiqueza, detalhes: telaDetalhes, ficha: telaFicha };
/**
 * Redesenha a tela atual a partir do estado. manterFoco devolve o foco ao elemento que o tinha
 * (pelo id), para que trocar um select não faça o teclado "pular" para o topo.
 */
let passoAnterior = null;
function render(manterFoco) {
  const foco = manterFoco && document.activeElement && document.activeElement.id;
  app.innerHTML = TELAS[E.passo]();
  // Animação só quando a etapa muda (ou ao abrir o site): a tela entra deslizando e a página rola até ela.
  // Re-desenhos da mesma etapa (a cada escolha) não animam, para não "piscar".
  if (passoAnterior !== E.passo) {
    const novo = app.firstElementChild; if (novo) novo.classList.add('entrar');
    if (passoAnterior !== null) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    passoAnterior = E.passo;
  }
  // Ficha travada: desativa todos os campos, menos os marcados com data-livre (caixinhas de espaços
  // de magia gastos), que são usadas durante o jogo mesmo com a ficha travada.
  if (E.passo === 'ficha' && E.travada !== false)
    app.querySelectorAll('#ficha input, #ficha select, #ficha textarea, #ficha button').forEach(el => { if (!el.closest('[data-livre]')) el.disabled = true; });
  renderPassos();
  if (foco) { const el = document.getElementById(foco); if (el) el.focus(); }
}
/** Vai para um passo. Ao entrar na ficha vindo de Detalhes, a ficha é (re)construída a partir das escolhas. */
function ir(p) {
  if (!passoLiberado(p) && p !== 'inicio') return;
  if (p === 'ficha' && E.passo === 'detalhes') { E.ficha = construirFicha(); E.travada = true; }
  if (p === 'ficha' && !E.ficha) E.ficha = construirFicha();
  E.passo = p; salvar(); render();
}

/**
 * Listener ÚNICO de cliques (delegação de eventos). Identifica o botão pelo id ou pelos atributos data-*
 * e altera o estado. No fim, salva e redesenha. Funciona mesmo com o HTML recriado a cada render.
 */
document.addEventListener('click', ev => {
  const t = ev.target.closest('button,[data-ir]'); if (!t) return;
  // Escolher uma opção do menu Exportar fecha o menu.
  if (t.closest('.menu-itens') && $('#menu-exp')) $('#menu-exp').open = false;
  if (t.dataset.ir) return ir(t.dataset.ir);
  if (t.id === 'inicio-ficha-fc' || t.closest('#inicio-ficha-fc')) return abrirDownloadFicha(); // pedido de Keura: o download também na página inicial
  if (t.id === 'novo') { E = novoEstado(); E.passo = 'raca'; salvar(); return render(); }
  if (t.id === 'continuar') return ir(E.ficha ? 'ficha' : (PASSOS.slice(1, 8).find(p => pendencias(p.id).length)?.id || 'detalhes'));
  if (t.id === 'colar') {
    modal('Colar XML da ficha', '<textarea id="xml-colado" style="min-height:240px" aria-label="XML da ficha"></textarea><button type="button" class="btn pri" id="importar-colado" style="margin-top:8px">Importar</button>');
    return;
  }
  if (t.id === 'importar-colado') { const v = $('#xml-colado').value; $('#modal').hidden = true; return importarTexto(v); }
  const g = t.dataset.grupo;
  if (g === 'raca') { if (E.racaId !== t.dataset.id) { E.racaId = t.dataset.id; E.subracaId = null; E.asiOpcao = 0; E.asiEscolhas = {}; E.racaEscolhas = {}; E.idiomas = []; E.periciasLivres = []; } }
  else if (g === 'dragaoTipo') { if (E.racaEscolhas.dragaoTipo !== t.dataset.id) { E.racaEscolhas.dragaoTipo = t.dataset.id; E.racaEscolhas.ancestral = []; } }
  else if (g === 'dragao') E.racaEscolhas.ancestral = [t.dataset.id];
  else if (g === 'subraca') { E.subracaId = t.dataset.id; Object.keys(E.asiEscolhas).filter(k => k.startsWith('s')).forEach(k => delete E.asiEscolhas[k]); }
  else if (g === 'asi') { E.asiOpcao = Number(t.dataset.id); E.asiEscolhas = {}; }
  else if (g === 'classe') { if (E.classeId !== t.dataset.id) { E.classeId = t.dataset.id; E.pvRolagens = []; E.asiCriacao = []; E.escolhasNivel = {}; E.escolhasNivelTxt = {}; E.subclasseId = null; E.compSub = ''; E.opcionais = []; E.classeEscolhas = {}; E.periciasClasse = []; E.periciasSub = []; E.especializacao = []; E.magiasEscolha = {}; E.riqueza = { modo: 'rolar', rolagem: null }; } }
  else if (t.dataset.tal !== undefined) {
    // Re-renderiza (as pendências mudam), mas devolve a rolagem da lista para onde estava.
    const topo = t.closest('.tal-lista')?.scrollTop || 0;
    if (t.dataset.talAlvo === 'lvl') { if (LVL.tal !== t.dataset.tal) LVL.talAtr = ''; LVL.tal = t.dataset.tal; abrirLvl(); }
    else if (t.dataset.talAlvo.startsWith('asi')) { const q = asiCriacao(Number(t.dataset.talAlvo.slice(3))); if (q.tal !== t.dataset.tal) q.talAtr = ''; q.tal = t.dataset.tal; salvar(); render(); }
    else { if (valoresEscolha('talento')[0] !== t.dataset.tal) E.talentoRacaAtr = ''; E.racaEscolhas.talento = [t.dataset.tal]; salvar(); render(); }
    const l = t.dataset.talAlvo === 'lvl' ? $('#modal .tal-lista') : app.querySelector(`[data-tal-alvo="${t.dataset.talAlvo}"]`)?.closest('.tal-lista'); if (l) l.scrollTop = topo;
    return;
  }
  else if (g === 'subclasse') {
    if (t.closest('.cartoes.bloq')) return; // abaixo do nível da subclasse: só consulta
    E.subclasseId = E.subclasseId === t.dataset.id ? null : t.dataset.id;
    E.periciasSub = []; E.especializacao = [];
    // Magias da classe já marcadas que não estão mais na lista (ex.: as de Clérigo ao trocar a Alma Divina por outra).
    { const lc = limitesMagiaClasse(), ms = E.magiasEscolha || {};
      if (lc) { const ok = new Set(magiasDasRegras(lc.regras, 9).map(x => x.nome)), okLivre = new Set(magiasDasRegras(lc.regras, 9, 0, true).map(x => x.nome));
        if (ms.classe) { ms.classe.truques = arr(ms.classe.truques).filter(n => ok.has(n)); ms.classe.magias = arr(ms.classe.magias).filter(n => ok.has(n)); }
        if (ms['classe-livre']) ms['classe-livre'].magias = arr(ms['classe-livre'].magias).filter(n => okLivre.has(n));
        if (ms['classe-segredos']) ms['classe-segredos'].magias = arr(ms['classe-segredos'].magias).slice(0, lc.segredos + lc.segredosFora); } }
    // "Outra" foge das subclasses listadas: avisa que precisa do aval do mestre.
    if (E.subclasseId === 'outra') { salvar(); render(); return modal('Confirme com seu mestre', `<p>Você escolheu uma subclasse que não está na lista do site. Confirme com seu mestre antes de usá-la.</p><p>Escreva o nome da subclasse e registre as características na ficha a partir do livro.</p><button type="button" class="btn pri" id="modal-ok">Entendi</button>`); }
  }
  else if (g === 'antecedente') {
    if (E.antecedenteId !== t.dataset.id) { E.antecedenteId = t.dataset.id; E.antecedenteEscolhas = []; E.periciasLivres = []; E.idiomas = []; }
    // "Outro" foge da lista: avisa que precisa do aval do mestre (igual à subclasse "Outra").
    if (E.antecedenteId === 'outro') { salvar(); render(); return modal('Confirme com seu mestre', `<p>Você escolheu um antecedente que não está na lista do site. Confirme com seu mestre antes de usá-lo.</p><p>Preencha o nome, o recurso, as perícias, os idiomas ou ferramentas e o equipamento.</p><button type="button" class="btn pri" id="modal-ok">Entendi</button>`); }
  }
  else if (g === 'riq') { E.riqueza.modo = t.dataset.id; if (t.dataset.id === 'rolar' && !E.riqueza.rolagem) rolar(); }
  else if (t.id === 'rolar') { if (!E.riqueza.rolagem) rolar(); }
  else if (t.id === 'pv-rolar') { const c = classe(); E.pvRolagens = arr(E.pvRolagens).slice(0, E.nivel - 1); while (E.pvRolagens.length < E.nivel - 1) E.pvRolagens.push(rolarDado(c.dv)); }
  else if (t.id === 'comp-aviso') {
    modal('Atenção: conteúdo fora das regras', `<p>Pelas regras de Aedrim, só valem o Livro do Jogador, o material de Aedrim e um livro extra oficial. Conteúdo de outros livros, de cenário ou de Unearthed Arcana só pode ser usado com a aprovação do mestre.</p>
      <p>O texto dos arquivos aparece como estiver neles (sem tradução).</p><button type="button" class="btn pri" id="comp-confirma">O mestre aprovou, escolher arquivo</button>`);
    return;
  }
  else if (t.id === 'modal-ok') { $('#modal').hidden = true; return; }
  else if (t.id === 'comp-confirma') { $('#modal').hidden = true; $('#comp-arq')?.click(); return; }
  else if (t.id === 'comp-limpar') { COMP = compBase(); E.compMsg = ''; try { localStorage.removeItem(CHAVE_COMP); } catch (e) { /* ignora */ } }
  else if (t.dataset.remover !== undefined) { E.compras.splice(Number(t.dataset.remover), 1); E.lojaMsg = ''; }
  else if (t.id === 'tal-add') {
    const x = talentosPermitidos().find(y => y.nome === $('#tal-sel').value); if (!x) return;
    E.ficha.caracTalentos = ((E.ficha.caracTalentos || '').replace(/\s+$/, '') + `\n\nTalento: ${x.nome}${x.prereq ? ' (pré-requisito: ' + x.prereq + ')' : ''}: ${x.texto}`).replace(/^\s+/, '');
    salvar(); render(true); return;
  }
  else if (t.id === 'mag-busca') { abrirBuscaMagias(); return; }
  else if (t.id === 'abrir-loja') { abrirLojaFicha(); return; }
  else if (t.id === 'mag-add' || t.id === 'mag-ver' || t.dataset.magVer !== undefined) {
    const nome = t.dataset.magVer !== undefined ? t.dataset.magVer : $('#mag-sel').value;
    const x = listaMagias().find(y => y.nome === nome); if (!x) return;
    if (t.id !== 'mag-add') { modal(x.nome, `<p class="nota">${x.nivel ? x.nivel + 'º círculo' : 'Truque'} · ${esc(x.escola)}${x.ritual ? ' (ritual)' : ''}${x.tempo ? ' · ' + esc(x.tempo) + ' · ' + esc(x.alcance) + ' · ' + esc(x.comp) + ' · ' + esc(x.dur) : ''}${x.origem ? ' · ' + esc(x.origem) : ''}</p><p style="white-space:pre-line">${esc(window.FichaFirecast.util.semLinhaDados(x.texto))}</p>`); return; }
    const g = grim(E.ficha); if (!g.conhecidas.includes(x.nome)) g.conhecidas.push(x.nome);
    salvar(); render(true); return;
  }
  else if (t.dataset.magRem !== undefined) {
    const g = grim(E.ficha), n = t.dataset.magRem;
    g.conhecidas = g.conhecidas.filter(y => y !== n); g.preparadas = g.preparadas.filter(y => y !== n); g.extras = arr(g.extras).filter(y => y.nome !== n);
    salvar(); render(true); return;
  }
  else if (t.dataset.pt) {
    const a = t.dataset.pt, d = Number(t.dataset.d), v = E.pontos[a] + d;
    if (v >= 8 && v <= 15) { E.pontos[a] = v; if (pontosGastos() > 27) E.pontos[a] -= d; }
  }
  else if (t.id === 'pt-reset') ATR.forEach(a => E.pontos[a.id] = 8);
  else if (t.id === 'pt-padrao') { const c = classe(); const ordem = ordemSugerida(c); [15, 14, 13, 12, 10, 8].forEach((v, i) => E.pontos[ordem[i]] = v); }
  else if (t.id === 'exp-xml') return baixar(nomeArquivo('xml'), xmlFirecast(E.ficha), 'application/xml');
  else if (t.id === 'exp-aedrim') return baixar(nomeArquivo('xml'), xmlFirecast(E.ficha, window.FichaAedrim), 'application/xml');
  else if (t.id === 'ver-xml') {
    const x = xmlFirecast(E.ficha, window.FichaAedrim);
    modal('Copiar para o Firecast', `<p class="nota">Copie este texto e, na aba Exportar/Importar da ficha do Firecast, clique em "Colar do site".</p><textarea id="xml-saida" style="min-height:260px" readonly>${esc(x)}</textarea><button type="button" class="btn pri" id="copiar" style="margin-top:8px">Copiar</button> <span class="nota" id="copiado"></span>`);
    return;
  }
  else if (t.id === 'copiar') {
    const ta = $('#xml-saida'); ta.select();
    (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => { $('#copiado').textContent = 'Copiado.'; }).catch(() => { $('#copiado').textContent = 'Selecionado: use Ctrl+C.'; });
    return;
  }
  else if (t.id === 'exp-pdf') {
    status('Gerando PDF…');
    window.FichaPDF.gerar(E.ficha, calcFicha(E.ficha)).then(buf => baixar(nomeArquivo('pdf'), new Uint8Array(buf), 'application/pdf')).catch(e => status(e.message));
    return;
  }
  else if (t.dataset.combo !== undefined) { comboAberto = comboAberto === t.dataset.combo ? '' : t.dataset.combo; return render(); }
  else if (t.dataset.comboOp !== undefined) { E.ficha[t.dataset.comboOp] = t.dataset.valor; comboAberto = ''; salvar(); return render(); }
  else if (t.dataset.corrigir !== undefined) return abrirCorrigir(t.dataset.corrigir);
  else if (t.id === 'corr-ok') return aplicarCorrigir(t.dataset.prob);
  else if (t.dataset.ignorar !== undefined) { E.ficha.avisosIgnorados = arr(E.ficha.avisosIgnorados).concat([t.dataset.ignorar]); salvar(); return render(); }
  else if (t.id === 'nova') { modal('Começar uma nova ficha?', '<p>A ficha atual fica guardada só se você exportá-la antes (XML ou PDF).</p><button type="button" class="btn pri" id="confirma-nova">Começar do zero</button>'); return; }
  else if (t.id === 'descanso' || t.id === 'descanso-curto') {
    const longo = t.id === 'descanso'; descansar(E.ficha, longo ? 'longo' : 'curto'); salvar(); render(true);
    status(longo ? 'Descanso longo: PV, espaços de magia, recursos e metade dos dados de vida recuperados.' : 'Descanso curto: recursos recuperados. Marque os dados de vida que gastou.'); return;
  }
  else if (t.dataset.recInfo !== undefined) { const q = recursosDaFicha(E.ficha).find(x => x.nome === t.dataset.recInfo); if (q) aviso(q.nome, `<p style="white-space:pre-line">${esc(q.texto)}</p>`); return; }
  else if (t.id === 'travar') { E.travada = E.travada === false; salvar(); return render(); }
  else if (t.id === 'lvlup') { LVL = novoLvl(); abrirLvl(); return; }
  else if (t.dataset.nova !== undefined) {
    if (t.dataset.motivo) return aviso('Multiclasse bloqueada', `<p>Pela regra de multiclasse do Livro do Jogador, o personagem precisa ter 13 no atributo principal da classe nova <b>e</b> no das classes que já tem.</p><ul>${t.dataset.motivo.split('|').map(m => `<li>${esc(m)}</li>`).join('')}</ul><p class="nota">Valores atuais: ${ATR.map(a => a.nome + ' ' + E.ficha.atributos[a.id]).join(' · ')}</p>`);
    lerLvl(); LVL.nova = t.dataset.nova; LVL.prof = []; LVL.ex = []; return abrirLvl();
  }
  else if (t.id === 'modal2-fechar') { $('#modal2').hidden = true; return; }
  else if (t.id === 'lvl-rolar') { const { c } = alvoLvl(E.ficha); lerLvl(); if (c && !rolLvl()) rolagensLvl()[chaveLvl()] = rolarDado(c.dv); salvar(); abrirLvl(); return; }
  else if (t.id === 'lvl-ok') { const msg = aplicarLevelUp(E.ficha); $('#modal').hidden = true; salvar(); render(); status(msg); return; }
  else if (t.id === 'confirma-nova') { $('#modal').hidden = true; E = novoEstado(); salvar(); return render(); }
  else return;
  salvar(); render(true);
});

/** Rola os d4 da riqueza inicial e guarda o resultado no estado (para não mudar a cada render). */
function rolar() {
  const c = classe(); const dados = Array.from({ length: c.riqueza.dados }, () => 1 + Math.floor(Math.random() * 4));
  E.riqueza.rolagem = { dados, total: dados.reduce((a, b) => a + b, 0) };
}
/** Ordem de prioridade de atributos por classe, usada pelo botão "Sugerir" da compra de pontos. */
function ordemSugerida(c) {
  const prim = { barbaro: 'for', bardo: 'car', bruxo: 'int', clerigo: 'sab', druida: 'sab', feiticeiro: 'car', guardiao: 'des', guerreiro: 'for', ladino: 'des', mago: 'int', monge: 'des', paladino: 'for' }[c?.id] || 'for';
  const seg = { barbaro: 'con', bardo: 'des', bruxo: 'con', clerigo: 'con', druida: 'con', feiticeiro: 'con', guardiao: 'sab', guerreiro: 'con', ladino: 'con', mago: 'con', monge: 'sab', paladino: 'car' }[c?.id] || 'con';
  return [prim, seg, ...['con', 'des', 'sab', 'int', 'car', 'for'].filter(x => x !== prim && x !== seg)];
}

/**
 * Listener único de "change" (selects, checkboxes, arquivos). Campos de texto são tratados no "input"
 * e ignorados aqui: se o change também redesenhasse a tela, o clique seguinte (ex.: em "Continuar") se perderia.
 */
// Ajuste do PV máximo: os PV que passam do novo máximo se perdem, como na ficha do Firecast (só ao sair do campo, não a cada tecla).
document.addEventListener('change', e => {
  if (e.target.id !== 'f-pvMaxAjuste' || !E.ficha) return;
  const max = pvMaximo(E.ficha), f = E.ficha;
  if (Number(f.pvMax) > 0 && Number(f.pvAtual) > max) { f.pvAtual = max; const c = document.getElementById('f-pvAtual'); if (c) c.value = max; salvar(); }
});
document.addEventListener('change', ev => {
  const t = ev.target, d = t.dataset;
  // Janela LVL UP: cada escolha re-desenha a janela (muda o dado, a subclasse, as opções de atributo...).
  // LVL UP: novas perícias (trocar uma limpa a Especialização, que depende delas) e Especialização.
  if (t.closest?.('#modal') && (d.lp !== undefined || d.lx !== undefined)) {
    lerLvl();
    if (d.lp !== undefined) { LVL.prof[Number(d.lp)] = t.value; LVL.ex = []; } else LVL.ex[Number(d.lx)] = t.value;
    return abrirLvl();
  }
  if (t.closest?.('#modal') && d.talAtr === 'lvl') { lerLvl(); LVL.talAtr = t.value; return abrirLvl(); }
  if (t.closest?.('#modal') && (d.lesc !== undefined || d.lescTxt !== undefined)) {
    lerLvl(); const chave = d.lesc !== undefined ? 'esc' : 'escTxt', id = d.lesc ?? d.lescTxt;
    LVL[chave] = LVL[chave] || {}; const v = arr(LVL[chave][id]).slice(); v[Number(d.j)] = t.value; LVL[chave][id] = v; return abrirLvl();
  }
  if (t.closest?.('#modal') && ['lvl-classe', 'lvl-nova', 'lvl-sub', 'asi-modo', 'asi-a', 'asi-b'].includes(t.id) || t.name === 'asi-tipo') {
    lerLvl();
    if (t.id === 'lvl-classe') { LVL.alvo = t.value; LVL.sub = ''; LVL.nova = ''; LVL.prof = []; LVL.ex = []; LVL.disc = null; LVL.telem = null; }
    else if (t.id === 'lvl-sub') { LVL.prof = []; LVL.ex = []; LVL.disc = null; LVL.telem = null; }
    else if (t.id === 'lvl-nova') LVL.nova = t.value;
    else if (t.id === 'asi-modo') { LVL.modo = t.value; LVL.a = ''; LVL.b = ''; }
    else if (t.name === 'asi-tipo') LVL.asiTipo = t.value;
    return abrirLvl();
  }
  if (t.id === 'sub-outra-arq') { E.subclasseOutra = t.value; salvar(); return render(); }
  if (t.id === 'arquivo' && t.files[0]) { t.files[0].text().then(importarTexto); t.value = ''; return; }
  if (t.id === 'comp-arq' && t.files.length) {
    const nomes = [...t.files].map(f => f.name);
    Promise.all([...t.files].map(f => f.text())).then(txts => {
      try { let c = COMP && COMP.classes ? COMP : null; txts.forEach((x, i) => { c = lerCompendio(x, c, nomes[i]); }); COMP = c; E.compMsg = '';
        try { localStorage.setItem(CHAVE_COMP, JSON.stringify(COMP)); } catch (e) { E.compMsg = 'Os arquivos são grandes demais para ficarem salvos: carregue de novo ao reabrir a página.'; }
      } catch (e) { E.compMsg = e.message; }
      salvar(); render();
    });
    t.value = ''; return;
  }
  if ((d.det !== undefined || d.re !== undefined) && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type !== 'checkbox'))) return; // já salvo no evento input; re-renderizar aqui engoliria o clique seguinte
  if (d.asi !== undefined) E.asiEscolhas[d.asi] = t.value;
  else if (d.escn !== undefined) { const m = E.escolhasNivel = E.escolhasNivel || {}; const v = arr(m[d.escn]).slice(); v[Number(d.j)] = t.value; m[d.escn] = v; }
  else if (d.escnTxt !== undefined) { const m = E.escolhasNivelTxt = E.escolhasNivelTxt || {}; const v = arr(m[d.escnTxt]).slice(); v[Number(d.j)] = t.value; m[d.escnTxt] = v; }
  else if (d.talAtr !== undefined && d.talAtr.startsWith('asi')) asiCriacao(Number(d.talAtr.slice(3))).talAtr = t.value;
  else if (d.talAtr === 'raca') E.talentoRacaAtr = t.value;
  else if (d.asicTipo !== undefined) asiCriacao(Number(d.asicTipo)).tipo = t.value;
  else if (d.asicModo !== undefined) Object.assign(asiCriacao(Number(d.asicModo)), { modo: t.value, a: '', b: '' });
  else if (d.asicA !== undefined) asiCriacao(Number(d.asicA)).a = t.value;
  else if (d.asicB !== undefined) asiCriacao(Number(d.asicB)).b = t.value;
  else if (d.re !== undefined) { if (d.re === 'talento') E.talentoRacaAtr = ''; const v = arr(E.racaEscolhas[d.re]).slice(); v[Number(d.j)] = t.value; E.racaEscolhas[d.re] = v; if (d.re === 'caracteristicas' || d.re === 'pericias' || d.re === 'pericia') E.periciasLivres = []; }
  else if (t.id === 'nivel') { E.nivel = Number(t.value); E.opcionais = opcionaisClasse(classe()).filter(o => o.nivel <= E.nivel && arr(E.opcionais).includes(o.nome)).map(o => o.nome); if (classe() && E.nivel < classe().nivelSub) { E.subclasseId = null; E.subclasseOutra = ''; } }
  else if (d.opc !== undefined) { const s = new Set(arr(E.opcionais)); if (t.checked) s.add(d.opc); else s.delete(d.opc); E.opcionais = [...s]; }
  else if (t.id === 'mag-sel' || t.id === 'tal-sel') return;
  else if (t.id === 'livro') { E.livroExtra = t.value; if (E.subclasseId && E.subclasseId !== 'outra' && !subclasse()) { E.subclasseId = null; E.subclasseOutra = ''; } }
  else if (d.ce !== undefined) E.classeEscolhas[d.ce] = t.value;
  else if (d.ao !== undefined) { if (t.tagName !== 'SELECT') return; E.antOutro = Object.assign({}, E.antOutro, { [d.ao]: t.value }); E.idiomas = []; }
  else if (d.ae !== undefined) { E.antecedenteEscolhas[Number(d.ae)] = t.value; E.periciasLivres = []; }
  else if (d.pc !== undefined) { E.periciasClasse = t.checked ? [...E.periciasClasse.filter(Boolean), d.pc] : E.periciasClasse.filter(p => p !== d.pc); E.especializacao = []; }
  else if (d.pl !== undefined) { E.periciasLivres[Number(d.pl)] = t.value; E.especializacao = []; }
  else if (d.ex !== undefined) E.especializacao[Number(d.ex)] = t.value;
  else if (d.magc !== undefined) { const e = escMag(d.magc), k = d.magt === 't' ? 'truques' : 'magias'; e[k] = t.checked ? [...new Set(e[k].concat(t.value))] : e[k].filter(n => n !== t.value);
    const lista = app.querySelector(`[data-magc="${CSS.escape(d.magc)}"][data-magt="${d.magt}"]`)?.closest('.mag-lista'), topo = lista?.scrollTop || 0;
    salvar(); render(); const nova = app.querySelector(`[data-magc="${CSS.escape(d.magc)}"][data-magt="${d.magt}"]`)?.closest('.mag-lista'); if (nova) nova.scrollTop = topo; return; }
  else if (d.magl !== undefined) { const e = escMag(d.magl); e.lista = t.value; e.truques = []; e.magias = []; }
  else if (d.ps !== undefined) { E.periciasSub = arr(E.periciasSub); E.periciasSub[Number(d.ps)] = t.value; E.especializacao = []; }
  else if (t.id === 'idioma-leitura') E.idiomaLeitura = t.value;
  else if (d.id !== undefined) E.idiomas[Number(d.id)] = t.value;
  else if (d.det !== undefined) { E.detalhes[d.det] = t.value; }
  else if (d.pacto !== undefined) {
    const { total, nivel } = pactoDaFicha(E.ficha);
    E.ficha.pacto = { total, nivel, gastos: app.querySelectorAll('[data-pacto]:checked').length };
  }
  else if (d.slot !== undefined) {
    // Caixinha de espaço gasto: guarda só a quantidade marcada no círculo (como o Firecast).
    const g = E.ficha.espacosGastos = E.ficha.espacosGastos || {};
    g[d.slot] = app.querySelectorAll(`[data-slot="${d.slot}"]:checked`).length;
    salvar(); return;
  }
  else if (d.dvg !== undefined || d.dvgn !== undefined || d.rec !== undefined || d.recn !== undefined) {
    // Bolinhas (ou o número, nos recursos grandes) de dados de vida e recursos: guarda quantos foram gastos.
    const dv = d.dvg ?? d.dvgn, chave = dv ?? d.rec ?? d.recn, campo = dv !== undefined ? 'dadosVidaGastos' : 'recursosGastos', bolinha = t.type === 'checkbox';
    const n = bolinha ? app.querySelectorAll(`[data-${d.dvg !== undefined ? 'dvg' : 'rec'}="${CSS.escape(chave)}"]:checked`).length : Math.max(0, Math.min(Number(t.max), Math.trunc(Number(t.value)) || 0));
    (E.ficha[campo] = E.ficha[campo] || {})[chave] = n;
    salvar(); return;
  }
  else if (d.esp !== undefined) { const e = espacosDaFicha(E.ficha); e[Number(d.esp) - 1] = Math.max(0, Math.min(9, Number(t.value) || 0)); E.ficha.espacos = e; }
  else if (d.magPrep !== undefined) { const g = grim(E.ficha); g.preparadas = t.checked ? [...new Set([...g.preparadas, d.magPrep])] : g.preparadas.filter(y => y !== d.magPrep); }
  else if (E.passo === 'ficha') { fichaInput(t); return; }
  else return;
  salvar(); render(true);
});
/** Listener de digitação: salva o texto sem redesenhar a tela (só atualiza a barra de passos e o botão Continuar). */
document.addEventListener('input', ev => {
  const t = ev.target, d = t.dataset;
  if (d.ao !== undefined && t.tagName !== 'SELECT') { E.antOutro = Object.assign({}, E.antOutro, { [d.ao]: t.value }); salvar(); renderPassos(); const b = app.querySelector('.navegar .pri'); if (b) b.disabled = !!pendencias(E.passo).length; return; }
  if (t.id === 'sub-outra') { E.subclasseOutra = t.value; salvar(); renderPassos(); const b = app.querySelector('.navegar .pri'); if (b) b.disabled = !!pendencias(E.passo).length; return; }
  if (d.re !== undefined && t.tagName === 'INPUT') { const v = arr(E.racaEscolhas[d.re]).slice(); v[Number(d.j)] = t.value; E.racaEscolhas[d.re] = v; salvar(); }
  else if (d.det !== undefined) { E.detalhes[d.det] = t.value; salvar(); }
  else if (E.passo === 'ficha') { if (t.dataset.classes === undefined) fichaInput(t); return; } // "Classes" só ao sair do campo (change)
  else return;
  renderPassos(); const b = app.querySelector('.navegar .pri'); if (b) { const p = pendencias(E.passo); b.disabled = !!p.length; const n = b.previousElementSibling; if (n) n.textContent = p[0] || ''; }
});
/** Grava em E.ficha o campo editado na ficha, conforme o atributo data-* do elemento, e atualiza os números. */
function fichaInput(t) {
  const d = t.dataset, f = E.ficha;
  if (d.classes !== undefined) { // campo "Classes" da ficha com multiclasse
    const L = window.FichaFirecast.util.lerClasse(t.value, '');
    f.classe = L.classe; f.subclasse = L.subclasse; f.nivel = L.nivel; f.multiclasses = multiDeOutras(arr(L.outrasClasses), mcs(f));
    salvar(); return render();
  }
  if (d.f) f[d.f] = (t.type === 'number') ? Number(t.value) : t.value;
  else if (d.fb) f[d.fb] = t.checked;
  else if (d.atr) f.atributos[d.atr] = Number(t.value);
  else if (d.salv) f.salvaguardas[d.salv] = t.checked;
  else if (d.salvb) (f.salvaguardasBonus = f.salvaguardasBonus || {})[d.salvb] = Math.trunc(Number(t.value)) || 0;
  else if (d.per) f.pericias[d.per] = Number(t.value);
  else if (d.perb) (f.periciasBonus = f.periciasBonus || {})[d.perb] = Math.trunc(Number(t.value)) || 0;
  else if (d.moeda) f.moedas[d.moeda] = Number(t.value);
  else return;
  salvar(); atualizarCalculos();
}

render();
}
