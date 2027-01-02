# Changelog

Versões do Criador de Personagens de Aedrim. A versão 1.0.0 é a publicação inicial; cada envio para a `main` soma 1 ao último número.

## 1.1.15
- Recursos de raças e talentos na aba "Dados de vida e recursos" e nos dois XMLs do Firecast (pedido de Keura), com os usos, o descanso em que voltam e o dado que rola ao gastar. Raças: Arma de Sopro e Herança Ancestral (Cromático e Gema) do Meio-Dragão, Pele de Pedra do Golias, Fúria dos Pequenos do Goblin, Preservar Honra e Táticas de Combate do Hobgoblin, Toque de Cura, Revelação Celestial, Asas Celestes e Asas Negras do Meio-Celestial, Persistência Inabalável do Meio-Orc, Mandíbulas Famintas do Lacertílio, Conserto do Constructo, Ecos do Passado do Eco, as magias de Anão do Subterrâneo, Elfo da Lua, Elfo das Profundezas e Sangue de Fogo, Rugido Intimidador e Mandíbula Afiada do Felindrum, e a Bênção Lunar e a Magia das Profundezas escolhidas nos Pais Élficos do Meio-Elfo.
- Talentos: Sortudo, Adepto Marcial, Adepto da Metamagia, Chef, Desvanecer, Fúria Órquica, Segunda Chance, e as magias fixas de Telepático, Teletransporte Feérico, Alta Magia Drow, Magia Svirfneblin e Magia do Elfo da Floresta. Os que começam no 3º ou no 5º nível aparecem sozinhos no LVL UP.
- Textos ajustados por Keura: Conserto (usos iguais ao bônus de proficiência por descanso longo, 2d8 + nível) e, no Hobgoblin, Preservar Honra e Táticas de Combate (modificador de Inteligência, mínimo 1, voltam no descanso curto).

## 1.1.14
- Recursos de classe conferidos em todas as classes e subclasses (pedido de Keura). Entraram os que faltavam: Intervenção Divina do Clérigo (volta no descanso longo e rola o d100; no 20º nível só volta em 7 dias, então o descanso não devolve), Aura Sagrada do Juramento de Devoção (o texto estava sem a frase do uso por descanso longo), Presságio Cósmico do Círculo das Estrelas, Um com a Palavra da Ordem dos Escribas, e Movimento Telecinético e Recuperar Energia Psiônica do Guerreiro Psiônico e da Lâmina da Alma.
- Corrigidos: O Terceiro Olho (Adivinhação) volta também no descanso curto; Maestria Química (Alquimista) virou um uso de cada magia; Desejo Limitado (Gênio) não volta sozinho, porque só volta depois de 1d4 descansos longos, e o uso rola o 1d4; Consciência Primal (opcional do Tasha) tem um uso por magia aprendida.
- Botões de descanso do site iguais aos da ficha do Firecast 1.17.0.1: com o longo em "Não muda", um curto "=1" ou negativo vale também no longo, e "-1d4" é rolado.

## 1.1.13
- Ficha do Firecast 1.17.0.1 (1.16.2 a 1.17.0.1): o botão − do recurso rola os dados dele; recurso com duração (em turnos) e concentração, que vão ao Tracker de Combate e ao campo Concentração; "Muda em" com valor negativo tira usos no descanso.
- O XML da Ficha de Aedrim guarda e devolve a duração e a concentração dos recursos (atributos duracao e concentra), tanto dos recursos de classe quanto dos criados na ficha.
- Download da ficha do Firecast: a versão do plugin fica discreta, só "(v1.17.0.1)" ao lado do botão de baixar (pedido de Keura).

## 1.1.12
- Tags de magia (ideia de Keura): o que cada classe, subclasse, talento e traço de raça libera (listas, escolas, magias certas) fica numa tabela só, em js/data/acesso-magias.js, usada na criação, na ficha e no LVL UP.
- Feiticeiro da Alma Divina (Guia de Xanathar): aprende também da lista do Clérigo. A Afinidade Divina (Bem, Mal, Ordem, Caos ou Neutralidade) é escolhida na criação e no LVL UP e dá a magia dela, que não conta no limite de magias conhecidas. Trocar de subclasse tira as magias que saíram da lista.
- Cavaleiro Arcano e Ladrão Arcano com a tabela de Aedrim: 4 magias conhecidas no 3º nível, até 16 no 20º. Truques a mais do Cavaleiro Arcano no 8º e no 12º nível, e do Ladrão Arcano no 10º e no 15º. As escolas são conferidas (abjuração ou evocação; encantamento ou ilusão), com as vagas de qualquer escola do 3º, 8º, 14º e 20º nível. O Ladrão Arcano já conhece Mãos Mágicas.
- Segredos Mágicos do Bardo: 2 magias de qualquer classe no 10º, 14º e 18º nível, que contam nas magias conhecidas, e mais 2 no 6º nível para o Colégio do Conhecimento, que não contam. Na ficha, elas aparecem com "(Segredos Mágicos)".

## 1.1.11
- Magias da ficha: "Ver" e "Remover" viraram ícones (olho e lixeira vermelha); "Preparada" virou só a bolinha, à esquerda do nome, com "Preparada"/"Não preparada" ao passar o mouse; olho e lixeira alinhados em todas as magias, e o nome quebra a linha.

## 1.1.10
- Ficha do Firecast 1.16.1: a iniciativa rolada pela ficha vai para o Tracker de Combate; corrigido o erro "attempt to index nil" que a 1.16.0 dava ao iniciar o Firecast.

## 1.1.9
- O download da ficha do Firecast voltou para a 1.15.0.2, porque a 1.16.0 deu erro no Firecast ("attempt to index nil value" em aedrim.lua). O código da 1.16.0 continua em firecast/ até a correção.

## 1.1.8
- Ficha do Firecast 1.16.0: rolar a iniciativa pela ficha anota o resultado final no personagem do Tracker de Combate, que se reordena; o jogador sem permissão pede ao Firecast do mestre.
- O download da ficha do Firecast mostra a versão do plugin: no botão da página inicial, num aviso na janela de download, no botão de baixar e na mensagem depois de baixar (window.VERSAO_FICHA em js/versao.js).

## 1.1.7
- Ficha importada: um card no canto inferior direito avisa o que não bate com as regras (subclasse, classe, raça, antecedente, idiomas, dados de vida, bônus de proficiência). Cada aviso tem "Corrigir", que abre só aquela parte e acrescenta as características que faltavam, e "Ignorar".
- A correção de subclasse mostra também as subclasses dos livros extras; sem livro na ficha, a escolhida define o livro extra.
- Divindade e Livro extra da ficha: seta com a mesma lista do assistente, e o campo continua aceitando texto livre.
- Importação da ficha D&D 5e: os dados de vida vêm de "DadosDeVidaTotal" (4d8), não do dado de um nível (1d8).
- Ficha do Firecast 1.15.0.2 (1.15.0 a 1.15.0.2): a magia em que o personagem se concentra vira um efeito no Tracker de Combate, com as rodadas da duração, e sai quando a concentração acaba (botão "Anotar concentração no tracker" em Exportar/Importar); dados d4 a d100 também nas abas Personagem e Magias; nova ordem das abas (Personagem, Combate, Inventário, Magias, Traços, História, Anotações, Exportar/Importar); o scroll não muda mais a recuperação dos recursos em Combate; agradecimento no fim da última aba.

## 1.1.6
- Importação da ficha antiga do Firecast: XP como "5.084" vira 5084 (antes virava 5,084); o XP sai sempre inteiro nas duas exportações.
- Classe e nível escritos de qualquer jeito ("Bruxo - 1 / Clerigo - 3", "Bruxo1 Clérigo3", "1 Bruxo, 3 Clérigo (Vida)"...) viram multiclasse, com o nível de cada classe.
- Reimportar por cima da ficha aberta não perde mais as magias de nome próprio (voltavam como truques sem descrição).
- Magias com nome escrito de outro jeito ("D. Benção", "BRUXO - Amizade", "Detectar Magia (ritual)") são ligadas à magia do livro: ficam o nome e a descrição do jogador; círculo, escola, ritual e concentração vêm do livro.
- Ficha com multiclasse: campo "Classes" num texto só ("Bruxo 1 / Clérigo 3 (Domínio da Vida)"), editável, ao lado do nível de personagem.

## 1.1.5
- Criação em nível alto: em cada nível de Aumento no Valor de Habilidade da classe, o passo Atributos pede atributos ou talento, como no LVL UP.
- Talentos que dão +1 em um atributo somam o ponto ao serem escolhidos (na criação, no LVL UP e no talento da raça), com a escolha do atributo quando há mais de um.
- Escolhas de características por nível, na criação (passo Classe) e no LVL UP: Estilo de Luta Adicional do Campeão, Invocações e Dádiva do Pacto do Bruxo, Metamagia e Ancestral Dracônico do Feiticeiro, Manobras do Mestre de Batalha, Opções de Disparo Arcano e truque do Arqueiro Arcano, totens do Guerreiro Totêmico, terreno do Círculo da Terra, Inimigo Favorito e Explorador Nato do Guardião.

## 1.1.4
- Ficha do Firecast 1.14.5 (1.14.3 a 1.14.5): as janelas de detalhes de magia, ataque e recurso cabem na ficha, acompanham a mudança de tamanho do Firecast e rolam do título aos botões; a descrição da magia tem altura mínima; "Dano e cura" virou "Rolagens".

## 1.1.3
- Ficha do Firecast 1.14.2 (1.14.0 a 1.14.2), testada por Keura no Firecast: contorno de botão em tudo que se clica (bônus de resistência e de perícia em caixa vermelha); clique no número da perícia rola o teste; símbolos centralizados e ícones e dados d4 a d100 sem contorno; botão direito na iniciativa escolhe o tipo de rolagem.

## 1.1.2
- Página inicial: botão "⬇ Baixar a Ficha de Aedrim para o Firecast", com o mesmo download e passo a passo da aba do topo.
- Ficha do Firecast 1.13.1: o modelo aparece no Firecast como "Ficha D&D 5e (Custom) -Keura". Pode instalar por cima, porque o identificador é o mesmo.

## 1.1.1
- Ficha criada já em um nível tem pelo menos o XP daquele nível (nível 3 = 900 XP), e o LVL UP completa o XP do nível novo. Um XP maior que o do nível não diminui.
- Magias: bolinha "Preparada" em toda magia de 1º círculo ou mais, em qualquer classe (também nas de talentos e traços). Dá para marcar com a ficha travada. O limite de preparadas continua só nas classes que preparam.
- Espaços de pacto em qualquer classe: o site guarda e mostra o pacto que vem da Ficha de Aedrim mesmo sem Bruxo.
- XML da Ficha de Aedrim: tesouros e carga voltam para o Firecast como vieram.
- Ficha do Firecast 1.13.0: espaços de pacto para qualquer classe, do 1º ao 9º círculo; "Editor Avançado"; "Pontos / Ki" saiu da aba Magias e virou recurso; "+ Outro" só com desvantagem em furtividade; carga leve e máxima ajustáveis; tesouro junto das moedas; opções de ataque marcáveis no card, cada uma podendo gastar um recurso; dados de d4 a d100 embaixo da aba Combate.

## 1.1
Troca de versão (pedido de Keura): o site passa a exportar para um formato novo, o da Ficha de Aedrim, e a ficha do Firecast agora faz parte do site.
- Aba "⬇ Ficha do Firecast" no topo: baixa o plugin da Ficha de Aedrim (`downloads/Ficha-de-Aedrim.rpk`) e mostra, com imagens, como instalar (Configurações → Plugins → Instalar um plugin → escolher o arquivo → Abrir).
- Descrição das magias no site sem a linha "Dados:"; os dados continuam no XML do Firecast.
- Deslocamento já soma os bônus permanentes de classe e talento: Movimento sem Armadura (Monge), Movimento Rápido (Bárbaro 5), Aura de Presteza (Glória 7), Mobilidade Superior (Batedor 9), Andarilho, Móvel e Agilidade Atarracada. No LVL UP soma só a diferença.
- Com o Guia de Xanathar escolhido, as magias do Mal Elemental (que estão nos dois livros) aparecem como de Xanathar; fichas antigas são convertidas ao abrir.
- Ficha do Firecast 1.10.1: tipo de dano escrito à mão, logo depois dos dados e desabilitado na cura; "Somar mod." sem o número; um só botão "+ Rolagem" nas magias.

## 1.0.16
- Ficha de Aedrim para o Firecast (pasta `firecast/`): modelo de ficha próprio, com o visual do site em oito abas (versão 1.9.0): troca de personagens com o site, cálculo da CA pelas armaduras, conjurações secundárias, dano, cura, dados de vida, descansos, espaços de magia, teste de concentração, e PV e XP enviados às barras do jogador.
- XML simples da Ficha de Aedrim: "Copiar para o Firecast" e "XML da Ficha de Aedrim" no menu Exportar. O XML da ficha D&D 5e continua disponível.
- Formato 2 do XML da Ficha de Aedrim (ficha 1.4.0): leva as armaduras, escudos e defesas naturais com o que está em uso, o bônus de cada perícia, as magias de concentração e os talentos e traços que dão magias, com o atributo deles. Tudo volta ao site na importação. Arquivos do formato 1 continuam valendo.
- XML da Ficha de Aedrim (ficha 1.6.0): Magia de Pacto do Bruxo separada dos espaços comuns e usos das magias de talentos e traços.
- Formato 3 do XML da Ficha de Aedrim (ficha 1.7.0): cada magia leva as linhas de dano e cura (tipo, modificador de conjuração e dados por círculo acima) e a marca de ritual. O que for mudado no Firecast volta na próxima exportação. Os formatos 1 e 2 continuam valendo.
- Ficha: bloco "Dados de vida e recursos", com um contador para cada tipo de dado de vida (multiclasse) e para cada recurso de classe e subclasse (Fúria, Surto de Ação, Ki, Canalizar Divindade...). "Descanso curto" e "Descanso longo" recarregam o que cada regra pede; o longo devolve metade dos dados de vida.
- Magias: a descrição de toda magia de dano ou cura termina com a linha "Dados: ...", com o tipo, o modificador de conjuração e o que muda por círculo (ou por nível, nos truques). Os mesmos dados vão nos dois XML.
- Ficha: bônus próprio em cada teste de resistência.
- Formato 4 do XML da Ficha de Aedrim (ficha 1.8.0): dados de vida gastos por tipo, recursos de classe e bônus de cada resistência. Os formatos 1, 2 e 3 continuam valendo. No XML da ficha D&D 5e, os dados de vida e os recursos vão como contadores e também voltam ao site.
- Ficha: ajuste do PV máximo para magias e efeitos (+5, -10 ou =40), que vai e volta nos dois XML. Apagar o ajuste traz de volta o máximo original.
- Monge: Chi (2º nível) separado de Defesa Sem Armadura. Guardião: saiu um título solto em Espaços de Magia.
- LVL UP: quem é só Bruxo não perde mais os espaços de magia ao subir de nível.
- Ficha: Bruxo multiclasse mostra os espaços de Magia de Pacto no quadro de espaços.
- Ficha: bônus próprio ao lado de cada perícia e aviso "(concentração)" nas magias.
- Importação: magias de talentos e traços continuam fora do limite da classe ao voltar do Firecast.
- Importação: multiclasse volta com o nível somado; ataques não perdem dano, tipo e propriedades ao ir e voltar do Firecast.

## 1.0.15
- Guerreiro Campeão pela versão de 27/12 do documento: Crítico Aprimorado (19–20 no 3º nível, 18–20 no 15º) e Golpe Superior (3º nível); Guerreiro Superior fica com Surto de Ação e Indomável.
- Traço Ombros Largos no Bugurso, no Constructo Menor e no Golias (nome do documento).
- Novos idiomas: Imperial e Nortenha (Yukóvia).

## 1.0.14
- Raças pela versão de 26/12 do documento: Hobgoblin conhece dois idiomas (e ganhou o traço Idade); lore do Golias e do Hobgoblin; as perguntas de "como Aventureiros" aparecem no fim da lore de cada raça.
- Monge: Defletir Ataques reduz 1d10 + Destreza + nível de monge (sem Sabedoria).
- Monge dos Quatro Elementos: Sopro do Inverno e Onda de Terra Rolante custam 4 ki.

## 1.0.13
- Notas da ficha ("Recursos da classe e anotações" e "Notas"): prévia do texto e link "VER MAIS..." que abre uma janela grande com rolagem (editável com a ficha destravada).
- Filtro "Livro" nas magias: na criação e no "Adicionar magia", só os livros do personagem; na aba "Lista de magias", também todas as expansões.
- "+ Nova Magia": criar uma magia do zero no "Adicionar magia" da ficha (vai junto no XML e no PDF).

## 1.0.12
- Aba de consulta no topo: "Catálogo de itens" e "Lista de magias", com busca e filtros, em qualquer passo.
- Monge dos Quatro Elementos (rework de Aedrim): escolha de disciplinas elementares e truques do Iniciado no Caminho na criação e no LVL UP; as magias das disciplinas entram sozinhas na ficha. Segue a versão de 12/12 do documento (Avatar dos Elementos no 17º nível).
- Todas as caixinhas viraram bolinhas coloridas, como os espaços de magia.
- Busca de magias mostra só as listas que têm magias.

## 1.0.11
- Loja: filtro "Só com proficiência" (ligado por padrão). Nada é bloqueado e não há aviso: é só desmarcar para ver tudo.
- Constructo pode comprar armadura na loja (aparece só o lembrete da regra da raça).
- Classes: resumo do papel de cada uma no mundo e no grupo, no lugar do "Não escrevi ainda".
- Ficha destravada: qualquer personagem pode adicionar magias, mesmo sem conjurar pela classe (a busca abre com todas as magias).

## 1.0.10
- Loja em tabela com busca, categorias do Livro do Jogador e filtro "só o que posso pagar".
- Itens da loja num arquivo próprio (js/data/equipamentos.js), separados por categoria, com peso em kg.
- Ficha: botão "Abrir loja" no Equipamento; a compra desconta das moedas e, se for arma, entra nos Ataques.
- "Odre" agora se chama "Cantil" na loja.

## 1.0.9
- Escolha de magias: nomes longos quebram sem desalinhar a lista.
- Tabelas das características (ex.: Surto de Magia Selvagem) mostradas como tabela.
- Ficha: no modo edição aparecem os espaços do 1º ao 9º círculo; "Adicionar magia" abre uma busca com filtros (começa nas magias que o personagem pode pegar).
- Janelas fecham clicando fora delas ou com Esc.
- Correção: o total de espaços de magia editado na ficha voltava sempre ao valor da classe.
- Espaços de magia lado a lado enquanto couberem.

## 1.0.8
- Especialização do Ladino e do Bardo só depois de escolher todas as perícias; no LVL UP, novas perícias e Especialização na própria janela.
- Antecedente "Outro antecedente" (personalizado, com aviso para confirmar com o mestre).
- Ficha: bloco de magias separado, com CD de magia e ataque mágico; recursos da classe e anotações à parte (também no PDF e no XML do Firecast).
- Espaços de magia em bolinhas.
- Animações ao abrir o site e ao trocar de etapa.
- Versão do site na página inicial.
- Passo 5: escolha de todas as magias que a classe e os talentos/traços permitem (truques, grimório, conhecidas).
- Ficha: magias ao lado das anotações, acima das características, com um cartão por círculo.
- Descrição completa da magia ao apertar e segurar sobre ela ou no botão ⓘ (passo 5 e ficha).
- Resumo da lore de Aedrim ao escolher raça e classe.
- Características separadas em Raciais, De classe, Talentos e Antecedente/outros, nos mesmos campos da ficha do Firecast.

## 1.0.7
- Meio-Dragão: escolha em quadros (Cromático, Metálico, Gema), cor ou material e elemento com os benefícios da raça.
- "Livro do Jogador" no lugar de "SRD" em todo o site.
- Última subclasse de todas as classes: "Outro/Outra" com o título completo.
- Painel de magias mostra só quantas magias a classe tem disponíveis.
- Exemplo de formatação do XML para a subclasse "Outra".

## 1.0.6
- Raças conferidas com o documento de Aedrim atualizado (deslocamento de Bugurso, Elfo e Hobgoblin; idioma do Croaxar).

## 1.0.5
- Especialização do Ladino e do Bardo por nível da classe; perícias extras do Colégio e do Domínio do Conhecimento.

## 1.0.4
- Detalhes: pergunta se o personagem segue um dos deuses de Aedrim, com resumo, obrigações e bênção.

## 1.0.3
- LVL UP: multiclasse com pré-requisitos, aumento de atributo ou talento, e dados de vida sempre rolados.

## 1.0.2
- Ícone do site e barra de etapas só com rolagem horizontal no celular.

## 1.0.1
- Prévia da descrição dos talentos ao passar o mouse.

## 1.0.0
- Publicação inicial.
