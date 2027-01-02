--[[
  aedrim.lua — Toda a lógica da Ficha de Aedrim: contas, rolagens, descansos, recursos e troca com o site.

  Os campos têm os mesmos nomes da ficha D&D 5e oficial do Firecast, então fichas exportadas de lá
  (<database>) também podem ser importadas aqui. As rolagens usam o common.lua oficial.
  A troca com o site usa o XML simples <fichaAedrim>, descrito em js/ficha-aedrim.js do site e lido e
  gravado em xml-aedrim.lua.

  Tudo fica na tabela global "Aedrim". Os botões das abas só chamam estas funções.
]]
require("firecast.lua");
require("ndb.lua");
require("utils.lua");
require("dialogs.lua");
require("system.lua");
local XMLAedrim = require("xml-aedrim.lua");
local PEDEM_CONCENTRACAO = require("concentracao.lua");
local RITUAIS = require("rituais.lua");
local Tracker = require("tracker.lua");

Aedrim = {};

local CURTO, LONGO = "resetsDescanso Curto", "resetsDescanso Longo"; -- campos de recarga dos contadores
-- XP mínimo de cada nível (Livro do Jogador), igual ao do site.
local XP = {0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000};

-- ---------------------------------------------------------------- utilidades
--- Número inteiro de um campo; textos como "Total" (valor de exemplo da ficha) viram 0.
local function int(v)
	return math.floor(tonumber(v) or 0);
end;
local function vazio(v)
	return v == nil or v == "";
end;
--- Número com vírgula ou ponto: "12,5", "250 po". milhar: "1.500" é mil e quinhentos. nil se não houver número.
local function numero(v, milhar)
	local t = tostring(v or ""):gsub("−", "-"):match("%-?%d[%d%.,]*");
	if t == nil then return nil; end;
	if t:find(",", 1, true) then t = t:gsub("%.", ""):gsub(",", ".");
	elseif milhar and t:find("^%-?%d%d?%d?%.%d%d%d") then t = t:gsub("%.", ""); end;
	return tonumber((t:gsub("%.$", "")));
end;
--- Escreve um número como se lê em português: 37.5 vira "37,5" e 40.0 vira "40".
local function escreve(n)
	n = math.floor(n * 100 + 0.5) / 100;
	return n == math.floor(n) and tostring(math.floor(n)) or (tostring(n):gsub("%.", ","));
end;
local function sinal(n)
	return (n >= 0 and "+" or "-") .. math.abs(n);
end;
--- PV máximo em uso: o máximo da ficha com o ajuste de magias e efeitos. "+5" ou "-10" soma; "=40" vale no lugar dele.
--- O campo PVMax nunca muda, por isso apagar o ajuste traz de volta o valor original.
local function pvMaximo(sheet, ajuste)
	local base = int(sheet.PVMax);
	local t = tostring(ajuste or sheet.PVMaxAjuste or ""):gsub("−", "-"):gsub("%s", "");
	local exato, delta = t:match("^=(%d+)"), t:match("^([+-]?%d+)");
	return exato and int(exato) or math.max(0, base + int(delta));
end;
Aedrim.pvMaximo = pvMaximo;
--- Lê o número digitado numa pergunta. Devolve nil (e avisa) se não for um inteiro positivo.
local function positivo(texto)
	local n = tonumber(texto);
	if n == nil or n < 1 or n ~= math.floor(n) then
		showMessage("Digite um número inteiro maior que zero.");
		return nil;
	end;
	return math.floor(n);
end;

--- Chat aberto da mesa em que o personagem está; nil fora de uma mesa.
local function chatDe(sheet)
	local mesa = common.getMesa(sheet);
	return mesa and (mesa.activeChat or mesa.chat) or nil;
end;
local function avisaChat(sheet, texto)
	local chat = chatDe(sheet);
	if chat then chat:enviarMensagem((sheet.nome or "Personagem") .. " " .. texto); end;
end;
--- Rola no chat e chama depois(resultado, rolagem). Só dono e mestre podem rolar, como no resto da ficha.
local function rola(sheet, dados, texto, depois)
	local chat = chatDe(sheet);
	if not chat then showMessage("Abra o personagem dentro de uma mesa para rolar os dados."); return; end;
	if not common.podeRolar(sheet) then showMessage("Só o dono do personagem ou o mestre pode rolar."); return; end;
	chat:rolarDados(dados, texto .. " (" .. (sheet.nome or "Personagem") .. ")", function(r)
		if r then depois(math.floor(r.resultado), r); end;
	end);
end;
local function subno(sheet, nome)
	if sheet[nome] == nil then sheet[nome] = {}; end;
	return sheet[nome];
end;
-- Perícias de cada atributo.
local DOS_ATRIBUTOS = {
	forca = {"atletismo"},
	destreza = {"acrobacia", "furtividade", "prestidigitacao"},
	constituicao = {},
	inteligencia = {"arcanismo", "historia", "investigacao", "natureza", "religiao"},
	sabedoria = {"adestrarAnimais", "intuicao", "medicina", "percepcao", "sobrevivencia"},
	carisma = {"atuacao", "enganacao", "intimidacao", "persuasao"}
};
-- Dados de vida: o campo DadosDeVida guarda o total ("5d10 + 2d6") e dadosVidaGastos, quantos de cada tipo já foram gastos.
--- Lista {dado, total, gastos}, do maior dado para o menor.
local function dadosVida(sheet)
	local lista, porDado = {}, {};
	for q, d in tostring(sheet.DadosDeVida or ""):gmatch("(%d*)[dD](%d+)") do
		local x = porDado[d];
		if not x then x = {dado = d, total = 0}; porDado[d] = x; lista[#lista + 1] = x; end;
		x.total = x.total + (tonumber(q) or 1);
	end;
	for _, x in ipairs(lista) do x.gastos = math.min(x.total, int(sheet.dadosVidaGastos and sheet.dadosVidaGastos["d" .. x.dado])); end;
	table.sort(lista, function(a, b) return int(a.dado) > int(b.dado); end);
	return lista;
end;
local function totalDV(sheet)
	local total = 0;
	for _, x in ipairs(dadosVida(sheet)) do total = total + x.total; end;
	return total;
end;
local function poeGastos(sheet, dado, gastos)
	subno(sheet, "dadosVidaGastos")["d" .. dado] = tostring(math.max(0, gastos));
end;

-- ---------------------------------------------------------------- importar e exportar
--- Confere se o texto é o XML que esta ficha entende. Devolve nil ou a explicação do problema.
function Aedrim.problemaNoXML(xml)
	if vazio(xml) then return "Não há nada para importar."; end;
	if xml:find("<fichaAedrim[%s>]") or xml:find("<database[%s>]") then return nil; end;
	if xml:find("<personagemAedrim", 1, true) then
		return "Este XML é do formato antigo do site. Abra-o no site e exporte de novo.";
	end;
	if xml:sub(1, 2) == "PK" then return "Este arquivo é um .zip. Extraia o .xml de dentro dele e importe o .xml."; end;
	return "Isto não é uma ficha exportada pelo site de Aedrim ou pelo Firecast.";
end;

--- Importar um <database> apaga a ficha inteira antes. Isto devolve o que só existe no Firecast (retrato,
--- aliados, anotações ricas...). O XML simples não precisa: ele só mexe nos campos que traz.
local function devolveSoDoFirecast(sheet, antes)
	for _, no in ipairs({"imagens", "aliados"}) do
		if sheet[no] == nil and antes[no] ~= nil then sheet[no] = antes[no]; end;
	end;
	for _, campo in ipairs({"bonusHabilidades", "bonusResistencias", "barraPV", "barraXP", "barraXPAchada"}) do
		if sheet[campo] == nil then sheet[campo] = antes[campo]; end;
	end;
	-- Conjurações secundárias e as magias delas: o formato antigo não as conhece.
	if antes.magias ~= nil and antes.magias.secundarias ~= nil then
		if sheet.magias == nil then sheet.magias = {}; end;
		if sheet.magias.secundarias == nil then sheet.magias.secundarias = antes.magias.secundarias; end;
		if sheet.magias.magias == nil then sheet.magias.magias = {}; end;
		for n = 0, 9 do
			local nivel, novas = "nivel" .. n, {};
			local listaNova = sheet.magias.magias[nivel];
			for _, m in ipairs(NDB.getChildNodes(listaNova)) do novas[m.nome or ""] = m; end;
			for _, m in ipairs(NDB.getChildNodes(antes.magias.magias and antes.magias.magias[nivel])) do
				if not vazio(m.origem) then
					local nova = novas[m.nome or ""];
					if nova then nova.origem = m.origem;
					else
						if sheet.magias.magias[nivel] == nil then sheet.magias.magias[nivel] = {}; end;
						NDB.copy(NDB.createChildNode(sheet.magias.magias[nivel], "item"), m);
					end;
				end;
			end;
		end;
	end;
	if antes.pericias ~= nil and sheet.pericias ~= nil then -- bônus próprio de cada perícia
		for id in pairs(common.pericias) do
			local extra = "extra" .. id;
			if sheet.pericias[extra] == nil then sheet.pericias[extra] = antes.pericias[extra]; end;
		end;
	end;
	if antes.resistencias ~= nil and sheet.resistencias ~= nil then -- e de cada resistência
		for atr in pairs(DOS_ATRIBUTOS) do
			local extra = "extra" .. atr;
			if sheet.resistencias[extra] == nil then sheet.resistencias[extra] = antes.resistencias[extra]; end;
		end;
	end;
	local grupos = {caracteristicas = {"olhos", "pele", "cabelo"}, outros = {"anotacoes2", "anotacoes_melhorado"}};
	for no, campos in pairs(grupos) do
		if antes[no] ~= nil then
			for _, campo in ipairs(campos) do
				local v = antes[no][campo];
				if v ~= nil then
					if sheet[no] == nil then sheet[no] = {}; end;
					if sheet[no][campo] == nil then sheet[no][campo] = v; end;
				end;
			end;
		end;
	end;
end;

--- Recoloca o estado da sessão: PV, espaços gastos, testes contra a morte e contadores.
local function devolveEstadoDeJogo(sheet, antes)
	sheet.PVMaxAjuste = antes.PVMaxAjuste;
	if not vazio(antes.PV) then sheet.PV = math.min(int(antes.PV), pvMaximo(sheet)); end;
	sheet.PVTemporario = antes.PVTemporario;
	sheet.concentracao = antes.concentracao;
	if antes.testesContraMorte ~= nil then sheet.testesContraMorte = antes.testesContraMorte; end;
	if antes.magias ~= nil and sheet.magias ~= nil then
		for n = 1, 9 do
			local total = int(sheet.magias["espacosTotais" .. n]);
			if total > 0 then
				sheet.magias["espacosGastos" .. n] = tostring(math.min(total, int(antes.magias["espacosGastos" .. n])));
			end;
		end;
	end;
	if antes.magias ~= nil and sheet.magias ~= nil then
		if int(sheet.magias.pactoTotal) > 0 then
			sheet.magias.pactoGastos = tostring(math.min(int(sheet.magias.pactoTotal), int(antes.magias.pactoGastos)));
		end;
		for _, o in ipairs(NDB.getChildNodes(sheet.magias.secundarias)) do
			for _, velha in ipairs(NDB.getChildNodes(antes.magias.secundarias)) do
				if velha.id == o.id then o.usosGastos = velha.usosGastos; end;
			end;
		end;
	end;
	for _, x in ipairs(dadosVida(sheet)) do
		poeGastos(sheet, x.dado, math.min(x.total, int(antes.dadosVidaGastos and antes.dadosVidaGastos["d" .. x.dado])));
	end;
	if antes.contadores == nil then return; end;
	if sheet.contadores == nil then sheet.contadores = {}; end;
	local novos = {};
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do novos[c.name or ""] = c; end;
	for _, velho in ipairs(NDB.getChildNodes(antes.contadores)) do
		local novo = novos[velho.name or ""];
		if novo then
			-- Guarda quantos usos foram GASTOS, para o nível novo já vir com o uso a mais.
			local gastos = math.max(0, int(velho.valMax) - int(velho.valCur));
			local resta = math.max(0, int(novo.valMax) - gastos);
			novo.valPrev = resta; novo.valCur = resta; -- valPrev antes: importar não é gastar, então não avisa no chat
		elseif vazio(velho.doSite) then -- os do site que não vieram são de uma classe que saiu
			NDB.copy(NDB.createChildNode(sheet.contadores, "item"), velho);
		end;
	end;
end;

--- Troca o conteúdo da ficha pelo XML. A cópia de antes fica no formulário para o botão Desfazer.
function Aedrim.aplicaXML(sheet, form, xml, manterJogo)
	Aedrim.migraDadosDeVida(sheet);
	local antes = NDB.newMemNodeDatabase();
	NDB.importXML(antes, NDB.exportXML(sheet));
	local ok, erro = pcall(function()
		if xml:find("<fichaAedrim[%s>]") then
			XMLAedrim.importa(sheet, xml, manterJogo);
		else
			NDB.importXML(sheet, xml);
			devolveSoDoFirecast(sheet, antes);
		end;
		Aedrim.migraDadosDeVida(sheet);
		Aedrim.preparaPacto(sheet);
		if manterJogo then devolveEstadoDeJogo(sheet, antes); end;
	end);
	if not ok then
		NDB.importXML(sheet, NDB.exportXML(antes));
		showMessage("O XML não pôde ser importado e a ficha voltou ao que era.\n" .. tostring(erro));
		return false;
	end;
	rawset(form, "_aedrimAntes", antes);
	Aedrim.pvImportado(sheet);
	showMessage("Ficha de " .. (sheet.nome or "personagem") .. " importada.");
	return true;
end;

--- Pergunta como importar quando a ficha já tem um personagem.
local function importa(sheet, form, xml)
	local problema = Aedrim.problemaNoXML(xml);
	if problema then showMessage(problema); return; end;
	if vazio(sheet.nome) and vazio(sheet.classeENivel) then
		Aedrim.aplicaXML(sheet, form, xml, false);
		return;
	end;
	Dialogs.choose("Esta ficha já tem " .. (sheet.nome or "um personagem") .. ". Como importar?",
		{"Atualizar: manter PV, espaços gastos e contadores da sessão", "Substituir: usar tudo do arquivo"},
		function(escolheu, i)
			if escolheu then Aedrim.aplicaXML(sheet, form, xml, i == 1); end;
		end, 1);
end;

function Aedrim.importarArquivo(sheet, form)
	Dialogs.openFile("Escolha o XML exportado pelo site", "application/xml", false, function(arquivos)
		local arq = arquivos[1];
		if not arq then return; end;
		local bytes = {};
		arq.stream:read(bytes, arq.stream.size);
		importa(sheet, form, Utils.binaryDecode(bytes, "utf8"));
	end);
end;

function Aedrim.colarDoSite(sheet, form)
	local ok, texto = pcall(System.getClipboardText);
	if not ok then showMessage("Este Firecast não deixou ler a área de transferência. Use Importar arquivo."); return; end;
	importa(sheet, form, texto);
end;

function Aedrim.desfazer(sheet, form)
	local antes = rawget(form, "_aedrimAntes");
	if not antes then showMessage("Não há importação para desfazer desde que a ficha foi aberta."); return; end;
	Dialogs.confirmYesNo("Voltar a ficha ao que era antes da última importação?", function(sim)
		if not sim then return; end;
		NDB.importXML(sheet, NDB.exportXML(antes));
		rawset(form, "_aedrimAntes", nil);
		Aedrim.pvImportado(sheet);
	end);
end;

function Aedrim.exportarArquivo(sheet)
	local bytes, stream = {}, Utils.newMemoryStream();
	Utils.binaryEncode(bytes, "utf8", XMLAedrim.exporta(sheet));
	stream:write(bytes);
	-- Sem os caracteres que o Windows não aceita em nomes de arquivo.
	local nome = (vazio(sheet.nome) and "personagem" or sheet.nome):gsub('[\\/:*?"<>|]', "");
	Dialogs.saveFile("Salvar ficha", stream, nome .. ".xml", "application/xml",
		function() stream:close(); end, function() stream:close(); end);
end;

function Aedrim.copiarParaSite(sheet)
	local ok = pcall(System.setClipboardText, XMLAedrim.exporta(sheet));
	showMessage(ok and "XML copiado. No site, use \"Colar XML em vez de abrir arquivo\"." or "Não foi possível copiar. Use Exportar arquivo.");
end;

-- ---------------------------------------------------------------- dano, cura e concentração
-- PV que um botão (ou a importação) acabou de gravar. O aviso de mudança do PV chega depois, e com isto ele sabe que
-- não é dano digitado e não pede outro teste de concentração.
local pvResolvido = nil;

function Aedrim.pvImportado(sheet) pvResolvido = int(sheet.PV); end;

--- Teste de Constituição para manter a concentração: CD 10 ou metade do dano, o que for maior.
local function testaConcentracao(sheet, dano)
	local magia = sheet.concentracao;
	local cd = math.max(10, math.floor(dano / 2));
	local bonus = int(sheet.resistencias and sheet.resistencias.bonusconstituicao);
	Dialogs.choose("Dano " .. dano .. ": teste de concentração em " .. magia .. ", CD " .. cd, {"Normal", "Vantagem", "Desvantagem"}, function(escolheu, modo)
		if not escolheu then return; end;
		local nota = modo == 2 and ", com vantagem" or modo == 3 and ", com desvantagem" or "";
		rola(sheet, (modo == 1 and "1d20" or "2d20") .. sinal(bonus), "Concentração em " .. magia .. ", CD " .. cd .. nota, function(total, r)
			if modo ~= 1 then -- dos dois d20, só um conta
				local a, b = r.ops[1].resultados[1], r.ops[1].resultados[2];
				total = math.floor(total - a - b + (modo == 2 and math.max(a, b) or math.min(a, b)));
			end;
			if total >= cd then
				avisaChat(sheet, "tirou " .. total .. " e manteve a concentração em " .. magia .. ".");
			else
				if sheet.concentracao == magia then sheet.concentracao = nil; end;
				avisaChat(sheet, "tirou " .. total .. " e perdeu a concentração em " .. magia .. ".");
			end;
		end);
	end, 1);
end;
--- O que o dano faz com a concentração: com 0 PV ela acaba; senão, pede o teste.
local function danoNaConcentracao(sheet, dano)
	if vazio(sheet.concentracao) or dano <= 0 then return; end;
	if int(sheet.PV) <= 0 then
		avisaChat(sheet, "caiu e perdeu a concentração em " .. sheet.concentracao .. ".");
		sheet.concentracao = nil;
	else
		testaConcentracao(sheet, dano);
	end;
end;

function Aedrim.aplicaDano(sheet, dano)
	local temp, antes = int(sheet.PVTemporario), int(sheet.PV);
	local noTemp = math.min(temp, dano); -- os PV temporários são gastos primeiro
	if noTemp > 0 then sheet.PVTemporario = temp - noTemp; end;
	local novo = math.max(0, antes - (dano - noTemp));
	if novo ~= antes then pvResolvido = novo; end;
	sheet.PV = novo;
	danoNaConcentracao(sheet, dano);
end;

--- Espera a pessoa terminar de digitar: só age quando o campo fica parado por um instante.
local function quandoParar(form, chave, acao)
	local vez = (rawget(form, chave) or 0) + 1;
	rawset(form, chave, vez);
	setTimeout(function()
		if rawget(form, chave) == vez then acao(); end;
	end, 1200);
end;
--- Quem pode mexer nas barras deste personagem: devolve mesa, personagem e dono, ou nada. Só o dono ou o mestre.
local function podeNasBarras(sheet)
	local mesa, personagem = common.getMesa(sheet), common.getPersonagem(sheet);
	if not mesa or not personagem then return; end;
	local eu, dono = mesa.meuJogador, personagem.dono;
	if not eu or not (eu.isMestre or (dono and eu == dono)) then return; end;
	return mesa, personagem, dono;
end;
--- O jogador está usando esta ficha? As barras dele só acompanham a ficha principal.
local function emUso(sheet, dono)
	if not dono then return false; end;
	local principal = dono.personagemPrincipal;
	return not principal or principal == 0 or common.isMainChar(sheet) == true;
end;
--- Manda /hp ou /xp ao chat da mesa. O alvo fica vazio quando é a própria pessoa; o mestre usa o login do dono.
local function mandaComando(sheet, comando, valor)
	local mesa, _, dono = podeNasBarras(sheet);
	if not mesa or not mesa.chat or not emUso(sheet, dono) then return; end;
	local alvo = mesa.meuJogador == dono and "" or dono.login .. " ";
	mesa.chat:enviarMensagem(comando .. " " .. alvo .. "=" .. valor);
end;
--- Grava atual e máximo na barra (1 a 4). O comando de chat só muda o atual; o máximo depende disto. A barra é do
--- personagem; a do jogador também é pedida, porque nem toda versão do Firecast copia uma na outra.
local function gravaBarra(sheet, barra, atual, maximo)
	local mesa, personagem, dono = podeNasBarras(sheet);
	if not mesa then return; end;
	local ok, erro = pcall(function()
		personagem:asyncUpdate({["bar" .. (barra - 1) .. "Val"] = atual, ["bar" .. (barra - 1) .. "Max"] = maximo});
	end);
	if not ok then Log.i("Ficha de Aedrim", "barra do personagem: " .. tostring(erro)); end;
	if emUso(sheet, dono) then dono:requestSetBarValue(barra, atual, maximo); end;
end;
local function lePV(sheet) return int(sheet.PV), not vazio(sheet.PVMax) and pvMaximo(sheet) or nil; end;
--- "6500/14000" → 6500, 14000. Sem o segundo número, vale o XP do próximo nível.
local function leXP(sheet)
	local texto = tostring(sheet.experiencia and sheet.experiencia.valor or ""):gsub("%.", "");
	local xp = tonumber(texto:match("^%s*(%d+)"));
	return xp, tonumber(texto:match("/%s*(%d+)")) or Aedrim.proximoXP(sheet);
end;
local function barraDoPV(sheet) return tonumber(sheet.barraPV) or 1; end;
local function mandaPV(sheet, comComando)
	if sheet.barraPV == "nao" or vazio(sheet.PV) then return; end;
	local pv, maximo = lePV(sheet);
	if comComando then mandaComando(sheet, "/hp", pv); end;
	gravaBarra(sheet, barraDoPV(sheet), pv, maximo);
end;
--- O Firecast não diz qual barra é a de XP. A ficha descobre vendo qual delas o /xp mudou; na dúvida não grava o
--- máximo em nenhuma, e o jogador escolhe a barra na aba Exportar/Importar.
local function mandaXP(sheet)
	local xp, maximo = leXP(sheet);
	if sheet.barraXP == "nao" or not xp then return; end;
	local barra = tonumber(sheet.barraXP) or tonumber(sheet.barraXPAchada);
	if barra then
		mandaComando(sheet, "/xp", xp);
		gravaBarra(sheet, barra, xp, maximo);
		return;
	end;
	local mesa, _, dono = podeNasBarras(sheet);
	if not mesa or not emUso(sheet, dono) then return; end;
	local antes = {};
	for i = 1, 4 do antes[i] = dono:getBarValue(i); end;
	mandaComando(sheet, "/xp", xp);
	setTimeout(function()
		local mudou, igual = {}, {};
		for i = 1, 4 do
			local v = dono:getBarValue(i);
			if i ~= barraDoPV(sheet) and v ~= nil then
				if v ~= antes[i] then mudou[#mudou + 1] = i; end;
				if v == xp and xp > 0 then igual[#igual + 1] = i; end;
			end;
		end;
		local achada = #mudou == 1 and mudou[1] or #mudou == 0 and #igual == 1 and igual[1] or nil;
		if achada then
			sheet.barraXPAchada = achada;
			gravaBarra(sheet, achada, xp, maximo);
		end;
	end, 2000);
end;
--- Quantas rodadas a magia dura, para o tracker contar: "até 1 minuto" são 10. De 1 hora em diante fica sem número.
function Aedrim.rodadasDaMagia(magia)
	local t = tostring(magia and magia.duracao or ""):lower();
	local n = tonumber(t:match("(%d+)%s*rodada"));
	if not n then n = tonumber(t:match("(%d+)%s*minuto")); n = n and n * 10; end;
	return n and n > 0 and n <= 100 and math.floor(n) or nil;
end;
--- A duração escrita nos detalhes de um recurso, em turnos (rodadas); nil sem ela.
local function rodadasDoRecurso(c)
	local n = c and math.floor(tonumber(c.duracao) or 0) or 0;
	return n >= 1 and n < 1000 and n or nil;
end;
--- Quem é o personagem, para achá-lo no Tracker de Combate: devolve a mesa e os dados dele, ou nada se não dá para mexer.
local function noTracker(sheet)
	local mesa, personagem, dono = podeNasBarras(sheet);
	if not mesa then return; end;
	local item = Firecast.getBibliotecaItemDe(personagem);
	local usa = emUso(sheet, dono); -- a segunda ficha de um jogador não vale pelo ator que só tem o nome dele
	return mesa, {codigo = item and item.codigoInterno, nome = personagem.nome or sheet.nome, login = usa and dono.login or nil, nick = usa and dono.nick or nil};
end;
local function mandaAoTracker(mesa, qual, p, depois)
	local ok, erro = pcall(Tracker.anota, mesa, qual, p, depois); -- um problema no tracker nunca atrapalha a ficha
	if not ok then Log.i("Ficha de Aedrim", "tracker: " .. tostring(erro)); depois("fechado"); end;
end;
--- Põe no Tracker de Combate a magia em que o personagem se concentra, ou tira se ele parou. "renova" recomeça a
--- contagem de rodadas. depois(resultado) recebe o que Tracker.anota devolve, ou "sem" se não dá para mexer.
function Aedrim.anotaNoTracker(sheet, renova, depois)
	depois = depois or function() end;
	local mesa, p = noTracker(sheet);
	if not mesa then depois("sem"); return; end;
	local magia = nil;
	for n = 0, 9 do
		local lista = sheet.magias and sheet.magias.magias and sheet.magias.magias["nivel" .. n];
		for _, m in ipairs(NDB.getChildNodes(lista)) do
			if not vazio(m.nome) and m.nome == sheet.concentracao then magia = magia or m; end;
		end;
	end;
	local rodadas = Aedrim.rodadasDaMagia(magia);
	if not rodadas and not vazio(sheet.concentracao) then -- a concentração pode vir de um recurso
		for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
			if c.concentra == "sim" and c.name == sheet.concentracao then rodadas = rodadas or rodadasDoRecurso(c); end;
		end;
	end;
	p.magia, p.rodadas, p.renova = not vazio(sheet.concentracao) and sheet.concentracao or nil, rodadas, renova == true;
	mandaAoTracker(mesa, "aedConcentracao", p, depois);
end;
--- common.rolaIniciativa chama isto com o resultado final, já com vantagem ou desvantagem.
function Aedrim.aoRolarIniciativa(sheet, resultado)
	local ok, erro = pcall(function()
		local mesa, p = noTracker(sheet);
		if not mesa then return; end;
		p.iniciativa = resultado;
		mandaAoTracker(mesa, "aedIniciativa", p, function() end);
	end);
	if not ok then Log.i("Ficha de Aedrim", "iniciativa no tracker: " .. tostring(erro)); end;
end;
--- Um recurso com duração foi gasto: vira um efeito no tracker.
local function anotaRecurso(sheet, c)
	local ok, erro = pcall(function()
		local mesa, p = noTracker(sheet);
		if not mesa then return; end;
		p.recurso, p.rodadas = c.name, rodadasDoRecurso(c);
		mandaAoTracker(mesa, "aedRecurso", p, function() end);
	end);
	if not ok then Log.i("Ficha de Aedrim", "recurso no tracker: " .. tostring(erro)); end;
end;
function Aedrim.concentracaoMudou(sheet, form)
	quandoParar(form, "_aedVezConc", function() Aedrim.anotaNoTracker(sheet, true); end);
end;
--- Botão "Anotar concentração no tracker": o mesmo que acontece sozinho, mas diz o que houve. Serve para quem já estava
--- concentrado quando entrou no tracker.
local RESPOSTAS = {
	sem = "Abra o personagem dentro de uma mesa. Só o dono dele ou o mestre muda o tracker.",
	fora = "O personagem não está no Tracker de Combate. Arraste-o da biblioteca para o tracker e tente de novo.",
	fechado = "Não foi possível abrir o Tracker de Combate desta mesa. O mestre precisa ativá-lo nas janelas acopláveis.",
	pedido = "Pedido enviado ao mestre. A anotação aparece se o personagem estiver no tracker e o mestre, na mesa, tiver esta ficha instalada."};
function Aedrim.botaoTracker(sheet)
	if sheet == nil then return; end;
	Aedrim.anotaNoTracker(sheet, false, function(r)
		showMessage(RESPOSTAS[r] or vazio(sheet.concentracao) and "O personagem não está concentrado em nenhuma magia, e o tracker ficou sem a anotação." or "O tracker mostra a concentração em " .. sheet.concentracao .. ".");
	end);
end;
--- Ao abrir uma ficha, o Firecast do mestre passa a atender os pedidos dos jogadores desta mesa.
function Aedrim.escutaTracker(sheet)
	pcall(function() Tracker.abre(common.getMesa(sheet)); end);
end;

--- Escolhas de uma ficha nova: PV na 1ª barra e XP descoberta sozinha.
function Aedrim.escolheBarras(sheet)
	if vazio(sheet.barraPV) then sheet.barraPV = "1"; end;
	if vazio(sheet.barraXP) then sheet.barraXP = "auto"; end;
end;
--- Botão "Atualizar barras agora".
function Aedrim.mandaBarras(sheet)
	if sheet == nil then return; end;
	if not podeNasBarras(sheet) then showMessage("Abra o personagem dentro de uma mesa. Só o dono dele ou o mestre muda as barras."); return; end;
	mandaPV(sheet, true);
	mandaXP(sheet);
end;
function Aedrim.pvMaxMudou(sheet, form)
	quandoParar(form, "_aedVezPVMax", function() mandaPV(sheet, false); end);
end;
--- Mudou o ajuste do máximo: a barra acompanha, e o que passar de um máximo que diminuiu se perde (não conta como dano).
function Aedrim.ajusteMudou(sheet, form, antigo)
	if rawget(form, "_aedAjusteAntes") == nil then rawset(form, "_aedAjusteAntes", tostring(antigo or "")); end;
	quandoParar(form, "_aedVezAjuste", function()
		local antes, agora = pvMaximo(sheet, rawget(form, "_aedAjusteAntes")), pvMaximo(sheet);
		rawset(form, "_aedAjusteAntes", nil);
		if agora < antes and int(sheet.PVMax) > 0 and int(sheet.PV) > agora then
			pvResolvido = agora;
			sheet.PV = agora; -- o aviso de mudança do PV manda o /hp
		end;
		mandaPV(sheet, false);
	end);
end;
--- O PV mudou por esta pessoa, digitando ou por um botão: atualiza a barra e, se foi dano, testa a concentração.
function Aedrim.pvMudou(sheet, form, antigo)
	if rawget(form, "_aedPVAntes") == nil then rawset(form, "_aedPVAntes", int(antigo)); end;
	quandoParar(form, "_aedVezPV", function()
		local antes = rawget(form, "_aedPVAntes");
		if vazio(sheet.PV) then return; end; -- apagou para digitar outro: o valor de antes continua valendo
		rawset(form, "_aedPVAntes", nil);
		local novo, resolvido = int(sheet.PV), pvResolvido;
		pvResolvido = nil;
		if novo == antes then return; end;
		mandaPV(sheet, true);
		if novo < antes and novo ~= resolvido then danoNaConcentracao(sheet, antes - novo); end;
	end);
end;
function Aedrim.xpMudou(sheet, form)
	quandoParar(form, "_aedVezXP", function() mandaXP(sheet); end);
end;

function Aedrim.aplicaCura(sheet, cura)
	if int(sheet.PV) == 0 then sheet.testesContraMorte = nil; end; -- voltou a si: zera os testes
	sheet.PV = math.min(math.max(pvMaximo(sheet), int(sheet.PV)), int(sheet.PV) + cura);
end;

--- Pergunta um número e chama acao(sheet, n).
local function pergunta(sheet, titulo, texto, acao)
	Dialogs.inputQuery(titulo, texto, "", function(v)
		local n = positivo(v);
		if n then acao(sheet, n); end;
	end);
end;
function Aedrim.dano(sheet) pergunta(sheet, "Dano", "Quanto de dano?", Aedrim.aplicaDano); end;
function Aedrim.cura(sheet) pergunta(sheet, "Cura", "Quantos PV recupera?", Aedrim.aplicaCura); end;
function Aedrim.temporarios(sheet)
	pergunta(sheet, "PV temporários", "Quantos PV temporários recebe?", function(s, n)
		s.PVTemporario = math.max(int(s.PVTemporario), n); -- não acumulam: fica o maior
	end);
end;

-- ---------------------------------------------------------------- espaços de magia
function Aedrim.textoEspacos(sheet, n)
	local total = sheet and sheet.magias and int(sheet.magias["espacosTotais" .. n]) or 0;
	if total <= 0 then return "—"; end;
	return math.max(0, total - int(sheet.magias["espacosGastos" .. n])) .. " de " .. total;
end;
--- delta = 1 gasta um espaço; delta = -1 devolve.
function Aedrim.espaco(sheet, n, delta)
	local total = sheet.magias and int(sheet.magias["espacosTotais" .. n]) or 0;
	if total <= 0 then showMessage("O personagem não tem espaços de " .. n .. "º círculo."); return; end;
	local gastos = int(sheet.magias["espacosGastos" .. n]) + delta;
	if gastos > total then showMessage("Não restam espaços de " .. n .. "º círculo."); return; end;
	sheet.magias["espacosGastos" .. n] = tostring(math.max(0, gastos));
end;
local function devolveEspacos(sheet)
	for n = 1, 9 do
		if sheet.magias ~= nil and int(sheet.magias["espacosTotais" .. n]) > 0 then sheet.magias["espacosGastos" .. n] = "0"; end;
	end;
end;

--- Refaz a posição e a altura dos flowLayouts, de dentro para fora. O Firecast não faz isso sozinho quando um
--- flowPart aparece ou some; os plugins oficiais também chamam needRealign depois de mudar a visibilidade.
local function rearruma(...)
	for _, flow in ipairs({...}) do flow:needRealign(); end;
end;

-- ---------------------------------------------------------------- Magia de Pacto (Bruxo)
-- Os espaços do pacto são todos do mesmo círculo (magias.pactoNivel), voltam no descanso curto e servem para
-- qualquer magia do personagem, até as de outra classe.
local function classeBruxo(sheet)
	local classes = tostring(sheet.classeENivel or ""):gsub("%b()", ""):lower();
	local conjuradora = tostring(sheet.magias and sheet.magias.classeConjuradora or ""):lower();
	if not classes:find("bruxo", 1, true) and not (vazio(classes) and conjuradora:find("bruxo", 1, true)) then return nil; end;
	local puro = not classes:find("/", 1, true);
	return tonumber(classes:match("bruxo%s*(%d+)")) or puro and Aedrim.nivel(sheet) or 1, puro;
end;
--- Tabela do Bruxo no Livro do Jogador: espaços e círculo no nível n.
local function tabelaPacto(n) return n >= 17 and 4 or n >= 11 and 3 or n >= 2 and 2 or 1, math.min(5, (n + 1) // 2); end;
--- Preenche o pacto de um Bruxo: aproveita os espaços comuns de quem só é Bruxo (era onde eles ficavam) ou usa a
--- tabela. Depois só acompanha o nível se o jogador não mudou os números.
function Aedrim.preparaPacto(sheet)
	local nivel, puro = classeBruxo(sheet);
	if not nivel then return; end;
	if sheet.magias == nil then sheet.magias = {}; end;
	local m = sheet.magias;
	local total, circulo = tabelaPacto(nivel);
	if vazio(m.pactoTotal) then
		if puro then
			local achado, quantos = nil, 0;
			for n = 1, 9 do
				if int(m["espacosTotais" .. n]) > 0 then achado = n; quantos = quantos + 1; end;
			end;
			if quantos == 1 then
				total, circulo = int(m["espacosTotais" .. achado]), achado;
				m.pactoGastos = tostring(int(m["espacosGastos" .. achado]));
				m["espacosTotais" .. achado] = nil; m["espacosGastos" .. achado] = nil;
			end;
		end;
	else
		local t, c = tabelaPacto(int(m.pactoAuto));
		if vazio(m.pactoAuto) or int(m.pactoTotal) ~= t or int(m.pactoNivel) ~= c then return; end;
	end;
	m.pactoTotal = tostring(total); m.pactoNivel = tostring(circulo); m.pactoAuto = nivel;
end;
--- "Espaços de pacto" fica sempre à vista, com qualquer classe; com 0 ou vazio, o nível e o contador somem.
function Aedrim.mostraPacto(sheet, form)
	if sheet == nil then return; end;
	local total = sheet.magias and int(sheet.magias.pactoTotal) or 0;
	form.aedPartePactoNivel:setVisible(total > 0);
	form.aedParteUsoPacto:setVisible(total > 0);
	rearruma(form.aedFaixaMagia, form.aedFluMagias);
	if total > 0 and vazio(sheet.magias.pactoNivel) then sheet.magias.pactoNivel = "1"; end; -- senão a lista ficaria em branco
	form.aedValUsoPacto:setText(total > 0 and math.max(0, total - int(sheet.magias.pactoGastos)) .. " de " .. total or "—");
end;
--- delta = 1 gasta um espaço de pacto; delta = -1 devolve.
function Aedrim.pacto(sheet, delta)
	local total = sheet.magias and int(sheet.magias.pactoTotal) or 0;
	local gastos = total > 0 and int(sheet.magias.pactoGastos) + delta or 0;
	if total <= 0 then showMessage("Escreva em Espaços de pacto quantos espaços o personagem tem."); return; end;
	if gastos > total then showMessage("Não restam espaços de Magia de Pacto."); return; end;
	sheet.magias.pactoGastos = tostring(math.max(0, gastos));
end;

--- Usos de uma conjuração secundária: delta = 1 gasta, delta = -1 devolve.
function Aedrim.usaSecundaria(o, delta)
	if o == nil then return; end;
	local total, gastos = int(o.usosMax), int(o.usosGastos) + delta;
	if total <= 0 then showMessage("Escreva no Total quantos usos esta conjuração tem."); return; end;
	if gastos > total then showMessage("Não restam usos de " .. (vazio(o.nome) and "esta conjuração" or o.nome) .. "."); return; end;
	o.usosGastos = tostring(math.max(0, gastos));
end;
local function devolveUsos(sheet, longo)
	for _, o in ipairs(NDB.getChildNodes(sheet.magias and sheet.magias.secundarias)) do
		if int(o.usosGastos) > 0 and (o.recarga == "curto" or (longo and o.recarga ~= "nao")) then o.usosGastos = "0"; end;
	end;
	if sheet.magias and int(sheet.magias.pactoGastos) > 0 then sheet.magias.pactoGastos = "0"; end;
end;

-- ---------------------------------------------------------------- descansos
--- Tipos de dado de vida do personagem: {"10", "6"} numa multiclasse "5d10 + 2d6".
function Aedrim.tiposDV(sheet)
	local tipos = {};
	for i, x in ipairs(dadosVida(sheet)) do tipos[i] = x.dado; end;
	return tipos;
end;
--- Até a 1.7.0 (e na ficha D&D 5e) os dados de vida eram um contador, "Dados de Vida" ou "Dados de Vida d10".
--- Os gastos passam para o campo próprio e o contador sai da lista de recursos.
function Aedrim.migraDadosDeVida(sheet)
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
		if XMLAedrim.ehDadoDeVida(c.name) then
			local gastos = math.max(0, int(c.valMax) - int(c.valCur));
			local tipo = tostring(c.name):match("[dD](%d+)%s*$") or tostring(c.rolagem or ""):match("[dD](%d+)");
			if vazio(sheet.DadosDeVida) and tipo and int(c.valMax) > 0 then sheet.DadosDeVida = int(c.valMax) .. "d" .. tipo; end;
			local lista = dadosVida(sheet);
			for _, x in ipairs(lista) do -- sem o tipo no nome, os maiores são os gastos primeiro
				if not tostring(c.name):find("[dD]%d+%s*$") or x.dado == tipo then
					local n = math.min(gastos, x.total - x.gastos);
					if n > 0 then poeGastos(sheet, x.dado, x.gastos + n); gastos = gastos - n; end;
				end;
			end;
			if #lista > 0 then NDB.deleteNode(c); end;
		end;
	end;
end;
local MAX_TIPOS_DV = 4; -- quadros de dado de vida na aba Personagem
function Aedrim.mostraDadosDeVida(sheet, form)
	if sheet == nil then return; end;
	local lista = dadosVida(sheet);
	for i = 1, MAX_TIPOS_DV do
		local x = lista[i];
		form["aedParteDV" .. i]:setVisible(x ~= nil);
		if x then
			form["aedRolaDV" .. i]:setText("d" .. x.dado);
			form["aedValDV" .. i]:setText((x.total - x.gastos) .. " de " .. x.total);
		end;
	end;
	rearruma(form.aedLinDV);
end;
--- Os sinais − e + do quadro: gasta (1) ou devolve (-1) um dado sem rolar.
function Aedrim.dadoDeVida(sheet, i, delta)
	local x = sheet and dadosVida(sheet)[i];
	if not x then return; end;
	if x.gastos + delta > x.total then showMessage("Não restam dados de vida d" .. x.dado .. "."); return; end;
	poeGastos(sheet, x.dado, x.gastos + delta);
end;
--- Gasta um dado de vida: rola, soma a Constituição e recupera os PV (no mínimo 0).
function Aedrim.rolaDadoDeVida(sheet, i)
	local x = sheet and dadosVida(sheet)[i];
	if not x then return; end;
	if x.gastos >= x.total then showMessage("Não restam dados de vida d" .. x.dado .. "."); return; end;
	if int(sheet.PVMax) > 0 and int(sheet.PV) >= pvMaximo(sheet) then showMessage("Os PV já estão no máximo. O dado de vida não foi gasto."); return; end;
	local con = int(sheet.atributos and sheet.atributos.modconstituicao);
	rola(sheet, "1d" .. x.dado .. (con ~= 0 and sinal(con) or ""), "Dado de vida", function(total)
		poeGastos(sheet, x.dado, x.gastos + 1);
		Aedrim.aplicaCura(sheet, math.max(0, total));
	end);
end;

--- Aplica num contador a recarga escolhida no recurso (mesmas opções da ficha oficial).
local function recarrega(sheet, c, regra, valor)
	local max, atual = int(c.valMax), int(c.valCur);
	if regra == "Completa" then c.valCur = max;
	elseif regra == "Recupera Metade (⌃)" then c.valCur = math.min(max, atual + math.ceil(max / 2));
	elseif regra == "Recupera Metade (⌄)" then c.valCur = math.min(max, atual + math.floor(max / 2));
	elseif regra == "Muda em" or regra == "Muda para" then
		local conta = common.interpreta(c, (tostring(valor or ""):gsub("−", "-")));
		local perde = conta:sub(1, 1) == "-"; -- "-1" e "-1d4" tiram usos
		if regra == "Muda em" and atual >= max and not perde then return; end; -- já está cheio
		local function aplica(n) c.valCur = math.max(0, math.min(max, regra == "Muda em" and atual + n or n)); end;
		if tonumber(conta) then aplica(int(conta));
		elseif conta:match("^%-%d*[dD]%d+$") then rola(sheet, conta:sub(2), c.name or "Contador", function(n) aplica(-n); end); -- rola 1d4 e subtrai
		elseif not vazio(conta) then rola(sheet, (perde and "0" or "") .. conta, c.name or "Contador", aplica); end;
	end;
end;

--- O que um descanso curto recupera sozinho (sem contar os dados de vida).
local function fimDescansoCurto(sheet)
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
		recarrega(sheet, c, c[CURTO], c[CURTO .. "2"]);
	end;
	devolveUsos(sheet, false);
	avisaChat(sheet, "terminou um descanso curto.");
end;

--- Pergunta quantos dados de cada tipo gastar, rola todos juntos e termina o descanso.
function Aedrim.descansoCurto(sheet)
	local lista, partes, quantos = {}, {}, 0;
	for _, x in ipairs(dadosVida(sheet)) do
		if x.gastos < x.total then lista[#lista + 1] = x; end;
	end;
	local function rolaTudo()
		if quantos == 0 then fimDescansoCurto(sheet); return; end;
		local con = int(sheet.atributos and sheet.atributos.modconstituicao) * quantos;
		rola(sheet, table.concat(partes, "+") .. (con ~= 0 and sinal(con) or ""), "Dados de vida", function(total)
			for _, x in ipairs(lista) do
				if x.usa > 0 then poeGastos(sheet, x.dado, x.gastos + x.usa); end;
			end;
			Aedrim.aplicaCura(sheet, math.max(0, total));
			fimDescansoCurto(sheet);
		end);
	end;
	local function perguntaTipo(i)
		local x = lista[i];
		if not x then rolaTudo(); return; end;
		local restam = x.total - x.gastos;
		Dialogs.inputQuery("Descanso curto", "Quantos dados de vida d" .. x.dado .. " gastar? Restam " .. restam .. ". Use 0 para nenhum.", "0", function(v)
			local n = tonumber(v);
			if n == nil or n < 0 or n ~= math.floor(n) or n > restam then
				showMessage("Digite um número de 0 a " .. restam .. ".");
				return;
			end;
			x.usa = math.floor(n);
			if x.usa > 0 then partes[#partes + 1] = x.usa .. "d" .. x.dado; quantos = quantos + x.usa; end;
			perguntaTipo(i + 1);
		end);
	end;
	perguntaTipo(1);
end;

--- Livro do Jogador: o descanso longo devolve metade do total de dados de vida (no mínimo 1), aqui dos maiores para
--- os menores. Devolve o texto do que voltou: "2d10 + 1d8".
local function devolveDadosVida(sheet)
	local volta, r = math.max(1, totalDV(sheet) // 2), {};
	for _, x in ipairs(dadosVida(sheet)) do
		local n = math.min(volta, x.gastos);
		if n > 0 then poeGastos(sheet, x.dado, x.gastos - n); volta = volta - n; r[#r + 1] = n .. "d" .. x.dado; end;
	end;
	return table.concat(r, " + ");
end;

function Aedrim.aplicaDescansoLongo(sheet)
	sheet.PV = pvMaximo(sheet);
	sheet.PVTemporario = 0;
	sheet.testesContraMorte = nil;
	sheet.concentracao = nil;
	devolveEspacos(sheet);
	devolveUsos(sheet, true);
	local dados = devolveDadosVida(sheet);
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
		if vazio(c[LONGO]) or c[LONGO] == "Não Muda" then
			-- O que volta num descanso curto também volta num longo, inteiro. Se o curto tira usos ou dá um valor exato, o longo faz igual.
			local curto, valor = c[CURTO], tostring(c[CURTO .. "2"] or "");
			if curto == "Muda para" or curto == "Muda em" and (valor:find("^%s*%-") or valor:find("^%s*−")) then recarrega(sheet, c, curto, valor);
			elseif not vazio(curto) and curto ~= "Não Muda" then c.valCur = int(c.valMax); end;
		else
			recarrega(sheet, c, c[LONGO], c[LONGO .. "2"]);
		end;
	end;
	avisaChat(sheet, "terminou um descanso longo" .. (dados ~= "" and " e recuperou " .. dados .. " em dados de vida" or "") .. ".");
end;
function Aedrim.descansoLongo(sheet)
	if int(sheet.PV) < 1 then showMessage("É preciso ter ao menos 1 PV para ganhar os benefícios de um descanso longo."); return; end;
	Dialogs.confirmYesNo("Fazer um descanso longo? PV, espaços de magia, recursos e metade dos dados de vida serão recuperados.", function(sim)
		if sim then Aedrim.aplicaDescansoLongo(sheet); end;
	end);
end;

-- ---------------------------------------------------------------- XP
--- Nível total: soma os números de "Guerreiro 3 / Mago 2 (Evocação)".
function Aedrim.nivel(sheet)
	local total = 0;
	for n in tostring(sheet.classeENivel or ""):gsub("%b()", ""):gmatch("%d+") do total = total + int(n); end;
	if total == 0 then total = totalDV(sheet); end; -- ficha à mão, só com o nome da classe
	return math.max(1, math.min(20, total));
end;
--- XP do próximo nível; nil no nível 20.
function Aedrim.proximoXP(sheet) return XP[Aedrim.nivel(sheet) + 1]; end;
function Aedrim.somaXP(sheet, ganho)
	if sheet.experiencia == nil then sheet.experiencia = {}; end;
	local xp = int(tostring(sheet.experiencia.valor or ""):match("^%s*(%d+)")) + ganho;
	local proximo = Aedrim.proximoXP(sheet);
	sheet.experiencia.valor = xp .. "/" .. (proximo or "");
	if proximo and xp >= proximo then
		showMessage("XP suficiente para o nível " .. (Aedrim.nivel(sheet) + 1) .. "! Copie a ficha para o site, use LVL UP! e importe de volta com Atualizar.");
	end;
end;
function Aedrim.ganharXP(sheet) pergunta(sheet, "Experiência", "Quanto de XP ganhou?", Aedrim.somaXP); end;

-- ---------------------------------------------------------------- resumo no chat
function Aedrim.resumo(sheet)
	if not chatDe(sheet) then showMessage("Abra o personagem dentro de uma mesa para usar o chat."); return; end;
	local espacos = {};
	for n = 1, 9 do
		local t = Aedrim.textoEspacos(sheet, n);
		if t ~= "—" then espacos[#espacos + 1] = n .. "º: " .. t; end;
	end;
	local linhas = {"(" .. (sheet.raca or "?") .. ", " .. (sheet.classeENivel or "?") .. ")",
		"PV " .. int(sheet.PV) .. "/" .. pvMaximo(sheet) .. (int(sheet.PVTemporario) > 0 and " +" .. int(sheet.PVTemporario) .. " temporários" or "") .. " · CA " .. int(sheet.CA)};
	if #espacos > 0 then linhas[#linhas + 1] = "Espaços de magia: " .. table.concat(espacos, " · "); end;
	if not vazio(sheet.concentracao) then linhas[#linhas + 1] = "Concentrado em " .. sheet.concentracao; end;
	avisaChat(sheet, table.concat(linhas, "\n"));
end;

-- ---------------------------------------------------------------- navegação e cabeçalho
local ABAS = {"Personagem", "Combate", "Inventario", "Magias", "Tracos", "Historia", "Anotacoes", "Site"};
--- Mostra a página de uma aba e destaca o nome dela no cabeçalho.
function Aedrim.abre(form, aba)
	for _, id in ipairs(ABAS) do
		local ativa = id == aba;
		form["aedPagina" .. id]:setVisible(ativa);
		form["aedAbaLinha" .. id]:setVisible(ativa);
		form["aedAbaTexto" .. id]:setFontColor(ativa and "#FFFFFF" or "#B3A8A6");
	end;
	if aba == "Magias" then rearruma(form.aedFaixaMagia, form.aedFluMagias); end; -- o pacto pode ter mudado com a aba fechada
end;

--- Nome, raça, classe, PV e CA aparecem no cabeçalho em todas as abas.
function Aedrim.cabecalho(sheet, form)
	form.aedCabTitulo:setText(vazio(sheet.nome) and "Personagem sem nome" or sheet.nome);
	local partes = {};
	if not vazio(sheet.raca) then partes[#partes + 1] = sheet.raca; end;
	if not vazio(sheet.classeENivel) then partes[#partes + 1] = sheet.classeENivel; end;
	form.aedCabSub:setText(#partes > 0 and table.concat(partes, "  ·  ") or "Importe um personagem ou preencha à mão");
	local pv, max, temp = int(sheet.PV), pvMaximo(sheet), int(sheet.PVTemporario);
	form.aedValMedPV:setText(pv .. "/" .. max .. (temp > 0 and " +" .. temp or ""));
	-- Com ajuste, o rótulo do PV mostra o máximo que está valendo.
	local rotulo = max ~= int(sheet.PVMax) and " (máx. " .. max .. ")" or "";
	form.aedRotPV:setText((rotulo == "" and "Pontos de vida" or "PV") .. rotulo);
	form.aedRotPV2:setText((rotulo == "" and "Atuais" or "PV") .. rotulo);
	form.aedValMedCA:setText(vazio(sheet.CA) and "—" or tostring(int(sheet.CA)));
	for _, barra in ipairs({form.aedBarraPV, form.aedBarraPV2}) do -- a da aba Personagem e a do Combate
		barra:setMax(math.max(1, max));
		barra:setPosition(math.max(0, math.min(pv, math.max(1, max))));
	end;
end;

--- Os seis marcadores dos testes contra a morte.
function Aedrim.marcaMorte(sheet, form)
	for _, id in ipairs({"s0", "s1", "s2", "f0", "f1", "f2"}) do
		form["aedMorte_" .. id]:setText(Aedrim.ligado(sheet, "testesContraMorte", id) and "●" or "○");
	end;
end;

-- ---------------------------------------------------------------- campos de ligar e desligar
function Aedrim.ligado(sheet, no, campo)
	return sheet[no] ~= nil and sheet[no][campo] == true;
end;
function Aedrim.alterna(sheet, no, campo)
	if not sheet then return; end;
	if sheet[no] == nil then sheet[no] = {}; end;
	sheet[no][campo] = not Aedrim.ligado(sheet, no, campo);
end;
function Aedrim.alternaCampo(sheet, campo)
	if sheet then sheet[campo] = not (sheet[campo] == true); end;
end;
local function secundariasDe(ficha) return NDB.getChildNodes(ficha.magias and ficha.magias.secundarias); end;
-- Largura e altura de cada janela de detalhes quando a ficha tem espaço para elas, e as medidas de agora.
local QUADROS = {popAedMagia = {760, 720}, popAedAtaque = {534, 600}, popAedRecurso = {534, 452}};
local medidas = {};
local function medida(quadro) return medidas[quadro] or QUADROS[quadro]; end;
--- Mede quanto a janela de detalhes pode ter para caber na ficha. O que passa da ficha o Firecast corta, sem rolar.
local function mede(quadro, ficha)
	local function cabe(quer, tem) return type(tem) == "number" and tem > 100 and math.min(quer, tem - 16) or quer; end;
	medidas[quadro] = {cabe(QUADROS[quadro][1], ficha and ficha:getWidth()), cabe(QUADROS[quadro][2], ficha and ficha:getHeight())};
	return medidas[quadro][1], medidas[quadro][2];
end;
local function cabeNaFicha(pop, quadro, ficha)
	local largura, altura = mede(quadro, ficha);
	pop:setWidth(largura); pop:setHeight(altura);
end;
--- Uma linha de rolagem: os quatro campos lado a lado ou, na janela estreita, em duas fileiras. A opção de ataque também quebra.
function Aedrim.alturaDaRolagem() return medida("popAedMagia")[1] < 500 and 150 or 98; end;
function Aedrim.cabeANota() return medida("popAedMagia")[1] >= 420; end; -- sem lugar, a nota passaria por cima do ✕
function Aedrim.alturaDaOpcao() return medida("popAedAtaque")[1] < 460 and 168 or 116; end;
local DESCRICAO_MIN = 200; -- altura mínima da descrição da magia (pedido de Keura)
-- Menor altura do miolo de cada janela, com todas as partes inteiras. acha: controle da janela pelo nome.
local MINIMO = {
	popAedMagia = function(magia, acha)
		local colunas = math.max(1, math.min(7, math.floor((medida("popAedMagia")[1] - 46) / 146)));
		local campos = 52 * math.ceil(7 / colunas);
		local lista = #NDB.getChildNodes(magia.efeitos) * Aedrim.alturaDaRolagem() + 6;
		acha("aedPopMagLin"):setHeight(campos);
		acha("aedListaEfeitos"):setHeight(lista);
		-- nome 44, marcas 34, título das rolagens 42, rótulo da descrição 16, botões 46
		return 182 + campos + lista + DESCRICAO_MIN;
	end,
	popAedAtaque = function(ataque) -- títulos 72, imagem e campos 156, ajuda 18, botão 40, folga 8
		return 294 + math.max(1, #NDB.getChildNodes(ataque.optsAttack)) * Aedrim.alturaDaOpcao();
	end,
	popAedRecurso = function() return 422; end,
};
--- Dá a altura do miolo da janela de detalhes. Se tudo couber, ele ocupa a janela; senão, a janela rola do título aos botões.
function Aedrim.arrumaPop(pop, quadro)
	local item, miolo = pop:getNodeObject(), pop:findControlByName("aedMiolo" .. quadro);
	if item == nil or miolo == nil then return; end;
	local minimo = MINIMO[quadro](item, function(nome) return pop:findControlByName(nome); end);
	miolo:setHeight(math.max(minimo, medida(quadro)[2] - 24)); -- 22 das bordas e 2 de folga, para não rolar à toa
end;
--- Resposta ao Firecast (onCalculateSize), que chama ao abrir a janela e quando a tela muda de tamanho com ela aberta.
function Aedrim.tamanhoDaJanela(pop, quadro, ficha)
	local largura, altura = mede(quadro, ficha);
	Aedrim.arrumaPop(pop, quadro);
	return largura, altura;
end;
--- A ficha mudou de tamanho: as janelas de detalhes acompanham, mesmo abertas.
function Aedrim.mudouTamanho(form)
	for quadro in pairs(QUADROS) do
		local pop = form[quadro];
		if pop then cabeNaFicha(pop, quadro, form.aedFundo); Aedrim.arrumaPop(pop, quadro); end;
	end;
end;
--- Abre o quadro de detalhes de um item. O quadro fica na aba; o item só diz de quem são os dados.
function Aedrim.detalhes(item, quadro)
	local pop = item:findControlByName(quadro);
	if pop == nil or item.sheet == nil then return; end;
	cabeNaFicha(pop, quadro, item:findControlByName("aedFundo")); -- antes dos dados: a largura muda as linhas
	if quadro == "popAedMagia" then Aedrim.efeitosDaMagia(item.sheet); end;
	local miolo = pop:findControlByName("aedMiolo" .. quadro);
	if miolo then miolo:setHeight(10); end; -- encolher o miolo leva a rolagem de volta ao topo
	if quadro == "popAedMagia" then -- as opções entram antes da ficha, para a caixa já abrir com a escolhida
		pop:setNodeObject(nil);
		local combo, nomes, ids = pop:findControlByName("aedCmbPopMagOrigem"), {"Principal"}, {""};
		for _, o in ipairs(secundariasDe(NDB.getRoot(item.sheet))) do
			nomes[#nomes + 1] = vazio(o.nome) and "Outra fonte" or o.nome; ids[#ids + 1] = o.id;
		end;
		if combo then combo:setItems(nomes); combo:setValues(ids); end;
	end;
	if quadro == "popAedAtaque" then pop:setNodeObject(nil); end; -- refaz as opções, com os recursos de agora
	pop:setNodeObject(item.sheet);
	if quadro == "popAedMagia" then Aedrim.mostraMarcasMagia(pop); end;
	if quadro == "popAedRecurso" then Aedrim.mostraMarcaRecurso(pop); end;
	if quadro == "popAedAtaque" then Aedrim.recursosNaCaixa(item.sheet, pop:findControlByName("aedCmbPopAtqMun")); end;
	Aedrim.arrumaPop(pop, quadro);
	pop:showPopupEx("center", item);
end;

-- ---------------------------------------------------------------- contas da ficha

local CONJURACAO = {int = "inteligencia", sab = "sabedoria", car = "carisma"};
local MARCAS = {[0] = "○", [1] = "●", [2] = "★", [3] = "◐"}; -- 3 é a meia proficiência (Pau pra Toda Obra)

--- Grava só o que mudou, para uma conta não disparar outra sem necessidade.
local function poe(no, campo, valor)
	if no[campo] ~= valor then no[campo] = valor; end;
end;
--- Grau de proficiência de 0 a 3. Fichas antigas guardam verdadeiro/falso.
local function grau(v)
	if v == true then return 1; end;
	local n = int(v);
	return MARCAS[n] and n or 0;
end;

--- Modificadores, resistências, perícias, CA, magia e carga. form é opcional: com ele, os marcadores
--- de proficiência também são redesenhados.
function Aedrim.recalcula(sheet, form)
	local atributos, resist, pericias = subno(sheet, "atributos"), subno(sheet, "resistencias"), subno(sheet, "pericias");
	local prof = int(sheet.bonusProficiencia);
	-- O antigo bônus único das perícias passa para o bônus próprio de cada uma.
	if int(sheet.bonusHabilidades) ~= 0 then
		for _, lista in pairs(DOS_ATRIBUTOS) do
			for _, id in ipairs(lista) do pericias["extra" .. id] = sinal(int(pericias["extra" .. id]) + int(sheet.bonusHabilidades)); end;
		end;
		sheet.bonusHabilidades = nil;
	end;
	-- O mesmo com o bônus único das resistências.
	if int(sheet.bonusResistencias) ~= 0 then
		for atr in pairs(DOS_ATRIBUTOS) do resist["extra" .. atr] = sinal(int(resist["extra" .. atr]) + int(sheet.bonusResistencias)); end;
	end;
	if sheet.bonusResistencias ~= nil then sheet.bonusResistencias = nil; end;
	local mods = {};
	for atr in pairs(DOS_ATRIBUTOS) do
		local valor = tonumber(atributos[atr]);
		mods[atr] = valor and math.floor(valor / 2) - 5 or nil;
		poe(atributos, "mod" .. atr, mods[atr]);
		poe(atributos, "mod" .. atr .. "str", mods[atr] and sinal(mods[atr]) or nil);
	end;
	--- O jogador pode trocar o atributo de um teste: vale o maior dos dois.
	local function total(no, id, atr, extra, n)
		local mod = mods[atr];
		local outro = mods[no["bonus" .. id .. "strAltAtr"] or ""];
		if outro then mod = math.max(outro, mod or outro); end;
		local soma = mod and mod + extra + (n == 1 and prof or n == 2 and prof * 2 or n == 3 and prof // 2 or 0) or nil;
		poe(no, "bonus" .. id, soma);
		poe(no, "bonus" .. id .. "str", soma and sinal(soma) or nil);
	end;
	for atr, lista in pairs(DOS_ATRIBUTOS) do
		local n = grau(resist[atr]) == 1 and 1 or 0; -- resistência só tem proficiência inteira
		total(resist, atr, atr, int(resist["extra" .. atr]), n);
		if form then form["aedProfSalva_" .. atr]:setText(MARCAS[n]); end;
		for _, id in ipairs(lista) do
			n = grau(pericias[id]);
			total(pericias, id, atr, int(pericias["extra" .. id]), n);
			if form then form["aedProf_" .. id]:setText(MARCAS[n]); end;
		end;
	end;

	-- Defesas com contas, como a Constituição do bárbaro, mudam junto com os atributos.
	if Aedrim.defesasSemDados(sheet) then Aedrim.somaDefesas(sheet); end;
	-- CA: 10 + Destreza (até 2 com armadura média, nada com pesada) + defesas em uso.
	if mods.destreza or sheet.caEquip ~= nil then
		local des = mods.destreza or 0;
		if sheet.caEquipDexMode == "heavyArmor" then des = 0; elseif sheet.caEquipDexMode == "mediumArmor" then des = math.min(des, 2); end;
		poe(sheet, "CA", 10 + int(sheet.caEquip) + des);
	end;
	poe(sheet, "caConta", Aedrim.contaDaCA(sheet));

	local magias = subno(sheet, "magias");
	for n = 1, 9 do -- a ficha D&D 5e oficial enche os espaços sem valor com as palavras "Total" e "Gastos"
		for _, campo in ipairs({"espacosTotais" .. n, "espacosGastos" .. n}) do
			if magias[campo] ~= nil and tonumber(magias[campo]) == nil then magias[campo] = nil; end;
		end;
	end;
	local modMagia = mods[CONJURACAO[magias.habilidadeDeConjuracao or ""] or ""];
	local ataque = modMagia and modMagia + prof + int(magias.ataqueExtra) or nil;
	poe(magias, "cdDaMagia", modMagia and 8 + modMagia + prof + int(magias.cdExtra) or nil);
	poe(magias, "bonusAtaque", ataque);
	poe(magias, "bonusAtaqueSTR", ataque and sinal(ataque) or nil);

	Aedrim.recalculaSecundarias(sheet);

	-- Sobrepeso, em kg: Força x 2,5 e Força x 5, pelo tamanho da criatura. O que o jogador escreveu vale no lugar.
	local forca, tamanho = tonumber(atributos.forca) or 0, tonumber(sheet.weightSize) or 1;
	local extra = numero(sheet.weightAdd) or 0;
	local leve, maxima = forca * 2.5 * tamanho + extra, forca * 5 * tamanho + extra;
	if form then
		-- O valor calculado vai no rótulo: o exemplo dentro de um campo transparente não aparece no Firecast.
		form.aedRotCargaLeve:setText(numero(sheet.cargaLeve) and "Carga leve" or "Carga leve: " .. escreve(leve));
		form.aedRotCargaMaxima:setText(numero(sheet.cargaMaxima) and "Máxima" or "Máxima: " .. escreve(maxima));
	end;
	leve, maxima = numero(sheet.cargaLeve) or leve, numero(sheet.cargaMaxima) or maxima;
	local peso, estado = numero(sheet.weight) or 0, "Sem sobrepeso.";
	if peso > maxima then
		estado = "Acima da carga máxima: -6 m de deslocamento e desvantagem em testes, ataques e resistências de Força, Destreza e Constituição.";
	elseif peso > leve then
		estado = "Sobrecarga: -3 m de deslocamento.";
	end;
	poe(sheet, "cargaEstado", estado);
	if form then form.aedValCarga:setFontColor(peso > leve and "#F0889A" or "#EFE6D8"); end;
	poe(sheet, "weightLift", forca * 15 * tamanho);
end;

-- ---------------------------------------------------------------- tesouro
local EM_OURO = {pc = 0.01, pp = 0.1, pe = 0.5, po = 1, pl = 10};
--- Soma quantidade x valor das joias e obras de arte, em peças de ouro. no: a ficha ou um dos tesouros.
function Aedrim.somaTesouro(no)
	local eq = NDB.getRoot(no).equipamento;
	if eq == nil then return; end;
	local total, lista = 0, NDB.getChildNodes(eq.tesouros);
	for _, t in ipairs(lista) do
		local moeda = tostring(t.valor or ""):lower():match("p[cpeol]%f[%A]");
		total = total + (numero(t.quantidade) or 1) * (numero(t.valor, true) or 0) * (EM_OURO[moeda] or 1);
	end;
	poe(eq, "tesouroTotal", #lista > 0 and "Tesouro: " .. escreve(total) .. " po" or "Tesouro");
end;

-- ---------------------------------------------------------------- armaduras, escudos e outras defesas
local ARMADURAS = {lightArmor = true, mediumArmor = true, heavyArmor = true};
local TIPOS_DEFESA = {"lightArmor", "mediumArmor", "heavyArmor", "shield", "other"};
-- Livro do Jogador, com os nomes da loja do site: {nome, tipo, CA (no escudo, bônus), peso em kg, desvantagem em Furtividade}
local ARMADURAS_DO_LIVRO = {
	{"Armadura acolchoada", "lightArmor", "11", "4", true}, {"Armadura de couro", "lightArmor", "11", "5"}, {"Armadura de couro batido", "lightArmor", "12", "6,5"},
	{"Gibão de peles", "mediumArmor", "12", "6"}, {"Camisão de malha", "mediumArmor", "13", "10"}, {"Brunea", "mediumArmor", "14", "22,5", true},
	{"Peitoral", "mediumArmor", "14", "10"}, {"Meia-armadura", "mediumArmor", "15", "20", true},
	{"Cota de anéis", "heavyArmor", "14", "20", true}, {"Cota de malha", "heavyArmor", "16", "27,5", true}, {"Cota de talas", "heavyArmor", "17", "30", true},
	{"Armadura de placas", "heavyArmor", "18", "32,5", true}
};
-- O que mais dá CA, do botão "+ Outro". semArmadura: vale no lugar da armadura (o jogador não vê essa marca).
local OUTRAS_DEFESAS = {
	{opcao = "Em branco: característica de classe, item, magia...", typeEnum = "other"},
	{opcao = "Estilo de Luta: Defesa, +1 (com armadura)", nome = "Estilo de Luta: Defesa", typeEnum = "other", caBonus = "+1"},
	{opcao = "Anel ou Manto de Proteção, +1", nome = "Item de proteção", typeEnum = "other", caBonus = "+1"},
	{opcao = "Escudo da Fé (magia), +2", nome = "Escudo da Fé", typeEnum = "other", caBonus = "+2"},
	{opcao = "Defesa sem armadura: 10 + Destreza + Constituição (Bárbaro)", nome = "Defesa sem armadura", typeEnum = "other", caBonus = "CON", semArmadura = true},
	{opcao = "Defesa sem armadura: 10 + Destreza + Sabedoria (Monge)", nome = "Defesa sem armadura", typeEnum = "other", caBonus = "SAB", semArmadura = true},
	{opcao = "Armadura natural: 13 + Destreza", nome = "Armadura natural", typeEnum = "other", caBonus = "13", semArmadura = true},
	{opcao = "Armadura Arcana (magia): 13 + Destreza", nome = "Armadura Arcana", typeEnum = "other", caBonus = "13", semArmadura = true},
	{opcao = "Armadura natural do Constructo: 17, sem Destreza", nome = "Armadura natural", typeEnum = "heavyArmor", caBonus = "17"}
};
local NOME_TIPO = {lightArmor = "leve", mediumArmor = "média", heavyArmor = "pesada"};

local function defesasDe(ficha) return NDB.getChildNodes(ficha.equipamentos and ficha.equipamentos.defesas); end;

--- Armadura e defesa sem armadura disputam o mesmo lugar: só uma vale por vez. Em Outro, 10 ou mais sem sinal é uma
--- CA inteira (armadura natural 13) e também ocupa esse lugar; com sinal ("+12") continua sendo bônus.
local function vestida(d)
	return ARMADURAS[d.typeEnum] or (d.typeEnum == "other" and (d.semArmadura == true or tostring(d.caBonus or ""):find("^%s*[1-9]%d%s*$") ~= nil)) or false;
end;

--- Falso quando não há defesas ou alguma em uso rola dados: essas só mudam quando o jogador mexe nelas.
function Aedrim.defesasSemDados(ficha)
	local defesas = defesasDe(ficha);
	for _, d in ipairs(defesas) do
		if d.active == true and tostring(d.caBonus or ""):lower():find("%dd%d") then return false; end;
	end;
	return #defesas > 0;
end;

--- Quanto a defesa soma acima de 10. Aceita contas e dados, como "DES/2" ou "18+1".
--- Numa armadura escreve-se a CA dela, como no livro (16); fichas antigas têm só o que passa de 10 (+6). Valem as duas.
local function bonusDaDefesa(d)
	local bonus = tonumber(d.caBonus);
	if bonus == nil and not vazio(d.caBonus) then
		local conta = common.interpreta(d, d.caBonus);
		if not conta:find("[^%d%+%-]") then
			bonus = 0;
			for n in conta:gmatch("[%+%-]?%d+") do bonus = bonus + int(n); end;
		else -- com dados, quem rola é o Firecast
			local r = Firecast.interpretarRolagem("1d1-1"):concatenar(Firecast.interpretarRolagem(conta));
			r:rolarLocalmente();
			bonus = r.resultado;
		end;
	end;
	bonus = int(bonus);
	return vestida(d) and bonus >= 10 and bonus - 10 or bonus;
end;

--- Soma as defesas em uso, a partir de qualquer nó da ficha.
function Aedrim.somaDefesas(no)
	local ficha = NDB.getRoot(no);
	local ca, modo = 0, nil;
	for _, d in ipairs(defesasDe(ficha)) do
		if d.active == true then
			ca = ca + bonusDaDefesa(d);
			if d.typeEnum == "heavyArmor" then modo = "heavyArmor"; elseif d.typeEnum == "mediumArmor" and modo == nil then modo = "mediumArmor"; end;
		end;
	end;
	poe(ficha, "caEquip", ca);
	poe(ficha, "caEquipDexMode", modo);
	poe(ficha, "caConta", Aedrim.contaDaCA(ficha));
end;

--- A conta da CA por extenso: "Camisão de malha 13 + Destreza 2 + Escudo 2 = 17".
function Aedrim.contaDaCA(ficha)
	local base, outras = "10", {};
	local total, des = 10, int(ficha.atributos and ficha.atributos.moddestreza);
	for _, d in ipairs(defesasDe(ficha)) do
		if d.active == true then
			local bonus = bonusDaDefesa(d);
			total = total + bonus;
			if ARMADURAS[d.typeEnum] then
				base = (vazio(d.nome) and "Armadura" or d.nome) .. " " .. (10 + bonus);
			elseif bonus ~= 0 then
				outras[#outras + 1] = (bonus < 0 and " - " or " + ") .. (vazio(d.nome) and "Defesa" or d.nome) .. " " .. math.abs(bonus);
			end;
		end;
	end;
	local modo, nota = ficha.caEquipDexMode, "";
	if modo == "heavyArmor" then des = 0; elseif modo == "mediumArmor" and des > 2 then des = 2; nota = " (máximo)"; end;
	local textoDes = modo == "heavyArmor" and "" or (des < 0 and " - " or " + ") .. "Destreza " .. math.abs(des) .. nota;
	return base .. textoDes .. table.concat(outras) .. " = " .. (total + des);
end;

--- Só vale uma armadura (ou defesa sem armadura) e um escudo por vez. Ela também dispensa a defesa que veio
--- pronta do site, que já traz a de lá: daí em diante a ficha faz a conta sozinha.
local function tiraAsOutras(d)
	local eu = NDB.getNodeHandle(d);
	for _, o in ipairs(defesasDe(NDB.getRoot(d))) do
		if NDB.getNodeHandle(o) ~= eu and o.active == true and
			((vestida(d) and (vestida(o) or o.nome == XMLAedrim.DEFESA_SITE)) or (d.typeEnum == "shield" and o.typeEnum == "shield")) then
			o.active = false;
		end;
	end;
end;
function Aedrim.usaDefesa(d)
	if not d then return; end;
	d.active = not (d.active == true);
	if d.active then tiraAsOutras(d); end;
	Aedrim.somaDefesas(d);
end;
function Aedrim.trocaTipoDefesa(d, tipo)
	if not d then return; end;
	d.typeEnum = tipo;
	if d.active == true then tiraAsOutras(d); end;
	Aedrim.somaDefesas(d);
end;

--- O jogador escreveu outra CA numa defesa em uso: ela pode ter passado a valer no lugar da armadura.
function Aedrim.mudouCA(d)
	if d and d.active == true then tiraAsOutras(d); end;
end;

--- "Desv. furtividade", ao lado do nome: vale para armaduras e para Outro.
function Aedrim.marcaDefesa(d)
	if not d then return; end;
	if ARMADURAS[d.typeEnum] or d.typeEnum == "other" then d.penalidade = not (d.penalidade == true); end;
end;

--- Cria a defesa e já a põe em uso, se não houver outra ocupando o lugar.
local function criaDefesa(sheet, lista, dados)
	local d = lista:append();
	if not d then return; end;
	for campo, valor in pairs(dados) do d[campo] = valor; end;
	if vazio(d.caBonus) and d.typeEnum ~= "other" then return; end; -- armadura em branco espera a CA
	for _, o in ipairs(defesasDe(sheet)) do
		if o.active == true and ((vestida(d) and vestida(o)) or (d.typeEnum == "shield" and o.typeEnum == "shield")) then return; end;
	end;
	Aedrim.usaDefesa(d);
end;
--- Botão "+ Armadura": escolhe uma do livro ou começa em branco.
function Aedrim.novaArmadura(sheet, lista)
	if not sheet then return; end;
	local opcoes = {"Em branco (preencher à mão)"};
	for i, a in ipairs(ARMADURAS_DO_LIVRO) do opcoes[i + 1] = a[1] .. " (" .. NOME_TIPO[a[2]] .. ", CA " .. a[3] .. ")"; end;
	Dialogs.choose("Qual armadura?", opcoes, function(escolheu, i)
		if not escolheu then return; end;
		local a = ARMADURAS_DO_LIVRO[i - 1] or {nil, "lightArmor"};
		criaDefesa(sheet, lista, {nome = a[1], typeEnum = a[2], caBonus = a[3], peso = a[4], penalidade = a[5]});
	end, 1);
end;
function Aedrim.novoEscudo(sheet, lista)
	if sheet then criaDefesa(sheet, lista, {nome = "Escudo", typeEnum = "shield", caBonus = "+2", peso = "3"}); end;
end;
--- Botão "+ Outro": qualquer outra coisa que dê CA. Um bônus soma com tudo; defesa sem armadura substitui a armadura.
function Aedrim.novaOutraDefesa(sheet, lista)
	if not sheet then return; end;
	local opcoes = {};
	for i, a in ipairs(OUTRAS_DEFESAS) do opcoes[i] = a.opcao; end;
	Dialogs.choose("O que dá CA?", opcoes, function(escolheu, i)
		if not escolheu then return; end;
		local a = OUTRAS_DEFESAS[i];
		criaDefesa(sheet, lista, {nome = a.nome, typeEnum = a.typeEnum, caBonus = a.caBonus, semArmadura = a.semArmadura});
	end, 1);
end;

--- Marcas e rótulos de um item da lista.
function Aedrim.mostraDefesa(d, form)
	if not d then return; end;
	form.aedEmUso:setText(d.active == true and "●" or "○");
	local armadura = ARMADURAS[d.typeEnum];
	form.aedMarcaDef:setVisible(armadura ~= nil or d.typeEnum == "other"); -- escudo não tem a marca
	form.aedMarcaDef:setColor(d.penalidade == true and "#9E1F32" or "#3A2F42");
	form.aedMarcaDefTexto:setFontColor(d.penalidade == true and "#FFFFFF" or "#B3A8A6");
	form.aedRotBonusCA:setText(armadura and "CA da armadura" or "Bônus na CA");
	for _, tipo in ipairs(TIPOS_DEFESA) do
		local marcado = d.typeEnum == tipo;
		form["aedTipo_" .. tipo]:setColor(marcado and "#9E1F32" or "#3A2F42");
		form["aedTipoTexto_" .. tipo]:setFontColor(marcado and "#FFFFFF" or "#B3A8A6");
	end;
end;
--- Acerta fichas antigas: o tipo escrito como texto livre ("Armadura pesada") e a armadura com só o que passa de 10.
function Aedrim.tipoDaDefesa(d)
	if d == nil then return; end;
	if d.typeEnum == nil and not vazio(d.tipo) then
		local t = tostring(d.tipo):lower();
		for _, par in ipairs({{"leve", "lightArmor"}, {"méd", "mediumArmor"}, {"med", "mediumArmor"}, {"pesad", "heavyArmor"}, {"escudo", "shield"}, {"outr", "other"}}) do
			if t:find(par[1], 1, true) then d.typeEnum = par[2]; break; end;
		end;
	end;
	local n = tonumber(d.caBonus);
	if ARMADURAS[d.typeEnum] and n and n < 10 then d.caBonus = tostring(math.floor(10 + n)); end;
end;

-- ---------------------------------------------------------------- perícias e rolagens
function Aedrim.trocaPericia(sheet, id)
	if not sheet then return; end;
	local p = subno(sheet, "pericias");
	p[id] = (grau(p[id]) + 1) % 4;
end;
function Aedrim.trocaResistencia(sheet, atr)
	if not sheet then return; end;
	local r = subno(sheet, "resistencias");
	r[atr] = grau(r[atr]) == 1 and 0 or 1;
end;
--- Regras especiais de uma perícia: usar outro atributo (vale o maior) ou um mínimo no d20.
function Aedrim.opcoesPericia(sheet, id)
	if not sheet then return; end;
	local p, campo = subno(sheet, "pericias"), "bonus" .. id .. "str";
	Dialogs.choose(common.pericias[id] or id, {"Usar também outro atributo", "Valor mínimo no d20"}, function(escolheu, i)
		if not escolheu then return; end;
		if i == 1 then
			local ids = {"forca", "destreza", "constituicao", "inteligencia", "sabedoria", "carisma"};
			Dialogs.choose("Qual atributo? Vale o maior dos dois.", {"Força", "Destreza", "Constituição", "Inteligência", "Sabedoria", "Carisma", "Nenhum"},
				function(ok, j) if ok then p[campo .. "AltAtr"] = ids[j]; end; end);
		else
			Dialogs.inputQuery("Valor mínimo no d20", "Resultados menores contam como este. Vazio para nenhum.", tostring(p[campo .. "MinRoll"] or ""),
				function(v) p[campo .. "MinRoll"] = tonumber(v); end);
		end;
	end);
end;

--- Todas as rolagens passam por aqui. direto = clique (Shift e Ctrl valem); senão, pergunta o tipo.
local function lanca(sheet, funcao, args, direto)
	if not sheet then return; end;
	if not chatDe(NDB.getRoot(sheet)) then showMessage("Abra o personagem dentro de uma mesa para rolar os dados."); return; end;
	common.onClick(sheet, funcao, args, nil, direto);
end;
function Aedrim.teste(sheet, tipo, campo, direto) lanca(sheet, common.rolaPericia, {tipo = tipo, field = campo}, direto); end;
function Aedrim.iniciativa(sheet, direto) lanca(sheet, common.rolaIniciativa, nil, direto); end;
function Aedrim.testeMorte(sheet, direto)
	if sheet and int(sheet.PV) > 0 then showMessage("O teste contra a morte só vale com 0 PV."); return; end;
	lanca(sheet, common.deathSave, nil, direto);
end;
function Aedrim.ataque(item, direto)
	if item and vazio(item.nome) then item.nome = "Ataque"; end;
	lanca(item, common.rolaAtaque, {item = item}, direto);
end;
--- Enche a caixa "Recurso gasto" de um ataque ou de uma opção com os recursos da ficha. O escolhido continua na lista
--- mesmo se o recurso foi apagado ou mudou de nome, para o jogador ver o que falta.
function Aedrim.recursosNaCaixa(no, combo)
	if no == nil or combo == nil then return; end;
	local escolhido, nomes = no.municao, common.getNomeContadores(no, {""});
	local tem = vazio(escolhido);
	for _, nome in ipairs(nomes) do tem = tem or nome == escolhido; end;
	if not tem then nomes[#nomes + 1] = escolhido; end;
	combo:setItems(nomes);
	if no.municao ~= escolhido then no.municao = escolhido; end; -- trocar a lista não pode mudar a escolha
end;
--- Uma opção na linha do ataque: marca, nome e o que ela soma.
function Aedrim.mostraOpcao(o, form)
	if o == nil then return; end;
	local ligada, conta = o.habilitado == true, {};
	form.aedLigada:setText(ligada and "●" or "○");
	form.aedPeca:setStrokeColor(ligada and "#D2384F" or "#3A3040");
	local gasto = vazio(o.municao) and "" or " · gasta " .. (vazio(o.qtMunicao) and 1 or o.qtMunicao) .. " " .. o.municao;
	form.aedOpNome:setText((vazio(o.nome) and "Opção sem nome" or o.nome) .. gasto);
	if not vazio(o.ataque) then conta[#conta + 1] = o.ataque .. " acerto"; end;
	if not vazio(o.dano) then conta[#conta + 1] = o.dano .. " dano"; end;
	form.aedOpConta:setText(table.concat(conta, " · "));
end;
--- A linha do ataque cresce com as opções dele (28 de altura cada).
function Aedrim.alturaDoAtaque(item, form)
	if item == nil then return; end;
	local n = #NDB.getChildNodes(item.optsAttack);
	form:setHeight(106 + (n > 0 and n * 28 + 4 or 0));
end;
--- Dados soltos da aba Combate. direto: rola um; senão, pergunta a rolagem.
function Aedrim.rolaDado(sheet, lados, direto)
	if sheet == nil then return; end;
	local function manda(dados) rola(sheet, dados, dados, function() end); end;
	if direto then manda("1d" .. lados); return; end;
	Dialogs.inputQuery("Rolar d" .. lados, "Quantos dados, com bônus se houver. Ex.: 3 ou 3+2", "1", function(v)
		local quantos, bonus = tostring(v or ""):gsub("%s", ""):match("^(%d+)([+-]?%d*)$");
		quantos = int(quantos);
		if quantos < 1 or quantos > 100 or bonus == "+" or bonus == "-" then showMessage("Escreva algo como 3 ou 3+2, com até 100 dados."); return; end;
		manda(quantos .. "d" .. lados .. bonus);
	end);
end;
--- "Leve, Duas Mãos" vira {Leve = true, ["Duas Mãos"] = true}, que é o que as rolagens consultam.
function Aedrim.lePropriedades(item)
	local tab = {};
	for p in tostring(item.propriedades or ""):gmatch("[^,;]+") do
		p = p:match("^%s*(.-)%s*$");
		if p ~= "" then tab[p] = true; end;
	end;
	item.tabPropriedades = tab;
end;

-- ---------------------------------------------------------------- conjurações secundárias
-- Talentos, traços de raça e itens dão magias com atributo próprio. Cada fonte fica em magias.secundarias e a
-- magia guarda em "origem" o id dela; sem origem, vale a conjuração principal, da classe.
local ATR_SECUNDARIA = {int = "inteligencia", sab = "sabedoria", car = "carisma", con = "constituicao", ["for"] = "forca", des = "destreza"};

function Aedrim.fonteDaMagia(magia)
	if magia == nil or vazio(magia.origem) then return nil; end;
	for _, o in ipairs(secundariasDe(NDB.getRoot(magia))) do
		if o.id == magia.origem then return o; end;
	end;
	return nil; -- a fonte foi apagada
end;
--- Copia o nome da fonte para a magia, que o mostra ao lado do nome dela.
function Aedrim.nomeiaOrigem(magia)
	local o = Aedrim.fonteDaMagia(magia);
	poe(magia, "origemNome", o and (vazio(o.nome) and "Outra fonte" or o.nome) or nil);
end;
--- CD e ataque de cada fonte: 8 + proficiência + atributo + extra. Em "Valor fixo" os extras são o valor inteiro.
function Aedrim.recalculaSecundarias(ficha)
	local prof, atributos = int(ficha.bonusProficiencia), ficha.atributos or {};
	for _, o in ipairs(secundariasDe(ficha)) do
		local cd, ataque = nil, nil;
		if o.habilidade == "fixo" then
			cd, ataque = not vazio(o.cdExtra) and int(o.cdExtra) or nil, not vazio(o.ataqueExtra) and int(o.ataqueExtra) or nil;
		elseif ATR_SECUNDARIA[o.habilidade or ""] then
			local mod = int(atributos["mod" .. ATR_SECUNDARIA[o.habilidade]]);
			cd, ataque = 8 + prof + mod + int(o.cdExtra), prof + mod + int(o.ataqueExtra);
		end;
		poe(o, "cd", cd);
		poe(o, "ataqueSTR", ataque and sinal(ataque) or nil);
	end;
	for n = 0, 9 do
		local lista = ficha.magias and ficha.magias.magias and ficha.magias.magias["nivel" .. n];
		for _, m in ipairs(NDB.getChildNodes(lista)) do
			if not vazio(m.origem) then Aedrim.nomeiaOrigem(m); end;
		end;
	end;
end;
function Aedrim.novaSecundaria(o)
	if o == nil then return; end;
	-- Id seguinte ao maior já usado, também pelas magias, para não herdar as de uma fonte apagada.
	local ficha, maior = NDB.getRoot(o), 0;
	for _, x in ipairs(secundariasDe(ficha)) do maior = math.max(maior, int(x.id)); end;
	for n = 0, 9 do
		for _, m in ipairs(NDB.getChildNodes(ficha.magias.magias and ficha.magias.magias["nivel" .. n])) do maior = math.max(maior, int(m.origem)); end;
	end;
	o.id = tostring(maior + 1);
	o.habilidade = "car"; o.recarga = "longo"; o.comEspaco = "nao";
	Aedrim.recalculaSecundarias(ficha);
end;
function Aedrim.mostraSecundaria(o, form)
	if o == nil then return; end;
	local fixo = o.habilidade == "fixo";
	if vazio(o.recarga) then o.recarga = "longo"; end;
	if vazio(o.comEspaco) then o.comEspaco = "nao"; end;
	local usos = int(o.usosMax);
	form.aedValUsosSec:setText(usos > 0 and math.max(0, usos - int(o.usosGastos)) .. " de " .. usos or "—");
	form.aedRotSecCDExtra:setText(fixo and "CD fixa" or "CD extra");
	form.aedRotSecAtqExtra:setText(fixo and "Ataque fixo" or "Ataque extra");
	Aedrim.recalculaSecundarias(NDB.getRoot(o));
end;
--- Pergunta nome e círculo e põe a magia na lista do círculo, já ligada a esta fonte.
function Aedrim.novaMagiaSecundaria(o)
	if o == nil then return; end;
	Dialogs.inputQuery("Nova magia", "Nome da magia", "", function(nome)
		if vazio(nome) then return; end;
		local circulos = {"Truque"};
		for n = 1, 9 do circulos[n + 1] = n .. "º círculo"; end;
		Dialogs.choose("Qual o círculo de " .. nome .. "?", circulos, function(escolheu, i)
			if not escolheu then return; end;
			local magias = subno(subno(NDB.getRoot(o), "magias"), "magias");
			local m = NDB.createChildNode(subno(magias, "nivel" .. (i - 1)), "item");
			m.nome = nome; m.origem = o.id;
			if i > 1 then m.marcacao = true; end; -- não depende de preparar
			Aedrim.nomeiaOrigem(m);
		end, 1);
	end);
end;

-- ---------------------------------------------------------------- concentração
--- "sim" ou "nao" quando o jogador marcou; sem marca, vale a duração ou o nome da magia.
function Aedrim.pedeConcentracao(magia)
	if magia == nil then return false; end;
	if not vazio(magia.concentra) then return magia.concentra == "sim"; end;
	return tostring(magia.duracao or ""):lower():find("concentra", 1, true) ~= nil or PEDEM_CONCENTRACAO[tostring(magia.nome or ""):lower()] == true;
end;
--- O mesmo para ritual: a marca do jogador ou, sem ela, o nome e a descrição da magia.
function Aedrim.podeRitual(magia)
	if magia == nil then return false; end;
	if not vazio(magia.ritual) then return magia.ritual == "sim"; end;
	return RITUAIS[tostring(magia.nome or ""):lower()] == true or tostring(magia.descricao or ""):lower():find("(ritual)", 1, true) ~= nil;
end;
--- Os círculos de Concentração e Ritual no quadro de detalhes.
function Aedrim.mostraMarcasMagia(pop)
	local magia = pop:getNodeObject();
	if magia == nil then return; end;
	pop:findControlByName("aedMarcaPopConc"):setText(Aedrim.pedeConcentracao(magia) and "●" or "○");
	pop:findControlByName("aedMarcaPopRitual"):setText(Aedrim.podeRitual(magia) and "●" or "○");
end;
function Aedrim.alternaMarcaMagia(pop, campo)
	local magia = pop:getNodeObject();
	if magia == nil then return; end;
	local ligada;
	if campo == "ritual" then ligada = Aedrim.podeRitual(magia); else ligada = Aedrim.pedeConcentracao(magia); end;
	magia[campo] = ligada and "nao" or "sim";
	Aedrim.mostraMarcasMagia(pop);
end;
--- Começa ou para de se concentrar. Só dá para manter uma magia por vez: a nova toma o lugar da outra.
function Aedrim.concentra(magia)
	if magia == nil or vazio(magia.nome) then return; end;
	local ficha = NDB.getRoot(magia);
	if ficha.concentracao == magia.nome then
		ficha.concentracao = nil;
	else
		if not Aedrim.pedeConcentracao(magia) then magia.concentra = "sim"; end;
		ficha.concentracao = magia.nome;
	end;
	Aedrim.marcaConcentracao(ficha);
end;
--- Anota em cada magia se é nela que o personagem está concentrado, para a lista mostrar.
function Aedrim.marcaConcentracao(ficha)
	for n = 0, 9 do
		local lista = ficha.magias and ficha.magias.magias and ficha.magias.magias["nivel" .. n];
		for _, m in ipairs(NDB.getChildNodes(lista)) do
			poe(m, "concentrando", not vazio(m.nome) and m.nome == ficha.concentracao and true or nil);
		end;
	end;
end;
function Aedrim.mostraConcentracao(magia, form)
	if magia == nil then return; end;
	local pede = Aedrim.pedeConcentracao(magia);
	if vazio(magia.concentra) and pede then magia.concentra = "sim"; end; -- para o quadro de detalhes já mostrar
	form.aedRitual:setVisible(Aedrim.podeRitual(magia));
	form.aedPedeConc:setFontColor(pede and "#F0BC5E" or "#8E8290");
	form.aedConcentrar:setVisible(pede or magia.concentrando == true);
	form.aedConcentrar:setText(magia.concentrando == true and "◉" or "◎");
	form.aedConcentrar:setFontColor(magia.concentrando == true and "#FF6B80" or "#B3A8A6");
end;

-- ---------------------------------------------------------------- magias
--- O círculo vem da lista em que a magia está (nivel0 a nivel9).
function Aedrim.nivelDaMagia(magia)
	local pai = magia and NDB.getParent(magia);
	return pai and int(tostring(NDB.getNodeName(pai)):match("%d+")) or 0;
end;
--- Danos e curas da magia, uma linha para cada: {dados, tipo, cura, soma, extra, cada}. "soma" junta o modificador
--- de conjuração; "extra" são os dados a mais a cada tantos círculos acima do da magia.
--- Magias de antes da 1.7.0 tinham um dano só (damageValue, dadosExtra): viram a primeira linha.
local TIPOS_DANO = {["ácido"] = 1, ["concussão"] = 1, cortante = 1, ["elétrico"] = 1, energia = 1, fogo = 1, frio = 1, ["necrótico"] = 1,
	perfurante = 1, ["psíquico"] = 1, radiante = 1, trovejante = 1, veneno = 1};
--- Procura na descrição "aumenta em 1d8 para cada dois círculos acima do 2º": devolve "1d8", "2".
local function circulosNaDescricao(magia)
	for frase in tostring(magia.descricao or ""):gsub("\r?\n", " "):gmatch("[^%.]+") do
		local dados, resto = frase:match("(%d+d%d+)(.*)");
		if dados and resto:find("para cada ", 1, true) and resto:find("acima d", 1, true) then
			return dados, resto:find("para cada dois ", 1, true) and "2" or resto:find("para cada três ", 1, true) and "3" or "1";
		end;
	end;
end;
--- Procura na descrição "8d6 de dano de fogo" para saber o tipo daqueles dados.
local function tipoNaDescricao(magia, dados)
	local texto = tostring(magia.descricao or ""):gsub("%s+", " ");
	local _, fim = texto:find(tostring(dados):gsub("%s", ""), 1, true);
	if not fim then return nil; end;
	local palavra = texto:sub(fim + 1):match("^ de dano de ([^%s%.,;:]+)") or texto:sub(fim + 1):match("^ de dano ([^%s%.,;:]+)") or "";
	palavra = palavra == "contundente" and "concussão" or palavra;
	return TIPOS_DANO[palavra] and palavra or nil;
end;
function Aedrim.efeitosDaMagia(magia)
	local lista = NDB.getChildNodes(magia.efeitos);
	if #lista == 0 and magia.efeitosProntos ~= true then
		local dados, extra, cada = magia.damageValue, magia.dadosExtra, magia.dadosCada;
		if magia.damageType == "Sem dano" then dados = nil; end;
		if vazio(extra) then extra, cada = circulosNaDescricao(magia); end;
		if vazio(dados) and (vazio(extra) or extra == "0") then return lista; end;
		local base, atributo = tostring(dados or ""):gsub("%s", ""):match("^(.-)%+(%u%u%u)$"); -- o site mandava "1d8+SAB"
		local fonte = Aedrim.fonteDaMagia(magia);
		local minha = fonte and fonte.habilidade or NDB.getRoot(magia).magias.habilidadeDeConjuracao;
		if base and atributo:lower() ~= minha then base = nil; end;
		local e = NDB.createChildNode(subno(magia, "efeitos"), "item");
		e.dados = base or dados; e.soma = base ~= nil or nil; e.extra = extra; e.cada = vazio(cada) and "1" or cada;
		e.tipo = not vazio(e.dados) and tipoNaDescricao(magia, e.dados) or nil;
		if vazio(e.tipo) and tostring(magia.descricao or ""):find("recupera", 1, true) then e.cura = true; end;
		magia.efeitosProntos = true; magia.damageValue = nil; magia.dadosExtra = nil; magia.dadosCada = nil;
		lista = NDB.getChildNodes(magia.efeitos);
	end;
	if not vazio(magia.efeitosDoSite) then return lista; end; -- o site já mandou os dados que crescem
	local algum = false;
	for _, e in ipairs(lista) do algum = algum or not vazio(e.extra); end;
	if lista[1] and not algum then -- escrever 0 em uma linha desliga
		local extra, cada = circulosNaDescricao(magia);
		if extra then lista[1].extra = extra; lista[1].cada = cada; end;
	end;
	return lista;
end;
--- Botão "+ Rolagem": a linha nova começa como dano; quem quiser cura marca nela.
function Aedrim.novoEfeito(e, pop)
	if e == nil then return; end;
	e.cada = "1";
	local magia = NDB.getParent(NDB.getParent(e));
	magia.efeitosProntos = true;
	if pop then Aedrim.arrumaPop(pop, "popAedMagia"); end;
end;
function Aedrim.tipoEfeito(e, cura)
	if e then e.cura = cura or nil; end;
end;
--- Modificador da conjuração que a magia usa: o da fonte secundária ou o da classe.
function Aedrim.modificadorDaMagia(magia)
	local ficha, fonte = NDB.getRoot(magia), Aedrim.fonteDaMagia(magia);
	local habilidade = fonte and fonte.habilidade or not fonte and ficha.magias and ficha.magias.habilidadeDeConjuracao or "";
	return ATR_SECUNDARIA[habilidade] and int((ficha.atributos or {})["mod" .. ATR_SECUNDARIA[habilidade]]) or 0;
end;
function Aedrim.mostraEfeito(e, form)
	if e == nil then return; end;
	if e.tipo == "nenhum" then e.tipo = nil; end; -- até a 1.9.0 era uma opção da lista
	if vazio(e.cada) then e.cada = "1"; end;
	local cura = e.cura == true;
	form.aedMarcaEfDano:setText(cura and "○" or "●");
	form.aedMarcaEfCura:setText(cura and "●" or "○");
	form.aedMarcaEfSoma:setText(e.soma == true and "●" or "○");
	local magia = NDB.getParent(NDB.getParent(e));
	local truque = Aedrim.nivelDaMagia(magia) == 0;
	form.aedRotEfExtra:setText(truque and "5º, 11º e 17º nível" or "Por círculo acima");
	form.aedParteEfCada:setVisible(not truque);
	rearruma(form.aedLinCampos);
	-- Cura não tem tipo de dano: o campo fica no lugar, apagado e sem edição.
	form.aedEdtEfTipo:setEnabled(not cura);
	form.aedParteEfTipo:setOpacity(cura and 0.35 or 1);
end;
--- Quantas vezes os dados a mais de uma linha entram. Num truque, conta o nível do personagem (5º, 11º e 17º); nas
--- outras, o círculo usado: de tantos em tantos ("2") ou ao chegar em cada um da lista ("3,5,7").
local function vezesDoEfeito(magia, e, usado)
	local base, vezes = Aedrim.nivelDaMagia(magia), 0;
	if base == 0 then
		local nivel = Aedrim.nivel(NDB.getRoot(magia));
		return nivel >= 17 and 3 or nivel >= 11 and 2 or nivel >= 5 and 1 or 0;
	end;
	if not tostring(e.cada or ""):find(",", 1, true) then return (usado - base) // math.max(1, int(e.cada)); end;
	for n in tostring(e.cada):gmatch("%d+") do
		if usado >= int(n) then vezes = vezes + 1; end;
	end;
	return vezes;
end;
--- Os dados que uma linha ganha no círculo usado: "1d6" três vezes vira "3d6". Vazio quando não há nenhum.
local function extraDoEfeito(magia, e, usado)
	local vezes = vezesDoEfeito(magia, e, usado);
	if vazio(e.extra) or e.extra == "0" or vezes <= 0 then return ""; end;
	local partes = {};
	for parte in tostring(e.extra):gsub("%s", ""):gmatch("[^%+]+") do
		local q, faces = parte:match("^(%d*)[dD](%d+)$");
		if faces then partes[#partes + 1] = (tonumber(q) or 1) * vezes .. "d" .. faces;
		elseif tonumber(parte) then partes[#partes + 1] = tostring(int(parte) * vezes);
		else for _ = 1, vezes do partes[#partes + 1] = parte; end; end;
	end;
	return table.concat(partes, "+");
end;
--- O que a magia inteira ganha no círculo usado, para mostrar na pergunta: "1d6 e 1d8".
function Aedrim.dadosNoCirculo(magia, usado)
	local r = {};
	for _, e in ipairs(Aedrim.efeitosDaMagia(magia)) do
		local extra = extraDoEfeito(magia, e, usado);
		if extra ~= "" then r[#r + 1] = extra; end;
	end;
	return table.concat(r, " e ");
end;
--- O que a rolagem é: "Dano (fogo), por turno", "Cura", "PV afetados".
local function nomeDoEfeito(e)
	local tipo = tostring(e.tipo or ""):match("^%s*(.-)%s*$");
	if tipo == "nenhum" then tipo = ""; end;
	local nome = e.cura == true and "Cura" or tipo:lower() == "pv afetados" and "PV afetados" or "Dano" .. (tipo ~= "" and " (" .. tipo .. ")" or "");
	return nome .. (not vazio(e.nota) and ", " .. e.nota or "");
end;
--- "1d10+1d10" vira "2d10": junta os dados de mesmo tamanho para a rolagem ficar legível.
local function juntaDados(partes)
	local ordem, soma, resto = {}, {}, {};
	for parte in table.concat(partes, "+"):gsub("%s", ""):gmatch("[^%+]+") do
		local q, faces = parte:match("^(%d*)[dD](%d+)$");
		if faces then
			if not soma[faces] then soma[faces] = 0; ordem[#ordem + 1] = faces; end;
			soma[faces] = soma[faces] + (tonumber(q) or 1);
		else resto[#resto + 1] = parte; end;
	end;
	local r = {};
	for i, faces in ipairs(ordem) do r[i] = soma[faces] .. "d" .. faces; end;
	for _, parte in ipairs(resto) do r[#r + 1] = parte; end;
	return table.concat(r, "+");
end;
--- As rolagens da magia no círculo usado: {{rolagem, texto}}.
function Aedrim.rolagensDaMagia(magia, usado)
	local r = {};
	for _, e in ipairs(Aedrim.efeitosDaMagia(magia)) do
		local partes, extra = {}, extraDoEfeito(magia, e, usado);
		if not vazio(e.dados) then partes[1] = e.dados; end;
		if extra ~= "" then partes[#partes + 1] = extra; end;
		local mod = e.soma == true and Aedrim.modificadorDaMagia(magia) or 0;
		if #partes > 0 or e.soma == true then -- só o modificador também vale (Heroísmo)
			local rolagem = juntaDados(partes);
			rolagem = rolagem == "" and tostring(mod) or rolagem .. (mod ~= 0 and sinal(mod) or "");
			r[#r + 1] = {rolagem = common.interpreta(NDB.getRoot(magia), rolagem), texto = nomeDoEfeito(e)};
		end;
	end;
	return r;
end;

--- Formas de pagar pela magia: {texto, nivel, gasta}. gasta() desconta e devolve o que dizer no chat.
local function formasDeConjurar(ficha, magia)
	local base, formas, m = Aedrim.nivelDaMagia(magia), {}, ficha.magias or {};
	local function forma(texto, nivel, gasta)
		local extra = Aedrim.dadosNoCirculo(magia, nivel);
		formas[#formas + 1] = {texto = texto .. (extra ~= "" and ", +" .. extra or ""), nivel = nivel, gasta = gasta};
	end;
	for n = base, 9 do
		local total = int(m["espacosTotais" .. n]);
		local restam = total - int(m["espacosGastos" .. n]);
		if restam > 0 then
			forma(n .. "º círculo (" .. restam .. " de " .. total .. ")", n, function()
				Aedrim.espaco(ficha, n, 1);
				return " com um espaço de " .. n .. "º círculo";
			end);
		end;
	end;
	local total, circulo = int(m.pactoTotal), math.max(1, int(m.pactoNivel)); -- nível vazio vale 1
	local restam = total - int(m.pactoGastos);
	if restam > 0 and circulo >= base then
		forma("Magia de Pacto, " .. circulo .. "º círculo (" .. restam .. " de " .. total .. ")", circulo, function()
			Aedrim.pacto(ficha, 1);
			return " com um espaço de Magia de Pacto de " .. circulo .. "º círculo";
		end);
	end;
	return formas;
end;
--- Descobre como a magia é paga e chama depois(nivel, gasta). A conjuração secundária com usos gasta deles
--- primeiro; quando acabam, só vai para os espaços se ela permitir.
local function escolheForma(ficha, magia, fonte, depois)
	local base = Aedrim.nivelDaMagia(magia);
	if base == 0 then depois(0, nil); return; end;
	local ritual = Aedrim.podeRitual(magia);
	local function comoRitual() return " como ritual (10 minutos a mais)"; end;
	local usos = fonte and int(fonte.usosMax) or 0;
	if usos > 0 then
		local nome = vazio(fonte.nome) and "conjuração secundária" or fonte.nome;
		local restam = usos - int(fonte.usosGastos);
		if restam > 0 then
			local function gastaUso()
				Aedrim.usaSecundaria(fonte, 1);
				return ", uso " .. (usos - restam + 1) .. " de " .. usos;
			end;
			if not ritual then depois(base, gastaUso); return; end;
			Dialogs.choose("Como conjurar " .. (vazio(magia.nome) and "a magia" or magia.nome) .. "?", {"Um uso de " .. nome .. " (" .. restam .. " de " .. usos .. ")", "Como ritual, sem gastar uso"},
				function(escolheu, i) if escolheu then depois(base, i == 2 and comoRitual or gastaUso); end; end, 1);
			return;
		elseif ritual and fonte.comEspaco ~= "sim" then
			Dialogs.confirmYesNo("Não restam usos de " .. nome .. ". Conjurar como ritual?", function(sim) if sim then depois(base, comoRitual); end; end);
			return;
		elseif fonte.comEspaco ~= "sim" then
			showMessage("Não restam usos de " .. nome .. (fonte.recarga == "nao" and "." or fonte.recarga == "curto" and ". Eles voltam no descanso curto ou longo." or ". Eles voltam no descanso longo."));
			return;
		end;
	end;
	local formas, opcoes = formasDeConjurar(ficha, magia), {};
	for i, f in ipairs(formas) do opcoes[i] = f.texto; end;
	if ritual then
		formas[#formas + 1] = {nivel = base, gasta = comoRitual};
		opcoes[#opcoes + 1] = "Como ritual, sem gastar espaço";
	end;
	opcoes[#opcoes + 1] = ritual and "Sem gastar espaço (item...)" or "Sem gastar espaço (ritual, item...)";
	local titulo = #opcoes > (ritual and 2 or 1) and "Como conjurar " or "Não restam espaços. Como conjurar ";
	Dialogs.choose(titulo .. (vazio(magia.nome) and "a magia" or magia.nome) .. "?", opcoes, function(escolheu, i)
		if not escolheu then return; end;
		if formas[i] then depois(formas[i].nivel, formas[i].gasta); return; end;
		if Aedrim.dadosNoCirculo(magia, 9) == "" then depois(base, nil); return; end;
		local circulos = {}; -- sem gastar, mas o círculo ainda muda os dados
		for n = base, 9 do
			local extra = Aedrim.dadosNoCirculo(magia, n);
			circulos[#circulos + 1] = n .. "º círculo" .. (extra ~= "" and ", +" .. extra or "");
		end;
		Dialogs.choose("Em qual círculo?", circulos, function(ok, j) if ok then depois(base + j - 1, nil); end; end, 1);
	end, 1);
end;
--- Se já há concentração em outra coisa, avisa antes de trocar. para: "conjurar esta magia", "usar este recurso".
local function confirmaTroca(ficha, nome, para, depois)
	if vazio(ficha.concentracao) or ficha.concentracao == nome then depois(); return; end;
	Dialogs.confirmYesNo('Você vai parar de se concentrar em "' .. ficha.concentracao .. '" para ' .. para .. ". Continuar?",
		function(sim) if sim then depois(); end; end);
end;
local function confirmaConcentracao(ficha, magia, depois)
	if not Aedrim.pedeConcentracao(magia) then depois(); return; end;
	confirmaTroca(ficha, magia.nome, "conjurar " .. (vazio(magia.nome) and "esta magia" or '"' .. magia.nome .. '"'), depois);
end;

function Aedrim.conjura(magia, direto)
	if not magia then return; end;
	local ficha = NDB.getRoot(magia);
	if not chatDe(ficha) then showMessage("Abra o personagem dentro de uma mesa para rolar os dados."); return; end;
	magia.nivel = Aedrim.nivelDaMagia(magia);
	local fonte = Aedrim.fonteDaMagia(magia);
	escolheForma(ficha, magia, fonte, function(nivel, gasta) confirmaConcentracao(ficha, magia, function()
		local args = {magia = magia, nivel = nivel, gastaEspacoDeMagia = "nao", dano = "nao", danos = Aedrim.rolagensDaMagia(magia, nivel)};
		if fonte then args.fonte = fonte.nome; args.bonusAtaque = fonte.ataqueSTR or "+0"; args.cdDaMagia = fonte.cd and int(fonte.cd) or "-"; end;
		args.aoConjurar = function()
			local texto = gasta and gasta() or nivel > int(magia.nivel) and " no " .. nivel .. "º círculo" or "";
			if Aedrim.pedeConcentracao(magia) then
				local nome, antiga = vazio(magia.nome) and "Magia" or magia.nome, ficha.concentracao;
				ficha.concentracao = nome;
				Aedrim.marcaConcentracao(ficha);
				if antiga == nome then Aedrim.anotaNoTracker(ficha, true); end; -- o campo não mudou, mas as rodadas recomeçam
				if not vazio(antiga) and antiga ~= nome then texto = texto .. " e parou de se concentrar em " .. antiga; end;
			end;
			return texto;
		end;
		lanca(magia, common.rolaMagia, args, direto);
	end); end);
end;
function Aedrim.magiaNoChat(magia)
	if not magia then return; end;
	local chat = chatDe(NDB.getRoot(magia));
	if not chat then showMessage("Abra o personagem dentro de uma mesa para usar o chat."); return; end;
	local linhas = {vazio(magia.nome) and "Magia" or magia.nome};
	for _, par in ipairs({{"Conjuração", "tempoDeFormulacao"}, {"Alcance", "alcance"}, {"Componentes", "componentes"}, {"Duração", "duracao"},
		{"Resistência", "resistencia"}}) do
		local v = magia[par[2]];
		if not vazio(v) and v ~= "Nenhum" then linhas[#linhas + 1] = par[1] .. ": " .. v; end;
	end;
	if Aedrim.podeRitual(magia) then linhas[#linhas + 1] = "Pode ser conjurada como ritual"; end;
	for _, e in ipairs(Aedrim.efeitosDaMagia(magia)) do
		local quando = Aedrim.nivelDaMagia(magia) == 0 and " no 5º, 11º e 17º nível" or tostring(e.cada or ""):find(",", 1, true) and " no " .. e.cada:gsub(",", "º, ") .. "º círculo"
			or int(e.cada) > 1 and " a cada " .. e.cada .. " círculos acima" or " por círculo acima";
		local dados = (vazio(e.dados) and "" or e.dados) .. (e.soma == true and (vazio(e.dados) and "modificador" or " + modificador") or "");
		linhas[#linhas + 1] = nomeDoEfeito(e) .. ": " .. (dados == "" and "-" or dados) .. (not vazio(e.extra) and e.extra ~= "0" and ", +" .. e.extra .. quando or "");
	end;
	if not vazio(magia.descricao) then linhas[#linhas + 1] = magia.descricao; end;
	chat:enviarMensagem("\n" .. table.concat(linhas, "\n"));
end;

-- ---------------------------------------------------------------- recursos (contadores)
function Aedrim.novoRecurso(c)
	if c == nil then return; end;
	c.barColor = "red"; c.valMax = 1; c.valCur = 1; c.valPrev = 1;
	c[CURTO] = "Não Muda"; c[LONGO] = "Completa";
end;
--- "Rolar ao gastar um uso", dos detalhes do recurso: rola os dados com o nome dele. Aceita PROF, FOR... e número fixo.
local function rolaRecurso(c)
	local sheet = NDB.getRoot(c);
	local chat = chatDe(sheet);
	if vazio(c.rolagem) or not chat then return; end; -- fora de uma mesa o uso é gasto do mesmo jeito
	local conta, nome = common.interpreta(sheet, tostring(c.rolagem)), vazio(c.name) and "Recurso" or c.name;
	if tonumber(conta) then chat:enviarAcao(nome .. ": " .. int(conta)); -- sem dados não há o que rolar
	elseif not vazio(conta) then rola(sheet, conta, nome, function() end); end;
end;
--- O círculo "Usa concentração" nos detalhes do recurso.
function Aedrim.mostraMarcaRecurso(pop)
	local c = pop:getNodeObject();
	if c then pop:findControlByName("aedMarcaRecConc"):setText(c.concentra == "sim" and "●" or "○"); end;
end;
function Aedrim.alternaMarcaRecurso(pop)
	local c = pop:getNodeObject();
	if c == nil then return; end;
	c.concentra = c.concentra == "sim" and "nao" or "sim";
	Aedrim.mostraMarcaRecurso(pop);
end;
--- Faz depois() se o recurso não usa concentração ou se o jogador aceita largar a de agora.
local function confirmaRecurso(c, depois)
	if c.concentra ~= "sim" then depois(); return; end;
	confirmaTroca(NDB.getRoot(c), c.name, "usar " .. (vazio(c.name) and "este recurso" or '"' .. c.name .. '"'), depois);
end;
--- O recurso foi gasto: com concentração, ele ocupa o campo Concentração (e o tracker o mostra por lá, com a duração);
--- sem ela, mas com duração, vira um efeito próprio no tracker.
local function comecaRecurso(c)
	if vazio(c.name) then return; end;
	local ficha = NDB.getRoot(c);
	if c.concentra == "sim" then
		local antiga = ficha.concentracao;
		ficha.concentracao = c.name;
		Aedrim.marcaConcentracao(ficha);
		if antiga == c.name then Aedrim.anotaNoTracker(ficha, true); return; end; -- o campo não mudou, mas as rodadas recomeçam
		avisaChat(ficha, "começou a se concentrar em " .. c.name .. (vazio(antiga) and "" or " e parou de se concentrar em " .. antiga) .. ".");
	elseif rodadasDoRecurso(c) then
		anotaRecurso(ficha, c);
	end;
end;
--- Um ataque gastou o recurso (common.rolaAtaque). O uso já saiu; a pergunta é só sobre a concentração.
function Aedrim.recursoGasto(c) confirmaRecurso(c, function() comecaRecurso(c); end); end;
--- Botões − e +. Só quem clica passa por aqui, então os dados saem uma vez, mesmo com a ficha aberta em dois lugares.
function Aedrim.usaRecurso(c, delta)
	if c == nil then return; end;
	local function muda()
		local antes = int(c.valCur);
		c.valCur = math.max(0, math.min(int(c.valMax), antes + delta));
		return int(c.valCur) < antes;
	end;
	if delta > 0 or int(c.valCur) <= 0 then muda(); return; end;
	confirmaRecurso(c, function() -- quem desiste da troca não gasta o uso
		if delta < 0 and muda() then rolaRecurso(c); comecaRecurso(c); end;
	end);
end;
--- Até a 1.10.7 a aba Magias tinha "Pontos / Ki" (magias.spKi). O valor escrito lá vira um recurso, a não ser que a
--- ficha já tenha o de Chi ou o de feitiçaria; nesse caso ele fica guardado como está.
function Aedrim.migraPontos(sheet)
	local m = sheet and sheet.magias;
	if m == nil or vazio(m.spKi) then return; end;
	local texto = tostring(m.spKi);
	local atual, total = texto:match("(%d+)%s*/%s*(%d+)");
	atual = int(atual or texto:match("%d+")); total = int(total or atual);
	if total <= 0 then return; end;
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
		local nome = tostring(c.name or ""):lower();
		if nome:find("chi", 1, true) or nome:find("feiti", 1, true) or nome:find("%f[%w]ki%f[%W]") then return; end;
	end;
	if sheet.contadores == nil then sheet.contadores = {}; end;
	local classes = tostring(sheet.classeENivel or ""):lower();
	local monge, feiticeiro = classes:find("monge", 1, true), classes:find("feiticeir", 1, true);
	local c = NDB.createChildNode(sheet.contadores, "item");
	Aedrim.novoRecurso(c);
	c.name = monge and not feiticeiro and "Pontos de Chi" or feiticeiro and not monge and "Pontos de Feitiçaria" or "Pontos / Ki";
	c.valMax = total; c.valCur = math.min(atual, total); c.valPrev = c.valCur;
	if monge and not feiticeiro then c[CURTO] = "Completa"; end;
	m.spKi = nil;
end;
--- Ataques gastam recursos pelo nome, então dois recursos não podem ter o mesmo.
function Aedrim.recursosMudaram(no)
	local vistos = {};
	for _, c in ipairs(NDB.getChildNodes(NDB.getRoot(no).contadores)) do
		local nome = c.name;
		if not vazio(nome) then
			while vistos[nome] do nome = nome .. "_"; end;
			vistos[nome] = true;
			poe(c, "name", nome);
		end;
	end;
end;
--- Conta no chat o que foi gasto ou recuperado. valPrev guarda o último valor avisado.
function Aedrim.recursoMudou(c)
	local atual, antes = int(c.valCur), tonumber(c.valPrev);
	if antes == nil then c.valPrev = atual; return; end; -- primeira vez: só anota
	antes = math.floor(antes);
	if atual == antes then return; end;
	c.valPrev = atual;
	local chat = chatDe(NDB.getRoot(c));
	if not chat then return; end;
	local nome, total = vazio(c.name) and "recurso" or c.name, " (" .. atual .. "/" .. int(c.valMax) .. ")";
	if atual > antes then
		chat:enviarAcao("recuperou " .. (atual - antes) .. " de " .. nome .. total);
	else
		chat:enviarAcao("gastou " .. (antes - atual) .. " de " .. nome .. total);
	end;
end;
function Aedrim.recursoNoChat(c)
	if c then avisaChat(NDB.getRoot(c), (c.name or "Recurso") .. ": " .. (c.descricao or "")); end;
end;
