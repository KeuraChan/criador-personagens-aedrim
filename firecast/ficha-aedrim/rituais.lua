--[[
  rituais.lua — Nomes das magias com o marcador de ritual (Livro do Jogador, Xanathar e Tasha), tirados dos dados do
  site. Serve só para a ficha já marcar a magia pelo nome; o jogador pode mudar a marca.
]]
local M = {};
for nome in ([[
Adivinhação
Alarme
Augúrio
Boca Encantada
Caminhar sobre as Águas
Cerimônia
Compreender Idiomas
Comunhão
Comunhão com a Natureza
Contatar Outro Plano
Convocar Familiar
Convocação Instantânea
Detectar Magia
Detectar Veneno e Doença
Disco Flutuante
Escrita Celeste
Escrita Ilusória
Falar com Animais
Fingir Morte
Fundir-se às Rochas
Identificação
Ligação Telepática
Localizar Animais ou Plantas
Mensageiro Animal
Montaria Fantasma
Pequena Cabana
Proibição
Purificar Alimentos
Repouso Tranquilo
Respirar na Água
Sentido Animal
Servo Invisível
Silêncio
]]):gmatch("[^\n]+") do M[nome:lower()] = true; end;
return M;
