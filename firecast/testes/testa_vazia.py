"""Clica em todas as rolagens com a ficha vazia: campo sem valor conta como zero e nada pode dar erro.
Uso: python3 testa_vazia.py pasta-do-rpk-extraido"""
import re
import sys
from motor import Motor

m = Motor(sys.argv[1]); G = m.G; L = m.lua
for mod in ('firecast.lua', 'rrpgObjs.lua', 'rrpgGUI.lua', 'rrpgDialogs.lua', 'rrpgLFM.lua', 'ndb.lua', 'locale.lua', 'utils.lua'):
    m.require(mod)
L.execute('Locale.lang=function(k) return k end; LANG=Locale.lang; Locale.eval=Locale.lang')
m.require('common.lua'); m.require('aedrim.lua')

ROLADAS, D20 = [], [15]


def rolagem(texto):
    """Só aceita contas que o Firecast entenderia: dados e números ligados por um único sinal."""
    texto = str(texto).replace(' ', '')
    assert re.fullmatch(r'[+-]?(\d*d)?\d+([+-](\d*d)?\d+)*', texto), 'conta inválida: ' + texto
    ops, total = [], 0
    for sinal, q, faces in re.findall(r'([+-]?)(\d*d)?(\d+)', texto):
        if q:
            valores = [D20[0] if faces == '20' else 1] * int(q[:-1] or 1)
            ops.append(L.table(tipo='dado', face=int(faces), resultados=L.table_from(valores)))
        else:
            valores = [int(faces)]
            ops.append(L.table(tipo='imediato'))
        total += -sum(valores) if sinal == '-' else sum(valores)
    return L.table(resultado=total, ops=L.table_from(ops), possuiAlgumDado='d' in texto)


def rolou(texto, titulo):
    assert titulo is not None, 'rolagem sem título: ' + texto
    ROLADAS.append(texto.replace(' ', '')); return rolagem(texto)


G.py_rolagem, G.py_rolou = rolagem, rolou
L.execute('''
  AVISOS, CHAT = {}, {}
  function showMessage(t) AVISOS[#AVISOS+1]=t end
  Dialogs.confirmYesNo=function(p,cb) cb(true) end
  Dialogs.choose=function(p,o,cb) local i=#o==5 and MODO or 1; cb(true,i,o[i]) end
  GUI.getShiftState=function() return {} end
  System.checkAPIVersion=function() return true end
  Firecast.interpretarRolagem=function(t) return py_rolagem(t) end
  local chat={enviarMensagem=function(_,t) CHAT[#CHAT+1]=t end, enviarAcao=function(_,t) assert(t); CHAT[#CHAT+1]=t end,
    rolarDados=function(_,d,t,cb) local r=py_rolou(d,t); if cb then cb(r) end end}
  common.getMesa=function() return {activeChat=chat, chat=chat} end
  common.podeRolar=function() return true end
  function nova(cheia) sheet=NDB.newMemNodeDatabase(); if cheia then Aedrim.recalcula(sheet) end end
''')
ok = 0


def rola(codigo, esperado, modo=1):
    global ok
    G.MODO = modo; ROLADAS.clear(); L.execute(codigo)
    assert ROLADAS == esperado, f'{codigo}: rolou {ROLADAS}, esperado {esperado}'
    ok += 1


def confere(expr, esperado):
    global ok
    obtido = L.eval(expr); assert obtido == esperado, f'{expr}: {obtido!r}, esperado {esperado!r}'; ok += 1


ATRS = ('forca', 'destreza', 'constituicao', 'inteligencia', 'sabedoria', 'carisma')
PERICIAS = list(L.eval('common.pericias'))
# cheia: depois que a ficha fez as contas pela primeira vez, ainda sem nenhum valor digitado
for cheia in ('false', 'true'):
    for modo, dado in ((1, '1d20'), (2, '2d20'), (3, '2d20'), (4, '3d20'), (5, '3d20')):
        L.execute(f'nova({cheia})')
        for a in ATRS:
            rola(f'Aedrim.teste(sheet,"attr","{a}")', [dado], modo)
            rola(f'Aedrim.teste(sheet,"per","resistencias.{a}")', [dado], modo)
        for p in PERICIAS:
            rola(f'Aedrim.teste(sheet,"per","pericias.{p}")', [dado], modo)
        rola('Aedrim.iniciativa(sheet)', [dado], modo)
        rola('Aedrim.testeMorte(sheet)', [dado], modo)
        confere('sheet.testesContraMorte.s0', True)
        # ataque só com o nome, e com opção ligada sem nome nem tipo
        L.execute('nova(%s); A=NDB.createChildNode(sheet,"item")' % cheia)
        rola('Aedrim.ataque(A)', [dado], modo)
        L.execute('A.ataque=""; A.dano="1d8 + FOR"; O=NDB.createChildNode(NDB.createChildNode(A,"optsAttack"),"item"); O.habilitado=true; O.ataque="PROF"; O.dano="1d4"')
        rola('Aedrim.ataque(A)', [dado, '1d8+1d4'], modo)
        L.execute('O.nome="Furioso"'); rola('Aedrim.ataque(A)', [dado, '1d8+1d4'], modo)
        # recurso sem quantidade usado como munição
        L.execute('sheet.contadores={}; C=NDB.createChildNode(sheet.contadores,"item"); C.name="Flechas"; A.municao="Flechas"; A.qtMunicao="1"')
        rola('Aedrim.ataque(A)', [], modo)
        # magias: truque sem dados e magia de ataque com espaço nunca gasto
        L.execute('nova(%s); if sheet.magias==nil then sheet.magias={} end; sheet.magias.magias={}; T=NDB.createChildNode(NDB.createChildNode(sheet.magias.magias,"nivel0"),"item"); M=NDB.createChildNode(NDB.createChildNode(sheet.magias.magias,"nivel1"),"item")' % cheia)
        rola('Aedrim.conjura(T)', [], modo)
        L.execute('M.ataque="Ataque a Distância"; M.damageValue="2d6"; M.resistencia="Destreza"')
        rola('Aedrim.conjura(M)', [dado, '2d6'], modo)  # sem espaços: conjura sem gastar
        L.execute('sheet.magias.espacosTotais1="2"')
        rola('Aedrim.conjura(M)', [dado, '2d6'], modo); confere('sheet.magias.espacosGastos1', '1')

# testes contra a morte até o fim
L.execute('nova(true)')
for _ in range(3): rola('Aedrim.testeMorte(sheet)', ['1d20'] if _ < 2 else ['1d20', '1d4'])
confere('sheet.testesContraMorte.s0', False)
D20[0] = 1; rola('Aedrim.testeMorte(sheet)', ['1d20']); confere('sheet.testesContraMorte.f1', True)
D20[0] = 20; rola('Aedrim.testeMorte(sheet)', ['1d20']); confere('sheet.PV', 1); confere('sheet.testesContraMorte.f0', False)
# demais botões que usam números da ficha
for cheia in ('false', 'true'):
    L.execute(f'nova({cheia}); Dialogs.inputQuery=function(c,p,i,cb) cb("5") end; sheet.concentracao="Névoa"')
    for f in ('temporarios', 'dano', 'cura', 'ganharXP', 'resumo', 'descansoCurto', 'descansoLongo'):
        L.execute(f'Aedrim.{f}(sheet)'); ok += 1
print(ok, 'conferências passaram')
