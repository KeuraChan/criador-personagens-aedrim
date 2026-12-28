--[[
  aedrim.lua — Processos da aba "Aedrim" (parte nova desta ficha).

  A ficha é a D&D 5e oficial do Firecast com uma aba a mais. Os campos continuam com os mesmos nomes,
  então fichas exportadas da D&D 5e oficial (<database>) também podem ser importadas aqui.
  A troca com o site usa o XML simples <fichaAedrim>, descrito em js/ficha-aedrim.js do site e lido e
  gravado em xml-aedrim.lua.

  Tudo fica na tabela global "Aedrim". Os botões de aedrim.xml só chamam estas funções.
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

--- Aplica num contador a recarga escolhida na aba Contadores (mesmas opções da ficha oficial).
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
