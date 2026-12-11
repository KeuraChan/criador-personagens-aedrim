# Uso (na raiz do site): python3 scripts/extrai_deuses.py <documento-aedrim.txt> && python3 scripts/gera_devocao.py
import re, json, sys
L = open(sys.argv[1], encoding='utf-8').read().split('\n')
inicios = [('Thalhos',5286),('Cabus',5363),('Allure',5433),('Markhath',5555),('Norb',5645),('Morduür',5713),('Morgana',5804),('Imae',5885),('Tallar',5982),('Kirano',6068),('Chanatae',6203),('Ionadis',6302),('Gothgen',6373),('Huror',6451),('Embrace',6535),('Sig',6610),('Chronok',6688),('Limuro',6790)]
cab = re.compile(r'^(Obrigação|Bênção e Obrigação|Bênção|Benção):\s*(.+?)\.?\s*$')
res = {}
for nome, ini in inicios:
    i = ini-1; itens=[]; atual=None
    while i < len(L):
        s = L[i].strip()
        m = cab.match(s)
        if m:
            tipo = 'bencao' if m.group(1).startswith('B') and 'Obriga' not in m.group(1) else ('ambos' if 'Obriga' in m.group(1) and m.group(1).startswith('B') else 'obrigacao')
            atual = {'tipo':tipo,'nome':m.group(2).strip(),'linhas':[]}; itens.append(atual)
        elif re.fullmatch(r'\d+', s) or s=='':
            pass
        elif (re.fullmatch(r'[A-ZÀ-ÜÇ ]{3,}', s)) or s.startswith('Outros Nomes'):
            break
        elif atual is not None:
            if atual['tipo']=='bencao' and len(atual['linhas'])>0 and re.match(r'^[A-Z]{3,}\b', s) and s.split()[0].isupper():
                break
            atual['linhas'].append(s)
        i += 1
    res[nome]=itens
json.dump(res, open('/tmp/deuses_raw.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
for n,it in res.items():
    print('==',n)
    for x in it: print(' ',x['tipo'],x['nome'],'|',len(x['linhas']),'| fim:', x['linhas'][-1] if x['linhas'] else '')
