"""
traducao_itens.py — Lista os textos em inglês do compêndio que ainda não têm tradução.

Uso: python3 -I scripts/traducao_itens.py <compendio-em-ingles.json> <pasta-saida> [tamanho]
Cada texto ganha um id (sha1 do texto em inglês, 12 caracteres). As traduções ficam em
scripts/traducao/*.json no formato {id: "texto em português"}; build_compendio.py aplica pelo id.
Por que pelo hash: se o XML de origem mudar, só os textos alterados perdem a tradução.
"""
import hashlib, json, os, sys

def hid(s):
    return hashlib.sha1(s.encode('utf-8')).hexdigest()[:12]

def textos(comp):
    """Todos os textos traduzíveis, na ordem: classes (base, opcionais, subclasses), talentos, magias."""
    for cl, c in comp['classes'].items():
        for f in c.get('base', []) + c.get('opcionais', []):
            yield f['nome']; yield f['texto']
        for s in c['subs']:
            for f in s['feats']:
                yield f['nome']; yield f['texto']
    for f in comp['feats']:
        yield f['nome']; yield f['prereq']; yield f['texto']
    for m in comp['magias']:
        if m.get('noSRD'):
            continue
        for k in ('nome', 'tempo', 'alcance', 'comp', 'dur', 'texto'):
            yield m.get(k, '')

if __name__ == '__main__':
    comp = json.load(open(sys.argv[1], encoding='utf-8'))
    feito = {}
    pasta_tr = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'traducao')
    for a in sorted(os.listdir(pasta_tr)):
        if a.endswith('.json'):
            feito.update(json.load(open(os.path.join(pasta_tr, a), encoding='utf-8')))
    tam = int(sys.argv[3]) if len(sys.argv) > 3 else 15000
    vistos, lote, n, total = set(), {}, 0, 0
    for s in textos(comp):
        if not s or not s.strip() or hid(s) in feito or hid(s) in vistos:
            continue
        vistos.add(hid(s)); lote[hid(s)] = s; total += len(s)
        if sum(len(v) for v in lote.values()) > tam:
            json.dump(lote, open(os.path.join(sys.argv[2], f'lote{n:03d}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0); n += 1; lote = {}
    if lote:
        json.dump(lote, open(os.path.join(sys.argv[2], f'lote{n:03d}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0); n += 1
    print('lotes', n, 'textos', len(vistos), 'caracteres', total)
