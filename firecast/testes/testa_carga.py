"""O Firecast carrega sozinho, na partida, todos os .lua da raiz do plugin, um a um e antes de qualquer ficha abrir.
Nenhum pode contar com outro já carregado: aqui cada um é o primeiro, num motor novo, e depois vêm os demais.
Uso: python3 testa_carga.py pasta-do-rpk-extraido"""
import sys
from pathlib import Path
from motor import Motor

pasta = Path(sys.argv[1])
arquivos = sorted(p.name for p in pasta.glob('*.lua') if not p.name.endswith('.lfm.lua'))
falhas = 0
for primeiro in arquivos:
    m = Motor(str(pasta)); atual = primeiro
    m.require('locale.lua'); m.lua.execute('Locale.lang=function(k) return k end')  # o motor não tem as traduções
    try:
        for atual in [primeiro] + [a for a in arquivos if a != primeiro]:
            m.require(atual)
        assert m.lua.eval('type(Aedrim.aoRolarIniciativa)=="function" and type(common.rolaIniciativa)=="function"'), 'faltou uma função'
    except Exception as e:
        falhas += 1; print(f'começando por {primeiro}, erro em {atual}: {e}')
if falhas: sys.exit(1)
print(f'{len(arquivos)} arquivos carregam em qualquer posição: {", ".join(arquivos)}')
