# Uso (na raiz do site): python3 scripts/extrai_deuses.py <documento-aedrim.txt> && python3 scripts/gera_devocao.py
import json, re
d = json.load(open('/tmp/deuses_raw.json', encoding='utf-8'))
out = {}
for nome, itens in d.items():
    lst = []
    for x in itens:
        pars = []
        for s in x['linhas']:
            s = re.sub(r'^Descrição:\s*', '', s)
            if pars and not (pars[-1].rstrip().endswith(('.', ':', '!')) and s[:1].isupper()):
                pars[-1] += ' ' + s
            else:
                pars.append(s)
        pars = [re.sub(r'\.\.+', '.', re.sub(r'\s+', ' ', p)).replace(' .', '.') for p in pars]
        lst.append({'tipo': x['tipo'], 'nome': x['nome'], 'texto': pars})
    out[nome] = lst
js = ("/* Obrigações e Bênção de cada Deus Maior (extraído do documento de Aedrim, seção dos Deuses).\n"
      "   tipo: 'obrigacao' | 'bencao' | 'ambos' (Limuro junta as duas). texto = lista de parágrafos.\n"
      "   Gerado por scripts/gera_devocao (ver LEIA-ME); editar à mão se o documento mudar. */\n"
      "window.DEVOCAO = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n")
open('js/data/devocao.js','w',encoding='utf-8').write(js)
print(json.dumps(out['Markhath'], ensure_ascii=False, indent=1)[:2500])
print(json.dumps(out['Allure'], ensure_ascii=False, indent=1)[:2000])
