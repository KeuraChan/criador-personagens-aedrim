"""Testa a ficha: monta o formulário com o SDK real e clica nos botões.
Uso: python3 testa_ficha.py pasta-do-rpk-extraido ficha-do-site.xml saida.xml   (precisa de: pip install lupa)"""
import os
import re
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
  local chat={enviarMensagem=function(_,t) CHAT[#CHAT+1]=t end, rolarDados=function(_,d,t,cb) ROLAGENS[#ROLAGENS+1]=d.." | "..t; local d=table.remove(DADOS,1); if type(d)=="number" then d={resultado=d} end; cb(d) end}
  BARRAS={}; VALOR={27,10,0,5}; local function jog(l,m) return {login=l, isMestre=m, getBarValue=function(_,i) return VALOR[i] end, requestSetBarValue=function(_,i,a,b) BARRAS[#BARRAS+1]="J"..i.." "..tostring(a).."/"..tostring(b) end} end
  NOVOJOG=jog; EU=jog("eu"); PERSONAGEM={dono=EU, asyncUpdate=function(_,t) for i=0,3 do if t["bar"..i.."Val"] then BARRAS[#BARRAS+1]="P"..(i+1).." "..t["bar"..i.."Val"].."/"..tostring(t["bar"..i.."Max"]) end end end}; MESA={activeChat=chat, chat=chat, meuJogador=EU}
  common.getMesa=function() return MESA end; common.getPersonagem=function() return PERSONAGEM end
  ESPERA={}; function setTimeout(f) ESPERA[#ESPERA+1]=f end; function passaTempo() local e=ESPERA; ESPERA={}; for _,f in ipairs(e) do f() end end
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
def dv(d=6, total=5): return total - int(ev(f'sheet.dadosVidaGastos and sheet.dadosVidaGastos.d{d} or "0"'))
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
L.execute('sheet.contadores=sheet.contadores or {}; local c=NDB.createChildNode(sheet.contadores,"item"); c.name="Sorte"; c.valMax=3; c.valCur=3; c["resetsDescanso Longo"]="Completa"')
# dano: temporários primeiro, concentração
faz('clica("Temp")', resp=['5']); confere('temp', ev('sheet.PVTemporario'), 5)
L.execute('sheet.concentracao="Névoa"')
faz('clica("aedBtnDano")', resp=['8', 1], dados=[12])
confere('PV após dano', ev('sheet.PV'), 24); confere('temp após dano', ev('sheet.PVTemporario'), 0)
confere('mantém', ev('sheet.concentracao'), 'Névoa')
confere('rolagem', ev('ROLAGENS[#ROLAGENS]').startswith('1d20+2 | Concentração em Névoa, CD 10'), True)
faz('clica("aedBtnDano")', resp=['1', 1], dados=[4]); confere('perde', ev('sheet.concentracao'), None)
# concentração com vantagem e desvantagem: dos dois d20 só um conta (mod. +2)
DOIS = lambda a, b: L.table_from({'resultado': a + b + 2, 'ops': L.table_from([L.table_from({'resultados': L.table_from([a, b])})])})
for modo, fica in ((2, 'Névoa'), (3, None)):
    L.execute('sheet.concentracao="Névoa"; sheet.PV=20')
    faz('Aedrim.aplicaDano(sheet, 2)', resp=[modo], dados=[DOIS(15, 3)]); confere('modo %d' % modo, ev('sheet.concentracao'), fica)
    confere('rola dois', ev('ROLAGENS[#ROLAGENS]').startswith('2d20+2 | Concentração'), True)
L.execute('sheet.concentracao="Névoa"'); faz('Aedrim.aplicaDano(sheet, 2)', resp=[False]); confere('cancelar mantém', ev('sheet.concentracao'), 'Névoa')
# /hp: sai uma vez, para o dono; o PV digitado para baixo conta como dano
def comandos(): return [c for c in ev('table.concat(CHAT,"\\n")').split('\n') if c.startswith('/')]
L.execute('CHAT={}; passaTempo(); function digita(v) local a=sheet.PV; sheet.PV=v; dispara(form.aedAvisaPV, "PV", a, v) end')
faz('digita("1")', 'digita("15")', 'passaTempo()', resp=[1], dados=[4]); confere('/hp', comandos(), ['/hp =15']); confere('digitado testa', ev('sheet.concentracao'), None)
faz('digita("18")', 'passaTempo()'); confere('cura digitada', comandos()[-1], '/hp =18')
L.execute('sheet.concentracao="Névoa"')
faz('A0=sheet.PV; Aedrim.aplicaDano(sheet, 3)', 'dispara(form.aedAvisaPV, "PV", A0, sheet.PV)', 'passaTempo()', resp=[1], dados=[20]); confere('botão não testa duas vezes', comandos()[-1], '/hp =15')
faz('digita("")', 'passaTempo()'); confere('PV vazio não manda', len(comandos()), 3)
faz('digita("0")', 'passaTempo()'); confere('0 PV', (comandos()[-1], ev('sheet.concentracao')), ('/hp =0', None))
L.execute('MESA.meuJogador=NOVOJOG("mestre",true)'); faz('digita("16")', 'passaTempo()'); confere('mestre', comandos()[-1], '/hp eu =16')
L.execute('MESA.meuJogador=NOVOJOG("outro")'); faz('digita("17")', 'passaTempo()'); confere('outro jogador não manda', len(comandos()), 5)
L.execute('MESA.meuJogador=EU; EU.personagemPrincipal=9; common.isMainChar=function() return false end'); faz('digita("18")', 'passaTempo()'); confere('não é o principal', len(comandos()), 5)
L.execute('EU.personagemPrincipal=nil; M0=common.getMesa; common.getMesa=function() return nil end'); faz('digita("19")', 'passaTempo()'); L.execute('common.getMesa=M0'); confere('fora da mesa', len(comandos()), 5)
faz('dispara(form.aedAvisaXP)', 'passaTempo()'); confere('/xp', comandos()[-1], '/xp =6500')
# barras: atual e máximo; a do XP é a que o /xp mudou
def barras(): r = ev('table.concat(BARRAS,"|")'); L.execute('BARRAS={}'); return r
L.execute('passaTempo()'); barras()
faz('digita("12")', 'passaTempo()'); confere('PV e máximo', barras(), 'P1 12/27|J1 12/27')
faz('sheet.PVMax="30"', 'dispara(form.aedAvisaPVMax)', 'passaTempo()'); confere('só o máximo', barras(), 'P1 12/30|J1 12/30')
# ajuste do PV máximo: soma, tira ou troca o máximo sem mexer no original
def ajusta(v, resp=()): faz(f'(function() local a=sheet.PVMaxAjuste; sheet.PVMaxAjuste={v}; dispara(form.aedAvisaAjuste, "PVMaxAjuste", a, sheet.PVMaxAjuste) end)()', 'passaTempo()', 'passaTempo()', 'dispara(form.aedLinkCabeca)', resp=resp)
L.execute('CONC0=sheet.concentracao; sheet.concentracao="Névoa"; barras_=nil')
ajusta('"+5"'); confere('ajuste na barra', (barras(), ev('sheet.PVMax'), ev('form.aedValMedPV:getText()'), ev('form.aedRotPV:getText()')), ('P1 12/35|J1 12/35', '30', '12/35', 'PV (máx. 35)'))
faz('Aedrim.aplicaCura(sheet, 99)', 'dispara(form.aedAvisaPV, "PV", 12, sheet.PV)', 'passaTempo()'); confere('cura até o ajustado', (ev('math.floor(sheet.PV)'), barras()), (35, 'P1 35/35|J1 35/35'))
ajusta('nil'); confere('sem ajuste volta ao original', (ev('math.floor(sheet.PV)'), barras().split('|')[-1], ev('form.aedValMedPV:getText()'), ev('form.aedRotPV:getText()'), ev('sheet.concentracao')), (30, 'J1 30/30', '30/30', 'Pontos de vida', 'Névoa'))
confere('leitura do ajuste', [ev(f'Aedrim.pvMaximo(sheet,"{t}")') for t in ('', '5', '+5', '-10', ' - 10 ', '−10', '=40', '-99', 'x')], [30, 35, 35, 20, 20, 20, 40, 0, 30])
ajusta('"-10"'); confere('máximo menor', (ev('math.floor(sheet.PV)'), barras().split('|')[-1]), (20, 'J1 20/20')); ajusta('""'); confere('volta sem curar', (ev('math.floor(sheet.PV)'), barras()), (20, 'P1 20/30|J1 20/30'))
ajusta('"=40"'); barras(); L.execute('D9=NDB.newMemNodeDatabase(); X9=require("xml-aedrim.lua"); X9.importa(D9,X9.exporta(sheet),false)'); confere('ajuste no XML', (ev('D9.PVMaxAjuste'), ev('D9.PVMax')), ('=40', '30'))
L.execute('A9=NDB.newMemNodeDatabase(); NDB.importXML(A9,NDB.exportXML(sheet)); A9.concentracao=nil'); faz('Aedrim.aplicaDescansoLongo(A9)'); confere('descanso longo até o ajustado', ev('math.floor(A9.PV)'), 40)
L.execute('sheet.PVMaxAjuste=nil; sheet.PV=12; sheet.concentracao=CONC0')
N = len(comandos()); faz('sheet.barraXPAchada=nil; dispara(form.aedAvisaXP)', 'passaTempo()', 'VALOR[3]=6500', 'passaTempo()'); confere('acha a barra', (barras(), ev('sheet.barraXPAchada')), ('P3 6500/14000|J3 6500/14000', 3))
faz('sheet.experiencia.valor="7.000"', 'dispara(form.aedAvisaXP)', 'passaTempo()'); confere('com ponto e sem máximo', (barras(), comandos()[-1]), ('P3 7000/14000|J3 7000/14000', '/xp =7000'))
faz('sheet.barraXPAchada=nil; VALOR={7000,7000,7000,1}; dispara(form.aedAvisaXP)', 'passaTempo()', 'passaTempo()'); confere('na dúvida não grava', barras(), '')
faz('sheet.barraXP="2"; sheet.barraPV="4"', 'clica("MandaBarras")'); confere('escolhidas', barras(), 'P4 12/30|J4 12/30|P2 7000/14000|J2 7000/14000')
N = len(comandos()); faz('sheet.barraXP="nao"; sheet.barraPV="nao"', 'clica("MandaBarras")'); confere('não enviar', (barras(), len(comandos())), ('', N))
L.execute('sheet.barraXP=nil; sheet.barraPV=nil; I0=common.isMainChar; common.isMainChar=function() return false end; EU.personagemPrincipal=9'); faz('digita("13")', 'passaTempo()'); confere('ficha guardada: só a barra dela', barras(), 'P1 13/30')
L.execute('EU.personagemPrincipal=nil; MESA.meuJogador=NOVOJOG("outro")'); faz('clica("MandaBarras")'); confere('sem permissão', (barras(), 'mestre' in aviso()), ('', True)); L.execute('MESA.meuJogador=EU; sheet.PVMax="27"; sheet.experiencia.valor="6500/14000"')
L.execute('CHAT={}; sheet.PV=24; sheet.concentracao=nil')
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
confere('anotações ricas', ev('sheet.outros.anotacoes2'), 'rico'); confere('contadores', ev('#NDB.getChildNodes(sheet.contadores)'), 1)
faz('clica("Colar")', resp=[2]); confere('PV do arquivo', ev('sheet.PV'), '27'); confere('retrato 2', ev('sheet.imagens.aparencia'), 'http://x/y.png')
# o XML simples não mexe nos contadores do jogador; o <database> antigo troca a ficha inteira
confere('contadores ao substituir', ev('sheet.contadores and #NDB.getChildNodes(sheet.contadores) or 0'), 1 if '<fichaAedrim' in xml else 0)
faz('clica("Desfazer")', resp=[True]); confere('desfeito PV', ev('sheet.PV'), 18); confere('desfeito cont.', ev('#NDB.getChildNodes(sheet.contadores)'), 1)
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
faz('clica("Curto")', resp=['0']); confere('curto não devolve espaço comum', ev('Aedrim.textoEspacos(sheet,1)'), '2 de 4'); L.execute('sheet.magias.espacosGastos1="0"')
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
for aba in ('Combate', 'Magias', 'Tracos', 'Inventario', 'Historia', 'Anotacoes', 'Site', 'Personagem'):
    faz(f'dispara(form.aedAba{aba})')
    confere('aba ' + aba, ev('(function() local n=0; for _,a in ipairs({"Personagem","Combate","Magias","Tracos","Inventario","Historia","Anotacoes","Site"}) do if form["aedPagina"..a]:getVisible() then n=n+1 end end; return n end)()'), 1)
    confere('visível ' + aba, ev(f'form.aedPagina{aba}:getVisible()'), True)
# rolagens: cada botão chama a função oficial certa
L.execute('''LANCES={}; common.onClick=function(no,f,args,hk,direto) assert(no,"sem ficha")
  for n,g in pairs(common) do if g==f then LANCES[#LANCES+1]=n..":"..tostring(args and (args.field or (args.item or args.magia).nome)) end end end
  function dispara2(c) local n=0; for _,e in pairs(rrpgObjs.events.eventsOfObjects[c]) do e.funcCallback() n=n+1 end assert(n==2) end''')
def lance(ctrl, esperado):
    L.execute(f'dispara2({ctrl})'); confere(ctrl, ev('LANCES[#LANCES]'), esperado)
lance('form.aedRolaforca', 'rolaPericia:forca'); lance('form.aedSalvacarisma', 'rolaPericia:resistencias.carisma'); lance('form.aedNomePerpercepcao', 'rolaPericia:pericias.percepcao'); lance('form.aedRolaPerpercepcao', 'rolaPericia:pericias.percepcao')
lance('form.aedBtnIniciativa', 'rolaIniciativa:nil')
faz('clica("Morte")'); confere('morte com PV', 'só vale com 0 PV' in aviso(), True)
faz('dispara(form.aedMorte_f1)'); confere('falha marcada', ev('sheet.testesContraMorte.f1'), True); L.execute('sheet.testesContraMorte=nil')
# itens das listas
for arq in ('itemAtaque', 'itemDefesa', 'itemEfeito', 'itemMagia', 'itemOpcao', 'itemOpcaoRapida', 'itemTesouro', 'itemRecurso', 'itemSecundaria'): m.require(arq + '.lfm.lua')
L.execute('''function item(nome, no) local f=_G[nome].new(); f:setNodeObject(no)
  for _,e in pairs(rrpgObjs.events.eventsOfObjects[f] or {}) do e.funcCallback() end
  for k,c in pairs(f) do if type(k)=="string" and k:find("^aedLink") then dispara(c) end end; return f end''')
L.execute('A=NDB.getChildNodes(sheet.equipamentos.ataques)[1]; A.propriedades="Leve, Duas Mãos"; fa=item("frmAedAtaque",A)'); lance('fa.aedRolaAtaque', 'rolaAtaque:Adaga')
confere('propriedade', ev('common.armaTemPropriedade(A,"Duas Mãos")'), True); L.execute('A.propriedades="Acuidade"; dispara(fa.aedLinkProp)'); confere('propriedade tirada', ev('common.armaTemPropriedade(A,"Duas Mãos")'), None)
L.execute('M=NDB.getChildNodes(sheet.magias.magias.nivel1)[1]; fm=item("frmAedMagia",M)'); L.execute('CH1=Dialogs.choose; Dialogs.choose=function(p,o,cb) cb(true,#o,o[#o]) end'); lance('fm.aedLanca', 'rolaMagia:Névoa'); L.execute('Dialogs.choose=CH1'); confere('círculo', ev('M.nivel'), 1); confere('sem dano', ev('#Aedrim.rolagensDaMagia(M,1)'), 0)
L.execute('D=NDB.createChildNode(sheet.equipamentos.defesas,"item"); D.nome="Cota"; D.typeEnum="heavyArmor"; D.caBonus="+6"; fd=item("frmAedDefesa",D)')
faz('dispara(fd.aedEmUso)', 'dispara(fd.aedLinkCA)', 'dispara(form.aedLinkContas)'); confere('CA com armadura', ev('math.floor(sheet.CA)'), 16 + ev('math.floor(NDB.getChildNodes(sheet.equipamentos.defesas)[1].caBonus)'))
L.execute('NDB.deleteNode(D)'); faz('Aedrim.somaDefesas(sheet)', 'dispara(form.aedLinkContas)'); confere('CA de volta', ev('math.floor(sheet.CA)'), 12)
# armaduras: cada tipo tem a sua conta, só uma vestida por vez, e a defesa pronta do site sai de cena
def ca(): return ev('math.floor(sheet.CA)')
def poe_des(v): faz(f'sheet.atributos.destreza={v}', 'dispara(form.aedLinkContas)')
L.execute('''LISTA={append=function() return NDB.createChildNode(sheet.equipamentos.defesas,"item") end}
  function defesa(nome) for _,d in ipairs(NDB.getChildNodes(sheet.equipamentos.defesas)) do if d.nome==nome then return d end end end''')
poe_des(18)  # Destreza +4
for i, nome, total, conta in ((4, 'Armadura de couro batido', 16, 'Armadura de couro batido 12 + Destreza 4 = 16'), (6, 'Camisão de malha', 15, 'Camisão de malha 13 + Destreza 2 (máximo) = 15'),
                              (11, 'Cota de malha', 16, 'Cota de malha 16 = 16')):
    faz('Aedrim.novaArmadura(sheet, LISTA)', resp=[i])
    if i > 4: confere('segunda armadura entra guardada', ev(f'defesa("{nome}").active'), None); faz(f'Aedrim.usaDefesa(defesa("{nome}"))')
    faz('dispara(form.aedLinkContas)'); confere(nome, ca(), total); confere('conta', ev('sheet.caConta'), conta)
confere('só uma vestida', ev('(function() local n=0; for _,d in ipairs(NDB.getChildNodes(sheet.equipamentos.defesas)) do if d.active then n=n+1 end end; return n end)()'), 1)
faz('Aedrim.novoEscudo(sheet, LISTA)', 'dispara(form.aedLinkContas)'); confere('com escudo', ca(), 18); confere('conta', ev('sheet.caConta'), 'Cota de malha 16 + Escudo 2 = 18')
poe_des(8); confere('pesada ignora Destreza negativa', ca(), 18)
faz('Aedrim.usaDefesa(defesa("Camisão de malha"))', 'dispara(form.aedLinkContas)'); confere('média com -1', ca(), 14); confere('conta', ev('sheet.caConta'), 'Camisão de malha 13 - Destreza 1 + Escudo 2 = 14')
L.execute('fd=item("frmAedDefesa",defesa("Camisão de malha"))'); poe_des(18)
faz('dispara(fd.aedTipo_lightArmor)', 'dispara(form.aedLinkContas)'); confere('trocar para leve', ca(), 19)
faz('dispara(fd.aedTipo_heavyArmor)', 'dispara(form.aedLinkContas)'); confere('trocar para pesada', ca(), 15)
faz('defesa("Camisão de malha").caBonus="14"', 'dispara(fd.aedLinkCA)', 'dispara(form.aedLinkContas)'); confere('CA digitada', ca(), 16)
faz('defesa("Camisão de malha").caBonus="+4"', 'dispara(fd.aedLinkCA)', 'dispara(form.aedLinkContas)'); confere('modo antigo', ca(), 16)
faz('Aedrim.tipoDaDefesa(defesa("Camisão de malha"))'); confere('modo antigo convertido', ev('defesa("Camisão de malha").caBonus'), '14')
faz('dispara(fd.aedEmUso)', 'dispara(form.aedLinkContas)'); confere('sem armadura', ca(), 16); confere('conta', ev('sheet.caConta'), '10 + Destreza 4 + Escudo 2 = 16')
faz('Aedrim.novaArmadura(sheet, LISTA)', resp=[False]); faz('Aedrim.novaArmadura(sheet, LISTA)', 'dispara(form.aedLinkContas)', resp=[1]); confere('em branco', ca(), 16)
# sem armadura: a Constituição entra na conta e acompanha o atributo; vestir armadura desliga, e vice-versa
faz('Aedrim.novaOutraDefesa(sheet, LISTA)', 'sheet.atributos.constituicao=16', 'dispara(form.aedLinkContas)', resp=[5]); confere('bárbaro', ca(), 19); confere('conta', ev('sheet.caConta'), '10 + Destreza 4 + Escudo 2 + Defesa sem armadura 3 = 19')
faz('sheet.atributos.constituicao=18', 'dispara(form.aedLinkContas)'); confere('Constituição nova', ca(), 20)
faz('Aedrim.usaDefesa(defesa("Cota de malha"))', 'dispara(form.aedLinkContas)'); confere('armadura desliga', ca(), 18)
faz('Aedrim.novaOutraDefesa(sheet, LISTA)', 'dispara(form.aedLinkContas)', resp=[8]); confere('Armadura Arcana guardada', ca(), 18)
faz('Aedrim.usaDefesa(defesa("Armadura Arcana"))', 'dispara(form.aedLinkContas)'); confere('Armadura Arcana', ca(), 19)
faz('Aedrim.novaOutraDefesa(sheet, LISTA)', resp=[1]); L.execute('AN=NDB.getChildNodes(sheet.equipamentos.defesas); AN=AN[#AN]; LIGADO=AN.active; AN.nome="Anel"; AN.caBonus="+1"; fa2=item("frmAedDefesa",AN)')
confere('em branco já entra em uso', ev('LIGADO'), True)
faz('dispara(fa2.aedLinkCA)', 'dispara(form.aedLinkContas)'); confere('anel soma com tudo', ca(), 20)
confere('Outro só tem furtividade', (ev('fa2.aedMarcaDef:getVisible()'), ev('fa2.aedMarcaDefTexto:getText()')), (True, 'Desv. furtividade')); L.execute('fes=item("frmAedDefesa",defesa("Escudo")); dispara(fes.aedLinkMarcas)'); confere('escudo sem o botão de furtividade', ev('fes.aedMarcaDef:getVisible()'), False); faz('dispara(fa2.aedMarcaDef)', 'dispara(form.aedLinkContas)'); confere('marcar furtividade não muda a CA', (ca(), ev('AN.penalidade'), ev('AN.semArmadura')), (20, True, None))
faz('AN.caBonus="13"', 'dispara(fa2.aedAvisaCA)', 'dispara(fa2.aedLinkCA)', 'dispara(form.aedLinkContas)'); confere('13 em Outro vale no lugar da armadura', (ca(), ev('defesa("Armadura Arcana").active')), (19, False))
faz('AN.caBonus="+12"', 'dispara(fa2.aedLinkCA)', 'dispara(form.aedLinkContas)'); confere('+12 em Outro continua bônus', ca(), 28); faz('AN.caBonus="13"', 'dispara(fa2.aedLinkCA)')
faz('Aedrim.usaDefesa(defesa("Cota de malha"))', 'dispara(form.aedLinkContas)'); confere('armadura desliga o 13', (ca(), ev('AN.active')), (18, False))
faz('sheet.atributos.constituicao=14', 'dispara(form.aedLinkContas)')
L.execute('for _,d in ipairs(NDB.getChildNodes(sheet.equipamentos.defesas)) do if d.nome=="Defesa calculada no criador" then d.active=true else NDB.deleteNode(d) end end; Aedrim.somaDefesas(sheet)'); poe_des(14); confere('CA do site de volta', ca(), 12)
L.execute('CH0=#CHAT; R=NDB.createChildNode(sheet.contadores,"item"); Aedrim.novoRecurso(R); R.name="Sorte"; R.valMax=3; common.getMesa().activeChat.enviarAcao=function(_,t) CHAT[#CHAT+1]=t end; fr=item("frmAedRecurso",R)')
confere('nome repetido', ev('R.name ~= "Sorte" or NDB.getChildNodes(sheet.contadores)[2].name ~= "Sorte"'), True)
faz('dispara(fr.aedDevolve)', 'dispara(fr.aedLinkUsos)'); confere('recuperou', ev('CHAT[#CHAT]').startswith('recuperou 1'), True)
faz('dispara(fr.aedGasta)', 'dispara(fr.aedGasta)', 'dispara(fr.aedGasta)', 'dispara(fr.aedLinkUsos)'); confere('gastou', ev('CHAT[#CHAT]').startswith('gastou 2'), True); confere('não passa de zero', ev('R.valCur'), 0)
# dados do recurso: rolam uma vez a cada uso gasto no −, e só nele
def gasta(rolagem, usos=2, botao='aedGasta'):
    L.execute(f'R.rolagem={rolagem}; R.valCur={usos}; R.valMax=3; NR=#ROLAGENS; NC=#CHAT; DADOS={{4,4}}'); faz(f'dispara(fr.{botao})', 'DADOS={}')
    return ev('#ROLAGENS-NR'), (ev('ROLAGENS[#ROLAGENS]') or '').split(' | ')[0] if ev('#ROLAGENS-NR') else None, ev('R.valCur')
confere('− rola os dados', gasta('"1d8 + 2"'), (1, '1d8+2', 1)); confere('com o nome do recurso', ev('R.name') in ev('ROLAGENS[#ROLAGENS]'), True)
confere('− com PROF', gasta('"1d6+PROF"')[:2], (1, '1d6+%d' % ev('math.floor(tonumber(sheet.bonusProficiencia) or 0)')))
confere('− sem dados', gasta('nil'), (0, None, 1)); confere('− com zero usos', gasta('"1d8"', 0), (0, None, 0)); confere('+ não rola', gasta('"1d8"', 1, 'aedDevolve'), (0, None, 2))
confere('número fixo vai ao chat', (gasta('"5"'), ev('CHAT[#CHAT]').endswith(': 5')), ((0, None, 1), True))
L.execute('NDB.deleteNode(R)')
# sobrepeso: limites calculados pela Força ou escritos à mão
L.execute('CG=NDB.newMemNodeDatabase(); CG.atributos={}; CG.atributos.forca=15; function carga(p,l,m,x) CG.weight=p; CG.cargaLeve=l; CG.cargaMaxima=m; CG.weightAdd=x; Aedrim.recalcula(CG, form); return CG.cargaEstado:match("^[^:.]+").."|"..form.aedRotCargaLeve:getText():gsub("^Carga leve:? ?","").."|"..form.aedRotCargaMaxima:getText():gsub("^Máxima:? ?","") end')
for args, quer in (('nil', 'Sem sobrepeso|37,5|75'), ('"37,5"', 'Sem sobrepeso|37,5|75'), ('"38"', 'Sobrecarga|37,5|75'), ('75.5', 'Acima da carga máxima|37,5|75'), ('"60", "50", "55"', 'Acima da carga máxima||'),
                   ('"60", "62"', 'Sem sobrepeso||75'), ('"60", "", ""', 'Sobrecarga|37,5|75'), ('"80", nil, nil, "10"', 'Sobrecarga|47,5|85')):
    confere('carga ' + args, ev(f'carga({args})'), quer)
confere('digitar carga refaz a conta', all(c in open(os.path.join(pasta, 'fichaAedrim.lfm'), encoding='utf-8').read().split('aedLinkContas')[1].split('</dataLink>')[0] for c in ("'weight'", "'cargaLeve'", "'cargaMaxima'")), True)
# tesouro
L.execute('TS=NDB.newMemNodeDatabase(); TS.equipamento={}; TS.equipamento.tesouros={}; function tesouro(n,q,v) local t=NDB.createChildNode(TS.equipamento.tesouros,"item"); t.nome=n; t.quantidade=q; t.valor=v; local f=item("frmAedTesouro",t); dispara(f.aedLinkTesouro); return TS.equipamento.tesouroTotal end')
for args, quer in (('"Rubi", "3", "50"', '150'), ('"Quadro", nil, "1.500 po"', '1650'), ('"Anel", "2", "5 pp"', '1651'), ('"Estátua", "1", "12,5"', '1663,5'), ('"Carta", nil, nil', '1663,5')):
    confere('tesouro ' + args, ev(f'tesouro({args})'), f'Tesouro: {quer} po')
L.execute('XX=require("xml-aedrim.lua"); TS.classeENivel="Mago 1"; TS.weight="12,5"; TS.cargaMaxima="90"; TX=XX.exporta(TS); T2=NDB.newMemNodeDatabase(); XX.importa(T2,TX,false)')
confere('tesouro e carga no XML', (ev('T2.equipamento.tesouroTotal'), ev('T2.weight'), ev('T2.cargaMaxima'), ev('T2.cargaLeve')), ('Tesouro: 1663,5 po', '12,5', '90', None))
L.execute('NDB.createChildNode(T2.equipamento.tesouros,"item").nome="Achado na sessão"; T2.weight="20"; XX.importa(T2,TX,true)'); confere('atualizar não apaga tesouro', ev('#NDB.getChildNodes(T2.equipamento.tesouros)'), 6)
L.execute('SEM=TX:gsub("<tesouros.-</tesouros>",""):gsub("<carga[^>]*>",""); T2.weight="33"; XX.importa(T2,SEM,false)'); confere('XML sem tesouro nem carga não mexe', (ev('#NDB.getChildNodes(T2.equipamento.tesouros)'), ev('T2.weight')), (6, '33'))
L.execute('XX.importa(T2,TX,false)'); confere('substituir usa o do arquivo', (ev('#NDB.getChildNodes(T2.equipamento.tesouros)'), ev('T2.weight')), (5, '12,5'))
# opções na linha do ataque
L.execute('AO=NDB.createChildNode(sheet.equipamentos.ataques,"item"); AO.nome="Espadão"; AO.optsAttack={}; fao=item("frmAedAtaque",AO); H0=_obj_getProp(fao.handle,"FormHeight"); OA=NDB.createChildNode(AO.optsAttack,"item"); OA.nome="Ataque Poderoso"; OA.ataque="-5"; OA.dano="+10"; NDB.createChildNode(AO.optsAttack,"item"); dispara(fao)')
confere('linha cresce com as opções', (ev('H0'), ev('_obj_getProp(fao.handle,"FormHeight")')), (106, 166))
L.execute('fop=item("frmAedOpcaoRapida",OA)'); confere('opção na linha', (ev('fop.aedOpNome:getText()'), ev('fop.aedOpConta:getText()'), ev('fop.aedLigada:getText()')), ('Ataque Poderoso', '-5 acerto · +10 dano', '○'))
faz('dispara(fop.aedPeca)', 'dispara(fop.aedLinkOpcao)'); confere('um clique liga', (ev('OA.habilitado'), ev('fop.aedLigada:getText()')), (True, '●'))
faz('dispara(fop.aedPeca)', 'dispara(fop.aedLinkOpcao)'); confere('outro desliga', (ev('OA.habilitado == true'), ev('fop.aedLigada:getText()')), (False, '○')); L.execute('NDB.deleteNode(AO)')
# recurso gasto pelo ataque e por cada opção marcada
L.execute('''RG=NDB.newMemNodeDatabase(); RG.contadores={}; function rec(n,v) local c=NDB.createChildNode(RG.contadores,"item"); c.name=n; c.valCur=v; c.valMax=9; return c end
  R1=rec("Flechas",5); R2=rec("Superioridade",1); RG.equipamentos={}; RG.equipamentos.ataques={}; AR=NDB.createChildNode(RG.equipamentos.ataques,"item"); AR.nome="Arco"; AR.ataque="+5"; AR.dano="1d8"; AR.municao="Flechas"
  AR.optsAttack={}; function opc(n,d,r,q) local o=NDB.createChildNode(AR.optsAttack,"item"); o.nome=n; o.dano=d; o.municao=r; o.qtMunicao=q; o.habilitado=true; return o end
  O1=opc("Flecha dupla","1d8","Flechas","2"); O2=opc("Manobra","1d6","Superioridade"); O3=opc("Desligada","1d4","Flechas","1"); O3.habilitado=false
  function atira() local n=#ROLAGENS; DADOS={}; for i=1,9 do DADOS[i]={resultado=10, ops={}} end; pcall(common.rolaAtaque, AR, "normal", {item=AR}, MESA.chat); return R1.valCur.."|"..R2.valCur end''')
confere('ataque e opções gastam, vazio gasta 1', ev('atira()'), '2|0')
L.execute('NA=#AVISOS'); confere('sem uso, a opção fica fora e o resto gasta', (ev('R1.valCur'), ev('(function() R1.valCur=5; return atira() end)()'), ev('#AVISOS - NA')), (2, '2|0', 1))
L.execute('O2.municao="Apagado"; R1.valCur=5; NA=#AVISOS; atira()'); confere('recurso apagado avisa', (ev('#AVISOS - NA'), 'não tem o recurso "Apagado"' in aviso()), (1, True))
L.execute('fo2=item("frmAedOpcao",O2); IT=fo2.aedCmbOpRecurso:getItems()'); confere('caixa com os recursos e o que sumiu', (ev('table.concat(IT,"|")'), ev('O2.municao')), ('|Flechas|Superioridade|Apagado', 'Apagado'))
L.execute('fo1=item("frmAedOpcaoRapida",O1)'); confere('card mostra o gasto', ev('fo1.aedOpNome:getText()'), 'Flecha dupla · gasta 2 Flechas'); L.execute('DADOS={}')
# dados soltos, nas três abas
for aba, d in [(a, d) for a in ('', 'Per', 'Mag') for d in (4, 6, 8, 10, 12, 20, 100)]:
    L.execute('local es,i=rrpgObjs.events.eventsOfObjects[form.aedDado%s],nil; for k in pairs(es) do i=math.min(i or k,k) end; DADOS={5}; es[i].funcCallback()' % f'{aba}{d}'); confere(f'd{aba}{d}', ev('ROLAGENS[#ROLAGENS]').startswith(f'1d{d} | '), True)
faz('Aedrim.rolaDado(sheet, 6, false)', resp=['3 + 2'], dados=[12]); confere('3d6+2', ev('ROLAGENS[#ROLAGENS]').startswith('3d6+2 | '), True)
faz('Aedrim.rolaDado(sheet, 6, false)', resp=['muitos']); confere('rolagem inválida avisa', 'Escreva algo como' in aviso(), True)
# "Pontos / Ki" da aba Magias (até a 1.10.7) vira recurso, sem perder nem repetir
L.execute('function PK(classe, valor, ja) local s=NDB.newMemNodeDatabase(); s.classeENivel=classe; s.magias={}; s.magias.spKi=valor; if ja then s.contadores={}; NDB.createChildNode(s.contadores,"item").name=ja end; Aedrim.migraPontos(s); Aedrim.migraPontos(s); local r=tostring(s.magias.spKi); for _,c in ipairs(NDB.getChildNodes(s.contadores)) do r=r.."|"..tostring(c.name).." "..tostring(c.valCur).."/"..tostring(c.valMax).." "..tostring(c["resetsDescanso Curto"]) end; return r end')
for args, quer in ((('"Monge 5", "5"'), 'nil|Pontos de Chi 5/5 Completa'), ('"Feiticeiro 7", "3/7"', 'nil|Pontos de Feitiçaria 3/7 Não Muda'), ('"Mago 3", 4', 'nil|Pontos / Ki 4/4 Não Muda'),
                   ('"Monge 5", "5", "Pontos de Chi"', '5|Pontos de Chi nil/nil nil'), ('"Mago 3", "0"', '0'), ('"Mago 3", nil', 'nil')):
    confere('pontos ' + args, ev(f'PK({args})'), quer)
L.execute('O=NDB.createChildNode(A,"x"); fo=item("frmAedOpcao",O)'); faz('dispara(fo.aedLigada)', 'dispara(fo.aedLinkLigada)'); confere('opção ligada', ev('fo.aedLigada:getText()'), '●'); L.execute('NDB.deleteNode(O)')
# conjurações secundárias: atributo próprio, magia ligada à fonte e ida e volta pelo XML
L.execute('LEVES={}; common.onClick=function(no,f,args) LEVES[#LEVES+1]=args end; subs=function(n) if sheet.magias[n]==nil then sheet.magias[n]={} end return sheet.magias[n] end; S=NDB.createChildNode(subs("secundarias"),"item"); Aedrim.novaSecundaria(S); S.nome="Iniciado"; fs=item("frmAedSecundaria",S)')
faz('sheet.atributos.carisma=16', 'dispara(form.aedLinkContas)'); confere('CD secundária', ev('math.floor(S.cd)'), 14); confere('ataque secundário', ev('S.ataqueSTR'), '+6')
faz('S.habilidade="sab"; S.cdExtra="1"', 'dispara(fs.aedLinkSec)'); confere('CD por Sabedoria', ev('math.floor(S.cd)'), 13); confere('ataque por Sabedoria', ev('S.ataqueSTR'), '+4')
faz('S.habilidade="fixo"; S.cdExtra="15"', 'dispara(fs.aedLinkSec)'); confere('CD fixa', ev('math.floor(S.cd)'), 15); confere('sem ataque', ev('S.ataqueSTR'), None)
faz('S.habilidade="sab"; S.cdExtra=nil', 'dispara(fs.aedLinkSec)')
faz('clica2=fs.aedBtnMagiaSec; dispara(clica2)', resp=['Raio Guiado', 2])
L.execute('MS=nil; for _,x in ipairs(NDB.getChildNodes(sheet.magias.magias.nivel1)) do if x.nome=="Raio Guiado" then MS=x end end; fm2=item("frmAedMagia",MS)')
confere('nome da fonte', ev('MS.origemNome'), 'Iniciado'); L.execute('Dialogs.choose=function(p,o,cb) cb(true,#o,o[#o]) end'); faz('Aedrim.conjura(MS,true)'); confere('usa o ataque da fonte', ev('LEVES[#LEVES].bonusAtaque'), '+4'); confere('usa a CD da fonte', ev('LEVES[#LEVES].cdDaMagia'), 12)
faz('Aedrim.conjura(M,true)'); confere('a principal não muda', ev('LEVES[#LEVES].bonusAtaque'), None); confere('CD principal', ev('sheet.magias.cdDaMagia'), 14); L.execute('Dialogs.choose=CH1')
faz('S.nome="Fada"', 'dispara(fs.aedLinkSec)'); confere('nome acompanha', ev('MS.origemNome'), 'Fada')
CONTA = '(function() local n=0; for _,x in ipairs(NDB.getChildNodes(sheet.magias.magias.nivel1)) do if x.nome=="Raio Guiado" and Aedrim.fonteDaMagia(x) then n=n+1 end end; return n*10+#NDB.getChildNodes(sheet.magias.secundarias) end)()'
faz('clica("Copiar")'); G.VOLTA = G.CLIP
for i in (1, 2): G.CLIP = xml; faz('clica("Colar")', resp=[i]); confere('site não apaga a secundária', ev(CONTA), 11)
L.execute('OUTRA=NDB.newMemNodeDatabase(); XX=require("xml-aedrim.lua"); XX.importa(OUTRA,VOLTA,false); OF=NDB.getChildNodes(OUTRA.magias.secundarias)[1]; Aedrim.recalcula(OUTRA)')
confere('vai no XML', ev('OF.nome'), 'Fada'); confere('e calcula lá', ev('OF.ataqueSTR'), '+4')
L.execute('S=NDB.getChildNodes(sheet.magias.secundarias)[1]; NDB.deleteNode(S); for _,x in ipairs(NDB.getChildNodes(sheet.magias.magias.nivel1)) do if x.nome=="Raio Guiado" then Aedrim.nomeiaOrigem(x); SEM=x.origemNome; TEM=Aedrim.fonteDaMagia(x); NDB.deleteNode(x) end end')
confere('fonte apagada volta à principal', ev('SEM == nil and TEM == nil'), True)
# bônus próprio de cada perícia, e o antigo bônus único dividido entre elas
faz('sheet.pericias.extraarcanismo="2"', 'dispara(form.aedLinkContas)'); confere('bônus da perícia', ev('sheet.pericias.bonusarcanismostr'), '+8')
faz('sheet.bonusHabilidades="1"', 'dispara(form.aedLinkContas)'); confere('bônus antigo soma', (ev('sheet.pericias.bonusarcanismostr'), ev('sheet.pericias.extrahistoria'), ev('sheet.bonusHabilidades')), ('+9', '+1', None))
G.CLIP = xml; faz('clica("Colar")', resp=[1]); confere('importar mantém o bônus', ev('sheet.pericias.extraarcanismo'), '+3')
faz('for k in pairs(NDB.getAttributes(sheet.pericias)) do if k:find("^extra") then sheet.pericias[k]=nil end end', 'dispara(form.aedLinkContas)'); confere('sem bônus', ev('sheet.pericias.bonusarcanismostr'), '+6')
# magia de concentração: marca automática pelo nome ou pela duração, à mão, e uma por vez
L.execute('C1=NDB.createChildNode(sheet.magias.magias.nivel1,"item"); C1.nome="Bênção"; fc1=item("frmAedMagia",C1); C2=NDB.createChildNode(sheet.magias.magias.nivel1,"item"); C2.nome="Minha Magia"; fc2=item("frmAedMagia",C2)')
for x in ('fc1', 'fc2'): faz(f'dispara({x}.aedLinkConc)')
confere('pelo nome', ev('C1.concentra'), 'sim'); confere('não pede', ev('C2.concentra'), None); confere('sem botão', ev('fc2.aedConcentrar:getVisible()'), False)
faz('dispara(fc2.aedPedeConc)', 'dispara(fc2.aedLinkConc)'); confere('à mão', ev('C2.concentra'), 'sim'); confere('com botão', ev('fc2.aedConcentrar:getVisible()'), True)
faz('dispara(fc1.aedConcentrar)'); confere('concentra', (ev('sheet.concentracao'), ev('C1.concentrando')), ('Bênção', True))
faz('dispara(fc2.aedConcentrar)'); confere('troca', (ev('sheet.concentracao'), ev('C1.concentrando'), ev('C2.concentrando')), ('Minha Magia', None, True))
faz('dispara(fc2.aedConcentrar)'); confere('para', (ev('sheet.concentracao'), ev('C2.concentrando')), (None, None))
faz('dispara(fc1.aedPedeConc)', 'dispara(fc1.aedLinkConc)'); confere('desmarca', ev('C1.concentra'), 'nao')
L.execute('NDB.deleteNode(C1); NDB.deleteNode(C2)')
# XML 2: armaduras, bônus de perícia, conjuração de talento
X2 = """<fichaAedrim versao="2"><personagem nome="Dois" classes="Guerreiro 1" xp="0"/><combate ca="19" pv="9" pvMax="9" proficiencia="+2"/>
<atributos for="16" des="16" con="14" int="10" sab="12" car="8"/><pericias><pericia id="furtividade" nivel="1" bonus="3"/></pericias>
<armaduras><defesa nome="Brunea" tipo="media" ca="14" emUso="1" furtividade="desvantagem"/><defesa nome="Escudo" tipo="escudo" ca="+2" emUso="1"/><defesa nome="Cota de malha" tipo="pesada" ca="16"/></armaduras>
<conjuracao><secundaria id="site-1" nome="Iniciado em Magia" habilidade="sab"/><magia nome="Bênção" nivel="1" concentra="sim" origem="site-1">x</magia></conjuracao></fichaAedrim>"""
if '<fichaAedrim' in xml:
    G.X2 = X2; L.execute('D2=NDB.newMemNodeDatabase(); XX=require("xml-aedrim.lua"); XX.importa(D2,X2,false); Aedrim.recalcula(D2); function defs(f) local r={}; for _,d in ipairs(NDB.getChildNodes(f.equipamentos.defesas)) do r[#r+1]=d.nome..(d.active and "*" or "").." "..tostring(d.caBonus) end return table.concat(r,", ") end')
    confere('CA do arquivo', (ev('math.floor(D2.CA)'), ev('defs(D2)')), (19, 'Brunea* 14, Escudo* +2, Cota de malha 16, Defesa calculada no criador* +1'))
    confere('bônus do arquivo', ev('D2.pericias.bonusfurtividadestr'), '+8')
    confere('talento', (ev('NDB.getChildNodes(D2.magias.magias.nivel1)[1].origemNome'), ev('NDB.getChildNodes(D2.magias.magias.nivel1)[1].concentra')), ('Iniciado em Magia', 'sim'))
    L.execute('Y2=XX.exporta(D2); D3=NDB.newMemNodeDatabase(); XX.importa(D3,Y2,false); Aedrim.recalcula(D3)')
    confere('ida e volta', (ev('math.floor(D3.CA)'), ev('defs(D3)'), ev('XX.exporta(D3)==Y2')), (19, ev('defs(D2)'), True))
    G.X2 = X2.replace('ca="19"', 'ca="18"'); L.execute('XX.importa(D3,X2,false)'); confere('sem diferença, sem ajuste', ev('defs(D3)'), 'Brunea* 14, Escudo* +2, Cota de malha 16')
    L.execute('for _,d in ipairs(NDB.getChildNodes(D3.equipamentos.defesas)) do d.active=(d.nome=="Cota de malha") end; NDB.getChildNodes(D3.magias.secundarias)[1].id="7"; Aedrim.somaDefesas(D3); Aedrim.recalcula(D3); XX.importa(D3,X2,true); Aedrim.recalcula(D3)')
    confere('atualizar respeita o que está em uso', (ev('math.floor(D3.CA)'), ev('defs(D3)')), (16, 'Brunea 14, Escudo +2, Cota de malha* 16'))
    confere('mesma fonte não duplica', (ev('#NDB.getChildNodes(D3.magias.secundarias)'), ev('NDB.getChildNodes(D3.magias.magias.nivel1)[1].origem')), (1, '7'))
# conjurar: usos da secundária, espaços, pacto, círculo superior e concentração
L.execute("""CZ=NDB.newMemNodeDatabase(); CZ.classeENivel="Bruxo 5"; CZ.magias={}; CZ.magias.espacosTotais3="2"; CZ.magias.espacosGastos3="1"; CZ.magias.magias={}; CZ.magias.secundarias={}
  for n=1,3 do CZ.magias.magias["nivel"..n]={} end
  function magia(n, nome, desc) local m=NDB.createChildNode(CZ.magias.magias["nivel"..n],"item"); m.nome=nome; m.descricao=desc; return m end
  CHAT={}; ACOES={}; MESA.chat.enviarAcao=function(_,t) ACOES[#ACOES+1]=t end; RO=common.onClick; common.onClick=function(n,f,a) f(CZ,"normal",a,MESA.chat) end; common.interpretaX=common.interpreta
  RD=MESA.chat.rolarDados; DANOS={}; ROT={}; MESA.chat.rolarDados=function(_,d,t,cb) DANOS[#DANOS+1]=d; ROT[#ROT+1]=t; if cb then cb({resultado=1,ops={{resultados={1}}}}) end end
  Aedrim.preparaPacto(CZ); Aedrim.recalcula(CZ)
  ESC=Dialogs.choose; Dialogs.choose=function(p,o,cb,...) OPC=table.concat(o,"|"); PERG=p; ESC(p,o,cb,...) end; CYN=Dialogs.confirmYesNo; Dialogs.confirmYesNo=function(p,cb) PERG=p; CYN(p,cb) end""")
def pacto(): return ev('(CZ.magias.pactoTotal or "")..","..(CZ.magias.pactoNivel or "")..","..(CZ.magias.pactoGastos or "0")')
confere('Bruxo antigo: espaços viram pacto', (pacto(), ev('CZ.magias.espacosTotais3')), ('2,3,1', None))
faz('CZ.classeENivel="Bruxo 7"; Aedrim.preparaPacto(CZ)'); confere('acompanha o nível', pacto(), '2,4,1')
faz('CZ.magias.pactoNivel="3"; CZ.classeENivel="Bruxo 11"; Aedrim.preparaPacto(CZ)'); confere('não mexe no que foi mudado', pacto(), '2,3,1')
L.execute('BF=magia(3,"Bola de Fogo","Dano.\\nQuando você conjura esta magia usando um espaço de magia de 4º nível ou superior, o dano aumenta em 1d6 para cada nível de espaço acima do 3º."); BF.damageValue="8d6"; CZ.magias.espacosTotais5="2"; CZ.magias.espacosTotais3="1"; CZ.magias.espacosGastos3="1"')
faz('Aedrim.conjura(BF,true)', resp=[1]); confere('opções', ev('OPC'), '5º círculo (2 de 2), +2d6|Magia de Pacto, 3º círculo (1 de 2)|Sem gastar espaço (ritual, item...)')
confere('superior', (ev('DANOS[#DANOS]'), ev('CZ.magias.espacosGastos5'), 'espaço de 5º círculo' in ev('ACOES[#ACOES]')), ('10d6', '1', True))
faz('Aedrim.conjura(BF,true)', resp=[2]); confere('com pacto', (ev('DANOS[#DANOS]'), pacto(), 'Magia de Pacto' in ev('ACOES[#ACOES]')), ('8d6', '2,3,2', True))
faz('Aedrim.conjura(BF,true)', resp=[2, 3]); confere('sem gastar em outro círculo', (ev('DANOS[#DANOS]'), pacto(), ev('CZ.magias.espacosGastos5')), ('10d6', '2,3,2', '1'))
N = ev('#ACOES'); faz('Aedrim.conjura(BF,true)', resp=[False]); confere('cancelar não conjura', ev('#ACOES'), N)
L.execute('AE=magia(2,"Arma Espiritual","o dano aumenta em 1d8 para cada dois níveis de espaço acima do 2º.")')
confere('a cada dois', [ev(f'Aedrim.dadosNoCirculo(AE,{n})') for n in (2, 3, 4, 7)], ['', '', '1d8', '2d8'])
L.execute('E1=Aedrim.efeitosDaMagia(AE)[1]; E1.extra="0"'); confere('zero desliga', ev('Aedrim.dadosNoCirculo(AE,9)'), '')
L.execute('E1.extra="1d8 + 2"'); confere('dados e número', ev('Aedrim.dadosNoCirculo(AE,6)'), '2d8+4')
# concentração ao conjurar
L.execute('BE=magia(1,"Bênção"); NE=magia(1,"Névoa Obscurecente"); NE.concentra="sim"')
faz('Aedrim.conjura(BE,true)', resp=[1]); confere('concentra ao conjurar', ev('CZ.concentracao'), 'Bênção')
N = ev('#ACOES'); faz('Aedrim.conjura(NE,true)', resp=[1, False]); confere('recusar mantém', (ev('CZ.concentracao'), ev('#ACOES'), 'parar de se concentrar em "Bênção"' in ev('PERG'), ev('CZ.magias.espacosGastos5')), ('Bênção', N, True, '2'))
faz('Aedrim.conjura(NE,true)', resp=[1, True]); confere('trocar', (ev('CZ.concentracao'), 'parou de se concentrar em Bênção' in ev('ACOES[#ACOES]'), ev('NE.concentrando'), ev('BE.concentrando')), ('Névoa Obscurecente', True, True, None))
faz('Aedrim.conjura(NE,true)', resp=[1]); confere('a mesma não pergunta', ev('CZ.concentracao'), 'Névoa Obscurecente')
# secundária: primeiro os usos, depois espaços só se ela deixar
L.execute('SC=NDB.createChildNode(CZ.magias.secundarias,"item"); Aedrim.novaSecundaria(SC); SC.nome="Tocado pelas Fadas"; SC.usosMax="1"; PN=magia(2,"Passo Nebuloso"); PN.origem=SC.id; CZ.magias.espacosGastos5="0"; fsc=item("frmAedSecundaria",SC)')
faz('Aedrim.conjura(PN,true)'); confere('gasta o uso', (ev('SC.usosGastos'), 'uso 1 de 1' in ev('ACOES[#ACOES]'), ev('CZ.magias.espacosGastos5')), ('1', True, '0'))
N = ev('#ACOES'); faz('Aedrim.conjura(PN,true)'); confere('sem usos', ('Não restam usos de Tocado' in aviso(), ev('#ACOES')), (True, N))
faz('SC.comEspaco="sim"; Aedrim.conjura(PN,true)', resp=[1]); confere('depois, espaço', ev('CZ.magias.espacosGastos5'), '1')
faz('dispara(fsc.aedVoltaUsosSec)', 'dispara(fsc.aedLinkSec)'); confere('devolve uso', ev('fsc.aedValUsosSec:getText()'), '1 de 1')
faz('dispara(fsc.aedGastaUsosSec)', 'dispara(fsc.aedLinkSec)'); confere('gasta uso', ev('fsc.aedValUsosSec:getText()'), '0 de 1')
# danos e curas em linhas: tipo, modificador, rolagens separadas; ritual
L.execute("""CZ.atributos={}; CZ.atributos.modsabedoria=3; CZ.atributos.modcarisma=-1; CZ.magias.habilidadeDeConjuracao="sab"; CZ.magias.espacosTotais5="9"
  FI=magia(1,"Faca de Gelo","O alvo sofre 1d10 de dano perfurante."); FI.damageValue="1d10"; Aedrim.efeitosDaMagia(FI)
  FL={append=function() if FI.efeitos==nil then FI.efeitos={} end return NDB.createChildNode(FI.efeitos,"item") end}""")
confere('dano antigo vira linha com tipo', ev('(function() local e=Aedrim.efeitosDaMagia(FI)[1]; return e.dados..e.tipo..tostring(FI.damageValue) end)()'), '1d10perfurantenil')
L.execute('F2=FL.append(); Aedrim.novoEfeito(F2); NOVA=F2.cura==nil and F2.cada=="1" and form.aedBtnNovoDano==nil and form.aedBtnNovaCura==nil and form.aedBtnNovaRolagem~=nil; F2.dados="2d6"; F2.tipo="frio"; F2.extra="1d6"; fe=item("frmAedEfeito",F2)')
confere('um só botão, linha nova é dano', ev('NOVA'), True); confere('rótulo sem o número', ev('fe.aedMarcaRotEfSoma:getText()'), 'Somar mod.')
confere('tipo é campo de texto', ev('fe.aedCmbEfTipo == nil and fe.aedEdtEfTipo ~= nil and fe.aedEdtEfTipo:getEnabled()'), True)
faz('dispara(fe.aedMarcaEfSoma)', 'dispara(fe.aedLinkEf)'); confere('soma marcada', (ev('F2.soma'), ev('fe.aedMarcaEfSoma:getText()')), (True, '●'))
L.execute('DANOS={}; ROT={}'); faz('Aedrim.conjura(FI,true)', resp=[1]); confere('rolagens separadas', (ev('table.concat(DANOS,"|")'), ev('table.concat(ROT,"|")')), ('1d10|6d6+3', 'Dano (perfurante)|Dano (frio)'))
faz('FI.ataque="Ataque a Distância"', 'DANOS={}', 'Aedrim.conjura(FI,true)', resp=[1]); confere('ataque e depois os danos', ev('#DANOS'), 3); L.execute('FI.ataque=nil')
faz('dispara(fe.aedMarcaEfCura)', 'dispara(fe.aedLinkEf)'); confere('cura', (ev('F2.cura'), ev('fe.aedMarcaEfCura:getText()'), ev('fe.aedMarcaEfDano:getText()'), ev('fe.aedEdtEfTipo:getEnabled()'), ev('fe.aedParteEfTipo:getVisible() ~= false'), ev('F2.tipo'), ev('Aedrim.rolagensDaMagia(FI,1)[2].texto')), (True, '●', '○', False, True, 'frio', 'Cura'))
faz('dispara(fe.aedMarcaEfDano)', 'dispara(fe.aedLinkEf)'); confere('voltar a dano libera o tipo', (ev('fe.aedEdtEfTipo:getEnabled()'), ev('Aedrim.rolagensDaMagia(FI,1)[2].texto')), (True, 'Dano (frio)')); faz('dispara(fe.aedMarcaEfCura)', 'dispara(fe.aedLinkEf)')
L.execute('CF=magia(1,"Curar Ferimentos","A criatura recupera pontos de vida."); CF.damageValue="1d8+SAB"'); confere('cura do site antigo', ev('(function() local e=Aedrim.efeitosDaMagia(CF)[1]; return e.dados..tostring(e.soma)..tostring(e.cura).." "..Aedrim.rolagensDaMagia(CF,1)[1].rolagem end)()'), '1d8truetrue 1d8+3')
faz('SC.habilidade="car"', 'CF.origem=SC.id'); confere('modificador da secundária', ev('Aedrim.rolagensDaMagia(CF,1)[1].rolagem'), '1d8-1')
L.execute('NDB.deleteNode(Aedrim.efeitosDaMagia(CF)[1])'); confere('linha apagada não volta', ev('#Aedrim.efeitosDaMagia(CF)'), 0)
L.execute('DM=magia(1,"Detectar Magia"); fdm=item("frmAedMagia",DM); fpn=item("frmAedMagia",PN)'); confere('marcador de ritual', (ev('fdm.aedRitual:getVisible()'), ev('fpn.aedRitual:getVisible()')), (True, False))
faz('Aedrim.conjura(DM,true)', resp=[2, True]); confere('opção de ritual', ('Como ritual, sem gastar espaço|Sem gastar espaço (item...)' in ev('OPC'), 'como ritual' in ev('ACOES[#ACOES]')), (True, True))
faz('DM.origem=SC.id; SC.usosGastos="0"', 'Aedrim.conjura(DM,true)', resp=[2]); confere('ritual não gasta uso', (ev('SC.usosGastos'), 'como ritual' in ev('ACOES[#ACOES]')), ('0', True))
faz('SC.usosGastos="1"; SC.comEspaco="nao"', 'Aedrim.conjura(DM,true)', resp=[True]); confere('sem usos, ainda ritual', 'como ritual' in ev('ACOES[#ACOES]'), True); L.execute('SC.comEspaco="sim"')
# as janelas de detalhes cabem na ficha, mesmo numa tela baixa, e o miolo rola do título aos botões
L.execute("""AL={}; M3={efeitos={{},{},{}}, optsAttack={{},{}}}
  NDBFILHOS=NDB.getChildNodes; NDB.getChildNodes=function(n) if n==M3.efeitos or n==M3.optsAttack then return n end return NDBFILHOS(n) end
  local function ctl(nome,l,a) return {setWidth=function(_,v) AL[nome.."L"]=v end, setHeight=function(_,v) AL[nome]=v end, getWidth=function() return l end, getHeight=function() return a end} end
  function tela(l,a) local f={aedFundo=ctl("fundo",l,a)}
    for _,q in ipairs{"popAedMagia","popAedAtaque","popAedRecurso"} do f[q]=ctl(q); f[q].getNodeObject=function() return M3 end; f[q].findControlByName=function(_,k) return ctl(k) end end
    Aedrim.mudouTamanho(f) end""")
def tela(l, a, q='popAedMagia'): L.execute(f'tela({l},{a})'); return ev(f'AL.{q}L'), ev(f'AL.{q}'), ev(f'AL.aedMiolo{q}')
def lista(): return ev('AL.aedPopMagLin'), ev('AL.aedListaEfeitos')
confere('tela alta', tela(1400, 900), (760, 720, 786)); confere('partes', lista(), (104, 300)); confere('tela baixa', tela(1180, 288), (760, 272, 786))
confere('estreita', tela(360, 900), (344, 720, 1046)); confere('partes na estreita', lista(), (208, 456)); confere('linha em duas fileiras', (ev('Aedrim.alturaDaRolagem()'), ev('Aedrim.cabeANota()'), ev('Aedrim.alturaDaOpcao()')), (150, False, 168))
confere('ataque', tela(1180, 288, 'popAedAtaque'), (534, 272, 526)); confere('ataque na alta', tela(1180, 900, 'popAedAtaque'), (534, 600, 576)); confere('recurso', tela(1180, 288, 'popAedRecurso'), (534, 272, 422)); confere('recurso na alta', tela(1180, 900, 'popAedRecurso'), (534, 452, 428))
L.execute('M3.efeitos={}'); confere('sem rolagens, a descrição usa a sobra', tela(1400, 900), (760, 720, 696)); confere('baixa, com a descrição mínima', tela(1180, 288), (760, 272, 492))
confere('sem medida, tamanho normal', tela(10, 10)[:2], (760, 720)); L.execute('TL,TA=Aedrim.tamanhoDaJanela({getNodeObject=function() return M3 end, findControlByName=function(_,k) return {setHeight=function(_,v) AL[k]=v end} end}, "popAedMagia", {getWidth=function() return 961 end, getHeight=function() return 288 end})')
confere('a tela diminui com a janela aberta', (ev('TL'), ev('TA'), ev('AL.aedMiolopopAedMagia')), (760, 272, 492)); L.execute('NDB.getChildNodes=NDBFILHOS')
# abrir cada janela de verdade: acha os controles na ficha, recebe os dados, mede e mostra
L.execute("""local gui=require("gui.lua"); local base=gui.Popup
  AT1=NDB.getChildNodes(sheet.equipamentos.ataques)[1]; RC1=NDB.getChildNodes(sheet.contadores)[1]
  function abre(quadro,no)
    local pop=form[quadro]; local ordem={}; local function acha(_,k) return form[k] end
    pop.findControlByName=acha; pop.showPopupEx=function(p) ordem.abriu=true end
    form.aedFundo.getWidth=function() return 961 end; form.aedFundo.getHeight=function() return 288 end
    local miolo=form["aedMiolo"..quadro]; miolo.setHeight=function(_,v) ordem[#ordem+1]=v end
    Aedrim.detalhes({sheet=no, findControlByName=acha}, quadro)
    ABRIU, FINAL, PRIMEIRO, DADOS_OK = ordem.abriu, ordem[#ordem], ordem[1], pop:getNodeObject()==no
  end""")
for q, no, h in (('popAedMagia', 'DM', None), ('popAedAtaque', 'AT1', None), ('popAedRecurso', 'RC1', 422)):
    L.execute(f'abre("{q}",{no})'); confere('abre ' + q, (ev('ABRIU'), ev('DADOS_OK'), ev('PRIMEIRO')), (True, True, 10)); confere('rola ' + q, ev('FINAL') >= (h or 380), True)
L.execute('POP=form.popAedMagia; POP:setNodeObject(DM); form.sheet=form.sheet; Aedrim.mostraMarcasMagia(POP)')
L.execute('abre("popAedRecurso",RC1); RC1.concentra=nil'); faz('dispara(form.aedMarcaRecConc)'); confere('marca concentração do recurso', (ev('RC1.concentra'), ev('form.aedMarcaRecConc:getText()')), ('sim', '●'))
faz('dispara(form.aedMarcaRotRecConc)'); confere('desmarca', (ev('RC1.concentra'), ev('form.aedMarcaRecConc:getText()')), ('nao', '○')); L.execute('RC1.concentra=nil')
confere('círculos do quadro', (ev('form.aedMarcaPopRitual:getText()'), ev('form.aedMarcaPopConc:getText()')), ('●', '●'))
faz('dispara(form.aedMarcaPopRitual)', 'dispara(form.aedMarcaRotPopConc)'); confere('desmarcar', (ev('DM.ritual'), ev('DM.concentra'), ev('form.aedMarcaPopRitual:getText()'), ev('form.aedMarcaPopConc:getText()')), ('nao', 'nao', '○', '○'))
# XML e descansos
L.execute('X3=XX.exporta(CZ); D4=NDB.newMemNodeDatabase(); XX.importa(D4,X3,false); Aedrim.preparaPacto(D4)')
confere('pacto e usos no XML', (ev('D4.magias.pactoTotal..D4.magias.pactoNivel..D4.magias.pactoGastos'), ev('NDB.getChildNodes(D4.magias.secundarias)[1].usosGastos'), ev('NDB.getChildNodes(D4.magias.secundarias)[1].comEspaco'), ev('Aedrim.efeitosDaMagia(NDB.getChildNodes(D4.magias.magias.nivel3)[1])[1].extra')), ('232', '1', 'sim', '1d6'))
confere('ida e volta igual', ev('(function() local c=function(x) return x:match("<conjuracao.*</conjuracao>") end; DIF=c(XX.exporta(D4)); return DIF==c(X3) or DIF.." ### "..c(X3) end)()'), True)
faz('Aedrim.descansoCurto(CZ)'); confere('curto', (pacto(), ev('SC.usosGastos')), ('2,3,0', '1'))
faz('Aedrim.aplicaDescansoLongo(CZ)'); confere('longo', (ev('SC.usosGastos'), ev('CZ.magias.espacosGastos5')), ('0', '0'))
L.execute('MC=NDB.newMemNodeDatabase(); MC.classeENivel="Mago 3 / Bruxo 2"; MC.magias={}; MC.magias.espacosTotais2="2"; Aedrim.preparaPacto(MC); NB=NDB.newMemNodeDatabase(); NB.classeENivel="Mago 3"; Aedrim.preparaPacto(NB)')
confere('multiclasse', (ev('MC.magias.pactoTotal..MC.magias.pactoNivel'), ev('MC.magias.espacosTotais2'), ev('NB.magias')), ('21', '2', None))
confere('espaços de pacto à vista com qualquer classe', ev('(function() local c=sheet.classeENivel; sheet.classeENivel="Bruxo 1"; Aedrim.mostraPacto(sheet,form); local a=form.aedPartePactoTotal:getVisible(); sheet.classeENivel="Mago 5"; Aedrim.mostraPacto(sheet,form); local b=form.aedPartePactoTotal:getVisible(); sheet.classeENivel=c; return tostring(a~=false)..tostring(b~=false) end)()'), 'truetrue')
confere('outra classe com pacto, nível vazio vale 1', ev('(function() local c,m=sheet.classeENivel,sheet.magias; local p,n=m.pactoTotal,m.pactoNivel; sheet.classeENivel="Mago 5"; local r=""; for _,t in ipairs({"0","2"}) do m.pactoTotal=t; m.pactoNivel=nil; Aedrim.preparaPacto(sheet); dispara(form.aedLinkPacto); r=r..(m.pactoNivel or "-"); for _,x in ipairs({"aedPartePactoTotal","aedParteUsoPacto","aedPartePactoNivel"}) do r=r..(form[x]:getVisible() ~= false and 1 or 0) end end; sheet.classeENivel=c; m.pactoTotal=p; m.pactoNivel=n; Aedrim.mostraPacto(sheet,form); return r end)()'), '-1001111')
L.execute('MP=NDB.newMemNodeDatabase(); MP.classeENivel="Mago 5"; MP.magias={}; MP.magias.pactoTotal="2"; MP.magias.magias={}; MP.magias.magias.nivel1={}; MM=NDB.createChildNode(MP.magias.magias.nivel1,"item"); MM.nome="Escudo Arcano"')
faz('Aedrim.conjura(MM,true)', resp=[1]); confere('Mago gasta espaço de pacto', (ev('OPC'), ev('MP.magias.pactoGastos')), ('Magia de Pacto, 1º círculo (2 de 2)|Sem gastar espaço (ritual, item...)', '1'))
confere('pacto de outra classe no XML', ev('XX.exporta(MP):match("<pacto[^>]*>")'), '<pacto total="2" nivel="1" gastos="1"/>')
faz('MP.magias.pactoNivel="9"', 'Aedrim.conjura(MM,true)', resp=[1]); confere('pacto de 9º círculo', (ev('OPC'), 'Magia de Pacto de 9º círculo' in ev('ACOES[#ACOES]')), ('Magia de Pacto, 9º círculo (1 de 2)|Sem gastar espaço (ritual, item...)', True))
L.execute('MQ=NDB.newMemNodeDatabase(); XX.importa(MQ,XX.exporta(MP),false); Aedrim.preparaPacto(MQ)'); confere('9º círculo na ida e volta', ev('MQ.magias.pactoTotal..MQ.magias.pactoNivel..MQ.magias.pactoGastos'), '292')
confere('sem espaços de pacto, só o total aparece', ev('(function() local c,p=sheet.classeENivel,sheet.magias.pactoTotal; sheet.classeENivel="Bruxo 1"; local r=""; for _,t in ipairs({"0","2"}) do sheet.magias.pactoTotal=t; Aedrim.mostraPacto(sheet,form); for _,x in ipairs({"aedPartePactoTotal","aedParteUsoPacto","aedPartePactoNivel"}) do r=r..(form[x]:getVisible() ~= false and 1 or 0) end end; sheet.classeENivel=c; sheet.magias.pactoTotal=p; Aedrim.mostraPacto(sheet,form); return r end)()'), '100111')
L.execute('NR=0; rrpgGUI_nr=require("rrpgGUI.lua").FlowLayout.needRealign; require("rrpgGUI.lua").FlowLayout.needRealign=function(f) NR=NR+1; return rrpgGUI_nr(f) end')
confere('pacto some e volta, refazendo o layout', ev('(function() local m=sheet.magias; local p,r=m.pactoTotal,""; for _,t in ipairs({"5","","3","0","1",false}) do m.pactoTotal=t or nil; NR=0; dispara(form.aedLinkPacto); r=r..(form.aedPartePactoNivel:getVisible() and form.aedParteUsoPacto:getVisible() and "S" or "-")..NR end; m.pactoTotal=p; dispara(form.aedLinkPacto); return r end)()'), 'S2-2S2-2S2-2')
L.execute('require("rrpgGUI.lua").FlowLayout.needRealign=rrpgGUI_nr')
faz('PT=sheet.magias.pactoTotal; sheet.magias.pactoTotal="0"', 'Aedrim.pacto(sheet, 1)'); confere('gastar sem espaços avisa', 'Escreva em Espaços de pacto' in aviso(), True)
faz('sheet.magias.pactoTotal="2"', 'dispara(form.aedLinkPacto)', 'dispara(form.aedGastaUsoPacto)'); confere('gasta pelo botão', ev('form.aedValUsoPacto:getText()'), '1 de 2')
faz('dispara(form.aedVoltaUsoPacto)'); confere('devolve pelo botão', ev('form.aedValUsoPacto:getText()'), '2 de 2'); L.execute('sheet.magias.pactoTotal=PT; sheet.magias.pactoGastos=nil')
# 1.8.0: dados que crescem no truque pelo nível, círculos em lista, valor fixo, só o modificador e a nota
L.execute("""CZ.magias.magias.nivel0={}; CZ.classeENivel="Mago 4"; NDB.deleteNode(CZ.magias.secundarias); CZ.magias.habilidadeDeConjuracao="sab"
  function linha(m,t) if m.efeitos==nil then m.efeitos={} end local e=NDB.createChildNode(m.efeitos,"item"); for k,v in pairs(t) do e[k]=v end; m.efeitosProntos=true; return e end
  RF=NDB.createChildNode(CZ.magias.magias.nivel0,"item"); RF.nome="Raio de Fogo"; linha(RF,{dados="1d10",tipo="fogo",extra="1d10",cada="1"})
  LS=magia(2,"Lâmina Sombria"); linha(LS,{dados="2d8",tipo="psíquico",extra="1d8",cada="3,5,7"})
  CC=magia(3,"Cura Completa"); linha(CC,{dados="70",cura=true,extra="10",cada="1"}); linha(CC,{cura=true,soma=true,nota="PV temporários por turno"}); linha(CC,{dados="5d8",tipo="pv afetados"})
  function rol(m,n) local r={}; for i,x in ipairs(Aedrim.rolagensDaMagia(m,n)) do r[i]=x.rolagem.." "..x.texto end return table.concat(r,"|") end""")
def truque(n): L.execute(f'CZ.classeENivel="Mago {n}"'); return ev('Aedrim.rolagensDaMagia(RF,0)[1].rolagem')
confere('truque por nível', [truque(n) for n in (4, 5, 10, 11, 17)], ['1d10', '2d10', '2d10', '3d10', '4d10'])
confere('círculos em lista', [ev(f'Aedrim.rolagensDaMagia(LS,{n})[1].rolagem') for n in (2, 3, 4, 5, 7, 9)], ['2d8', '3d8', '3d8', '4d8', '5d8', '5d8'])
confere('fixo, modificador e PV', ev('rol(CC,3)'), '70 Cura|3 Cura, PV temporários por turno|5d8 PV afetados'); confere('fixo cresce', ev('Aedrim.rolagensDaMagia(CC,5)[1].rolagem'), '70+20')
L.execute('ACOES={}; DANOS={}; CZ.magias.espacosTotais3="9"'); faz('Aedrim.conjura(CC,true)', resp=[1]); confere('fixo vai como texto', (ev('table.concat(ACOES,"|")').endswith('Cura: 70|Cura, PV temporários por turno: 3'), ev('table.concat(DANOS,"|")')), (True, '5d8'))
L.execute('Aedrim.magiaNoChat(LS)'); confere('texto no chat', '+1d8 no 3º, 5º, 7º círculo' in ev('CHAT[#CHAT]'), True)
L.execute('fr0=item("frmAedEfeito",Aedrim.efeitosDaMagia(RF)[1]); fl2=item("frmAedEfeito",Aedrim.efeitosDaMagia(LS)[1])')
confere('quadro do truque', (ev('fr0.aedRotEfExtra:getText()'), ev('fr0.aedParteEfCada:getVisible()'), ev('fl2.aedRotEfExtra:getText()'), ev('fl2.aedParteEfCada:getVisible()')), ('5º, 11º e 17º nível', False, 'Por círculo acima', True))
# dados de vida de vários tipos, no arquivo novo do site
xml4 = open(os.path.join(os.path.dirname(xml_site), 'exemplo-v4.xml'), encoding='utf-8').read(); velho4 = open(os.path.join(os.path.dirname(xml_site), 'exemplo-v4-antigo.xml'), encoding='utf-8').read()
L.execute('common.onClick=RO; MESA.chat.rolarDados=RD; Dialogs.choose=ESC; Dialogs.confirmYesNo=CYN; Z=NDB.newMemNodeDatabase(); FZ={}')
def poexml(x, manter=False): G.X4 = x; faz(f'assert(Aedrim.aplicaXML(Z, FZ, X4, {str(manter).lower()}), AVISOS[#AVISOS])')
def rec(no='Z'): return ev(f'(function() local r={{}}; for i,c in ipairs(NDB.getChildNodes({no}.contadores)) do r[i]=c.name.." "..math.floor(c.valCur).."/"..math.floor(c.valMax)..(c.doSite and "s" or "") end return table.concat(r,"; ") end)()')
def gastos(): return ev('table.concat({Z.dadosVidaGastos.d10 or "-", Z.dadosVidaGastos.d6 or "-"},",")')
poexml(xml4); confere('gastos do site', (ev('Z.DadosDeVida'), gastos()), ('4d10 + 5d6', '3,1'))
confere('recursos do site', rec(), 'Recuperação Arcana 1/1s; Retomar o Fôlego 1/1s; Surto de Ação 0/1s; Dados de Superioridade 4/4s; Sentido Divino 2/4s; Cura pelas Mãos 5/5s')
confere('recarga', ev('(function() local c=NDB.getChildNodes(Z.contadores)[2]; return c["resetsDescanso Curto"]..c["resetsDescanso Longo"]..c.rolagem..tostring(#c.descricao>50) end)()'), 'CompletaCompleta1d10+3true')
L.execute('form:setNodeObject(Z); dispara(form)')
confere('quadros', (ev('form.aedRolaDV1:getText()..form.aedValDV1:getText()'), ev('form.aedRolaDV2:getText()..form.aedValDV2:getText()'), ev('form.aedParteDV3:getVisible()')), ('d101 de 4', 'd64 de 5', False))
faz('Z.PV=5; ROLAGENS={}', 'dispara(form.aedBtnRolaDV1)', dados=[9]); confere('rola um d10', (ev('ROLAGENS[1]').startswith('1d10+2 | Dado de vida'), gastos(), ev('Z.PV')), (True, '4,1', 14))
faz('dispara(form.aedBtnRolaDV1)'); confere('acabaram os d10', 'Não restam dados de vida d10' in aviso(), True)
faz('Z.PV=27', 'dispara(form.aedBtnRolaDV2)'); confere('PV cheio não gasta', ('no máximo' in aviso(), gastos()), (True, '4,1'))
faz('dispara(form.aedGastaDV2)', 'dispara(form.aedVoltaDV1)', 'dispara(form.aedLinkDadosVida)'); confere('sinais', (gastos(), ev('form.aedValDV2:getText()')), ('3,2', '3 de 5'))
faz('dispara(form.aedVoltaDV2)', 'dispara(form.aedVoltaDV2)', 'dispara(form.aedVoltaDV2)'); confere('não passa do total', gastos(), '3,0')
faz('Z.PV=3; ROLAGENS={}', 'Aedrim.descansoCurto(Z)', resp=['1', '2'], dados=[15]); confere('curto com dois tipos', (ev('ROLAGENS[1]').startswith('1d10+2d6+6 | '), gastos(), ev('Z.PV')), (True, '4,2', 18))
confere('curto recarrega', rec(), 'Recuperação Arcana 1/1s; Retomar o Fôlego 1/1s; Surto de Ação 1/1s; Dados de Superioridade 4/4s; Sentido Divino 2/4s; Cura pelas Mãos 5/5s')
faz('Aedrim.aplicaDescansoLongo(Z)'); confere('longo devolve metade', (gastos(), 'recuperou 4d10 em dados de vida' in ev('CHAT[#CHAT]'), 'Sentido Divino 4/4s' in rec()), ('0,2', True, True))
faz('Aedrim.aplicaDescansoLongo(Z)'); confere('o resto no seguinte', gastos(), '0,0')
faz('Z.DadosDeVida="1d8"; Z.dadosVidaGastos.d8="1"', 'Aedrim.aplicaDescansoLongo(Z)'); confere('nível 1 devolve um', ev('Z.dadosVidaGastos.d8'), '0')
# "Muda em" e "Muda para" nos descansos, também com número negativo
def descansa(regra, valor, usos, longo=False, dado=None):
    campo = 'Longo' if longo == 'longo' else 'Curto'
    L.execute(f"""MD=NDB.newMemNodeDatabase(); MD.PVMax=10; MD.contadores={{}}; MC1=NDB.createChildNode(MD.contadores,"item"); Aedrim.novoRecurso(MC1); MC1.name="Teste"; MC1.valMax=5; MC1.valCur={usos}
      MC1["resetsDescanso Curto"]="Não Muda"; MC1["resetsDescanso Longo"]="Não Muda"; MC1["resetsDescanso {campo}"]="{regra}"; MC1["resetsDescanso {campo}2"]="{valor}" """)
    faz('Aedrim.aplicaDescansoLongo(MD)' if longo else 'Aedrim.descansoCurto(MD)', dados=[dado] if dado else ())
    return (ev('MC1.valCur'), ev('ROLAGENS[#ROLAGENS]').split(' | ')[0]) if dado else ev('MC1.valCur')
for valor, usos, quer in (('-1', 5, 4), ('-1', 2, 1), ('-1', 0, 0), ('-7', 5, 0), ('−2', 5, 3), ('2', 1, 3), ('2', 4, 5), ('2', 5, 5)):
    confere(f'muda em {valor} com {usos}', descansa('Muda em', valor, usos), quer); confere(f'no longo, muda em {valor} com {usos}', descansa('Muda em', valor, usos, 'longo'), quer)
confere('muda em com dados', (descansa('Muda em', '1d4', 1, dado=3), descansa('Muda em', '-1d4', 5, dado=3), descansa('Muda em', '-1d4+1', 5, dado=-2)), ((4, '1d4'), (2, '1d4'), (3, '0-1d4+1')))
confere('muda para', (descansa('Muda para', '2', 5), descansa('Muda para', '0', 5, 'longo')), (2, 0))
confere('o curto que tira também tira no longo; o que devolve enche', (descansa('Muda em', '-1', 5, True), descansa('Muda para', '0', 5, True), descansa('Muda em', '2', 1, True), descansa('Completa', '', 1, True)), (4, 0, 5, 5))
# recursos: Atualizar guarda o gasto e o contador do jogador, e tira o de uma classe que saiu
poexml(xml4); L.execute('C5=NDB.createChildNode(Z.contadores,"item"); Aedrim.novoRecurso(C5); C5.name="Flechas"; C5.valMax=20; C5.valCur=12; for _,c in ipairs(NDB.getChildNodes(Z.contadores)) do if c.name=="Cura pelas Mãos" then c.valCur=1 end end; Z.dadosVidaGastos.d6="4"')
semfolego = re.sub(r'\s*<recurso nome="Retomar o Fôlego".*?</recurso>', '', xml4, flags=re.S).replace('nome="Cura pelas Mãos" max="5"', 'nome="Cura pelas Mãos" max="10"')
N = ev('#CHAT'); poexml(semfolego, True); confere('atualizar recursos', rec(), 'Recuperação Arcana 1/1s; Surto de Ação 0/1s; Dados de Superioridade 4/4s; Sentido Divino 2/4s; Cura pelas Mãos 6/10s; Flechas 12/20'); confere('atualizar dados', gastos(), '3,4')
L.execute('XV=XX.exporta(Z); Z2=NDB.newMemNodeDatabase(); XX.importa(Z2,XV,false)'); confere('recursos no XML', (rec('Z2'), 'nome="Flechas" max="20" gastos="8" longo="tudo" proprio="1"' in ev('XV'), 'dadosVidaGastos="3d10 + 4d6"' in ev('XV')), (rec(), True, True))
confere('ida e volta da 4', ev('XX.exporta(Z2)==XV'), True)
# linhas de dano: Atualizar troca as que o jogador não mexeu
L.execute('function magZ(n) for i=0,9 do for _,m in ipairs(NDB.getChildNodes(Z.magias.magias["nivel"..i])) do if m.nome==n then return m end end end end; function ef(n) local r={}; for i,e in ipairs(Aedrim.efeitosDaMagia(magZ(n))) do r[i]=tostring(e.dados)..tostring(e.tipo)..tostring(e.extra or "")..tostring(e.nota or "") end return table.concat(r,"|") end')
confere('efeitos do site', (ev('ef("Armadura de Agathys")'), ev('ef("Raio de Fogo")')), ('5nil5PV temporários|5frio5quem acertar você', '1d10fogo1d10'))
L.execute('Aedrim.efeitosDaMagia(magZ("Sono"))[1].dados="6d8"'); poexml(xml4.replace('dados="5d8"', 'dados="9d8"').replace('dados="8d6"', 'dados="7d6"'), True)
confere('mexida fica, intacta atualiza', (ev('ef("Sono")'), ev('ef("Bola de Fogo")')), ('6d8pv afetados2d8', '7d6fogo1d6'))
L.execute('for _,n in ipairs({"Raio de Fogo","Bola de Fogo"}) do magZ(n).efeitosDoSite=nil end; local e=Aedrim.efeitosDaMagia(magZ("Raio de Fogo"))[1]; e.extra=nil; Aedrim.efeitosDaMagia(magZ("Bola de Fogo"))[1].tipo="frio"'); poexml(xml4, True)
confere('ficha da 1.7.0', (ev('ef("Raio de Fogo")'), ev('ef("Bola de Fogo")')), ('1d10fogo1d10', '7d6frio1d6'))
# tipo de dano escrito à mão: vai ao site em minúsculas; o "nenhum" de antes da 1.10.0 fica vazio
L.execute('TP=magZ("Bola de Fogo"); TE=Aedrim.efeitosDaMagia(TP)[1]; TE.tipo=" Ácido "'); confere('tipo livre', (ev('Aedrim.rolagensDaMagia(TP,3)[1].texto') == 'Dano (Ácido)', 'dados="7d6" tipo="ácido"' in ev('XX.exporta(Z)')), (True, True))
L.execute('TE.tipo="PV Afetados"'); confere('PV afetados à mão', ev('Aedrim.rolagensDaMagia(TP,3)[1].texto'), 'PV afetados')
L.execute('TE.tipo="nenhum"; ft=item("frmAedEfeito",TE)'); confere('nenhum vira vazio', (ev('TE.tipo'), ev('Aedrim.rolagensDaMagia(TP,3)[1].texto')), (None, 'Dano'))
poexml(xml4); L.execute('TM=magZ("Armadura de Agathys"); TM.efeitosDoSite=TM.efeitosDoSite:gsub("||","|nenhum|",1); Aedrim.efeitosDaMagia(TM)[1].tipo="nenhum"'); poexml(xml4.replace('nota="PV temporários"', 'nota="PV temp."'), True); confere('assinatura da 1.9.0', 'PV temp.' in ev('ef("Armadura de Agathys")'), True)
# XML antigo (<database>): os contadores de dados de vida viram o campo novo
poexml(velho4); confere('formato antigo', (gastos(), rec()), ('3,1', 'Recuperação Arcana 1/1; Retomar o Fôlego 1/1; Surto de Ação 1/2; Dados de Superioridade 4/4; Sentido Divino 2/4; Cura pelas Mãos 5/5; Flechas 15/20'))
L.execute('Y=NDB.newMemNodeDatabase(); Y.DadosDeVida="2d6 + 3d10"; Y.contadores={}; local c=NDB.createChildNode(Y.contadores,"item"); c.name="Dado de vida"; c.valMax=5; c.valCur=1; Aedrim.migraDadosDeVida(Y); W=NDB.newMemNodeDatabase(); W.contadores={}; c=NDB.createChildNode(W.contadores,"item"); c.name="Dados de Vida"; c.valMax=3; c.valCur=2; c.rolagem="1d8+1"; Aedrim.migraDadosDeVida(W)')
confere('contador único', (ev('Y.dadosVidaGastos.d10..Y.dadosVidaGastos.d6..#NDB.getChildNodes(Y.contadores)'), ev('W.DadosDeVida..W.dadosVidaGastos.d8..#NDB.getChildNodes(W.contadores)')), ('310', '3d810'))
# bônus próprio de cada resistência
poexml(xml4); L.execute('Aedrim.recalcula(Z)'); confere('bônus da resistência no arquivo', (ev('Z.resistencias.extraconstituicao'), ev('Z.resistencias.bonusconstituicaostr')), ('+2', '+4'))
L.execute('Z.resistencias.extraforca="1"; B0=Z.resistencias.bonusforca; Z.resistencias.extraforca=nil; Aedrim.recalcula(Z); B0=Z.resistencias.bonusforca; Z.bonusResistencias="1"; Aedrim.recalcula(Z)'); confere('o bônus único vai para cada uma', (ev('Z.resistencias.extraconstituicao'), ev('Z.resistencias.extraforca'), ev('Z.bonusResistencias'), ev('Z.resistencias.bonusforca - B0')), ('+3', '+1', None, 1))
L.execute('Z3=NDB.newMemNodeDatabase(); XX.importa(Z3,XX.exporta(Z),false)'); confere('bônus na ida e volta', (ev('Z3.resistencias.extraconstituicao'), ev('Z3.resistencias.extraforca'), ev('Z3.resistencias.bonusforca')), ('+3', '+1', ev('Z.resistencias.bonusforca')))
L.execute('form:setNodeObject(sheet)')
# PV no Combate
faz('sheet.PV=20', 'clica("Dano2")', resp=['3']); confere('dano pelo Combate', ev('sheet.PV'), 17); confere('campo do Combate', ev('form.aedEdtPV2:getField()') in ('PV', None), True)
faz('clica("RicoNotas")', 'dispara(form.aedLinkRicoNotas)'); confere('editor rico', ev('form.aedRicoNotas:getVisible()'), True); confere('texto simples some', ev('form.aedTxtNotas:getVisible()'), False)
# Tracker de Combate: a concentração vira um efeito do ator, com as rodadas da magia
L.execute("""
  form:setNodeObject(CZ); ROT=common.onClick; common.onClick=function(n,f,a) f(CZ,"normal",a,MESA.chat) end; BANCO=NDB.newMemNodeDatabase(); PODE=true; PEDIDOS={}; OUVE=nil; ABRIU={}
  NDB.getState=function() return "open" end; NDB.testPermission=function() return PODE end
  NDB.newBroadcastListener=function(_,id,cb) OUVIDOS=OUVIDOS or {}; OUVIDOS[id]=cb; OUVE=function(q,i,p) OUVIDOS[i](q,i,p) end; return {destroy=function() end} end
  NDB.broadcastMessage=function(_,id,p) PEDIDOS[#PEDIDOS+1]=id; PEDIDO=p end
  Utils.removerFmtChat=function(t) return (t:gsub("%[§.-%]","")) end
  Firecast.getBibliotecaItemDe=function() return {codigoInterno=77} end
  MESA.codigoInterno=5; MESA.jogadores={EU}; MESA.abrirNDBDeMesa=function(_,nome,cb,op) ABRIU[#ABRIU+1]=nome..tostring(op.criar); cb(BANCO) end
  EU.nick="[§K3]Ana"; PERSONAGEM.nome="Czar"
  function ator(t) if BANCO.atores==nil then BANCO.atores={} end; local a=NDB.createChildNode(BANCO.atores,"item"); for k,v in pairs(t) do a[k]=v end; return a end
  function efs(a) local r={}; for _,e in ipairs(NDB.getChildNodes(a.dadosSensiveis and a.dadosSensiveis.efeitos)) do r[#r+1]=tostring(e.descricao).."/"..tostring(e.duracao) end; return table.concat(r,"|") end
  function muda(v) CZ.concentracao=v; dispara(form.aedAvisaConc); passaTempo() end
  OUTRO=ator{nome="Czar",chavePer=12}; AT=ator{nome="Outro nome",chavePer=77}; BE.duracao="Concentração, até 1 minuto"; NE.duracao="Concentração, até 1 hora"
""")
confere('rodadas', [ev(f'Aedrim.rodadasDaMagia({{duracao="{d}"}})') for d in ('Concentração, até 1 minuto', 'Concentração, até 10 minutos', '1 rodada', 'Até 1 hora', 'Instantânea')], [10, 100, 1, None, None])
faz('muda("Bênção")'); confere('anota', (ev('efs(AT)'), ev('efs(OUTRO)'), ev('ABRIU[1]'), ev('#ABRIU')), ('Concentração: Bênção/10', '', 'RRPG.TB.COMBAT.TRACKER.v1false', 1))
L.execute('local e=NDB.createChildNode(AT.dadosSensiveis.efeitos,"item"); e.descricao="Caído"')
faz('muda("Névoa Obscurecente")'); confere('troca só a dela', ev('efs(AT)'), 'Concentração: Névoa Obscurecente/nil|Caído/nil')
faz('muda("Bênção")', 'NDB.getChildNodes(AT.dadosSensiveis.efeitos)[1].duracao=4; NDB.getChildNodes(AT.dadosSensiveis.efeitos)[1].duracaoReal=3.5')
faz('clica("Tracker")'); confere('o botão não mexe nas rodadas que restam', (ev('efs(AT)'), 'mostra a concentração em Bênção' in aviso()), ('Concentração: Bênção/4|Caído/nil', True))
faz('Aedrim.conjura(BE,true)', resp=[1]); confere('conjurar de novo recomeça', (ev('efs(AT)'), ev('NDB.getChildNodes(AT.dadosSensiveis.efeitos)[1].duracaoReal')), ('Concentração: Bênção/10|Caído/nil', None))
faz('muda(nil)'); confere('parar tira', ev('efs(AT)'), 'Caído/nil'); faz('clica("Tracker")'); confere('sem concentração', 'ficou sem a anotação' in aviso(), True)
# o jogador sem permissão pede; o mestre faz
L.execute('PODE=false'); faz('muda("Bênção")'); confere('pede ao mestre', (ev('efs(AT)'), ev('PEDIDOS[1]'), ev('PEDIDO.codigo'), ev('PEDIDO.magia'), ev('PEDIDO.rodadas')), ('Caído/nil', 'aedConcentracao', 77, 'Bênção', 10))
faz('clica("Tracker")'); confere('diz que pediu', 'Pedido enviado ao mestre' in aviso(), True)
faz('OUVE("ana","aedConcentracao",PEDIDO)'); confere('jogador não atende pedido', ev('efs(AT)'), 'Caído/nil')
L.execute('M1=NOVOJOG("mestre",true); M0=NOVOJOG("aux",true); MESA.meuJogador=M1; MESA.jogadores={EU,M1}'); faz('OUVE("ana","aedConcentracao",PEDIDO)'); confere('mestre atende', ev('efs(AT)'), 'Caído/nil|Concentração: Bênção/10')
faz('OUVE("ana","aedConcentracao","lixo")', 'OUVE("ana","aedConcentracao",{magia={}, codigo=77})'); confere('pedido estranho', ev('efs(AT)'), 'Caído/nil')
faz('MESA.jogadores={M0,EU,M1}', 'ESPERA={}', 'OUVE("ana","aedConcentracao",PEDIDO)'); confere('segundo mestre espera', ev('efs(AT)'), 'Caído/nil'); faz('passaTempo()'); confere('e então confere', ev('efs(AT)'), 'Caído/nil|Concentração: Bênção/10')
# iniciativa: o resultado final vai para o ator, sem mexer nos efeitos
L.execute('MESA.jogadores={EU,M1}; EF=efs(AT); PEDIDOS={}; local n=0; for _ in pairs(OUVIDOS) do n=n+1 end; assert(n==3)'); faz('DADOS={17}; Aedrim.iniciativa(CZ,true)'); confere('mestre rola a iniciativa', (ev('AT.iniciativa'), ev('OUTRO.iniciativa'), ev('efs(AT)==EF'), ev('#PEDIDOS')), (17, None, True, 0))
def dado(total, *d20): return '{resultado=%d,ops={{resultados={%s}}}}' % (total, ','.join(map(str, d20)))
faz('DADOS={%s}; common.rolaIniciativa(CZ,"vantagem",nil,MESA.chat)' % dado(24, 5, 16)); confere('vantagem vale o maior', ev('AT.iniciativa'), 19)
faz('DADOS={%s}; common.rolaIniciativa(CZ,"desvantagem",nil,MESA.chat)' % dado(24, 5, 16)); confere('desvantagem vale o menor', ev('AT.iniciativa'), 8)
L.execute('MESA.meuJogador=EU; PEDIDO=nil'); faz('DADOS={12}; Aedrim.iniciativa(CZ,true)'); confere('jogador pede a iniciativa', (ev('AT.iniciativa'), ev('PEDIDOS[1]'), ev('PEDIDO.codigo'), ev('PEDIDO.iniciativa')), (8, 'aedIniciativa', 77, 12))
L.execute('MESA.meuJogador=M1'); faz('OUVE("ana","aedIniciativa",PEDIDO)'); confere('mestre anota a do jogador', (ev('AT.iniciativa'), ev('efs(AT)==EF')), (12, True))
faz(*['OUVE("ana","aedIniciativa",%s)' % p for p in ('"lixo"', '{codigo=77}', '{codigo=77,iniciativa={}}', '{codigo=77,iniciativa=1e9}', '{codigo=77,iniciativa=0/0}')]); confere('iniciativa estranha', (ev('AT.iniciativa'), ev('efs(AT)==EF')), (12, True))
L.execute('MESA.meuJogador=EU; PODE=true'); faz('DADOS={3}; Aedrim.iniciativa(CZ,true)'); confere('jogador com permissão grava', (ev('AT.iniciativa'), ev('#PEDIDOS')), (3, 1))
L.execute('AB=MESA.codigoInterno; MESA.codigoInterno=9; OA=MESA.abrirNDBDeMesa; MESA.abrirNDBDeMesa=function() error("x") end; NR=#ROLAGENS'); faz('DADOS={9}; Aedrim.iniciativa(CZ,true)'); confere('erro no tracker não atrapalha a rolagem', (ev('#ROLAGENS-NR'), ev('AT.iniciativa')), (1, 3))
L.execute('MESA.codigoInterno=AB; MESA.abrirNDBDeMesa=OA; MESA.meuJogador=M1; PODE=false')
# recursos com duração ou concentração: ao gastar, vão ao tracker como as magias
L.execute('''PODE=true; MESA.meuJogador=EU; PEDIDOS={}; NDB.deleteNode(AT.dadosSensiveis.efeitos); AT.dadosSensiveis.efeitos=nil; CZ.concentracao=nil
  function contador(n,d,c) if CZ.contadores==nil then CZ.contadores={} end; local x=NDB.createChildNode(CZ.contadores,"item"); Aedrim.novoRecurso(x); x.name=n; x.valMax=5; x.valCur=5; x.duracao=d; x.concentra=c; return x end
  FU=contador("Fúria",10); PE=contador("Postura",3,"sim"); SD=contador("Sorte"); SC2=contador("Transe",nil,"sim")''')
def usa(c, **k): faz(f'Aedrim.usaRecurso({c},-1)', 'if CZ.concentracao~=CONC0 then CONC0=CZ.concentracao; dispara(form.aedAvisaConc) end; passaTempo()', **k); return ev('efs(AT)'), ev('CZ.concentracao')
L.execute('CONC0=nil')
confere('sem duração nem concentração', usa('SD'), ('', None)); confere('com duração', usa('FU'), ('Fúria/10', None))
L.execute('local e=NDB.getChildNodes(AT.dadosSensiveis.efeitos)[1]; e.duracao=4; e.duracaoReal=3.5'); confere('gastar de novo recomeça', (usa('FU'), ev('NDB.getChildNodes(AT.dadosSensiveis.efeitos)[1].duracaoReal')), (('Fúria/10', None), None))
confere('com concentração', (usa('PE'), 'começou a se concentrar em Postura.' in ev('CHAT[#CHAT]')), (('Fúria/10|Concentração: Postura/3', 'Postura'), True))
L.execute('NDB.getChildNodes(AT.dadosSensiveis.efeitos)[2].duracao=1'); confere('a mesma concentração recomeça', usa('PE'), ('Fúria/10|Concentração: Postura/3', 'Postura'))
confere('recusar a troca não gasta', (usa('SC2', resp=[False]), ev('SC2.valCur')), (('Fúria/10|Concentração: Postura/3', 'Postura'), 5))
confere('trocar', (usa('SC2', resp=[True]), ev('SC2.valCur'), 'parou de se concentrar em Postura' in ev('CHAT[#CHAT]')), (('Fúria/10|Concentração: Transe/nil', 'Transe'), 4, True))
L.execute('SC2.valCur=0'); confere('sem usos, nada muda', (usa('SC2'), ev('SC2.valCur')), (('Fúria/10|Concentração: Transe/nil', 'Transe'), 0))
faz('Aedrim.usaRecurso(FU,1)'); confere('+ não anota', (ev('FU.valCur'), ev('efs(AT)')), (4, 'Fúria/10|Concentração: Transe/nil'))
faz('Aedrim.conjura(BE,true)', resp=[1, True]); faz('dispara(form.aedAvisaConc)', 'passaTempo()'); confere('magia toma o lugar do recurso', (ev('efs(AT)'), ev('CZ.concentracao')), ('Fúria/10|Concentração: Bênção/10', 'Bênção'))
# um ataque que gasta o recurso também anota
L.execute('CZ.concentracao=nil; CONC0=nil; dispara(form.aedAvisaConc); passaTempo(); NDB.getChildNodes(AT.dadosSensiveis.efeitos)[1].duracao=2; if CZ.equipamentos==nil then CZ.equipamentos={} end; AQ=NDB.createChildNode(NDB.createChildNode(CZ.equipamentos,"ataques"),"item"); AQ.nome="Machado"; AQ.ataque="+5"; AQ.municao="Fúria"; AQ.qtMunicao="1"')
faz('Aedrim.ataque(AQ,true)'); confere('ataque gasta e anota', (ev('FU.valCur'), ev('efs(AT)')), (3, 'Fúria/10'))
# o jogador sem permissão pede; o mestre anota e recusa valores estranhos
L.execute('PODE=false; PEDIDOS={}; NDB.deleteNode(AT.dadosSensiveis.efeitos); AT.dadosSensiveis.efeitos=nil'); usa('FU'); confere('pede a anotação do recurso', (ev('PEDIDOS[1]'), ev('PEDIDO.recurso'), ev('PEDIDO.rodadas'), ev('efs(AT)')), ('aedRecurso', 'Fúria', 10, ''))
L.execute('MESA.meuJogador=M1; MESA.jogadores={EU,M1}'); faz('OUVE("ana","aedRecurso",PEDIDO)'); confere('mestre anota o recurso', ev('efs(AT)'), 'Fúria/10')
faz(*['OUVE("ana","aedRecurso",%s)' % p for p in ('{codigo=77}', '{codigo=77,recurso="X"}', '{codigo=77,recurso={},rodadas=3}', '{codigo=77,recurso="X",rodadas=0}', '{codigo=77,recurso="X",rodadas=1e9}')]); confere('pedido de recurso estranho', ev('efs(AT)'), 'Fúria/10')
# XML
L.execute('XR=XX.exporta(CZ); D5=NDB.newMemNodeDatabase(); XX.importa(D5,XR,false)'); confere('duração e concentração no XML', ev('(function() local r={}; for _,c in ipairs(NDB.getChildNodes(D5.contadores)) do r[#r+1]=c.name..tostring(c.duracao)..tostring(c.concentra) end; return table.concat(r,"|") end)()'), 'Fúria10nil|Postura3sim|Sortenilnil|Transenilsim')
L.execute('XR=XR:gsub([[ duracao="%d+"]],""):gsub([[ concentra="sim"]],""); XX.importa(D5,XR,false)'); confere('arquivo sem os campos não apaga', ev('(function() local c=NDB.getChildNodes(D5.contadores)[2]; return c.name..tostring(c.duracao)..tostring(c.concentra) end)()'), 'Postura3sim')
L.execute('CZ.contadores=nil; NDB.deleteNode(AQ); CZ.concentracao=nil; MESA.meuJogador=M1; PODE=false')
# sem o código: pelo login e pelo nome
faz('BANCO.atores={}; A1=ator{nome="ana"}; A2=ator{nome="x",login="EU"}', 'muda("Bênção")'); confere('pelo login', (ev('efs(A1)'), ev('efs(A2)')), ('', 'Concentração: Bênção/10'))
faz('BANCO.atores={}; A1=ator{nome="Ana"}; A3=ator{nome="Czar",chavePer=3}', 'muda("Bênção")'); confere('pelo nome', (ev('efs(A1)'), ev('efs(A3)')), ('Concentração: Bênção/10', ''))
faz('BANCO.atores={}', 'clica("Tracker")'); confere('fora do tracker', 'não está no Tracker' in aviso(), True)
faz('MESA.codigoInterno=6; MESA.abrirNDBDeMesa=function(_,n,cb) cb(nil) end', 'clica("Tracker")'); confere('tracker fechado', 'Não foi possível abrir' in aviso(), True)
faz('MESA.abrirNDBDeMesa=function() error("x") end', 'Aedrim.conjura(BE,true)', resp=[1]); confere('erro não atrapalha', ev('CZ.concentracao'), 'Bênção')
L.execute('common.onClick=ROT; MESA.meuJogador=EU; form:setNodeObject(sheet)')
# listas dos recursos: o clique na tampa abre a lista que está embaixo dela; as outras são as normais
tampas = [t for lua in sorted(__import__('pathlib').Path(pasta).glob('*.lfm.lua')) for t in re.findall(r'setName\("aedTampa(\w+)"\)', lua.read_text('utf-8-sig'))]
confere('tampas só nos recursos', tampas, ['aedCmbCurto', 'aedCmbLongo'])
L.execute('ABERTAS={}; for _,c in ipairs({fr.aedCmbCurto, fr.aedCmbLongo}) do rawset(c,"dropDown",function(o) ABERTAS[#ABERTAS+1]=o:getName() end) end')
faz('dispara(fr.aedTampaaedCmbCurto)', 'dispara(fr.aedTampaaedCmbLongo)'); confere('abrem', ev('table.concat(ABERTAS,",")'), 'aedCmbCurto,aedCmbLongo')
# ida para o site
faz('Aedrim.aplicaDano(sheet, 6)', 'clica("Copiar")')
open(saida, 'w', encoding='utf-8').write(G.CLIP)
L.execute('form:destroy()')
print(ok, 'conferências passaram')
