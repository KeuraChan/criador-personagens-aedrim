# Ficha de Aedrim para o Firecast

Plugin com o nosso modelo de ficha. O visual é o do site, com sete abas próprias: Personagem, Combate, Magias, Traços, Inventário, História e Site. Os campos têm os mesmos nomes da ficha D&D 5e oficial do Firecast, então os personagens dela podem ser importados aqui.

## Instalar
Abra o `Ficha-de-Aedrim.rpk` com o Firecast. Ao criar um personagem, escolha o modelo **Ficha de Aedrim**. Os personagens que já usam a ficha D&D 5e não mudam; para trazer um deles, exporte o XML de lá e importe na aba Site.

## Troca com o site
- Do site para a ficha: **Exportar > Copiar para o Firecast** e, na ficha, **Colar do site** (ou o arquivo XML).
- Da ficha para o site: **Copiar para o site** e, no site, **Colar XML em vez de abrir arquivo** (ou o arquivo XML).
- **Atualizar** mantém PV, espaços gastos e contadores da sessão. **Substituir** usa os valores do arquivo. **Desfazer importação** volta ao que era, enquanto a ficha estiver aberta.

O formato (`<fichaAedrim>`) está descrito em `js/ficha-aedrim.js`. O XML da ficha D&D 5e (`<database>`) também é aceito na importação.

## Arquivos
- `ficha-aedrim/fichaAedrim.lfm` — cabeçalho, navegação e as abas `aba-*.xml`.
- `ficha-aedrim/estilo.xml` — peças visuais (cartão, campo, botão...) e a paleta de cores.
- `ficha-aedrim/item*.lfm` — um ataque, defesa, magia, recurso ou opção de ataque nas listas.
- `ficha-aedrim/aedrim.lua` — toda a lógica: importação, contas da ficha, rolagens, dano, cura, descansos, recursos, concentração e XP.
- `ficha-aedrim/xml-aedrim.lua` — leitura e gravação do XML simples.
- `common.lua` (rolagens), `lang`, `translations` e `sdk` vêm da ficha oficial (licença Apache 2.0, ver `ficha-aedrim/NOTICE`).

## Gerar o .rpk
- Com o RDK do Firecast (Windows): na pasta `ficha-aedrim`, `rdk c` compila em `output` e `rdk i` compila e instala.
- Sem o RDK: `python3 montar.py DnD5e.rpk Ficha-de-Aedrim.rpk`, com o `DnD5e.rpk` oficial de <https://github.com/rrpgfirecast/firecast> (`Plugins/Sheets/DnD5e/output`).

## Testes
`pip install lupa` e, com o `.rpk` extraído numa pasta: `python3 testes/testa_ficha.py pasta testes/exemplo.xml saida.xml`. Rodam o SDK de verdade sobre um motor de mentira: conferem os dados, não o visual.
