# Criação de Personagem Aedrim

Site estático (HTML, CSS e JS puro) para criar personagens do RPG Aedrim com base nas regras de D&D 5e (2014). Disponível no link: https://keurachan.github.io/criador-personagens-aedrim/

## Como usar
Abra `index.html` no navegador (funciona offline; o gerador de PDF está em `js/vendor/`).

## Estrutura
- `index.html` — página única com o assistente.
- `css/style.css` — visual (tema claro/escuro automático).
- `js/app.js` — lógica (veja o cabeçalho do arquivo para o mapa das seções). Fluxo: Início (novo/importar) → Raça → Classe → Atributos (compra de 27 pontos) → Antecedente → Perícias e idiomas → Riqueza → Detalhes → Ficha editável.
- `js/firecast.js` — exporta/importa a ficha no XML do Firecast (ficha D&D 5e): o arquivo pode ser importado no Firecast pelo botão Importar da ficha, e fichas exportadas do Firecast podem ser abertas aqui.
- `js/ficha-aedrim.js` — exporta/importa o XML simples da Ficha de Aedrim, o nosso modelo para o Firecast (ver `firecast/README.md`).
- `js/recursos.js` — recursos de cada classe e subclasse (usos, recarga e dado), lidos do nível do personagem.
- `js/data/magias-dados.js` — dados de dano e cura das magias cujo texto não dá para ler sozinho.
- `js/xml.js` — formato antigo do criador (`<personagemAedrim>`), mantido só para importar fichas salvas antes.
- `js/pdf.js` — gera a ficha em PDF (jsPDF).
- `js/data/races.js` — raças e sub-raças de Aedrim.
- `js/data/classes.js` — 12 classes base (SRD/Livro do Jogador) com as mudanças de Aedrim.
- `js/data/aedrim-classes.js` — texto extraído do documento: Monge e Guardião retrabalhados, subclasses retrabalhadas e novas magias.
- `js/data/compendio.js` — subclasses, talentos e magias (texto completo, em inglês) dos XML enviados: Livro do Jogador, Guia do Mestre, Guia de Xanathar, Caldeirão de Tasha (inclui o Artífice) e Tomo de Inimigos de Mordenkainen. Unearthed Arcana e livros de cenário ficam de fora. Regere com `python3 -I scripts/build_compendio.py <pasta-dos-xml> .`
- `js/data/srd.js` — gerado da dnd5eapi.co (/api/2014): características de todos os níveis das 12 classes, subclasses do SRD, 319 magias e equipamentos com preço, traduzidos para o português (o original em inglês fica nos campos nomeEn). Regere com `scripts/fetch5e.py` + `scripts/build_srd.py`.
- `js/data/rules.js` — atributos, perícias, compra de pontos, idiomas de Aedrim, antecedentes e regras da casa.

## Regras aplicadas
- Compra de pontos (27, valores 8–15).
- Equipamento do antecedente + riqueza inicial da classe (sem equipamento inicial de classe).
- Bruxo conjura com Inteligência e tem salvaguarda de Inteligência.
- Aviso de leitura/escrita para Inteligência ≤ 10.
- O jogador escolhe apenas UM livro extra oficial (não de cenário) no início; só então pode registrar uma subclasse desse livro.
- Loja com preços do SRD para gastar a riqueza; armas compradas viram ataques e armaduras recalculam a CA.
- Seletor de magias da lista da classe (SRD + magias novas de Aedrim), limitado ao maior círculo disponível.
- Ficha final abre travada; o cadeado no canto libera os campos. As caixinhas de espaços de magia gastos funcionam mesmo travada.
- Botão "LVL UP!": PV (média ou dado rolado + Con), características novas, subclasse no nível certo, aumento de atributo ou talento, espaços de magia atualizados.
- Magias: Clérigo, Druida e Paladino conhecem a lista toda e marcam preparadas; Mago usa grimório; demais marcam conhecidas.

## Onde mexer
- Regras e números: só nos arquivos de `js/data/` (cada um explica seus campos no topo).
- Lógica: `js/app.js`; cada função tem um comentário dizendo o que faz e por que foi feita assim.
