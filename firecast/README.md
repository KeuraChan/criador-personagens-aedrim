# Ficha de Aedrim para o Firecast

Plugin com o nosso modelo de ficha. O visual é o do site, com oito abas próprias: Personagem, Combate, Inventário, Magias, Traços, História, Anotações e Exportar/Importar. Os campos têm os mesmos nomes da ficha D&D 5e oficial do Firecast, então os personagens dela podem ser importados aqui.

## Instalar
Abra o `Ficha-de-Aedrim.rpk` com o Firecast. Ao criar um personagem, escolha o modelo **Ficha D&D 5e (Custom) -Keura** (na lista de plugins, ele se chama Ficha de Aedrim). Os personagens que já usam a ficha D&D 5e não mudam; para trazer um deles, exporte o XML de lá e importe na aba Exportar/Importar.

## Troca com o site
- Do site para a ficha: **Exportar > Copiar para o Firecast** e, na ficha, **Colar do site** (ou o arquivo XML).
- Da ficha para o site: **Copiar para o site** e, no site, **Colar XML em vez de abrir arquivo** (ou o arquivo XML).
- **Atualizar** mantém PV, espaços, dados de vida e recursos gastos na sessão, além dos recursos criados na ficha e das linhas de dano que você mudou. **Substituir** usa os valores do arquivo. **Desfazer importação** volta ao que era, enquanto a ficha estiver aberta.

O formato (`<fichaAedrim>`, versão 4 desde a ficha 1.8.0) está descrito em `js/ficha-aedrim.js`; arquivos das versões 1 a 3 também entram. O XML da ficha D&D 5e (`<database>`) também é aceito na importação. Desde a 1.12.0 a ficha também escreve `<tesouros><tesouro nome="" quantidade="" valor=""/></tesouros>` e `<carga peso="" leve="" maxima="" extra="" tamanho=""/>`, opcionais: sem eles, a importação deixa a ficha como está.

## Arquivos
- `ficha-aedrim/fichaAedrim.lfm` — cabeçalho, navegação e as abas `aba-*.xml`.
- `ficha-aedrim/estilo.xml` — peças visuais (cartão, campo, botão...) e a paleta de cores.
- `ficha-aedrim/item*.lfm` — um ataque, defesa, magia, conjuração secundária, recurso ou opção de ataque nas listas.
- A CA é calculada em `Aedrim.somaDefesas` e `Aedrim.recalcula`. Armadura leve, média ou pesada e defesa sem armadura disputam o mesmo lugar: só uma vale por vez; escudo e outros bônus somam.
- `ficha-aedrim/aedrim.lua` — toda a lógica: importação, contas da ficha, rolagens, dano, cura, descansos, recursos, concentração e XP.
- Conjurações secundárias (talentos, traços, itens) ficam em `magias.secundarias`; a magia aponta para a fonte no campo `origem`. O site manda as dos talentos e traços escolhidos lá; a importação mantém as criadas no Firecast.
- Conjurar (`Aedrim.conjura`): a magia de uma conjuração secundária gasta os usos dela (`usosMax`, `usosGastos`) e só depois, se `comEspaco` for "sim", um espaço. As outras escolhem entre espaços comuns, Magia de Pacto (`magias.pacto*`) ou não gastar. Danos e curas são linhas em `magia.efeitos` (`dados`, `tipo`, `cura`, `soma`, `extra`, `cada`), cada uma com a sua rolagem; `tipo` é texto livre e não vale para cura; `damageValue` e `dadosExtra`, de antes da 1.7.0, viram a primeira linha.
- Dados de vida: `DadosDeVida` guarda o total ("4d10 + 3d8") e `dadosVidaGastos.d10`, `.d8`... os gastos de cada tipo. O descanso longo devolve metade do total, do maior dado para o menor. O contador "Dados de Vida" das versões anteriores e da ficha oficial vira esses campos sozinho (`Aedrim.migraDadosDeVida`).
- PV máximo: `PVMax` é o original e `PVMaxAjuste` o ajuste de magias e efeitos ("+5" e "-10" somam, "=40" vale no lugar). Tudo que usa o máximo (barra do jogador, cura, descanso longo, cabeçalho) passa por `Aedrim.pvMaximo`; apagar o ajuste volta ao original.
- Recursos de classe: são contadores com `doSite` igual ao nome que veio do site; os criados na ficha não têm `doSite` e nunca são tirados pela importação. A lista por classe e subclasse fica em `js/recursos.js`, no site.
- Linhas de dano: `magia.efeitosDoSite` guarda como elas vieram do site. Se o jogador não mexeu nelas, "Atualizar" troca pelas do arquivo. Em truques, `extra` entra no 5º, 11º e 17º nível de personagem.
- Resistências: `resistencias.extraforca`, `extradestreza`... somam só naquele teste; o antigo bônus único (`bonusResistencias`) é repartido entre eles.
- Ritual: `ritual` ("sim"/"nao"); sem marca, vale o nome (`rituais.lua`) ou "(ritual)" na descrição.
- Concentração: `concentra` ("sim"/"nao") diz se a magia pede concentração; sem marca, vale a duração ou o nome (`concentracao.lua`). `sheet.concentracao` guarda o nome da magia mantida. Conjurar uma magia de concentração já a põe lá, com aviso se for trocar. Dano por botão ou digitado no PV pede o teste.
- Listas de escolha dos recursos, em Combate (`aedOpcoesFixas`): levam a peça `aedTampa` por cima, que abre a lista no clique e deixa a roda do mouse para a página. As outras (`aedOpcoes`) são as normais do Firecast.
- Recursos: `duracao` (turnos) e `concentra` ("sim"/"nao") valem ao gastar um uso, no botão − ou por um ataque (`Aedrim.recursoGasto`). Com concentração, o nome do recurso vai para `sheet.concentracao`, com aviso se for trocar; sem ela, a duração vira o efeito `aedRecurso` no tracker. Os dados do recurso só rolam no −.
- Tracker de Combate (`tracker.lua`): quem muda a concentração grava, no ator do personagem, o efeito "Concentração: magia" com as rodadas da duração (até 100). O banco do tracker é o da mesa com o nome `RRPG.TB.COMBAT.TRACKER.v1`. Quem não pode escrever ali manda um pedido (`NDB.broadcastMessage`), atendido pelo Firecast do mestre que tiver este plugin. Do mesmo jeito, rolar a iniciativa pela ficha grava o resultado final em `ator.iniciativa`, e o tracker se reordena (`common.rolaIniciativa` chama `Aedrim.aoRolarIniciativa`). Cada anotação tem o próprio nome de pedido (`aedConcentracao`, `aedIniciativa`), para uma versão antiga no Firecast do mestre ignorar o que não conhece. O caminho inverso não existe: mudar o tracker não muda a ficha.
- Barras do jogador: ao mudar PV ou XP, quem mudou manda `/hp =N` ou `/xp =N` no chat da mesa (o mestre inclui o login do dono). Só vale para a ficha principal do jogador ou para quem não tem uma definida. O máximo vai por `personagem:asyncUpdate` e `jogador:requestSetBarValue`; a barra do XP é descoberta pelo efeito do `/xp` ou escolhida na aba Exportar/Importar.
- `ficha-aedrim/xml-aedrim.lua` — leitura e gravação do XML simples.
- `common.lua` (rolagens), `lang`, `translations` e `sdk` vêm da ficha oficial (licença Apache 2.0, ver `ficha-aedrim/NOTICE`).

## Gerar o .rpk
- Com o RDK do Firecast (Windows): na pasta `ficha-aedrim`, `rdk c` compila em `output` e `rdk i` compila e instala.
- Sem o RDK: `python3 montar.py DnD5e.rpk Ficha-de-Aedrim.rpk`, com o `DnD5e.rpk` oficial de <https://github.com/rrpgfirecast/firecast> (`Plugins/Sheets/DnD5e/output`).

## Testes
`pip install lupa` e, com o `.rpk` extraído numa pasta: `python3 testes/testa_ficha.py pasta testes/exemplo.xml saida.xml` (usa também `exemplo-v4.xml` e `exemplo-v4-antigo.xml`, exportados pelo site nos dois formatos). Para as rolagens com a ficha vazia: `python3 testes/testa_vazia.py pasta`. Para a partida do Firecast, que carrega cada `.lua` da raiz sozinho e em qualquer ordem (fora de função, nenhum pode usar o que outro define): `python3 testes/testa_carga.py pasta`. Rodam o SDK de verdade sobre um motor de mentira: conferem os dados, não o visual.
