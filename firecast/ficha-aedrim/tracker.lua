--[[
  tracker.lua — Anota no Tracker de Combate do Firecast a magia em que o personagem se concentra, os
  recursos gastos que têm duração e a iniciativa rolada.

  O tracker é um plugin do próprio Firecast (Plugins/Core/rrpginlua/turnos, no repositório oficial). Os dados dele
  ficam num banco da mesa com o nome do dataType: atores > ator > dadosSensiveis > efeitos > efeito, e cada efeito
  tem "descricao" e "duracao" (em rodadas). A iniciativa é o campo "iniciativa" do ator, e o tracker se reordena
  quando ela muda. O ator criado ao arrastar um personagem guarda o código dele em
  "chavePer"; o de um jogador sem personagem guarda "login"; o do botão que adiciona todos tem só o nome.

  Em geral só o mestre escreve ali. Quando quem usa a ficha não pode, ela manda um pedido pelo banco do tracker,
  e o Firecast do mestre, com este plugin instalado, faz a anotação.
]]
require("firecast.lua");
require("ndb.lua");
require("utils.lua");
require("log.lua");

local Tracker = {};
local BANCO = "RRPG.TB.COMBAT.TRACKER.v1";
local abertos = {}; -- por mesa: {no = raiz do banco, escuta = receptores dos pedidos}

local function vazio(v) return v == nil or v == ""; end;
local function limpo(nome)
	local ok, t = pcall(Utils.removerFmtChat, tostring(nome or ""));
	return ((ok and t or tostring(nome or "")):lower():gsub("^%s+", ""):gsub("%s+$", ""));
end;
local function souMestre(mesa)
	return mesa ~= nil and mesa.meuJogador ~= nil and mesa.meuJogador.isMestre == true;
end;

--- O ator do personagem: pelo código; sem ele, pelo login do dono; por fim pelo nome, só em atores sem código nem login.
local function achaAtor(raiz, p)
	local atores = NDB.getChildNodes(raiz.atores);
	for _, a in ipairs(atores) do
		if p.codigo ~= nil and tonumber(a.chavePer) == tonumber(p.codigo) then return a; end;
	end;
	for _, a in ipairs(atores) do
		if vazio(a.chavePer) and not vazio(a.login) and not vazio(p.login) and tostring(a.login):lower() == tostring(p.login):lower() then return a; end;
	end;
	for _, a in ipairs(atores) do
		if vazio(a.chavePer) and vazio(a.login) and not vazio(a.nome) then
			local n = limpo(a.nome);
			if n == limpo(p.nome) or (not vazio(p.nick) and n == limpo(p.nick)) then return a; end;
		end;
	end;
	return nil;
end;

--- Deixa no ator um só efeito de concentração, o de p.magia, ou nenhum sem ela. Os outros efeitos não são tocados.
--- Uma anotação que já está certa fica como está, com as rodadas que restam, a não ser que a magia seja conjurada de novo.
local function escreve(ator, p)
	local texto = not vazio(p.magia) and "Concentração: " .. p.magia or nil;
	local meu = nil;
	for _, e in ipairs(NDB.getChildNodes(ator.dadosSensiveis and ator.dadosSensiveis.efeitos)) do
		if e.aedConcentracao == true then
			if texto and meu == nil then meu = e; else NDB.deleteNode(e); end;
		end;
	end;
	if texto == nil or (meu and meu.descricao == texto and p.renova ~= true) then return; end;
	if meu == nil then
		if ator.dadosSensiveis == nil then ator.dadosSensiveis = {}; end;
		if ator.dadosSensiveis.efeitos == nil then ator.dadosSensiveis.efeitos = {}; end;
		meu = NDB.createChildNode(ator.dadosSensiveis.efeitos, "item");
		meu.aedConcentracao = true;
	end;
	meu.descricao = texto;
	meu.duracaoReal = nil; -- o tracker refaz esta conta a partir de "duracao"
	meu.duracao = p.rodadas;
end;

local function podeEscrever(ator)
	local no = ator.dadosSensiveis and ator.dadosSensiveis.efeitos or ator.dadosSensiveis or ator;
	return NDB.testPermission(no, "write") == true and NDB.testPermission(no, "createChild") == true and NDB.testPermission(no, "delete") == true;
end;

--- O efeito de um recurso gasto, com as rodadas que ele dura. Gastar de novo recomeça a contagem em vez de repetir o efeito.
local function escreveRecurso(ator, p)
	if vazio(p.recurso) or p.rodadas == nil then return; end;
	if ator.dadosSensiveis == nil then ator.dadosSensiveis = {}; end;
	if ator.dadosSensiveis.efeitos == nil then ator.dadosSensiveis.efeitos = {}; end;
	local meu = nil;
	for _, e in ipairs(NDB.getChildNodes(ator.dadosSensiveis.efeitos)) do
		if e.aedRecurso == p.recurso then meu = e; end;
	end;
	if meu == nil then meu = NDB.createChildNode(ator.dadosSensiveis.efeitos, "item"); meu.aedRecurso = p.recurso; end;
	meu.descricao = p.recurso;
	meu.duracaoReal = nil;
	meu.duracao = p.rodadas;
end;

--- O que a ficha sabe anotar. A chave é também o nome do pedido ao mestre: cada anotação tem o seu, para que um mestre
--- com uma versão antiga da ficha ignore o pedido que não conhece em vez de confundi-lo com outro.
local ANOTACOES = {
	aedConcentracao = {escreve = escreve, pode = podeEscrever},
	aedRecurso = {escreve = escreveRecurso, pode = podeEscrever},
	aedIniciativa = {
		escreve = function(ator, p) if p.iniciativa ~= nil then ator.iniciativa = p.iniciativa; end; end,
		pode = function(ator) return NDB.testPermission(ator, "write") == true; end}};

--- Um pedido vindo da ficha de um jogador. Só o Firecast do mestre atende, e só com valores do tipo esperado.
local function atende(mesa, raiz, qual, pedido)
	if not souMestre(mesa) or type(pedido) ~= "table" then return; end;
	local function texto(v) return type(v) == "string" and v:sub(1, 120) or nil; end;
	local p = {codigo = tonumber(pedido.codigo), login = texto(pedido.login), nick = texto(pedido.nick), nome = texto(pedido.nome),
		magia = texto(pedido.magia), rodadas = tonumber(pedido.rodadas), renova = pedido.renova == true, iniciativa = tonumber(pedido.iniciativa), recurso = texto(pedido.recurso)};
	if p.iniciativa and not (math.abs(p.iniciativa) < 1000) then p.iniciativa = nil; end;
	if p.rodadas and not (p.rodadas >= 1 and p.rodadas < 1000) then p.rodadas = nil; end;
	-- Com mais de um mestre na mesa, cada um espera a sua vez: quando ela chega, a anotação já está lá e nada se repete.
	local vez, eu = 0, tostring(mesa.meuJogador.login or "");
	for _, j in ipairs(mesa.jogadores or {}) do
		if j.isMestre == true and tostring(j.login or "") < eu then vez = vez + 1; end;
	end;
	local function faz()
		local ok, erro = pcall(function()
			local ator = achaAtor(raiz, p);
			if ator then ANOTACOES[qual].escreve(ator, p); end;
		end);
		if not ok then Log.i("Ficha de Aedrim", "pedido do tracker: " .. tostring(erro)); end;
	end;
	if vez == 0 then faz(); else setTimeout(faz, vez * 2000); end;
end;

local function paraDeOuvir(aberto)
	for _, e in ipairs(aberto.escuta) do pcall(function() e:destroy(); end); end;
end;

--- Abre o banco do tracker da mesa e chama depois(raiz), com nil se ele não existe ou não pôde ser aberto.
--- Quem abre já fica à escuta dos pedidos.
function Tracker.abre(mesa, depois)
	depois = depois or function() end;
	if mesa == nil then depois(nil); return; end;
	local chave = mesa.codigoInterno or 0;
	local ja = abertos[chave];
	if ja and NDB.getState(ja.no) == "open" then depois(ja.no); return; end;
	mesa:abrirNDBDeMesa(BANCO, function(raiz)
		if raiz == nil then depois(nil); return; end;
		local atual = abertos[chave];
		if atual and NDB.getState(atual.no) == "open" then depois(atual.no); return; end; -- outra chamada abriu antes
		if atual then paraDeOuvir(atual); end;
		local novo = {no = raiz, escuta = {}};
		abertos[chave] = novo;
		for qual in pairs(ANOTACOES) do
			novo.escuta[#novo.escuta + 1] = NDB.newBroadcastListener(raiz, qual, function(_, _, pedido)
				local ok, erro = pcall(atende, mesa, raiz, qual, pedido);
				if not ok then Log.i("Ficha de Aedrim", "pedido do tracker: " .. tostring(erro)); end;
			end);
		end;
		depois(raiz);
	end, {criar = false});
end;

--- qual = "aedConcentracao", "aedRecurso" ou "aedIniciativa". p = {codigo, login, nick, nome} e mais, na concentração, {magia,
--- rodadas, renova} (sem p.magia, tira a anotação), no recurso gasto, {recurso, rodadas} ou, na iniciativa, {iniciativa}.
--- depois(resultado): "feito", "pedido" (foi para o mestre), "fora" (o personagem não está no tracker) ou "fechado".
function Tracker.anota(mesa, qual, p, depois)
	depois = depois or function() end;
	Tracker.abre(mesa, function(raiz)
		if raiz == nil then depois("fechado"); return; end;
		local resultado;
		local ok, erro = pcall(function()
			local ator = achaAtor(raiz, p);
			if ator and (souMestre(mesa) or ANOTACOES[qual].pode(ator)) then
				ANOTACOES[qual].escreve(ator, p);
				resultado = "feito";
			elseif souMestre(mesa) then
				resultado = "fora";
			else -- o jogador pode nem enxergar o próprio ator, então quem confere é o mestre
				NDB.broadcastMessage(raiz, qual, p);
				resultado = "pedido";
			end;
		end);
		if not ok then Log.i("Ficha de Aedrim", "tracker: " .. tostring(erro)); end;
		depois(resultado or "fechado");
	end);
end;

-- O mestre precisa estar à escuta mesmo sem abrir ficha nenhuma: ao entrar na mesa e, se o tracker ainda não existia
-- nessa hora, quando mais alguém entra. Abrir uma ficha também tenta de novo (Aedrim.escutaTracker).
pcall(function()
	Firecast.Messaging.listen("MesaJoined", function(msg) pcall(Tracker.abre, msg.room or msg.mesa); end);
	Firecast.Messaging.listen("MesaParted", function(msg)
		local mesa = msg.room or msg.mesa;
		if not msg.me or mesa == nil then return; end;
		local chave = mesa.codigoInterno or 0;
		local ja = abertos[chave];
		abertos[chave] = nil;
		if ja then paraDeOuvir(ja); end;
	end);
	for _, mesa in ipairs(Firecast.getMesas()) do pcall(Tracker.abre, mesa); end; -- plugin instalado com a mesa já aberta
end);

return Tracker;
