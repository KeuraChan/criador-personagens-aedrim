--[[
  xml-aedrim.lua — Lê e grava o XML simples <fichaAedrim>, trocado com o site.

  O formato está descrito em js/ficha-aedrim.js do site. As tabelas abaixo ligam cada nome do XML ao
  campo da ficha e valem para os dois sentidos: para um campo novo, basta uma linha aqui e uma no site.
  A versão 2 do formato acrescentou <armaduras>, <secundaria>, o bônus das perícias e, nas magias, "origem" e "concentra".
  A versão 3 trocou "dano" por uma linha <efeito> para cada dano ou cura e acrescentou "ritual".
  A versão 4 acrescentou <recursos>, dadosVidaGastos, o bônus das salvaguardas e "nota" nos efeitos.
  A ficha 1.17.0 somou "duracao" (turnos) e "concentra" (sim, nao) aos recursos, opcionais.
  Arquivos das versões 1 a 3 continuam valendo: o que falta neles fica como está na ficha.
  A importação só mexe nos campos do XML; o resto da ficha (retrato, aliados, contadores...) fica.
]]
require("firecast.lua");
require("ndb.lua");
local SLAXML = require("slaxdom.dlua");

local M = {};

-- nome no XML → campo na ficha. {nó, campo} quando o campo fica dentro de um nó.
local PERSONAGEM = {
	{"nome", "nome"}, {"jogador", "nomeDoJogador"}, {"raca", "raca"}, {"classes", "classeENivel"}, {"antecedente", "antecedentes"},
	{"alinhamento", "tendencia"}, {"idade", {"caracteristicas", "idade"}}, {"altura", {"caracteristicas", "altura"}}, {"peso", {"caracteristicas", "peso"}}
};
local COMBATE = {
	{"pv", "PV"}, {"pvMax", "PVMax"}, {"pvMaxAjuste", "PVMaxAjuste"}, {"pvTemp", "PVTemporario"}, {"dadosVida", "DadosDeVida"}, {"deslocamento", "deslocamento"},
	{"iniciativa", "iniciativa"}, {"proficiencia", "bonusProficiencia"}, {"percepcaoPassiva", "sabedoriaPassiva"}
};
local TEXTOS = {
	{"idiomas", "idiomas"}, {"equipamento", {"equipamento", "outros"}}, {"raca", {"caracteristicas", "caracteristicasRaca"}},
	{"classe", {"caracteristicas", "caracteristicasClasse"}}, {"talentos", {"caracteristicas", "caracteristicasTalentos"}},
	{"tracos", {"caracteristicas", "caracteristicasETracoes"}}, {"personalidade", {"caracteristicas", "tracosPersonalidade"}},
	{"ideais", {"caracteristicas", "ideais"}}, {"vinculos", {"caracteristicas", "vinculos"}}, {"fraquezas", {"caracteristicas", "fraquezas"}},
	{"historia", {"historia", "texto"}}, {"anotacoes", {"outros", "anotacoes"}}
};
local CONJURACAO = {
	{"classe", {"magias", "classeConjuradora"}}, {"habilidade", {"magias", "habilidadeDeConjuracao"}}, {"cd", {"magias", "cdDaMagia"}}, {"ataque", {"magias", "bonusAtaqueSTR"}}
};
local ATAQUE = {{"nome", "nome"}, {"ataque", "ataque"}, {"dano", "dano"}, {"tipo", "tipo"}, {"alcance", "alcance"}, {"propriedades", "propriedades"}};
local MAGIA = {
	{"nome", "nome"}, {"tempo", "tempoDeFormulacao"}, {"alcance", "alcance"}, {"componentes", "componentes"}, {"duracao", "duracao"},
	{"ataque", "ataque"}, {"resistencia", "resistencia"}
};
local EFEITO = {{"dados", "dados"}, {"tipo", "tipo"}, {"porCirculo", "extra"}, {"aCada", "cada"}, {"nota", "nota"}};
-- Recarga dos recursos: código do XML → opção do contador. Os outros códigos levam um valor: "4" ou "1d4" soma, "=1" passa a ser.
local CURTO, LONGO = "resetsDescanso Curto", "resetsDescanso Longo";
local RECARGA = {tudo = "Completa", metade = "Recupera Metade (⌄)", ["metade+"] = "Recupera Metade (⌃)"};
local SECUNDARIA = {{"id", "id"}, {"nome", "nome"}, {"habilidade", "habilidade"}, {"cdExtra", "cdExtra"}, {"ataqueExtra", "ataqueExtra"}};
-- ca: a CA da armadura (16), o bônus do escudo e de outras defesas (+2) ou o atributo que soma (CON, SAB)
-- usos da conjuração secundária: só mudam na ficha quando vêm no arquivo
local USOS = {{"usos", "usosMax"}, {"gastos", "usosGastos"}, {"recarga", "recarga"}, {"comEspaco", "comEspaco"}};
local DEFESA = {{"nome", "nome"}, {"ca", "caBonus"}, {"peso", "peso"}};
local TIPO_DEFESA = {leve = "lightArmor", media = "mediumArmor", pesada = "heavyArmor", escudo = "shield", outro = "other"};
local MOEDAS = {"pc", "pp", "pe", "po", "pl"};
local TESOURO = {{"nome", "nome"}, {"quantidade", "quantidade"}, {"valor", "valor"}};
-- limites vazios: a ficha calcula pela Força
local CARGA = {{"peso", "weight"}, {"leve", "cargaLeve"}, {"maxima", "cargaMaxima"}, {"extra", "weightAdd"}, {"tamanho", "weightSize"}};
-- atributo no XML → campo na ficha e perícias que usam esse atributo
local ATRIBUTOS = {
	{"for", "forca", {"atletismo"}},
	{"des", "destreza", {"acrobacia", "furtividade", "prestidigitacao"}},
	{"con", "constituicao", {}},
	{"int", "inteligencia", {"arcanismo", "historia", "investigacao", "natureza", "religiao"}},
	{"sab", "sabedoria", {"adestrarAnimais", "intuicao", "medicina", "percepcao", "sobrevivencia"}},
	{"car", "carisma", {"atuacao", "enganacao", "intimidacao", "persuasao"}}
};
local DEFESA_SITE = "Defesa calculada no criador"; -- item que leva a CA do site para a lista de armaduras

M.DEFESA_SITE = DEFESA_SITE;
--- O contador é de dados de vida? Vale para "Dados de Vida", "Dado de vida" e "Dados de Vida d10".
function M.ehDadoDeVida(nome) return tostring(nome or ""):lower():find("^dados? de vida") ~= nil; end;

local function vazio(v) return v == nil or v == ""; end;
local function num(v) return tonumber((tostring(v or ""):gsub(",", "."))) or 0; end;
local function int(v) return math.floor(num(v)); end;
local function sinal(n) return (n >= 0 and "+" or "-") .. math.abs(n); end;

--- Nó filho pelo nome, criado se não existir.
local function no(pai, nome)
	if pai[nome] == nil then pai[nome] = {}; end;
	return pai[nome];
end;
local function le(sheet, campo)
	if type(campo) ~= "table" then return sheet[campo]; end;
	return sheet[campo[1]] ~= nil and sheet[campo[1]][campo[2]] or nil;
end;
local function grava(sheet, campo, valor)
	if valor == "" then valor = nil; end;
	if type(campo) ~= "table" then sheet[campo] = valor; return; end;
	no(sheet, campo[1])[campo[2]] = valor;
end;

-- ---------------------------------------------------------------- leitura
local function filhos(el, nome)
	local r = {};
	for _, f in ipairs(el and el.el or {}) do
		if f.name == nome then r[#r + 1] = f; end;
	end;
	return r;
end;
local function filho(el, nome) return filhos(el, nome)[1]; end;
local function atr(el, nome) return el and el.attr[nome] or nil; end;
local function texto(el)
	local r = {};
	for _, k in ipairs(el and el.kids or {}) do
		if k.type == "text" then r[#r + 1] = k.value; end;
	end;
	return table.concat(r);
end;

--- Deixa a lista igual à do XML. Itens de mesmo nome são aproveitados, para não perder o que o jogador
--- acrescentou neles no Firecast (munição, opções de ataque...). Magias de uma conjuração secundária ficam
--- mesmo fora do XML: podem ter sido criadas no Firecast depois da última ida ao site. manterOutros: não apaga nada.
local function sincroniza(lista, elementos, mapa, extra, manterOutros)
	local velhos = {};
	for _, item in ipairs(NDB.getChildNodes(lista)) do
		local nome = item.nome or "";
		velhos[nome] = velhos[nome] or {};
		table.insert(velhos[nome], item);
	end;
	for _, el in ipairs(elementos) do
		local iguais = velhos[atr(el, "nome") or ""];
		local item = iguais and table.remove(iguais, 1) or NDB.createChildNode(lista, "item");
		for _, par in ipairs(mapa) do grava(item, par[2], atr(el, par[1])); end;
		if extra then extra(item, el); end;
	end;
	for _, iguais in pairs(velhos) do
		for _, item in ipairs(iguais) do
			if vazio(item.origem) and not manterOutros then NDB.deleteNode(item); end;
		end;
	end;
end;

--- CA: a ficha soma 10 + Destreza + defesas ativas. As armaduras do XML entram na lista e, se ainda faltar algo para
--- a CA do site, um item com a diferença completa a conta.
--- Ao atualizar, se o jogador já montou as defesas dele no Firecast, elas mandam: as novas entram fora de uso.
local function importaCA(sheet, ca, modDes, manterJogo, armaduras)
	local defesas = no(no(sheet, "equipamentos"), "defesas");
	local doSite, outras = nil, {};
	for _, d in ipairs(NDB.getChildNodes(defesas)) do
		if d.nome == DEFESA_SITE then doSite = d; elseif d.active == true then outras[#outras + 1] = d; end;
	end;
	local mandaFicha = manterJogo and #outras > 0;
	if not mandaFicha then
		for _, d in ipairs(outras) do d.active = false; end;
	end;
	if doSite then doSite.active = false; end;
	for _, el in ipairs(armaduras) do
		local item = nil;
		for _, d in ipairs(NDB.getChildNodes(defesas)) do
			if d.nome == atr(el, "nome") then item = d; end;
		end;
		if not (item and mandaFicha) then
			item = item or NDB.createChildNode(defesas, "item");
			for _, p in ipairs(DEFESA) do grava(item, p[2], atr(el, p[1])); end;
			item.typeEnum = TIPO_DEFESA[atr(el, "tipo") or ""] or "other";
			item.semArmadura = atr(el, "semArmadura") == "1" or nil;
			item.penalidade = atr(el, "furtividade") == "desvantagem" or nil;
			item.active = atr(el, "emUso") == "1" and not mandaFicha;
		end;
	end;
	Aedrim.somaDefesas(sheet);
	if mandaFicha then return; end;
	local modo = sheet.caEquipDexMode;
	if modo == "heavyArmor" then modDes = 0; elseif modo == "mediumArmor" then modDes = math.min(modDes, 2); end;
	local bonus = ca - 10 - modDes - int(sheet.caEquip);
	sheet.CA = ca;
	if bonus == 0 and #armaduras > 0 then -- as armaduras já dão a CA inteira
		if doSite then NDB.deleteNode(doSite); end;
		return;
	end;
	doSite = doSite or NDB.createChildNode(defesas, "item");
	doSite.nome = DEFESA_SITE; doSite.typeEnum = "other"; doSite.caBonus = sinal(bonus); doSite.active = true;
	Aedrim.somaDefesas(sheet);
end;

local function importaDadosDeVida(sheet, gastos)
	local porDado = {};
	for q, d in tostring(gastos or ""):gmatch("(%d+)[dD](%d+)") do porDado[d] = q; end;
	for d in tostring(sheet.DadosDeVida or ""):gmatch("[dD](%d+)") do no(sheet, "dadosVidaGastos")["d" .. d] = porDado[d] or "0"; end;
end;

--- Recursos da aba Combate. Os que o site calcula ficam marcados com doSite (o nome no site), para saber quais tirar quando
--- o personagem muda de classe; os que o jogador criou só mudam numa importação nova.
local function importaRecursos(sheet, bloco, manterJogo)
	if bloco == nil then return; end; -- arquivo de antes da versão 4
	local contadores, vieram = no(sheet, "contadores"), {};
	local function recarga(c, campo, codigo)
		codigo = codigo or "";
		c[campo .. "2"] = nil;
		if codigo == "" then c[campo] = "Não Muda";
		elseif RECARGA[codigo] then c[campo] = RECARGA[codigo];
		else
			c[campo] = codigo:sub(1, 1) == "=" and "Muda para" or "Muda em";
			c[campo .. "2"] = codigo:gsub("^=", "");
		end;
	end;
	for _, e in ipairs(filhos(bloco, "recurso")) do
		local nome, proprio, c = atr(e, "nome") or "Recurso", atr(e, "proprio") == "1", nil;
		for _, x in ipairs(NDB.getChildNodes(contadores)) do
			if c == nil and (x.doSite == nome or tostring(x.name or ""):lower() == nome:lower()) then c = x; end;
		end;
		if not (proprio and c and manterJogo) then
			if c == nil then c = NDB.createChildNode(contadores, "item"); c.name = nome; c.barColor = "red"; end;
			local max = int(atr(e, "max"));
			local resta = math.max(0, max - int(atr(e, "gastos")));
			c.doSite = not proprio and nome or nil;
			c.rolagem = atr(e, "rolar"); c.descricao = texto(e);
			-- da 1.17.0: o que não vem no arquivo fica como está na ficha
			local turnos, conc = tonumber(atr(e, "duracao")), atr(e, "concentra");
			if turnos then c.duracao = turnos; end;
			if conc == "sim" or conc == "nao" then c.concentra = conc; end;
			recarga(c, CURTO, atr(e, "curto")); recarga(c, LONGO, atr(e, "longo"));
			c.valPrev = resta; c.valMax = max; c.valCur = resta; -- valPrev antes: importar não avisa no chat
		end;
		vieram[c] = true; vieram[nome] = true;
	end;
	for _, x in ipairs(NDB.getChildNodes(contadores)) do
		if not vazio(x.doSite) and not vieram[x.doSite] then NDB.deleteNode(x); end;
	end;
end;

--- O tipo de dano é escrito à mão: no arquivo vai em minúsculas, como o site usa. Vazio (ou o "nenhum" de antes da 1.10.0) não vai.
local MAIUSCULAS = {["Á"] = "á", ["É"] = "é", ["Í"] = "í", ["Ó"] = "ó", ["Ú"] = "ú", ["Â"] = "â", ["Ê"] = "ê", ["Ô"] = "ô", ["Ã"] = "ã", ["Õ"] = "õ", ["Ç"] = "ç"};
local function tipoDoEfeito(e)
	local t = tostring(e.tipo or ""):gsub("[\194-\244][\128-\191]*", MAIUSCULAS):lower():match("^%s*(.-)%s*$");
	return t ~= "nenhum" and t or "";
end;
--- As linhas de dano como um texto só, para saber depois se o jogador mexeu nelas.
local function assinatura(magia)
	local r = {};
	for _, e in ipairs(NDB.getChildNodes(magia.efeitos)) do
		r[#r + 1] = table.concat({tostring(e.dados or ""), tipoDoEfeito(e), tostring(e.cura == true), tostring(e.soma == true), tostring(e.extra or ""), tostring(e.cada or ""), tostring(e.nota or "")}, "|");
	end;
	return table.concat(r, "/");
end;
--- Ao atualizar, as linhas de dano da ficha podem dar lugar às do arquivo? Sim, se ainda são as que o site mandou.
--- Nas magias de antes da 1.8.0 não há como saber: só se o arquivo não perde nada do que está escrito nelas.
local function podeTrocarEfeitos(magia, novos)
	if magia.efeitosProntos ~= true then return true; end;
	if not vazio(magia.efeitosDoSite) then return assinatura(magia) == magia.efeitosDoSite:gsub("|nenhum|", "||"); end;
	local linhas = NDB.getChildNodes(magia.efeitos);
	if #linhas == 0 or #linhas > #novos then return false; end;
	for i, e in ipairs(linhas) do
		local x = novos[i];
		local mesmoTipo = tipoDoEfeito(e) == "" or tipoDoEfeito(e) == atr(x, "tipo") or e.cura == true;
		if (not vazio(e.dados) and e.dados ~= atr(x, "dados")) or not mesmoTipo or (e.cura == true) ~= (atr(x, "cura") == "1")
			or (e.soma == true and atr(x, "modificador") ~= "1") or (not vazio(e.extra) and (e.extra ~= atr(x, "porCirculo") or tostring(e.cada or "1") ~= atr(x, "aCada"))) then return false; end;
	end;
	return true;
end;

--- Lê o XML para a ficha. Só começa a mexer nela depois que o arquivo inteiro foi interpretado.
function M.importa(sheet, xml, manterJogo)
	local raiz = SLAXML:dom(xml).root;
	assert(raiz and raiz.name == "fichaAedrim" and filho(raiz, "personagem"), "O arquivo está incompleto.");

	local versao = int(atr(raiz, "versao") or 1);
	local personagem, combate, conj = filho(raiz, "personagem"), filho(raiz, "combate"), filho(raiz, "conjuracao");
	for _, p in ipairs(PERSONAGEM) do grava(sheet, p[2], atr(personagem, p[1])); end;
	for _, p in ipairs(COMBATE) do grava(sheet, p[2], atr(combate, p[1])); end;
	sheet.inspiracao = atr(combate, "inspiracao"); -- "1" ou vazio
	sheet.concentracao = nil;
	sheet.testesContraMorte = nil;

	-- Atributos, perícias e salvaguardas. Os bônus são refeitos aqui para já estarem certos com a aba fechada.
	local proficientes = " " .. (atr(filho(raiz, "salvaguardas"), "proficientes") or "") .. " ";
	local niveis = {};
	local atributos, pericias, resist = no(sheet, "atributos"), no(sheet, "pericias"), no(sheet, "resistencias");
	for _, p in ipairs(filhos(filho(raiz, "pericias"), "pericia")) do
		local id, bonus = atr(p, "id") or "", atr(p, "bonus");
		niveis[id] = num(atr(p, "nivel"));
		if bonus then pericias["extra" .. id] = int(bonus) ~= 0 and sinal(int(bonus)) or nil; end;
	end;
	for _, e in ipairs(filhos(filho(raiz, "salvaguardas"), "salvaguarda")) do
		for _, a in ipairs(ATRIBUTOS) do
			if a[1] == atr(e, "id") then resist["extra" .. a[2]] = int(atr(e, "bonus")) ~= 0 and sinal(int(atr(e, "bonus"))) or nil; end;
		end;
	end;
	local prof = int(sheet.bonusProficiencia);
	for _, a in ipairs(ATRIBUTOS) do
		local id, campo = a[1], a[2];
		local valor = int(atr(filho(raiz, "atributos"), id) or 10);
		local mod = valor // 2 - 5;
		local tem = proficientes:find(" " .. id .. " ", 1, true) ~= nil;
		local salva = mod + (tem and prof or 0) + int(resist["extra" .. campo]);
		resist[campo] = tem and 1 or 0; resist["bonus" .. campo] = salva; resist["bonus" .. campo .. "str"] = sinal(salva);
		for _, p in ipairs(a[3]) do
			local n = niveis[p] or 0;
			local total = mod + math.floor(prof * n) + int(pericias["extra" .. p]);
			pericias[p] = n == 0.5 and 3 or int(n); -- na ficha, 3 é a meia proficiência
			pericias["bonus" .. p] = total; pericias["bonus" .. p .. "str"] = sinal(total);
		end;
		atributos[campo] = valor; atributos["mod" .. campo] = mod; atributos["mod" .. campo .. "str"] = sinal(mod);
	end;
	importaCA(sheet, int(atr(combate, "ca") or 10), int(atributos.moddestreza), manterJogo, filhos(filho(raiz, "armaduras"), "defesa"));
	importaDadosDeVida(sheet, atr(combate, "dadosVidaGastos"));
	importaRecursos(sheet, filho(raiz, "recursos"), manterJogo);

	local moedas = filho(raiz, "moedas");
	for _, k in ipairs(MOEDAS) do no(no(sheet, "equipamento"), "dinheiro")[k] = atr(moedas, k); end;
	-- Tesouro e carga são opcionais (ficha 1.12.0): sem eles no XML, fica o que a ficha tem.
	local tesouros, carga = filho(raiz, "tesouros"), filho(raiz, "carga");
	if tesouros then
		sincroniza(no(no(sheet, "equipamento"), "tesouros"), filhos(tesouros, "tesouro"), TESOURO, nil, manterJogo);
	end;
	Aedrim.somaTesouro(sheet);
	if carga then
		for _, p in ipairs(CARGA) do grava(sheet, p[2], atr(carga, p[1])); end;
	end;
	sincroniza(no(no(sheet, "equipamentos"), "ataques"), filhos(filho(raiz, "ataques"), "ataque"), ATAQUE);

	-- Magias
	for _, p in ipairs(CONJURACAO) do grava(sheet, p[2], atr(conj, p[1])); end;
	local magias = no(sheet, "magias");
	magias.bonusAtaque = atr(conj, "ataque") and int(atr(conj, "ataque")) or nil;
	for n = 1, 9 do magias["espacosTotais" .. n] = nil; magias["espacosGastos" .. n] = nil; end;
	for _, e in ipairs(filhos(conj, "espacos")) do
		local n = int(atr(e, "circulo"));
		magias["espacosTotais" .. n] = atr(e, "total"); magias["espacosGastos" .. n] = atr(e, "gastos") or "0";
	end;
	-- Sem <pacto> num Bruxo (arquivo antigo), Aedrim.preparaPacto tira do nível ou dos espaços comuns.
	local pacto = filho(conj, "pacto");
	magias.pactoTotal = atr(pacto, "total"); magias.pactoNivel = atr(pacto, "nivel"); magias.pactoGastos = atr(pacto, "gastos"); magias.pactoAuto = nil;
	local fontes = {}; -- id no XML → id na ficha, que muda se o jogador já tinha criado a mesma fonte aqui
	for _, e in ipairs(filhos(conj, "secundaria")) do
		local fonte = nil;
		for _, o in ipairs(NDB.getChildNodes(no(magias, "secundarias"))) do
			if o.id == atr(e, "id") or (fonte == nil and o.nome == atr(e, "nome")) then fonte = o; end;
		end;
		fonte = fonte or NDB.createChildNode(no(magias, "secundarias"), "item");
		local id = fonte.id;
		for _, p in ipairs(SECUNDARIA) do grava(fonte, p[2], atr(e, p[1])); end;
		for _, p in ipairs(USOS) do
			if atr(e, p[1]) then grava(fonte, p[2], atr(e, p[1])); end;
		end;
		fonte.id = id or fonte.id;
		fontes[atr(e, "id") or ""] = fonte.id;
	end;
	local porNivel = {};
	for n = 0, 9 do porNivel[n] = {}; end;
	for _, m in ipairs(filhos(conj, "magia")) do table.insert(porNivel[math.max(0, math.min(9, int(atr(m, "nivel"))))], m); end;
	for n = 0, 9 do
		sincroniza(no(no(magias, "magias"), "nivel" .. n), porNivel[n], MAGIA, function(item, el)
			item.descricao = texto(el);
			-- Ao atualizar, as linhas de dano já montadas aqui ficam; numa importação nova, vale o arquivo.
			local linhas = NDB.getChildNodes(item.efeitos);
			local novos = filhos(el, "efeito");
			if not manterJogo or (versao >= 4 and podeTrocarEfeitos(item, novos)) or (versao < 4 and item.efeitosProntos ~= true) then
				for _, e in ipairs(linhas) do NDB.deleteNode(e); end;
				item.efeitosProntos = nil; item.damageType = nil;
				item.damageValue = atr(el, "dano"); item.dadosExtra = atr(el, "dadosExtra"); item.dadosCada = atr(el, "dadosCada"); -- versão 2
				for _, x in ipairs(novos) do
					local e = NDB.createChildNode(no(item, "efeitos"), "item");
					for _, p in ipairs(EFEITO) do grava(e, p[2], atr(x, p[1])); end;
					e.cada = e.cada or "1";
					e.cura = atr(x, "cura") == "1" or nil; e.soma = atr(x, "modificador") == "1" or nil;
				end;
				if versao >= 3 then item.efeitosProntos = true; end;
				item.efeitosDoSite = versao >= 4 and #novos > 0 and assinatura(item) or nil;
			end;
			if atr(el, "ritual") then item.ritual = atr(el, "ritual"); end;
			if atr(el, "concentra") then item.concentra = atr(el, "concentra"); end;
			if atr(el, "origem") then item.origem = fontes[atr(el, "origem")] or atr(el, "origem"); end;
			if n > 0 then item.marcacao = atr(el, "preparada") == "1"; end;
		end);
	end;

	local textos = {};
	for _, t in ipairs(filhos(filho(raiz, "textos"), "texto")) do textos[atr(t, "nome") or ""] = texto(t); end;
	for _, p in ipairs(TEXTOS) do grava(sheet, p[2], textos[p[1]]); end;

	local xp = int(atr(personagem, "xp"));
	local proximo = Aedrim.proximoXP(sheet);
	no(sheet, "experiencia").valor = xp .. "/" .. (proximo or "");
	-- O Firecast não usa estes dados; só os guarda para devolver ao site.
	sheet.criadorAedrim = {versao = "1", dados = texto(filho(raiz, "criador"))};
end;

-- ---------------------------------------------------------------- gravação
local function txt(v)
	if type(v) == "number" and v == math.floor(v) then return string.format("%d", v); end;
	return tostring(v);
end;
local function escapa(v)
	return (txt(v):gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"));
end;
--- Elemento XML. atributos é uma lista {{nome, valor}}, para a ordem ser sempre a mesma.
local function el(tag, atributos, conteudo)
	local r = {"<", tag};
	for _, a in ipairs(atributos) do
		if not vazio(a[2]) then
			r[#r + 1] = " " .. a[1] .. '="' .. escapa(a[2]):gsub('"', "&quot;"):gsub("\r?\n", "&#10;") .. '"';
		end;
	end;
	if vazio(conteudo) then r[#r + 1] = "/>"; else r[#r + 1] = ">" .. conteudo .. "</" .. tag .. ">"; end;
	return table.concat(r);
end;
local function bloco(tag, linhas, atributos)
	return el(tag, atributos or {}, #linhas > 0 and "\n    " .. table.concat(linhas, "\n    ") .. "\n  " or nil);
end;
local function pares(origem, mapa)
	local r = {};
	for i, p in ipairs(mapa) do r[i] = {p[1], le(origem, p[2])}; end;
	return r;
end;
--- Itens de uma lista que pode não existir.
local function itens(sheet, ...)
	local n = sheet;
	for _, nome in ipairs({...}) do
		if n == nil then return {}; end;
		n = n[nome];
	end;
	return NDB.getChildNodes(n);
end;

function M.exporta(sheet)
	local personagem = pares(sheet, PERSONAGEM);
	table.insert(personagem, {"xp", tostring(le(sheet, {"experiencia", "valor"}) or ""):match("^%s*(%d+)") or "0"});
	local combate = pares(sheet, COMBATE);
	table.insert(combate, 1, {"ca", sheet.CA});
	local gastos = {};
	for d in tostring(sheet.DadosDeVida or ""):gmatch("[dD](%d+)") do
		local n = int(le(sheet, {"dadosVidaGastos", "d" .. d}));
		if n > 0 then gastos[#gastos + 1] = n .. "d" .. d; end;
	end;
	table.insert(combate, {"dadosVidaGastos", #gastos > 0 and table.concat(gastos, " + ") or "0"});
	local insp = sheet.inspiracao;
	table.insert(combate, {"inspiracao", not (vazio(insp) or insp == false or insp == "0" or insp == 0 or insp == "False") and "1" or nil});

	local atributos, proficientes, pericias, salvaguardas = {}, {}, {}, {};
	local doSite = not vazio(le(sheet, {"criadorAedrim", "dados"}));
	for _, a in ipairs(ATRIBUTOS) do
		table.insert(atributos, {a[1], le(sheet, {"atributos", a[2]})});
		local salva = le(sheet, {"resistencias", a[2]});
		if salva == true or num(salva) == 1 then table.insert(proficientes, a[1]); end;
		local bonus = int(le(sheet, {"resistencias", "extra" .. a[2]}));
		if bonus ~= 0 or doSite then table.insert(salvaguardas, el("salvaguarda", {{"id", a[1]}, {"bonus", bonus}})); end;
		for _, p in ipairs(a[3]) do
			local n = le(sheet, {"pericias", p});
			n = n == true and 1 or int(n);
			local extra = int(le(sheet, {"pericias", "extra" .. p}));
			-- o bônus zerado também vai, para o site não ficar com um antigo
			if n > 0 or extra ~= 0 or doSite then
				table.insert(pericias, el("pericia", {{"id", p}, {"nivel", n == 3 and "0.5" or n}, {"bonus", extra}}));
			end;
		end;
	end;

	local moedas = {};
	local dinheiro = le(sheet, {"equipamento", "dinheiro"});
	for i, k in ipairs(MOEDAS) do moedas[i] = {k, dinheiro and dinheiro[k]}; end;
	local tesouros = {};
	for _, t in ipairs(itens(sheet, "equipamento", "tesouros")) do
		if not (vazio(t.nome) and vazio(t.valor)) then table.insert(tesouros, el("tesouro", pares(t, TESOURO))); end;
	end;
	local armaduras = {};
	for _, d in ipairs(itens(sheet, "equipamentos", "defesas")) do
		if not vazio(d.nome) then
			local at = pares(d, DEFESA);
			for tipo, enum in pairs(TIPO_DEFESA) do
				if d.typeEnum == enum then table.insert(at, 2, {"tipo", tipo}); end;
			end;
			table.insert(at, {"emUso", d.active == true and "1" or nil});
			table.insert(at, {"semArmadura", d.semArmadura == true and "1" or nil});
			table.insert(at, {"furtividade", d.penalidade == true and "desvantagem" or nil});
			table.insert(armaduras, el("defesa", at));
		end;
	end;
	local ataques = {};
	for _, a in ipairs(itens(sheet, "equipamentos", "ataques")) do
		if not vazio(a.nome) then table.insert(ataques, el("ataque", pares(a, ATAQUE))); end;
	end;

	local recursos = {};
	local function codigo(c, campo)
		local v, valor = c[campo], tostring(c[campo .. "2"] or "");
		for k, opcao in pairs(RECARGA) do
			if v == opcao then return k; end;
		end;
		return v == "Muda para" and valor ~= "" and "=" .. valor or v == "Muda em" and valor or nil;
	end;
	for _, c in ipairs(itens(sheet, "contadores")) do
		if not vazio(c.name) and not M.ehDadoDeVida(c.name) then
			table.insert(recursos, el("recurso", {{"nome", vazio(c.doSite) and c.name or c.doSite}, {"max", int(c.valMax)}, {"gastos", math.max(0, int(c.valMax) - int(c.valCur))},
				{"curto", codigo(c, CURTO)}, {"longo", codigo(c, LONGO)}, {"rolar", c.rolagem}, {"duracao", int(c.duracao) > 0 and int(c.duracao) or nil}, {"concentra", c.concentra}, {"proprio", vazio(c.doSite) and "1" or nil}}, escapa(c.descricao or "")));
		end;
	end;
	local conj = {};
	for n = 1, 9 do
		local total = int(le(sheet, {"magias", "espacosTotais" .. n}));
		if total > 0 then
			table.insert(conj, el("espacos", {{"circulo", n}, {"total", total}, {"gastos", int(le(sheet, {"magias", "espacosGastos" .. n}))}}));
		end;
	end;
	if int(le(sheet, {"magias", "pactoTotal"})) > 0 then
		table.insert(conj, el("pacto", {{"total", le(sheet, {"magias", "pactoTotal"})}, {"nivel", math.max(1, int(le(sheet, {"magias", "pactoNivel"})))}, {"gastos", int(le(sheet, {"magias", "pactoGastos"}))}}));
	end;
	for _, o in ipairs(itens(sheet, "magias", "secundarias")) do
		local at = pares(o, SECUNDARIA);
		if int(o.usosMax) > 0 then
			for _, p in ipairs(pares(o, USOS)) do table.insert(at, p); end;
		end;
		table.insert(conj, el("secundaria", at));
	end;
	for n = 0, 9 do
		for _, m in ipairs(itens(sheet, "magias", "magias", "nivel" .. n)) do
			if not vazio(m.nome) then
				local at = pares(m, MAGIA);
				table.insert(at, 2, {"nivel", n});
				table.insert(at, 3, {"preparada", m.marcacao == true and "1" or nil});
				table.insert(at, {"origem", m.origem});
				table.insert(at, {"concentra", m.concentra});
				table.insert(at, {"ritual", m.ritual or Aedrim.podeRitual(m) and "sim" or nil});
				local efeitos = {};
				for i, e in ipairs(Aedrim.efeitosDaMagia(m)) do
					efeitos[i] = el("efeito", {{"dados", e.dados}, {"tipo", e.cura ~= true and tipoDoEfeito(e) ~= "" and tipoDoEfeito(e) or nil}, {"cura", e.cura == true and "1" or nil},
						{"modificador", e.soma == true and "1" or nil}, {"porCirculo", e.extra}, {"aCada", not vazio(e.extra) and e.cada or nil}, {"nota", e.nota}});
				end;
				table.insert(conj, el("magia", at, table.concat(efeitos) .. escapa(m.descricao or "")));
			end;
		end;
	end;
	local textos = {};
	for _, p in ipairs(TEXTOS) do
		local v = le(sheet, p[2]);
		if not vazio(v) then table.insert(textos, el("texto", {{"nome", p[1]}}, escapa(v))); end;
	end;

	return '<?xml version="1.0" encoding="UTF-8"?>\n<fichaAedrim versao="4">\n  ' .. table.concat({
		el("personagem", personagem), el("combate", combate), el("atributos", atributos),
		el("salvaguardas", {{"proficientes", table.concat(proficientes, " ")}}, table.concat(salvaguardas)), bloco("pericias", pericias), el("moedas", moedas), bloco("tesouros", tesouros), el("carga", pares(sheet, CARGA)),
		bloco("armaduras", armaduras), bloco("ataques", ataques), bloco("recursos", recursos), bloco("conjuracao", conj, pares(sheet, CONJURACAO)), bloco("textos", textos),
		el("criador", {}, escapa(le(sheet, {"criadorAedrim", "dados"}) or "{}"))
	}, "\n  ") .. "\n</fichaAedrim>\n";
end;

return M;
