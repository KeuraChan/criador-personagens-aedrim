"""Testa a ficha: monta o formulário com o SDK real e clica nos botões.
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
faz('clica("Temp")', resp=['5']); confere('temp', ev('sheet.PVTemporario'), 5)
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
# as contas da ficha não mudam o que o site mandou
faz('dispara(form.aedLinkContas)', 'dispara(form)', 'dispara(form.aedLinkCabeca)', 'dispara(form.aedLinkMorte)')
confere('arcanismo', ev('sheet.pericias.bonusarcanismostr'), '+6')
confere('CA', ev('math.floor(sheet.CA)'), 12); confere('CD', ev('sheet.magias.cdDaMagia'), 14); confere('ataque', ev('sheet.magias.bonusAtaqueSTR'), '+6')
confere('cabeçalho', ev('form.aedCabTitulo:getText()'), 'Teste & Cia'); confere('PV no cabeçalho', ev('form.aedValMedPV:getText()'), '%d/27' % float(ev('sheet.PV')))
# proficiências: o clique muda o grau e as contas acompanham
faz('dispara(form.aedProf_arcanismo)', 'dispara(form.aedLinkContas)'); confere('especialização', ev('sheet.pericias.bonusarcanismostr'), '+9'); confere('marca', ev('form.aedProf_arcanismo:getText()'), '★')
faz('dispara(form.aedProf_arcanismo)', 'dispara(form.aedLinkContas)'); confere('metade', ev('sheet.pericias.bonusarcanismostr'), '+4')
faz('dispara(form.aedProf_arcanismo)', 'dispara(form.aedProf_arcanismo)', 'dispara(form.aedLinkContas)'); confere('volta', ev('sheet.pericias.bonusarcanismostr'), '+6')
faz('dispara(form.aedProfSalva_forca)', 'dispara(form.aedLinkContas)'); confere('resistência', ev('sheet.resistencias.bonusforcastr'), '+3')  # -1 + 3 + bônus 1
faz('dispara(form.aedProfSalva_forca)', 'dispara(form.aedLinkContas)')
faz('dispara(form.aedAtrPeratletismo)', 'dispara(form.aedLinkContas)', resp=[1, 4]); confere('outro atributo', ev('sheet.pericias.bonusatletismostr'), '+3')
faz('dispara(form.aedAtrPeratletismo)', 'dispara(form.aedLinkContas)', resp=[1, 7]); confere('sem outro atributo', ev('sheet.pericias.bonusatletismostr'), '-1')
# todas as abas abrem e só uma fica visível
for aba in ('Combate', 'Magias', 'Tracos', 'Inventario', 'Historia', 'Site', 'Personagem'):
    faz(f'dispara(form.aedAba{aba})')
    confere('aba ' + aba, ev('(function() local n=0; for _,a in ipairs({"Personagem","Combate","Magias","Tracos","Inventario","Historia","Site"}) do if form["aedPagina"..a]:getVisible() then n=n+1 end end; return n end)()'), 1)
    confere('visível ' + aba, ev(f'form.aedPagina{aba}:getVisible()'), True)
# rolagens: cada botão chama a função oficial certa
L.execute('''LANCES={}; common.onClick=function(no,f,args,hk,direto) assert(no,"sem ficha")
  for n,g in pairs(common) do if g==f then LANCES[#LANCES+1]=n..":"..tostring(args and (args.field or (args.item or args.magia).nome)) end end end
  function dispara2(c) local n=0; for _,e in pairs(rrpgObjs.events.eventsOfObjects[c]) do e.funcCallback() n=n+1 end assert(n==2) end''')
def lance(ctrl, esperado):
    L.execute(f'dispara2({ctrl})'); confere(ctrl, ev('LANCES[#LANCES]'), esperado)
lance('form.aedRolaforca', 'rolaPericia:forca'); lance('form.aedSalvacarisma', 'rolaPericia:resistencias.carisma'); lance('form.aedNomePerpercepcao', 'rolaPericia:pericias.percepcao')
faz('clica("Iniciativa")'); confere('iniciativa', ev('LANCES[#LANCES]'), 'rolaIniciativa:nil')
faz('clica("Morte")'); confere('morte com PV', 'só vale com 0 PV' in aviso(), True)
faz('dispara(form.aedMorte_f1)'); confere('falha marcada', ev('sheet.testesContraMorte.f1'), True); L.execute('sheet.testesContraMorte=nil')
# itens das listas
for arq in ('itemAtaque', 'itemDefesa', 'itemMagia', 'itemOpcao', 'itemRecurso'): m.require(arq + '.lfm.lua')
L.execute('''function item(nome, no) local f=_G[nome].new(); f:setNodeObject(no)
  for _,e in pairs(rrpgObjs.events.eventsOfObjects[f] or {}) do e.funcCallback() end
  for k,c in pairs(f) do if type(k)=="string" and k:find("^aedLink") then dispara(c) end end; return f end''')
L.execute('A=NDB.getChildNodes(sheet.equipamentos.ataques)[1]; A.propriedades="Leve, Duas Mãos"; fa=item("frmAedAtaque",A)'); lance('fa.aedRolaAtaque', 'rolaAtaque:Adaga')
confere('propriedade', ev('common.armaTemPropriedade(A,"Duas Mãos")'), True); L.execute('A.propriedades="Acuidade"; dispara(fa.aedLinkProp)'); confere('propriedade tirada', ev('common.armaTemPropriedade(A,"Duas Mãos")'), None)
L.execute('M=NDB.getChildNodes(sheet.magias.magias.nivel1)[1]; fm=item("frmAedMagia",M)'); lance('fm.aedLanca', 'rolaMagia:Névoa'); confere('círculo', ev('M.nivel'), 1); confere('sem dano', ev('M.damageType'), 'Sem dano')
L.execute('D=NDB.createChildNode(sheet.equipamentos.defesas,"item"); D.nome="Cota"; D.typeEnum="heavyArmor"; D.caBonus="+6"; fd=item("frmAedDefesa",D)')
faz('dispara(fd.aedEmUso)', 'dispara(fd.aedLinkCA)', 'dispara(form.aedLinkContas)'); confere('CA com armadura', ev('math.floor(sheet.CA)'), 16 + ev('math.floor(NDB.getChildNodes(sheet.equipamentos.defesas)[1].caBonus)'))
L.execute('NDB.deleteNode(D)'); faz('Aedrim.somaDefesas(sheet)', 'dispara(form.aedLinkContas)'); confere('CA de volta', ev('math.floor(sheet.CA)'), 12)
L.execute('CH0=#CHAT; R=NDB.createChildNode(sheet.contadores,"item"); Aedrim.novoRecurso(R); R.name="Sorte"; R.valMax=3; common.getMesa().activeChat.enviarAcao=function(_,t) CHAT[#CHAT+1]=t end; fr=item("frmAedRecurso",R)')
confere('nome repetido', ev('R.name ~= "Sorte" or NDB.getChildNodes(sheet.contadores)[2].name ~= "Sorte"'), True)
faz('dispara(fr.aedDevolve)', 'dispara(fr.aedLinkUsos)'); confere('recuperou', ev('CHAT[#CHAT]').startswith('recuperou 1'), True)
faz('dispara(fr.aedGasta)', 'dispara(fr.aedGasta)', 'dispara(fr.aedGasta)', 'dispara(fr.aedLinkUsos)'); confere('gastou', ev('CHAT[#CHAT]').startswith('gastou 2'), True); confere('não passa de zero', ev('R.valCur'), 0)
L.execute('NDB.deleteNode(R)')
L.execute('O=NDB.createChildNode(A,"x"); fo=item("frmAedOpcao",O)'); faz('dispara(fo.aedLigada)', 'dispara(fo.aedLinkLigada)'); confere('opção ligada', ev('fo.aedLigada:getText()'), '●'); L.execute('NDB.deleteNode(O)')
faz('clica("RicoNotas")', 'dispara(form.aedLinkRicoNotas)'); confere('editor rico', ev('form.aedRicoNotas:getVisible()'), True); confere('texto simples some', ev('form.aedTxtNotas:getVisible()'), False)
# ida para o site
faz('Aedrim.aplicaDano(sheet, 6)', 'clica("Copiar")')
open(saida, 'w', encoding='utf-8').write(G.CLIP)
L.execute('form:destroy()')
print(ok, 'conferências passaram')
