"""Importa um XML na ficha (SDK real, motor de mentira) e grava o que ela exporta.
Uso: python3 passa_pela_ficha.py pasta-do-rpk-extraido entrada.xml saida.xml"""
import sys
from motor import Motor
pasta, entrada, saida = sys.argv[1:4]
m = Motor(pasta)
for mod in ('firecast.lua', 'rrpgObjs.lua', 'rrpgGUI.lua', 'rrpgDialogs.lua', 'ndb.lua', 'locale.lua', 'utils.lua'):
    m.require(mod)
m.lua.execute('Locale.lang=function(k) return k end')
m.require('common.lua'); m.require('aedrim.lua')
m.G.X = open(entrada, encoding='utf-8').read()
m.lua.execute('showMessage=function(t) AVISO=t end; sheet=NDB.newMemNodeDatabase(); OK=Aedrim.aplicaXML(sheet, {}, X, false); SAIDA=require("xml-aedrim.lua").exporta(sheet)')
assert m.G.OK, m.G.AVISO
open(saida, 'w', encoding='utf-8').write(m.G.SAIDA)
