# Ficha de Aedrim para o Firecast

Plugin com o nosso modelo de ficha. É a ficha D&D 5e oficial do Firecast mais a aba **Aedrim**, com a troca de personagens com o site e os processos de mesa.

## Instalar
Abra o `Ficha-de-Aedrim.rpk` com o Firecast. Ao criar um personagem, escolha o modelo **Ficha de Aedrim**. Os personagens que já usam a ficha D&D 5e não mudam; para trazer um deles, exporte o XML de lá e importe na aba Aedrim.

## Troca com o site
- Do site para a ficha: **Exportar > Copiar para o Firecast** e, na ficha, **Colar do site** (ou o arquivo XML).
- Da ficha para o site: **Copiar para o site** e, no site, **Colar XML em vez de abrir arquivo** (ou o arquivo XML).
- **Atualizar** mantém PV, espaços gastos e contadores da sessão. **Substituir** usa os valores do arquivo. **Desfazer importação** volta ao que era, enquanto a ficha estiver aberta.

O formato (`<fichaAedrim>`) está descrito em `js/ficha-aedrim.js`. O XML da ficha D&D 5e (`<database>`) também é aceito na importação.

## Arquivos
- `ficha-aedrim/aedrim.xml` — a aba Aedrim.
- `ficha-aedrim/aedrim.lua` — botões: importação, dano, cura, descansos, espaços de magia, concentração e XP.
- `ficha-aedrim/xml-aedrim.lua` — leitura e gravação do XML simples.
- Os demais arquivos vêm da ficha oficial (licença Apache 2.0, ver `ficha-aedrim/NOTICE`).

## Gerar o .rpk
- Com o RDK do Firecast (Windows): na pasta `ficha-aedrim`, `rdk c` compila em `output` e `rdk i` compila e instala.
- Sem o RDK: `python3 montar.py DnD5e.rpk Ficha-de-Aedrim.rpk`, com o `DnD5e.rpk` oficial de <https://github.com/rrpgfirecast/firecast> (`Plugins/Sheets/DnD5e/output`).

## Testes
`pip install lupa` e, com o `.rpk` extraído numa pasta: `python3 testes/testa_ficha.py pasta testes/exemplo.xml saida.xml`. Rodam o SDK de verdade sobre um motor de mentira: conferem os dados, não o visual.
