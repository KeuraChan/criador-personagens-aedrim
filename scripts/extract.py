"""
extract.py — Extrai do documento de Aedrim (texto do PDF) as classes, subclasses e magias
retrabalhadas, gerando js/data/aedrim-classes.js.

Uso:  python3 extract.py documento.txt ../js/data/aedrim-classes.js

O PDF não tem marcação de estrutura, então o script usa os intervalos de linhas de cada seção
(função rng) e detecta títulos de características por estarem em MAIÚSCULAS (regex HEAD).
Depois da extração, níveis e alguns textos embaralhados foram corrigidos à mão no .js gerado.
"""
import sys, json, re
src = sys.argv[1]; out = sys.argv[2]
L = open(src, encoding='utf-8').read().split('\n')
def rng(a,b): return L[a-1:b-1]
HEAD = re.compile(r"^[A-ZÀ-ÚÇÃÕÉÊÍÓÔÚ0-9 ,:'’()/-]{4,}$")
def clean(lines):
    keep=[]
    for x in lines:
        s=x.strip()
        if not s or re.fullmatch(r'\d{1,3}', s): continue
        keep.append(s)
    txt=' '.join(keep)
    txt=re.sub(r'(\w)- (\w)', r'\1-\2', txt)
    return re.sub(r'\s+',' ',txt).strip()
def lvl_of(t):
    m=re.search(r'(\d{1,2})\s*[°º]\s*n[íi]vel', t)
    return int(m.group(1)) if m else None
def features(a,b):
    lines=rng(a,b); feats=[]; cur=None; intro=[]
    for x in lines:
        s=x.strip()
        if HEAD.match(s) and len(s)<60 and not re.fullmatch(r'\d+',s):
            if cur: feats.append(cur)
            cur={'nome':s.title(),'linhas':[]}
        elif cur: cur['linhas'].append(x)
        else: intro.append(x)
    if cur: feats.append(cur)
    res=[]
    for f in feats:
        t=clean(f['linhas'])
        res.append({'nome':f['nome'],'nivel':lvl_of(t),'texto':t})
    return clean(intro), res
secs = {
 'monge':(2682,2885),'guardiao':(2885,3148),
 'guardiao_mestre_das_bestas':(3149,3210),'guerreiro_arqueiro_arcano':(3210,3405),
 'guerreiro_campeao':(3405,3516),'guerreiro_cavaleiro_arcano':(3516,3618),
 'ladino_ladrao_arcano':(3618,3731),'mago_escola_de_conjuracao':(3731,3806),
 'monge_quatro_elementos':(3806,4148),
}
data={}
for k,(a,b) in secs.items():
    intro,f=features(a,b); data[k]={'intro':intro,'features':f}
# spells
sp=[]; intro,f=features(4600,4821)
for x in f:
    t=x['texto']; m=re.match(r'(\d)\s*[°º] nível de (\w+)',t); c=re.search(r'Conjuradores:\s*([^.]+)\.',t)
    sp.append({'nome':x['nome'],'nivel':int(m.group(1)) if m else None,'escola':m.group(2) if m else '','classes':c.group(1) if c else '','texto':t})
data['magias']=sp
json.dump(data,open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
for k,v in data.items():
    if k=='magias': print(k,[ (s['nome'],s['nivel'],s['classes']) for s in v]); continue
    print(k, [(x['nome'],x['nivel'],len(x['texto'])) for x in v['features']])
