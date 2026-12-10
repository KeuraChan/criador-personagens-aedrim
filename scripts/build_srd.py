"""
build_srd.py — Converte o JSON bruto da API (saída do fetch5e.py) no arquivo js/data/srd.js.

Uso:  python3 build_srd.py dados.json ../js/data/srd.js

Mantém só os campos que o app usa e os renomeia para português (nome, nivel, texto...), para o
arquivo ficar menor e o app.js mais legível. O resultado sai em inglês: a tradução para o português
foi feita depois, sobre este arquivo, guardando os nomes originais nos campos *En.
"""
import json, sys
d=json.load(open(sys.argv[1])); out=sys.argv[2]
J=lambda x:'\n'.join(x) if isinstance(x,list) else (x or '')
feats={}
for f in d['features']:
    feats[f['index']]={'nome':f['name'],'nivel':f['level'],'classe':f['class']['index'],'sub':(f.get('subclass') or {}).get('index'),'texto':J(f.get('desc'))}
classes={}
for c in d['classes']:
    lv=[]
    for l in d['levels'][c['index']]:
        if l.get('subclass'): continue
        lv.append({'nivel':l['level'],'pb':l.get('prof_bonus'),'feats':[x['index'] for x in l.get('features',[])],'magia':l.get('spellcasting'),'esp':l.get('class_specific')})
    lv.sort(key=lambda x:x['nivel'])
    classes[c['index']]={'nome':c['name'],'dv':c['hit_die'],'conj':(c.get('spellcasting') or {}).get('spellcasting_ability',{}).get('index'),'niveis':lv,
      'equipInicial':[e['equipment']['name']+(' x'+str(e['quantity']) if e['quantity']>1 else '') for e in c.get('starting_equipment',[])]}
subs={}
for s in d['subclasses']:
    lv=[]
    for l in d['levels']['sub:'+s['index']]:
        lv.append({'nivel':l['level'],'feats':[x['index'] for x in l.get('features',[])]})
    subs[s['index']]={'nome':s['name'],'classe':s['class']['index'],'sabor':s.get('subclass_flavor'),'texto':J(s.get('desc')),'niveis':sorted(lv,key=lambda x:x['nivel'])}
spells=[{'nome':s['name'],'nivel':s['level'],'escola':s['school']['name'],'classes':[c['index'] for c in s.get('classes',[])],
  'tempo':s.get('casting_time'),'alcance':s.get('range'),'comp':''.join(s.get('components',[])),'dur':s.get('duration'),'conc':s.get('concentration'),'ritual':s.get('ritual'),
  'texto':J(s.get('desc'))+('\nAt Higher Levels: '+J(s['higher_level']) if s.get('higher_level') else '')} for s in d['spells']]
spells.sort(key=lambda s:(s['nivel'],s['nome']))
eq=[]
for e in d['equipment']:
    cat=e['equipment_category']['index']
    if cat not in ('weapon','armor','adventuring-gear','tools','mounts-and-vehicles'): continue
    it={'nome':e['name'],'cat':cat,'sub':e.get('weapon_category') or e.get('armor_category') or (e.get('gear_category') or {}).get('name') or e.get('tool_category') or e.get('vehicle_category') or '',
        'custo':e.get('cost',{}).get('quantity',0),'moeda':e.get('cost',{}).get('unit','gp'),'peso':e.get('weight',0)}
    if cat=='weapon':
        dm=e.get('damage') or {}; it['dano']=(dm.get('damage_dice','')+' '+(dm.get('damage_type') or {}).get('name','')).strip()
        it['alcance']=e.get('weapon_range'); it['props']=[p['name'] for p in e.get('properties',[])]
    if cat=='armor':
        ac=e.get('armor_class',{}); it['ca']=ac.get('base'); it['dexBonus']=ac.get('dex_bonus'); it['dexMax']=ac.get('max_bonus'); it['forMin']=e.get('str_minimum'); it['furtDesv']=e.get('stealth_disadvantage')
    eq.append(it)
races={r['index']:{'nome':r['name'],'texto':' '.join(filter(None,[r.get('alignment'),r.get('age'),r.get('size_description')]))} for r in d['races']}
data={'fonte':'dnd5eapi.co /api/2014 (SRD 5.1, em inglês)','features':feats,'classes':classes,'subclasses':subs,'magias':spells,'equipamento':eq,'racasSRD':races,
      'talentos':[{'nome':f['name'],'texto':J(f.get('desc'))} for f in d['feats']]}
open(out,'w').write('// Gerado automaticamente a partir de https://www.dnd5eapi.co/api/2014 (SRD 5.1, textos em inglês).\n// Não edite à mão: rode scripts/build_srd.py de novo.\nwindow.SRD = '+json.dumps(data,ensure_ascii=False)+';\n')
print(len(feats),len(spells),len(eq))
