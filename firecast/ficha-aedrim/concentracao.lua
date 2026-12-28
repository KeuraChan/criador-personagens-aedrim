--[[
  concentracao.lua — Nomes das magias que pedem concentração (Livro do Jogador, Xanathar e Tasha), tirados dos
  dados do site. Serve só para a ficha já marcar a magia pelo nome; o jogador pode mudar a marca.
]]
local M = {};
for nome in ([[
Acalmar Emoções
Agarrão Terreno de Maximilian
Aljava Veloz
Alterar-se
Alvorada
Amizade
Animar Objetos
Aparência Sobrenatural de Tasha
Aprimorar Habilidade
Arma Elemental
Arma Mágica
Arma Sagrada
Assassino Fantasmagórico
Aumentar/Reduzir
Aura Sagrada
Aura de Pureza
Aura de Vida
Aura de Vitalidade
Banimento
Barreira de Lâminas
Bola de Fogo Controlável
Bruxaria
Bênção
Caminhar em Árvores
Campo Antimagia
Carne para Pedra
Causar Medo
Chamado Infernal
Chuva de Espinhos
Clarividência
Compulsão
Concha Antivida
Confusão
Conjurar Animais
Conjurar Celestial
Conjurar Elementais Menores
Conjurar Elemental
Conjurar Fada
Conjurar Seres da Floresta
Constrição
Controlar Ventos
Controlar a Água
Controlar o Clima
Convocar Relâmpagos
Coroa da Loucura
Crescer Espinhos
Criar Fogueira
Círculo de Poder
Dança Irresistível
Dança Macabra
Despistar
Destruição Abrasadora
Destruição Atordoante
Destruição Banidora
Destruição Cegante
Destruição Colérica
Destruição Marcante
Destruição Trovejante
Detectar Magia
Detectar Pensamentos
Detectar Veneno e Doença
Detectar o Bem e o Mal
Dissipar o Bem e o Mal
Dominar Besta
Dominar Monstro
Dominar Pessoa
Dragão Ilusório
Duelo Compelido
Encontrar o Caminho
Enervação
Escrita Celeste
Escudo da Fé
Escuridão
Escuridão Enlouquecedora
Esfera Aquosa
Esfera Flamejante
Esfera Resiliente
Esfera da Tempestade
Espada Arcana
Espinho Mental
Espírito Curativo
Esquentar Metal
Favor Divino
Flecha Relâmpago
Flechas Flamejantes
Fogo das Fadas
Fome de Hadar
Forma Gasosa
Formas Animais
Fortalecer Perícia
Fortaleza do Intelecto
Força Fantasmagórica
Fúria da Natureza
Globo de Invulnerabilidade
Globos de Luz
Golpe Certeiro
Golpe Constritor
Golpe de Zéfiro
Guardião da Natureza
Guardiões Espirituais
Heroísmo
Imagem Maior
Imagem Silenciosa
Imobilizar Monstro
Imobilizar Pessoa
Imolação
Infusão Cáustica de Tasha
Inimigos por Toda Parte
Inseto Gigante
Inverter a Gravidade
Investidura da Chama
Investidura da Pedra
Investidura do Gelo
Investidura do Vento
Invisibilidade
Invisibilidade Maior
Invocar Aberração
Invocar Besta
Invocar Celestial
Invocar Constructo
Invocar Corruptor
Invocar Cria das Sombras
Invocar Demônio Maior
Invocar Demônios Menores
Invocar Elemental
Invocar Fada
Invocar Morto-Vivo
Invulnerabilidade
Labirinto
Lentidão
Levitação
Localizar Criatura
Localizar Objeto
Lufada de Vento
Lâmina Flamejante
Lâmina Sombria
Lâmina do Desastre
Manto do Cruzado
Marca do Caçador
Mau-Olhado
Medo
Metamorfose
Metamorfose Verdadeira
Metamorfose em Massa
Meteoros Diminutos de Melf
Modificar Memória
Mortalha Espiritual
Mover Terra
Muralha de Areia
Muralha de Energia
Muralha de Espinhos
Muralha de Fogo
Muralha de Gelo
Muralha de Luz
Muralha de Pedra
Muralha de Vento
Muralha de Água
Mão Arcana
Nevasca
Nublar
Nuvem Incendiária
Nuvem de Adagas
Névoa Fétida
Névoa Mortal
Névoa Obscurecente
Olho Arcano
Orientação
Padrão Hipnótico
Passo Distante
Passos Sem Pegadas
Patas de Aranha
Pele de Pedra
Pele de Árvore
Perdição
Portal
Portal Arcano
Praga de Insetos
Prender à Terra
Prisão Mental
Projetar Imagem
Proteção Primordial
Proteção contra Energia
Proteção contra o Bem e o Mal
Radiância Nauseante
Raio Lunar
Raio Solar
Raio de Bruxa
Raio do Enfraquecimento
Recuo Acelerado
Redemoinho
Redemoinho de Poeira
Resistência
Riso Histérico
Rogar Maldição
Ruína Elemental
Sentido Animal
Silêncio
Sinal de Esperança
Sinistro
Sombra de Moil
Sopro do Dragão
Sugestão
Teia
Telecinésia
Tempestade da Vingança
Tentáculos Negros
Terremoto
Toque Vampírico
Transformação de Tenser
Tsunami
Velocidade
Vento Protetor
Vidência
Vinha Agarradora
Voo
Voragem
Vínculo Animal
]]):gmatch("[^\n]+") do M[nome:lower()] = true; end;
return M;
