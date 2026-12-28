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

Aedrim = {};

local NOME_DV = "Dados de Vida"; -- mesmo nome que xml-aedrim.lua usa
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
local function sinal(n)
	return (n >= 0 and "+" or "-") .. math.abs(n);
end;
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
--- Rola no chat e chama depois(resultado). Só dono e mestre podem rolar, como no resto da ficha.
local function rola(sheet, dados, texto, depois)
	local chat = chatDe(sheet);
	if not chat then showMessage("Abra o personagem dentro de uma mesa para rolar os dados."); return; end;
	if not common.podeRolar(sheet) then showMessage("Só o dono do personagem ou o mestre pode rolar."); return; end;
	chat:rolarDados(dados, texto .. " (" .. (sheet.nome or "Personagem") .. ")", function(r)
		if r then depois(math.floor(r.resultado)); end;
	end);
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
	for _, campo in ipairs({"bonusHabilidades", "bonusResistencias"}) do
		if sheet[campo] == nil then sheet[campo] = antes[campo]; end;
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
	if not vazio(antes.PV) then sheet.PV = math.min(int(antes.PV), int(sheet.PVMax)); end;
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
	if antes.contadores == nil then return; end;
	if sheet.contadores == nil then sheet.contadores = {}; end;
	local novos = {};
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do novos[c.name or ""] = c; end;
	for _, velho in ipairs(NDB.getChildNodes(antes.contadores)) do
		local novo = novos[velho.name or ""];
		if novo then
			-- Guarda quantos usos foram GASTOS, para o nível novo já vir com o uso a mais.
			local gastos = math.max(0, int(velho.valMax) - int(velho.valCur));
			novo.valCur = math.max(0, int(novo.valMax) - gastos);
		else
			NDB.copy(NDB.createChildNode(sheet.contadores, "item"), velho);
		end;
	end;
end;

--- Troca o conteúdo da ficha pelo XML. A cópia de antes fica no formulário para o botão Desfazer.
function Aedrim.aplicaXML(sheet, form, xml, manterJogo)
	local antes = NDB.newMemNodeDatabase();
	NDB.importXML(antes, NDB.exportXML(sheet));
	local ok, erro = pcall(function()
		if xml:find("<fichaAedrim[%s>]") then
			XMLAedrim.importa(sheet, xml, manterJogo);
		else
			NDB.importXML(sheet, xml);
			devolveSoDoFirecast(sheet, antes);
		end;
		if manterJogo then devolveEstadoDeJogo(sheet, antes); end;
	end);
	if not ok then
		NDB.importXML(sheet, NDB.exportXML(antes));
		showMessage("O XML não pôde ser importado e a ficha voltou ao que era.\n" .. tostring(erro));
		return false;
	end;
	rawset(form, "_aedrimAntes", antes);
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
--- Teste de Constituição para manter a concentração: CD 10 ou metade do dano, o que for maior.
local function testaConcentracao(sheet, dano)
	local magia = sheet.concentracao;
	local cd = math.max(10, math.floor(dano / 2));
	local bonus = int(sheet.resistencias and sheet.resistencias.bonusconstituicao);
	rola(sheet, "1d20" .. sinal(bonus), "Concentração em " .. magia .. ", CD " .. cd, function(total)
		if total >= cd then
			avisaChat(sheet, "manteve a concentração em " .. magia .. ".");
		else
			sheet.concentracao = nil;
			avisaChat(sheet, "perdeu a concentração em " .. magia .. ".");
		end;
	end);
end;

function Aedrim.aplicaDano(sheet, dano)
	local temp = int(sheet.PVTemporario);
	local noTemp = math.min(temp, dano); -- os PV temporários são gastos primeiro
	if noTemp > 0 then sheet.PVTemporario = temp - noTemp; end;
	sheet.PV = math.max(0, int(sheet.PV) - (dano - noTemp));
	if vazio(sheet.concentracao) then return; end;
	if sheet.PV == 0 then
		avisaChat(sheet, "caiu e perdeu a concentração em " .. sheet.concentracao .. ".");
		sheet.concentracao = nil;
	else
		testaConcentracao(sheet, dano);
	end;
end;

function Aedrim.aplicaCura(sheet, cura)
	if int(sheet.PV) == 0 then sheet.testesContraMorte = nil; end; -- voltou a si: zera os testes
	sheet.PV = math.min(math.max(int(sheet.PVMax), int(sheet.PV)), int(sheet.PV) + cura);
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

-- ---------------------------------------------------------------- descansos
--- Fichas feitas à mão usam variações do nome ("Dado de vida"): todas valem.
local function ehDV(c)
	return tostring(c.name or ""):lower():find("^dados? de vida") ~= nil;
end;
--- Total de dados de vida do campo da ficha: "5d10 + 2d6" dá 7.
local function totalDV(sheet)
	local total = 0;
	for q in tostring(sheet.DadosDeVida or ""):gmatch("(%d+)[dD]%d+") do total = total + int(q); end;
	return total;
end;
--- Contador de dados de vida. Numa ficha feita à mão ele pode não existir: é criado do campo "Dados de Vida".
local function contadorDV(sheet)
	if sheet.contadores == nil then sheet.contadores = {}; end;
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
		if ehDV(c) then return c; end;
	end;
	local total = totalDV(sheet);
	if total == 0 then return nil; end;
	local c = NDB.createChildNode(sheet.contadores, "item");
	c.name = NOME_DV; c.barColor = "red"; c.valMax = total; c.valCur = total;
	return c;
end;
--- Tipos de dado de vida do personagem: {"10", "6"} numa multiclasse "5d10 + 2d6".
function Aedrim.tiposDV(sheet)
	local tipos, vistos = {}, {};
	for d in tostring(sheet.DadosDeVida or ""):gmatch("%d+[dD](%d+)") do
		if not vistos[d] then vistos[d] = true; tipos[#tipos + 1] = d; end;
	end;
	return tipos;
end;

--- Aplica num contador a recarga escolhida no recurso (mesmas opções da ficha oficial).
local function recarrega(sheet, c, regra, valor)
	local max, atual = int(c.valMax), int(c.valCur);
	if regra == "Completa" then c.valCur = max;
	elseif regra == "Recupera Metade (⌃)" then c.valCur = math.min(max, atual + math.ceil(max / 2));
	elseif regra == "Recupera Metade (⌄)" then c.valCur = math.min(max, atual + math.floor(max / 2));
	elseif (regra == "Muda em" and atual < max) or regra == "Muda para" then
		local conta = common.interpreta(c, tostring(valor or ""));
		local function aplica(n) c.valCur = math.max(0, math.min(max, regra == "Muda em" and atual + n or n)); end;
		if tonumber(conta) then aplica(int(conta)); elseif not vazio(conta) then rola(sheet, conta, c.name or "Contador", aplica); end;
	end;
end;

--- O que um descanso curto recupera sozinho (sem contar os dados de vida).
local function fimDescansoCurto(sheet)
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
		if not ehDV(c) then recarrega(sheet, c, c[CURTO], c[CURTO .. "2"]); end;
	end;
	local classe = tostring(sheet.classeENivel or "");
	if classe:find("Bruxo", 1, true) then
		if classe:find("/", 1, true) then
			showMessage("Multiclasse com Bruxo: devolva à mão os espaços de Magia de Pacto.");
		else
			devolveEspacos(sheet);
		end;
	end;
	avisaChat(sheet, "terminou um descanso curto.");
end;

function Aedrim.descansoCurto(sheet)
	local dv = contadorDV(sheet);
	local restam = dv and int(dv.valCur) or 0;
	local tipos = Aedrim.tiposDV(sheet);
	if restam <= 0 or #tipos == 0 then fimDescansoCurto(sheet); return; end;
	local function gasta(dado)
		Dialogs.inputQuery("Descanso curto", "Quantos dados de vida gastar? Restam " .. restam .. ". Use 0 para nenhum.", "0", function(v)
			local n = tonumber(v);
			if n == nil or n < 0 or n ~= math.floor(n) or n > restam then
				showMessage("Digite um número de 0 a " .. restam .. ".");
				return;
			end;
			n = math.floor(n);
			if n == 0 then fimDescansoCurto(sheet); return; end;
			local con = int(sheet.atributos and sheet.atributos.modconstituicao);
			rola(sheet, n .. "d" .. dado .. sinal(con * n), "Dados de vida", function(total)
				dv.valCur = restam - n;
				Aedrim.aplicaCura(sheet, math.max(0, total));
				fimDescansoCurto(sheet);
			end);
		end);
	end;
	if #tipos == 1 then gasta(tipos[1]); return; end;
	local opcoes = {};
	for i, d in ipairs(tipos) do opcoes[i] = "d" .. d; end;
	Dialogs.choose("Qual dado de vida gastar?", opcoes, function(escolheu, i)
		if escolheu then gasta(tipos[i]); end;
	end, 1);
end;

function Aedrim.aplicaDescansoLongo(sheet)
	sheet.PV = int(sheet.PVMax);
	sheet.PVTemporario = 0;
	sheet.testesContraMorte = nil;
	sheet.concentracao = nil;
	devolveEspacos(sheet);
	contadorDV(sheet); -- garante que o contador exista antes de recarregar
	for _, c in ipairs(NDB.getChildNodes(sheet.contadores)) do
		if ehDV(c) and c[LONGO] ~= "Completa" then
			-- Livro do Jogador: recupera metade do total, arredondada para baixo, no mínimo 1.
			c.valCur = math.min(int(c.valMax), int(c.valCur) + math.max(1, math.floor(int(c.valMax) / 2)));
		elseif vazio(c[LONGO]) or c[LONGO] == "Não Muda" then
			-- O que volta num descanso curto também volta num longo.
			if not vazio(c[CURTO]) and c[CURTO] ~= "Não Muda" then c.valCur = int(c.valMax); end;
		else
			recarrega(sheet, c, c[LONGO], c[LONGO .. "2"]);
		end;
	end;
	avisaChat(sheet, "terminou um descanso longo.");
end;
function Aedrim.descansoLongo(sheet)
	if int(sheet.PV) < 1 then showMessage("É preciso ter ao menos 1 PV para ganhar os benefícios de um descanso longo."); return; end;
	Dialogs.confirmYesNo("Fazer um descanso longo? PV, espaços de magia e contadores serão recuperados.", function(sim)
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
		"PV " .. int(sheet.PV) .. "/" .. int(sheet.PVMax) .. (int(sheet.PVTemporario) > 0 and " +" .. int(sheet.PVTemporario) .. " temporários" or "") .. " · CA " .. int(sheet.CA)};
	if #espacos > 0 then linhas[#linhas + 1] = "Espaços de magia: " .. table.concat(espacos, " · "); end;
	if not vazio(sheet.concentracao) then linhas[#linhas + 1] = "Concentrado em " .. sheet.concentracao; end;
	avisaChat(sheet, table.concat(linhas, "\n"));
end;

-- ---------------------------------------------------------------- navegação e cabeçalho
local ABAS = {"Personagem", "Combate", "Magias", "Tracos", "Inventario", "Historia", "Site"};
--- Mostra a página de uma aba e destaca o nome dela no cabeçalho.
function Aedrim.abre(form, aba)
	for _, id in ipairs(ABAS) do
		local ativa = id == aba;
		form["aedPagina" .. id]:setVisible(ativa);
		form["aedAbaLinha" .. id]:setVisible(ativa);
		form["aedAbaTexto" .. id]:setFontColor(ativa and "#FFFFFF" or "#B3A8A6");
	end;
end;

--- Nome, raça, classe, PV e CA aparecem no cabeçalho em todas as abas.
function Aedrim.cabecalho(sheet, form)
	form.aedCabTitulo:setText(vazio(sheet.nome) and "Ficha de Aedrim" or sheet.nome);
	local partes = {};
	if not vazio(sheet.raca) then partes[#partes + 1] = sheet.raca; end;
	if not vazio(sheet.classeENivel) then partes[#partes + 1] = sheet.classeENivel; end;
	form.aedCabSub:setText(#partes > 0 and table.concat(partes, "  ·  ") or "Importe um personagem na aba Site ou preencha à mão");
	local pv, max, temp = int(sheet.PV), int(sheet.PVMax), int(sheet.PVTemporario);
	form.aedValMedPV:setText(pv .. "/" .. max .. (temp > 0 and " +" .. temp or ""));
	form.aedValMedCA:setText(vazio(sheet.CA) and "—" or tostring(int(sheet.CA)));
	form.aedBarraPV:setMax(math.max(1, max));
	form.aedBarraPV:setPosition(math.max(0, math.min(pv, math.max(1, max))));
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
--- Abre o quadro de detalhes de um item. O quadro fica na aba; o item só diz de quem são os dados.
function Aedrim.detalhes(item, quadro)
	local pop = item:findControlByName(quadro);
	if pop == nil or item.sheet == nil then return; end;
	pop:setNodeObject(item.sheet);
	if quadro == "popAedAtaque" then
		local combo = pop:findControlByName("aedCmbPopAtqMun");
		if combo then combo:setItems(common.getNomeContadores(item.sheet, {""})); end;
	end;
	pop:showPopupEx("center", item);
end;

-- ---------------------------------------------------------------- contas da ficha
local DOS_ATRIBUTOS = {
	forca = {"atletismo"},
	destreza = {"acrobacia", "furtividade", "prestidigitacao"},
	constituicao = {},
	inteligencia = {"arcanismo", "historia", "investigacao", "natureza", "religiao"},
	sabedoria = {"adestrarAnimais", "intuicao", "medicina", "percepcao", "sobrevivencia"},
	carisma = {"atuacao", "enganacao", "intimidacao", "persuasao"}
};
local CONJURACAO = {int = "inteligencia", sab = "sabedoria", car = "carisma"};
local MARCAS = {[0] = "○", [1] = "●", [2] = "★", [3] = "◐"}; -- 3 é a meia proficiência (Pau pra Toda Obra)

--- Grava só o que mudou, para uma conta não disparar outra sem necessidade.
local function poe(no, campo, valor)
	if no[campo] ~= valor then no[campo] = valor; end;
end;
local function subno(sheet, nome)
	if sheet[nome] == nil then sheet[nome] = {}; end;
	return sheet[nome];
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
		total(resist, atr, atr, int(sheet.bonusResistencias), n);
		if form then form["aedProfSalva_" .. atr]:setText(MARCAS[n]); end;
		for _, id in ipairs(lista) do
			n = grau(pericias[id]);
			total(pericias, id, atr, int(sheet.bonusHabilidades), n);
			if form then form["aedProf_" .. id]:setText(MARCAS[n]); end;
		end;
	end;

	-- CA: 10 + Destreza (até 2 com armadura média, nada com pesada) + defesas em uso.
	if mods.destreza or sheet.caEquip ~= nil then
		local des = mods.destreza or 0;
		if sheet.caEquipDexMode == "heavyArmor" then des = 0; elseif sheet.caEquipDexMode == "mediumArmor" then des = math.min(des, 2); end;
		poe(sheet, "CA", 10 + int(sheet.caEquip) + des);
	end;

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

	-- Carga em kg: Força x 7,5 (15 libras), pelo tamanho da criatura.
	local forca, tamanho = tonumber(atributos.forca) or 0, tonumber(sheet.weightSize) or 1;
	poe(sheet, "weightCapacity", forca * 7.5 * tamanho + (tonumber(sheet.weightAdd) or 0));
	poe(sheet, "weightLift", forca * 15 * tamanho);
end;

--- Soma as defesas em uso, a partir de qualquer nó da ficha. Bônus aceitam contas e dados, como "DES/2".
function Aedrim.somaDefesas(no)
	local ficha = NDB.getRoot(no);
	local ca, modo = 0, nil;
	for _, d in ipairs(NDB.getChildNodes(ficha.equipamentos and ficha.equipamentos.defesas)) do
		if d.active == true then
			local bonus = tonumber(d.caBonus);
			if bonus == nil and not vazio(d.caBonus) then
				local r = Firecast.interpretarRolagem("1d1-1"):concatenar(Firecast.interpretarRolagem(common.interpreta(d, d.caBonus)));
				r:rolarLocalmente();
				bonus = r.resultado;
			end;
			ca = ca + int(bonus);
			if d.typeEnum == "heavyArmor" then modo = "heavyArmor"; elseif d.typeEnum == "mediumArmor" and modo == nil then modo = "mediumArmor"; end;
		end;
	end;
	poe(ficha, "caEquip", ca);
	poe(ficha, "caEquipDexMode", modo);
end;
--- Fichas antigas guardam o tipo da defesa como texto livre ("Armadura pesada").
function Aedrim.tipoDaDefesa(d)
	if d == nil or d.typeEnum ~= nil or vazio(d.tipo) then return; end;
	local t = tostring(d.tipo):lower();
	for _, par in ipairs({{"leve", "lightArmor"}, {"méd", "mediumArmor"}, {"med", "mediumArmor"}, {"pesad", "heavyArmor"}, {"escudo", "shield"}, {"outr", "other"}}) do
		if t:find(par[1], 1, true) then d.typeEnum = par[2]; return; end;
	end;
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
--- "Leve, Duas Mãos" vira {Leve = true, ["Duas Mãos"] = true}, que é o que as rolagens consultam.
function Aedrim.lePropriedades(item)
	local tab = {};
	for p in tostring(item.propriedades or ""):gmatch("[^,;]+") do
		p = p:match("^%s*(.-)%s*$");
		if p ~= "" then tab[p] = true; end;
	end;
	item.tabPropriedades = tab;
end;

-- ---------------------------------------------------------------- magias
--- O círculo vem da lista em que a magia está (nivel0 a nivel9).
function Aedrim.nivelDaMagia(magia)
	local pai = magia and NDB.getParent(magia);
	return pai and int(tostring(NDB.getNodeName(pai)):match("%d+")) or 0;
end;
function Aedrim.conjura(magia, direto)
	if not magia then return; end;
	magia.nivel = Aedrim.nivelDaMagia(magia);
	if magia.damageType == nil then magia.damageType = vazio(magia.damageValue) and "Sem dano" or "Dano"; end;
	if vazio(magia.damageValue) then magia.damageType = "Sem dano"; end;
	lanca(magia, common.rolaMagia, {magia = magia}, direto);
end;
function Aedrim.magiaNoChat(magia)
	if not magia then return; end;
	local chat = chatDe(NDB.getRoot(magia));
	if not chat then showMessage("Abra o personagem dentro de uma mesa para usar o chat."); return; end;
	local linhas = {vazio(magia.nome) and "Magia" or magia.nome};
	for _, par in ipairs({{"Conjuração", "tempoDeFormulacao"}, {"Alcance", "alcance"}, {"Componentes", "componentes"}, {"Duração", "duracao"},
		{"Resistência", "resistencia"}, {"Dados", "damageValue"}}) do
		local v = magia[par[2]];
		if not vazio(v) and v ~= "Nenhum" then linhas[#linhas + 1] = par[1] .. ": " .. v; end;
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
function Aedrim.usaRecurso(c, delta)
	if c then c.valCur = math.max(0, math.min(int(c.valMax), int(c.valCur) + delta)); end;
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
