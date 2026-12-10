"""
fetch5e.py — Baixa todos os dados da dnd5eapi.co (/api/2014) para um único JSON.

Uso:  python3 fetch5e.py saida.json

Por que baixar tudo de uma vez: o site não chama a API em tempo real (abre sem internet e
instantaneamente). Este script é o primeiro passo para regenerar js/data/srd.js.
As requisições rodam em paralelo (8 por vez) para levar segundos em vez de minutos.
"""
import json, sys, os, urllib.request, concurrent.futures as cf
OUT=sys.argv[1]; B='https://www.dnd5eapi.co'
def get(p):
    r=urllib.request.Request(B+p,headers={'Accept':'application/json'})
    with urllib.request.urlopen(r,timeout=60) as f: return json.load(f)
def all_of(kind):
    idx=get('/api/2014/'+kind)['results']
    with cf.ThreadPoolExecutor(8) as ex: return list(ex.map(lambda x:get(x['url']), idx))
data={}
for k in ['classes','subclasses','features','races','subraces','traits','spells','equipment','backgrounds','feats','languages','proficiencies']:
    data[k]=all_of(k); print(k,len(data[k]),flush=True)
data['levels']={}
for c in data['classes']: data['levels'][c['index']]=get(f"/api/2014/classes/{c['index']}/levels")
for s in data['subclasses']: data['levels']['sub:'+s['index']]=get(f"/api/2014/subclasses/{s['index']}/levels")
json.dump(data,open(OUT,'w'))
print('ok')
