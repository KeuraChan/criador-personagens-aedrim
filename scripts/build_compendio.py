"""
build_compendio.py — Gera js/data/compendio.js (window.COMPENDIO_BASE) a partir dos XML do Fight Club 5.

Uso:  python3 -I scripts/build_compendio.py <pasta-com-os-xml> <pasta-do-site>

Por que um script e não o painel do site: os arquivos por livro (class-cleric-xge.xml, spells-tce.xml...)
trazem o livro no nome do arquivo, e aqui dá para filtrar as regras de Aedrim de uma vez só:
  - Entra: Livro do Jogador (phb) e os livros extras oficiais que não são de cenário e têm material de
    personagem: Guia do Mestre (dmg), Xanathar (xge), Tasha (tce), Mordenkainen (mtf).
  - Fica de fora: Unearthed Arcana (-ua-), livros de cenário (scag, ggr, egw, erlw, mot...), bestiários e itens.

Estrutura gerada (a mesma que o app lê em js/app.js → lerCompendio):
  classes: { NomeEn: { subs:[{ en, cat, origem, feats:[{nome,nivel,texto}] }], base?:[...], opcionais?:[...] } }
           "opcionais" = características opcionais de classe dos livros extras (Tasha), com origem.
           "base" só existe para classes que não estão no SRD (o Artífice), com as características da classe.
  feats:   [{ nome, prereq, fonte, origem, texto }]
  magias:  [{ nome, nomeEn, nivel, escola, tempo, alcance, comp, dur, ritual, classes, subs, origem, texto,
              classesLivro? }]
           classesLivro = { livro: [classes] }: listas de classe que só valem com aquele livro
           (ex.: Tasha acrescenta o Artífice e as listas expandidas às magias do Livro do Jogador).

Sem duplicar o SRD: magias e subclasses que já estão em js/data/srd.js ficam só com nome, listas e
origem (noSRD: true); o texto traduzido vem do srd.js.
"""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

ORIGEM = {
    'phb': 'Livro do Jogador',
    'dmg': 'Guia do Mestre',
    'xge': 'Guia de Xanathar para Todas as Coisas',
    'tce': 'Caldeirão de Tasha para Tudo',
    'mtf': 'Tomo de Inimigos de Mordenkainen',
}
EE = 'Companheiro do Jogador: Mal Elemental'
CLASSE_ID = {'Artificer': 'artificer', 'Bard': 'bard', 'Cleric': 'cleric', 'Druid': 'druid', 'Paladin': 'paladin',
             'Ranger': 'ranger', 'Sorcerer': 'sorcerer', 'Warlock': 'warlock', 'Wizard': 'wizard'}
ESCOLA = {'A': 'Abjuração', 'C': 'Conjuração', 'D': 'Adivinhação', 'EN': 'Encantamento', 'EV': 'Evocação',
          'I': 'Ilusão', 'N': 'Necromancia', 'T': 'Transmutação'}
# Magias que o Livro do Jogador chama pelo nome com o mago criador e o SRD (srd.js) sem ele.
# Sem este mapa, a mesma magia apareceria duas vezes na lista (uma do SRD e uma do compêndio).
APELIDO = {"Bigby's Hand": 'Arcane Hand', 'Commune with Nature': 'Commune With Nature', "Drawmij's Instant Summons": 'Instant Summons',
           "Evard's Black Tentacles": 'Black Tentacles', "Leomund's Secret Chest": 'Secret Chest', "Leomund's Tiny Hut": 'Tiny Hut',
           'Meld into Stone': 'Meld Into Stone', "Melf's Acid Arrow": 'Acid Arrow', "Mordenkainen's Faithful Hound": 'Faithful Hound',
           "Mordenkainen's Magnificent Mansion": 'Magnificent Mansion', "Mordenkainen's Private Sanctum": 'Private Sanctum',
           "Mordenkainen's Sword": 'Arcane Sword', "Nystul's Magic Aura": "Arcanist's Magic Aura", "Otiluke's Freezing Sphere": 'Freezing Sphere',
           "Otiluke's Resilient Sphere": 'Resilient Sphere', "Otto's Irresistible Dance": 'Irresistible Dance', 'Pass without Trace': 'Pass Without Trace',
           'Protection from Energy': 'Protection From Energy', "Rary's Telepathic Bond": 'Telepathic Bond', "Tasha's Hideous Laughter": 'Hideous Laughter',
           "Tenser's Floating Disk": 'Floating Disk'}
# Classes que o SRD não traz: o compêndio guarda também as características da classe.
SEM_SRD = {'Artificer'}


def livro_do_arquivo(nome):
    """Sigla do livro pelo nome do arquivo (class-cleric-xge.xml → 'xge'), ou None se não for permitido."""
    if '-ua-' in nome:
        return None
    m = re.match(r'^[a-z]+(?:-[a-z]+)?-([a-z]+)\.xml$', nome)
    return m.group(1) if m and m.group(1) in ORIGEM else None


def textos(el):
    """Junta os <text> de um elemento, sem a linha "Source:" (o livro já vai no campo origem)."""
    linhas = [(t.text or '') for t in el.findall('text')]
    corpo = '\n'.join(l for l in linhas if not l.strip().startswith('Source:'))
    corpo = re.sub(r'\n?Source: [^\n]*$', '', corpo)  # "Source:" no fim do último parágrafo
    return re.sub(r'\n{3,}', '\n\n', corpo).strip()


def en_sub(nome):
    """Nome da subclasse como o app usa (classes.js → en): 'Life Domain' → 'Life', 'School of Evocation' → 'Evocation'."""
    return re.sub(r'^School of ', '', re.sub(r' Domain$', '', nome))


def ler_classe(caminho, sigla, saida):
    raiz = ET.parse(caminho).getroot()
    for c in raiz.iter('class'):
        nome_classe = c.findtext('name').strip()
        feats = []
        for al in c.iter('autolevel'):
            nivel = int(al.get('level') or 1)
            for f in al.iter('feature'):
                feats.append((nivel, f.get('optional') == 'YES', f.findtext('name').strip(), textos(f)))
        nomes = [n for _, _, n, _ in feats]
        # Cabeçalho de subclasse = "Categoria: Nome" em que "Nome:" é prefixo de outras características.
        subs = {}
        for nivel, opc, n, t in feats:
            if ':' in n:
                cat, s = [x.strip() for x in n.split(':', 1)]
                if s not in subs and any(m.startswith(s + ':') for m in nomes):
                    subs[s] = {'en': en_sub(s), 'cat': cat, 'origem': ORIGEM[sigla], 'feats': []}
        # Alguns arquivos repetem o cabeçalho com uma versão antiga (de teste) logo depois da oficial.
        # A partir da repetição, as características daquela subclasse no mesmo nível são descartadas.
        vistos, repetida, usados = set(), set(), set()
        base, opcionais = [], []
        for nivel, opc, n, t in feats:
            cab = next((s for s in subs if n.endswith(': ' + s) and not n.startswith(s + ':')), None)
            if cab:
                if cab in vistos:
                    repetida.add((cab, nivel))
                    continue
                vistos.add(cab)
                subs[cab]['feats'].append({'nome': n, 'nivel': nivel, 'texto': t})
                continue
            dono = next((s for s in subs if n.startswith(s + ':')), None)
            if dono:
                if (dono, nivel) in repetida or (dono, n) in usados:
                    continue
                usados.add((dono, n))
                subs[dono]['feats'].append({'nome': n, 'nivel': nivel, 'texto': t})
            elif nome_classe in SEM_SRD and not opc and not n.startswith('Optional Rule'):
                base.append({'nome': n, 'nivel': nivel, 'texto': t})
            elif nome_classe not in SEM_SRD and sigla != 'phb' and not re.match(r'^(Starting|Multiclass) ', n):
                # Características opcionais de classe (ex.: Tasha): o jogador escolhe se quer cada uma.
                m_nv = re.search(r'\((\d+)(?:st|nd|rd|th) Level\)', n)  # "Deft Explorer: Roving (6th Level)"
                opcionais.append({'nome': n, 'nivel': int(m_nv.group(1)) if m_nv else nivel, 'texto': t, 'origem': ORIGEM[sigla]})
        cl = saida.setdefault(nome_classe, {'subs': []})
        cl['subs'].extend(subs.values())
        if opcionais:
            cl.setdefault('opcionais', []).extend(opcionais)
        if base:
            cl['base'] = base
            # Tabela "truques, espaços do 1º ao 5º círculo" de cada nível (<slots>).
            cl['tabela'] = {al.get('level'): [int(x) for x in al.findtext('slots').split(',')]
                            for al in c.iter('autolevel') if al.find('slots') is not None}


def ler_feats(caminho, sigla, saida):
    for f in ET.parse(caminho).getroot().iter('feat'):
        saida.append({'nome': f.findtext('name').strip(), 'prereq': (f.findtext('prerequisite') or '').strip(),
                      'fonte': sigla.upper(), 'origem': ORIGEM[sigla], 'texto': textos(f)})


def classes_de(txt):
    """'Cleric, Druid (Moon)' → (['cleric'], [{'classe':'Druid','sub':'Moon'}])."""
    cls, subs = [], []
    for x in [y.strip() for y in (txt or '').split(',') if y.strip()]:
        m = re.match(r'^([A-Za-z]+)\s*(?:\((.+)\))?$', x)
        if not m:
            continue
        if m.group(2):
            subs.append({'classe': m.group(1), 'sub': m.group(2).strip()})
        elif m.group(1) in CLASSE_ID:
            cls.append(CLASSE_ID[m.group(1)])
    return cls, subs


def ler_magias(caminho, sigla, saida):
    for sp in ET.parse(caminho).getroot().iter('spell'):
        nome = APELIDO.get(sp.findtext('name').strip(), sp.findtext('name').strip())
        bruto = '\n'.join((t.text or '') for t in sp.findall('text'))
        origem = EE if sigla == 'xge' and 'Elemental Evil' in bruto else ORIGEM[sigla]
        cls, subs = classes_de(sp.findtext('classes'))
        saida[nome] = {'nome': nome, 'nomeEn': nome, 'nivel': int(sp.findtext('level') or 0),
                       'escola': ESCOLA.get(sp.findtext('school'), sp.findtext('school') or ''),
                       'tempo': sp.findtext('time') or '', 'alcance': sp.findtext('range') or '',
                       'comp': sp.findtext('components') or '', 'dur': sp.findtext('duration') or '',
                       'ritual': (sp.findtext('ritual') or '').upper() == 'YES', 'classes': cls, 'subs': subs,
                       'origem': origem, 'texto': textos(sp)}


def ler_adendo(caminho, sigla, magias):
    """spells-phb+tce.xml etc.: só nome + listas de classe/subclasse que o livro acrescenta a magias existentes."""
    for sp in ET.parse(caminho).getroot().iter('spell'):
        n = sp.findtext('name').strip()
        m = magias.get(APELIDO.get(n, n))
        if not m:
            continue
        cls, subs = classes_de(sp.findtext('classes'))
        novas = [c for c in cls if c not in m['classes']]
        if novas:
            lst = m.setdefault('classesLivro', {}).setdefault(ORIGEM[sigla], [])
            lst.extend(c for c in novas if c not in lst)
        for s in subs:
            if s not in m['subs']:
                m['subs'].append(s)


def main(pasta, site):
    arquivos = sorted(os.listdir(pasta))
    classes, feats, magias = {}, [], {}
    for a in arquivos:
        if a.startswith('class-') and livro_do_arquivo(a):
            ler_classe(os.path.join(pasta, a), livro_do_arquivo(a), classes)
        elif a.startswith('feats-') and livro_do_arquivo(a):
            ler_feats(os.path.join(pasta, a), livro_do_arquivo(a), feats)
    for a in ['spells-phb.xml', 'spells-xge.xml', 'spells-tce.xml']:
        ler_magias(os.path.join(pasta, a), livro_do_arquivo(a), magias)
    for a in arquivos:
        m = re.match(r'^spells-phb\+([a-z]+)\.xml$', a)
        if m and m.group(1) in ORIGEM:
            ler_adendo(os.path.join(pasta, a), m.group(1), magias)

    # Sem duplicar o SRD (textos traduzidos em srd.js).
    srd_txt = open(os.path.join(site, 'js/data/srd.js'), encoding='utf-8').read()
    srd = json.loads(srd_txt[srd_txt.index('{', srd_txt.index('window.SRD =')):].rstrip().rstrip(';'))
    no_srd = {x['nomeEn'] for x in srd['magias']}
    lista = []
    for m in magias.values():
        if m['nomeEn'] in no_srd:
            m = {k: m[k] for k in ('nome', 'nomeEn', 'classes', 'subs', 'origem', 'classesLivro') if k in m}
            m['noSRD'] = True
        lista.append(m)
    subs_srd = {'Path of the Berserker', 'College of Lore', 'Life', 'Circle of the Land', 'Champion',
                'Way of the Open Hand', 'Oath of Devotion', 'Hunter', 'Thief', 'Draconic Bloodline', 'The Fiend',
                'Evocation'}
    for c in classes.values():
        for s in c['subs']:
            if s['en'] in subs_srd:
                s['feats'] = []
                s['noSRD'] = True
    return {'classes': classes, 'feats': sorted(feats, key=lambda f: f['nome']), 'magias': lista}


def traduzir(comp):
    """Aplica as traduções de scripts/traducao/*.json (id = sha1 do texto em inglês, ver traducao_itens.py).

    Por que no build: o site mostra só português (pedido da dona do projeto), e as medidas já vêm
    convertidas para metros nas traduções. O nome em inglês fica em nomeEn, porque a lógica do app
    (deduplicar magias, casar com o SRD) usa o nome original. Texto sem tradução fica em inglês e é
    listado no fim, para não sumir em silêncio.
    """
    import hashlib
    pasta = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'traducao')
    tr = {}
    for a in sorted(os.listdir(pasta)):
        if a.endswith('.json'):
            tr.update(json.load(open(os.path.join(pasta, a), encoding='utf-8')))
    faltam = set()

    def t(s):
        if not s or not s.strip():
            return s
        h = hashlib.sha1(s.encode('utf-8')).hexdigest()[:12]
        if h in tr:
            return tr[h]
        faltam.add(s[:60])
        return s

    def feats(lst):
        for f in lst:
            f['nomeEn'] = f['nome']; f['nome'] = t(f['nome']); f['texto'] = t(f['texto'])
    for c in comp['classes'].values():
        feats(c.get('base', [])); feats(c.get('opcionais', []))
        for s in c['subs']:
            feats(s['feats'])
    for f in comp['feats']:
        f['nomeEn'] = f['nome']
        for k in ('nome', 'prereq', 'texto'):
            f[k] = t(f[k])
    comp['feats'].sort(key=lambda f: f['nome'])
    for m in comp['magias']:
        if m.get('noSRD'):
            continue  # nome e texto em português vêm de srd.js
        for k in ('nome', 'tempo', 'alcance', 'comp', 'dur', 'texto'):
            if k in m:
                m[k] = t(m[k])
    if faltam:
        print('sem tradução:', len(faltam), sorted(faltam)[:10])
    return comp


CABECALHO = '''/**
 * compendio.js — Compêndio base embutido no site (window.COMPENDIO_BASE).
 *
 * Gerado por scripts/build_compendio.py a partir dos arquivos XML (formato Fight Club 5) que a dona do
 * projeto enviou, por livro: Livro do Jogador, Guia do Mestre, Guia de Xanathar, Caldeirão de Tasha e
 * Tomo de Inimigos de Mordenkainen. Uso pessoal: o site não é público.
 * Ficam de fora Unearthed Arcana, livros de cenário, bestiários e itens. O app ainda filtra por personagem:
 * só valem o Livro do Jogador e o livro extra escolhido.
 *
 * Estrutura: { classes: { NomeEmIngles: { subs:[{ en, cat, origem, feats:[{nome,nivel,texto}] }], base?, tabela? } },
 *              feats:[{ nome, prereq, fonte, origem, texto }],
 *              magias:[{ nome, nomeEn, nivel, escola, tempo, alcance, comp, dur, ritual, classes, subs, origem, texto, classesLivro? }] }
 *   base/tabela: características e tabela de truques/espaços das classes fora do SRD (Artífice).
 *   classesLivro: listas de classe que só valem com um livro (ex.: Tasha põe o Artífice nas magias do Livro do Jogador).
 *
 * Sem duplicar o SRD: magias e subclasses que já estão em srd.js (traduzidas) ficam aqui só com o
 * nome e as listas (campo noSRD: true); o texto vem de srd.js.
 *
 * Para regerar: python3 -I scripts/build_compendio.py <pasta-com-os-xml> <pasta-do-site>
 */
window.COMPENDIO_BASE = '''

if __name__ == '__main__':
    pasta, site = sys.argv[1], sys.argv[2]
    comp = traduzir(main(pasta, site))
    with open(os.path.join(site, 'js/data/compendio.js'), 'w', encoding='utf-8') as f:
        f.write(CABECALHO + json.dumps(comp, ensure_ascii=False, separators=(',', ':')) + ';\n')
    subs = sum(len(c['subs']) for c in comp['classes'].values())
    print(f"classes {len(comp['classes'])}, subclasses {subs}, talentos {len(comp['feats'])}, magias {len(comp['magias'])}")
