"""Testa a aba Aedrim: monta o formulário com o SDK real e clica nos botões.
Uso: python3 testa_ficha.py pasta-do-rpk-extraido ficha-do-site.xml saida.xml   (precisa de: pip install lupa)"""
import sys
from motor import Motor

pasta, xml_site, saida = sys.argv[1:4]
m = Motor(pasta); G = m.G; L = m.lua
for mod in ('firecast.lua', 'rrpgObjs.lua', 'rrpgGUI.lua', 'rrpgDialogs.lua', 'rrpgLFM.lua', 'ndb.lua', 'locale.lua', 'utils.lua'):
    m.require(mod)
L.execute('Locale.lang=function(k) return k end; LANG=Locale.lang; Locale.eval=Locale.lang')
m.require('common.lua'); m.require('aedrim.lua')
G.py = m
L.execute('''
  AVISOS, CHAT, ROLAGENS, RESP, DADOS = {}, {}, {}, {}, {}
  function showMessage(t) AVISOS[#AVISOS+1]=t end
  local function resp() assert(#RESP>0, "pergunta sem resposta preparada"); return table.remove(RESP,1) end
  Dialogs.confirmYesNo=function(p,cb) cb(resp()) end
  Dialogs.choose=function(p,o,cb) local i=resp(); if i then cb(true,i,o[i]) else cb(false) end end
  Dialogs.inputQuery=function(c,p,i,cb) cb(resp()) end
  System.checkAPIVersion=function() return true end; local function falha(...) error(table.concat({...}, ' '), 0) end; require('log.lua').e=falha; Log.e=falha
  System.getClipboardText=function() return CLIP end
  System.setClipboardText=function(t) CLIP=t end
  local chat={enviarMensagem=function(_,t) CHAT[#CHAT+1]=t end, rolarDados=function(_,d,t,cb) ROLAGENS[#ROLAGENS+1]=d.." | "..t; cb({resultado=table.remove(DADOS,1)}) end}
  common.getMesa=function() return {activeChat=chat} end
  common.podeRolar=function() return true end
''')
frm = m.require('fichaAedrim.lfm.lua')
L.execute('''
  form = frmAedrim.new()
  sheet = NDB.newMemNodeDatabase()
  form:setNodeObject(sheet)
  function dispara(c, ...) assert(c, "controle inexistente"); local n=0
    for _,e in pairs(rrpgObjs.events.eventsOfObjects[c] or {}) do e.funcCallback(...); n=n+1 end; assert(n==1, "eventos: "..n) end
  function clica(nome) dispara(form["aedBtn"..nome] or form[nome]) end
''')
ok = 0


def confere(nome, obtido, esperado):
    global ok
    assert obtido == esperado, f'{nome}: obtido {obtido!r}, esperado {esperado!r}'
    ok += 1


def ev(x): return L.eval(x)
def faz(*cod, resp=(), dados=()):
    L.globals().RESP = L.table_from(resp); L.globals().DADOS = L.table_from(dados)
    for c in cod: L.execute(c)
    confere('respostas usadas', ev('#RESP'), 0); confere('dados usados', ev('#DADOS'), 0)
def aviso(): return ev('AVISOS[#AVISOS]')
def dv(): return ev('(function() for _,c in ipairs(NDB.getChildNodes(sheet.contadores)) do if c.name=="Dados de Vida" then return math.floor(c.valCur) end end end)()')
def ficha(): return m.exporta(m.h[ev('NDB.getNodeHandle(sheet)')])


xml = open(xml_site, encoding='utf-8').read()
G.CLIP = 'qualquer coisa'; faz('clica("Colar")'); confere('recusa', 'não é uma ficha' in aviso(), True)
confere('ficha intacta', ev('sheet.nome'), None)
G.CLIP = xml; faz('clica("Colar")')
confere('nome', ev('sheet.nome'), 'Teste & Cia')
confere('classe', ev('sheet.classeENivel'), 'Mago 5 (Evocação)')
confere('nível', ev('Aedrim.nivel(sheet)'), 5)
# o que só existe no Firecast
L.execute('sheet.imagens={aparencia="http://x/y.png"}; sheet.caracteristicas.olhos="verdes"; sheet.outros={anotacoes2="rico"}; sheet.bonusResistencias="1"')
L.execute('local c=NDB.createChildNode(sheet.contadores,"item"); c.name="Sorte"; c.valMax=3; c.valCur=3; c["resetsDescanso Longo"]="Completa"')
# dano: temporários primeiro, concentração
faz('clica("aedBtnTemp")', resp=['5']); confere('temp', ev('sheet.PVTemporario'), 5)
L.execute('sheet.concentracao="Névoa"')
faz('clica("aedBtnDano")', resp=['8'], dados=[12])
confere('PV após dano', ev('sheet.PV'), 24); confere('temp após dano', ev('sheet.PVTemporario'), 0)
confere('mantém', ev('sheet.concentracao'), 'Névoa')
confere('rolagem', ev('ROLAGENS[#ROLAGENS]').startswith('1d20+2 | Concentração em Névoa, CD 10'), True)
faz('clica("aedBtnDano")', resp=['1'], dados=[4]); confere('perde', ev('sheet.concentracao'), None)
faz('clica("aedBtnCura")', resp=['100']); confere('cura até o máximo', ev('sheet.PV'), 27)
faz('clica("aedBtnDano")', resp=['abc']); confere('número inválido', 'inteiro' in aviso(), True)
faz('clica("aedBtnDano")', resp=['20']); confere('PV 7', ev('sheet.PV'), 7)
# espaços
confere('texto', ev('Aedrim.textoEspacos(sheet,1)'), '3 de 4')  # um já gasto no site
faz('clica("aedGastaEsp1")', 'clica("aedGastaEsp1")', 'clica("aedGastaEsp1")', 'clica("aedGastaEsp1")')
confere('sem espaços', 'Não restam' in aviso(), True); confere('0 de 4', ev('Aedrim.textoEspacos(sheet,1)'), '0 de 4')
faz('clica("aedVoltaEsp1")'); confere('devolve', ev('Aedrim.textoEspacos(sheet,1)'), '1 de 4')
faz('dispara(form.aedLinkEsp1)'); faz('clica("aedGastaEsp9")'); confere('sem 9º', 'não tem' in aviso(), True)
# descanso curto com 2 dados de vida: 2d6+4
faz('clica("Curto")', resp=['2'], dados=[11]); confere('PV curto', ev('sheet.PV'), 18); confere('DV', dv(), 3)
confere('rolagem DV', ev('ROLAGENS[#ROLAGENS]').startswith('2d6+4'), True)
faz('clica("Curto")', resp=['9']); confere('DV demais', '0 a 3' in aviso(), True)
L.execute('for _,c in ipairs(NDB.getChildNodes(sheet.contadores)) do if c.name=="Sorte" then c.valCur=1 end end')
estado = ficha()
# reimportar com Atualizar mantém a sessão; com Substituir usa o arquivo; Desfazer volta
faz('clica("Colar")', resp=[1])
confere('PV mantido', ev('sheet.PV'), 18); confere('DV mantido', dv(), 3); confere('espaços mantidos', ev('Aedrim.textoEspacos(sheet,1)'), '1 de 4')
confere('retrato', ev('sheet.imagens.aparencia'), 'http://x/y.png'); confere('olhos', ev('sheet.caracteristicas.olhos'), 'verdes')
confere('anotações ricas', ev('sheet.outros.anotacoes2'), 'rico'); confere('contadores', ev('#NDB.getChildNodes(sheet.contadores)'), 2)
faz('clica("Colar")', resp=[2]); confere('PV do arquivo', ev('sheet.PV'), '27'); confere('retrato 2', ev('sheet.imagens.aparencia'), 'http://x/y.png')
# o XML simples não mexe nos contadores do jogador; o <database> antigo troca a ficha inteira
confere('contadores ao substituir', ev('#NDB.getChildNodes(sheet.contadores)'), 2 if '<fichaAedrim' in xml else 1)
faz('clica("Desfazer")', resp=[True]); confere('desfeito PV', ev('sheet.PV'), 18); confere('desfeito cont.', ev('#NDB.getChildNodes(sheet.contadores)'), 2)
faz('clica("Desfazer")'); confere('nada a desfazer', 'Não há' in aviso(), True)
faz('clica("Colar")', resp=[False]); confere('cancelar', ev('sheet.PV'), 18)
G.CLIP = '<database nome="x"'; faz('clica("Colar")')  # cortado antes do ">" 
G.CLIP = xml[:len(xml) // 2]; faz('clica("Colar")', resp=[2]); confere('XML cortado volta', ev('sheet.PV'), 18); confere('avisa', 'voltou ao que era' in aviso(), True)
G.CLIP = 'PK\x03\x04'; faz('clica("Colar")'); confere('zip', '.zip' in aviso(), True)
# descanso longo
L.execute('sheet.concentracao="Névoa"; sheet.testesContraMorte={f0=true}')
faz('clica("Longo")', resp=[True])
confere('PV cheio', ev('sheet.PV'), 27); confere('espaços', ev('Aedrim.textoEspacos(sheet,1)'), '4 de 4'); confere('DV +2', dv(), 5)
confere('testes', ev('sheet.testesContraMorte'), None); confere('Sorte cheia', ev('(function() for _,c in ipairs(NDB.getChildNodes(sheet.contadores)) do if c.name=="Sorte" then return math.floor(c.valCur) end end end)()'), 3)
# XP
faz('clica("XP")', resp=['7600']); confere('xp', ev('sheet.experiencia.valor'), '14100/14000'); confere('avisa nível', 'nível 6' in aviso(), True)
faz('clica("Resumo")'); confere('resumo', 'PV 27/27' in ev('CHAT[#CHAT]'), True)
# multiclasse e Bruxo
for c, n in (('Guerreiro 3 / Mago 2 (Evocação)', 5), ('Druida dos esporos', 5), ('Mago 20', 20)):
    G.C = c; confere(c, ev('Aedrim.nivel({classeENivel=C, DadosDeVida="5d6"})'), n)
confere('tipos', ev('table.concat(Aedrim.tiposDV({DadosDeVida="5d10 + 2d6"}),",")'), '10,6')
L.execute('sheet.classeENivel="Bruxo 5"; sheet.magias.espacosGastos1="2"; ')
faz('clica("Curto")', resp=['0']); confere('pacto', ev('Aedrim.textoEspacos(sheet,1)'), '4 de 4')
L.execute('sheet.classeENivel="Mago 5 (Evocação)"')
# ida para o site
faz('Aedrim.aplicaDano(sheet, 6)', 'clica("Copiar")')
open(saida, 'w', encoding='utf-8').write(G.CLIP)
L.execute('form:destroy()')
print(ok, 'conferências passaram')
