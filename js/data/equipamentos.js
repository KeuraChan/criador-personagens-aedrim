/**
 * equipamentos.js — Itens da loja (Livro do Jogador), separados por categoria para facilitar a edição.
 * Cada categoria é uma lista; cada linha é um item. Para mudar preço, peso ou nome, edite a linha.
 * Para criar um item novo, copie uma linha da mesma categoria e troque os valores.
 *
 * Campos:
 *   nome     nome em português (o que aparece no site e na ficha)
 *   custo    valor numérico; moeda: pc (cobre), pp (prata), pe (electro), po (ouro), pl (platina)
 *   peso     em kg (convertido do livro: 1 libra = 0,5 kg)
 *   cat/sub  categoria e subcategoria originais (o app usa cat: weapon, armor, adventuring-gear, tools, mounts-and-vehicles)
 *   *En      nome, subcategoria e propriedades em inglês. NÃO traduza: o app compara por eles
 *            (ex.: 'Martial', 'Finesse') para saber proficiência e atributo de ataque.
 *   Armas:     dano, alcance ('Melee' corpo a corpo / 'Ranged' à distância), props (propriedades)
 *   Armaduras: ca, dexBonus (soma Destreza), dexMax (limite da Destreza), forMin (Força mínima), furtDesv (desvantagem em Furtividade)
 */
window.EQUIPAMENTOS = {
  "Armas simples": [
    {"nome": "Adaga", "cat": "weapon", "sub": "Simples", "custo": 2, "moeda": "po", "peso": 0.5, "dano": "1d4 perfurante", "alcance": "Melee", "props": ["Acuidade", "Leve", "Arremesso", "Monge"], "nomeEn": "Dagger", "subEn": "Simple", "propsEn": ["Finesse", "Light", "Thrown", "Monk"]},
    {"nome": "Arco curto", "cat": "weapon", "sub": "Simples", "custo": 25, "moeda": "po", "peso": 1, "dano": "1d6 perfurante", "alcance": "Ranged", "props": ["Munição", "Duas mãos"], "nomeEn": "Shortbow", "subEn": "Simple", "propsEn": ["Ammunition", "Two-Handed"]},
    {"nome": "Azagaia", "cat": "weapon", "sub": "Simples", "custo": 5, "moeda": "pp", "peso": 1, "dano": "1d6 perfurante", "alcance": "Melee", "props": ["Arremesso", "Monge"], "nomeEn": "Javelin", "subEn": "Simple", "propsEn": ["Thrown", "Monk"]},
    {"nome": "Besta leve", "cat": "weapon", "sub": "Simples", "custo": 25, "moeda": "po", "peso": 2.5, "dano": "1d8 perfurante", "alcance": "Ranged", "props": ["Munição", "Recarga", "Duas mãos"], "nomeEn": "Crossbow, light", "subEn": "Simple", "propsEn": ["Ammunition", "Loading", "Two-Handed"]},
    {"nome": "Bordão", "cat": "weapon", "sub": "Simples", "custo": 2, "moeda": "pp", "peso": 2, "dano": "1d6 concussão", "alcance": "Melee", "props": ["Versátil", "Monge"], "nomeEn": "Quarterstaff", "subEn": "Simple", "propsEn": ["Versatile", "Monk"]},
    {"nome": "Clava", "cat": "weapon", "sub": "Simples", "custo": 1, "moeda": "pp", "peso": 1, "dano": "1d4 concussão", "alcance": "Melee", "props": ["Leve", "Monge"], "nomeEn": "Club", "subEn": "Simple", "propsEn": ["Light", "Monk"]},
    {"nome": "Clava grande", "cat": "weapon", "sub": "Simples", "custo": 2, "moeda": "pp", "peso": 5, "dano": "1d8 concussão", "alcance": "Melee", "props": ["Duas mãos"], "nomeEn": "Greatclub", "subEn": "Simple", "propsEn": ["Two-Handed"]},
    {"nome": "Dardo", "cat": "weapon", "sub": "Simples", "custo": 5, "moeda": "pc", "peso": 0.12, "dano": "1d4 perfurante", "alcance": "Ranged", "props": ["Acuidade", "Arremesso"], "nomeEn": "Dart", "subEn": "Simple", "propsEn": ["Finesse", "Thrown"]},
    {"nome": "Foice curta", "cat": "weapon", "sub": "Simples", "custo": 1, "moeda": "po", "peso": 1, "dano": "1d4 cortante", "alcance": "Melee", "props": ["Leve", "Monge"], "nomeEn": "Sickle", "subEn": "Simple", "propsEn": ["Light", "Monk"]},
    {"nome": "Funda", "cat": "weapon", "sub": "Simples", "custo": 1, "moeda": "pp", "peso": 0, "dano": "1d4 concussão", "alcance": "Ranged", "props": ["Munição"], "nomeEn": "Sling", "subEn": "Simple", "propsEn": ["Ammunition"]},
    {"nome": "Lança", "cat": "weapon", "sub": "Simples", "custo": 1, "moeda": "po", "peso": 1.5, "dano": "1d6 perfurante", "alcance": "Melee", "props": ["Arremesso", "Versátil", "Monge"], "nomeEn": "Spear", "subEn": "Simple", "propsEn": ["Thrown", "Versatile", "Monk"]},
    {"nome": "Machadinha", "cat": "weapon", "sub": "Simples", "custo": 5, "moeda": "po", "peso": 1, "dano": "1d6 cortante", "alcance": "Melee", "props": ["Leve", "Arremesso", "Monge"], "nomeEn": "Handaxe", "subEn": "Simple", "propsEn": ["Light", "Thrown", "Monk"]},
    {"nome": "Martelo leve", "cat": "weapon", "sub": "Simples", "custo": 2, "moeda": "po", "peso": 1, "dano": "1d4 concussão", "alcance": "Melee", "props": ["Leve", "Arremesso", "Monge"], "nomeEn": "Light hammer", "subEn": "Simple", "propsEn": ["Light", "Thrown", "Monk"]},
    {"nome": "Maça", "cat": "weapon", "sub": "Simples", "custo": 5, "moeda": "po", "peso": 2, "dano": "1d6 concussão", "alcance": "Melee", "props": ["Monge"], "nomeEn": "Mace", "subEn": "Simple", "propsEn": ["Monk"]}
  ],
  "Armas marciais": [
    {"nome": "Alabarda", "cat": "weapon", "sub": "Marcial", "custo": 20, "moeda": "po", "peso": 3, "dano": "1d10 cortante", "alcance": "Melee", "props": ["Pesada", "Alcance", "Duas mãos"], "nomeEn": "Halberd", "subEn": "Martial", "propsEn": ["Heavy", "Reach", "Two-Handed"]},
    {"nome": "Arco longo", "cat": "weapon", "sub": "Marcial", "custo": 50, "moeda": "po", "peso": 1, "dano": "1d8 perfurante", "alcance": "Ranged", "props": ["Munição", "Pesada", "Duas mãos"], "nomeEn": "Longbow", "subEn": "Martial", "propsEn": ["Ammunition", "Heavy", "Two-Handed"]},
    {"nome": "Besta de mão", "cat": "weapon", "sub": "Marcial", "custo": 75, "moeda": "po", "peso": 1.5, "dano": "1d6 perfurante", "alcance": "Ranged", "props": ["Munição", "Leve", "Recarga"], "nomeEn": "Crossbow, hand", "subEn": "Martial", "propsEn": ["Ammunition", "Light", "Loading"]},
    {"nome": "Besta pesada", "cat": "weapon", "sub": "Marcial", "custo": 50, "moeda": "po", "peso": 9, "dano": "1d10 perfurante", "alcance": "Ranged", "props": ["Munição", "Pesada", "Recarga", "Duas mãos"], "nomeEn": "Crossbow, heavy", "subEn": "Martial", "propsEn": ["Ammunition", "Heavy", "Loading", "Two-Handed"]},
    {"nome": "Chicote", "cat": "weapon", "sub": "Marcial", "custo": 2, "moeda": "po", "peso": 1.5, "dano": "1d4 cortante", "alcance": "Melee", "props": ["Acuidade", "Alcance"], "nomeEn": "Whip", "subEn": "Martial", "propsEn": ["Finesse", "Reach"]},
    {"nome": "Cimitarra", "cat": "weapon", "sub": "Marcial", "custo": 25, "moeda": "po", "peso": 1.5, "dano": "1d6 cortante", "alcance": "Melee", "props": ["Acuidade", "Leve"], "nomeEn": "Scimitar", "subEn": "Martial", "propsEn": ["Finesse", "Light"]},
    {"nome": "Espada curta", "cat": "weapon", "sub": "Marcial", "custo": 10, "moeda": "po", "peso": 1, "dano": "1d6 perfurante", "alcance": "Melee", "props": ["Acuidade", "Leve", "Monge"], "nomeEn": "Shortsword", "subEn": "Martial", "propsEn": ["Finesse", "Light", "Monk"]},
    {"nome": "Espada grande", "cat": "weapon", "sub": "Marcial", "custo": 50, "moeda": "po", "peso": 3, "dano": "2d6 cortante", "alcance": "Melee", "props": ["Pesada", "Duas mãos"], "nomeEn": "Greatsword", "subEn": "Martial", "propsEn": ["Heavy", "Two-Handed"]},
    {"nome": "Espada longa", "cat": "weapon", "sub": "Marcial", "custo": 15, "moeda": "po", "peso": 1.5, "dano": "1d8 cortante", "alcance": "Melee", "props": ["Versátil"], "nomeEn": "Longsword", "subEn": "Martial", "propsEn": ["Versatile"]},
    {"nome": "Glaive", "cat": "weapon", "sub": "Marcial", "custo": 20, "moeda": "po", "peso": 3, "dano": "1d10 cortante", "alcance": "Melee", "props": ["Pesada", "Alcance", "Duas mãos"], "nomeEn": "Glaive", "subEn": "Martial", "propsEn": ["Heavy", "Reach", "Two-Handed"]},
    {"nome": "Lança de montaria", "cat": "weapon", "sub": "Marcial", "custo": 10, "moeda": "po", "peso": 3, "dano": "1d12 perfurante", "alcance": "Melee", "props": ["Alcance", "Especial"], "nomeEn": "Lance", "subEn": "Martial", "propsEn": ["Reach", "Special"]},
    {"nome": "Machado de batalha", "cat": "weapon", "sub": "Marcial", "custo": 10, "moeda": "po", "peso": 2, "dano": "1d8 cortante", "alcance": "Melee", "props": ["Versátil"], "nomeEn": "Battleaxe", "subEn": "Martial", "propsEn": ["Versatile"]},
    {"nome": "Machado grande", "cat": "weapon", "sub": "Marcial", "custo": 30, "moeda": "po", "peso": 3.5, "dano": "1d12 cortante", "alcance": "Melee", "props": ["Pesada", "Duas mãos"], "nomeEn": "Greataxe", "subEn": "Martial", "propsEn": ["Heavy", "Two-Handed"]},
    {"nome": "Malho", "cat": "weapon", "sub": "Marcial", "custo": 10, "moeda": "po", "peso": 5, "dano": "2d6 concussão", "alcance": "Melee", "props": ["Pesada", "Duas mãos"], "nomeEn": "Maul", "subEn": "Martial", "propsEn": ["Heavy", "Two-Handed"]},
    {"nome": "Mangual", "cat": "weapon", "sub": "Marcial", "custo": 10, "moeda": "po", "peso": 1, "dano": "1d8 concussão", "alcance": "Melee", "props": [], "nomeEn": "Flail", "subEn": "Martial", "propsEn": []},
    {"nome": "Martelo de guerra", "cat": "weapon", "sub": "Marcial", "custo": 15, "moeda": "po", "peso": 1, "dano": "1d8 concussão", "alcance": "Melee", "props": ["Versátil"], "nomeEn": "Warhammer", "subEn": "Martial", "propsEn": ["Versatile"]},
    {"nome": "Maça estrela", "cat": "weapon", "sub": "Marcial", "custo": 15, "moeda": "po", "peso": 2, "dano": "1d8 perfurante", "alcance": "Melee", "props": [], "nomeEn": "Morningstar", "subEn": "Martial", "propsEn": []},
    {"nome": "Picareta de guerra", "cat": "weapon", "sub": "Marcial", "custo": 5, "moeda": "po", "peso": 1, "dano": "1d8 perfurante", "alcance": "Melee", "props": [], "nomeEn": "War pick", "subEn": "Martial", "propsEn": []},
    {"nome": "Pique", "cat": "weapon", "sub": "Marcial", "custo": 5, "moeda": "po", "peso": 9, "dano": "1d10 perfurante", "alcance": "Melee", "props": ["Pesada", "Alcance", "Duas mãos"], "nomeEn": "Pike", "subEn": "Martial", "propsEn": ["Heavy", "Reach", "Two-Handed"]},
    {"nome": "Rapieira", "cat": "weapon", "sub": "Marcial", "custo": 25, "moeda": "po", "peso": 1, "dano": "1d8 perfurante", "alcance": "Melee", "props": ["Acuidade"], "nomeEn": "Rapier", "subEn": "Martial", "propsEn": ["Finesse"]},
    {"nome": "Rede", "cat": "weapon", "sub": "Marcial", "custo": 1, "moeda": "po", "peso": 1.5, "dano": "", "alcance": "Ranged", "props": ["Arremesso", "Especial"], "nomeEn": "Net", "subEn": "Martial", "propsEn": ["Thrown", "Special"]},
    {"nome": "Tridente", "cat": "weapon", "sub": "Marcial", "custo": 5, "moeda": "po", "peso": 2, "dano": "1d6 perfurante", "alcance": "Melee", "props": ["Arremesso", "Versátil"], "nomeEn": "Trident", "subEn": "Martial", "propsEn": ["Thrown", "Versatile"]},
    {"nome": "Zarabatana", "cat": "weapon", "sub": "Marcial", "custo": 10, "moeda": "po", "peso": 0.5, "dano": "1 perfurante", "alcance": "Ranged", "props": ["Munição", "Recarga"], "nomeEn": "Blowgun", "subEn": "Martial", "propsEn": ["Ammunition", "Loading"]}
  ],
  "Armaduras leves": [
    {"nome": "Armadura acolchoada", "cat": "armor", "sub": "Leve", "custo": 5, "moeda": "po", "peso": 4, "ca": 11, "dexBonus": true, "dexMax": null, "forMin": 0, "furtDesv": true, "nomeEn": "Padded Armor", "subEn": "Light", "propsEn": []},
    {"nome": "Armadura de couro", "cat": "armor", "sub": "Leve", "custo": 10, "moeda": "po", "peso": 5, "ca": 11, "dexBonus": true, "dexMax": null, "forMin": 0, "furtDesv": false, "nomeEn": "Leather Armor", "subEn": "Light", "propsEn": []},
    {"nome": "Armadura de couro batido", "cat": "armor", "sub": "Leve", "custo": 45, "moeda": "po", "peso": 6.5, "ca": 12, "dexBonus": true, "dexMax": null, "forMin": 0, "furtDesv": false, "nomeEn": "Studded Leather Armor", "subEn": "Light", "propsEn": []}
  ],
  "Armaduras médias": [
    {"nome": "Brunea", "cat": "armor", "sub": "Média", "custo": 50, "moeda": "po", "peso": 22.5, "ca": 14, "dexBonus": true, "dexMax": 2, "forMin": 0, "furtDesv": true, "nomeEn": "Scale Mail", "subEn": "Medium", "propsEn": []},
    {"nome": "Camisão de malha", "cat": "armor", "sub": "Média", "custo": 50, "moeda": "po", "peso": 10, "ca": 13, "dexBonus": true, "dexMax": 2, "forMin": 0, "furtDesv": false, "nomeEn": "Chain Shirt", "subEn": "Medium", "propsEn": []},
    {"nome": "Gibão de peles", "cat": "armor", "sub": "Média", "custo": 10, "moeda": "po", "peso": 6, "ca": 12, "dexBonus": true, "dexMax": 2, "forMin": 0, "furtDesv": false, "nomeEn": "Hide Armor", "subEn": "Medium", "propsEn": []},
    {"nome": "Meia-armadura", "cat": "armor", "sub": "Média", "custo": 750, "moeda": "po", "peso": 20, "ca": 15, "dexBonus": true, "dexMax": 2, "forMin": 0, "furtDesv": true, "nomeEn": "Half Plate Armor", "subEn": "Medium", "propsEn": []},
    {"nome": "Peitoral", "cat": "armor", "sub": "Média", "custo": 400, "moeda": "po", "peso": 10, "ca": 14, "dexBonus": true, "dexMax": 2, "forMin": 0, "furtDesv": false, "nomeEn": "Breastplate", "subEn": "Medium", "propsEn": []}
  ],
  "Armaduras pesadas": [
    {"nome": "Armadura de placas", "cat": "armor", "sub": "Pesada", "custo": 1500, "moeda": "po", "peso": 32.5, "ca": 18, "dexBonus": false, "dexMax": null, "forMin": 15, "furtDesv": true, "nomeEn": "Plate Armor", "subEn": "Heavy", "propsEn": []},
    {"nome": "Cota de anéis", "cat": "armor", "sub": "Pesada", "custo": 30, "moeda": "po", "peso": 20, "ca": 14, "dexBonus": false, "dexMax": null, "forMin": 0, "furtDesv": true, "nomeEn": "Ring Mail", "subEn": "Heavy", "propsEn": []},
    {"nome": "Cota de malha", "cat": "armor", "sub": "Pesada", "custo": 75, "moeda": "po", "peso": 27.5, "ca": 16, "dexBonus": false, "dexMax": null, "forMin": 13, "furtDesv": true, "nomeEn": "Chain Mail", "subEn": "Heavy", "propsEn": []},
    {"nome": "Cota de talas", "cat": "armor", "sub": "Pesada", "custo": 200, "moeda": "po", "peso": 30, "ca": 17, "dexBonus": false, "dexMax": null, "forMin": 15, "furtDesv": true, "nomeEn": "Splint Armor", "subEn": "Heavy", "propsEn": []}
  ],
  "Escudos": [
    {"nome": "Escudo", "cat": "armor", "sub": "Escudo", "custo": 10, "moeda": "po", "peso": 3, "ca": 2, "dexBonus": false, "dexMax": null, "forMin": 0, "furtDesv": false, "nomeEn": "Shield", "subEn": "Shield", "propsEn": []}
  ],
  "Equipamento de aventura": [
    {"nome": "Algemas", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 3, "nomeEn": "Manacles", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Algibeira", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pp", "peso": 0.5, "nomeEn": "Pouch", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Aljava", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 0.5, "nomeEn": "Quiver", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Ampulheta", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 25, "moeda": "po", "peso": 0.5, "nomeEn": "Hourglass", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Anel de sinete", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 0, "nomeEn": "Signet ring", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Antitoxina (frasco)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 50, "moeda": "po", "peso": 0, "nomeEn": "Antitoxin (vial)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Apito de sinalização", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pc", "peso": 0, "nomeEn": "Signal whistle", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Armadilha de caça", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 12.5, "nomeEn": "Hunting trap", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Aríete portátil", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 4, "moeda": "po", "peso": 17.5, "nomeEn": "Ram, portable", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Balança de mercador", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 1.5, "nomeEn": "Scale, merchant's", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Balde", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pc", "peso": 1, "nomeEn": "Bucket", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Barbante (3 m)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 0, "moeda": "pc", "peso": 0, "nomeEn": "String (10 feet)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Barril", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 35, "nomeEn": "Barrel", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Baú", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 12.5, "nomeEn": "Chest", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Bloco de incenso", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 0, "moeda": "pc", "peso": 0, "nomeEn": "Block of incense", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Bolsa de componentes", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 25, "moeda": "po", "peso": 1, "nomeEn": "Component pouch", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Cadeado", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 10, "moeda": "po", "peso": 0.5, "nomeEn": "Lock", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Caixa de esmolas", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 0, "moeda": "pc", "peso": 0, "nomeEn": "Alms box", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Caneta tinteiro", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "pc", "peso": 0, "nomeEn": "Ink pen", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Cesto", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 4, "moeda": "pp", "peso": 1, "nomeEn": "Basket", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Cobertor", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pp", "peso": 1.5, "nomeEn": "Blanket", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Corda de cânhamo (15 m)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 5, "nomeEn": "Rope, hempen (50 feet)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Corda de seda (15 m)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 10, "moeda": "po", "peso": 2.5, "nomeEn": "Rope, silk (50 feet)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Corrente (3 m)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 5, "nomeEn": "Chain (10 feet)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Cravo de ferro", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pp", "peso": 2.5, "nomeEn": "Spike, iron", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Equipamento de pesca", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 2, "nomeEn": "Fishing tackle", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Escada (3 m)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pp", "peso": 12.5, "nomeEn": "Ladder (10-foot)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Espelho de aço", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 0.25, "nomeEn": "Mirror, steel", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Estojo de mapas ou pergaminhos", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 0.5, "nomeEn": "Case, map or scroll", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Estojo de pederneira", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pp", "peso": 0.5, "nomeEn": "Tinderbox", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Estojo de virotes", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 0.5, "nomeEn": "Case, crossbow bolt", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Estrepes", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pc", "peso": 1, "nomeEn": "Caltrops", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Faca pequena", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 0, "moeda": "pc", "peso": 0, "nomeEn": "Small knife", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Fantasia", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 2, "nomeEn": "Clothes, costume", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Fogo alquímico (frasco)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 50, "moeda": "po", "peso": 0.5, "nomeEn": "Alchemist's fire (flask)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Frasco", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 0, "nomeEn": "Vial", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Frasco ou caneca", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "pc", "peso": 0.5, "nomeEn": "Flask or tankard", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Gancho de escalada", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 2, "nomeEn": "Grappling hook", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Garrafa de vidro", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 1, "nomeEn": "Bottle, glass", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Giz (1 pedaço)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pc", "peso": 0, "nomeEn": "Chalk (1 piece)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Grimório", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 50, "moeda": "po", "peso": 1.5, "nomeEn": "Spellbook", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Incensário", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 0, "moeda": "pc", "peso": 0, "nomeEn": "Censer", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Jarro ou moringa", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "pc", "peso": 2, "nomeEn": "Jug or pitcher", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Lacre", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pp", "peso": 0, "nomeEn": "Sealing wax", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Lamparina", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pp", "peso": 0.5, "nomeEn": "Lamp", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Lanterna coberta", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 1, "nomeEn": "Lantern, hooded", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Lanterna furta-fogo", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 10, "moeda": "po", "peso": 1, "nomeEn": "Lantern, bullseye", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Livro", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 25, "moeda": "po", "peso": 2.5, "nomeEn": "Book", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Luneta", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1000, "moeda": "po", "peso": 0.5, "nomeEn": "Spyglass", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Lupa", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 100, "moeda": "po", "peso": 0, "nomeEn": "Magnifying glass", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Mantos", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 2, "nomeEn": "Robes", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Marreta", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 5, "nomeEn": "Hammer, sledge", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Martelo", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 1.5, "nomeEn": "Hammer", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Mochila", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 2.5, "nomeEn": "Backpack", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Cantil", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "pp", "peso": 2.5, "nomeEn": "Waterskin", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Panela de ferro", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 5, "nomeEn": "Pot, iron", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Papel (uma folha)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "pp", "peso": 0, "nomeEn": "Paper (one sheet)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Pedra de amolar", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pc", "peso": 0.5, "nomeEn": "Whetstone", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Perfume (frasco)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "po", "peso": 0, "nomeEn": "Perfume (vial)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Pergaminho (uma folha)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pp", "peso": 0, "nomeEn": "Parchment (one sheet)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Picareta de minerador", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 5, "nomeEn": "Pick, miner's", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Pitão", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pc", "peso": 0.12, "nomeEn": "Piton", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Pá", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 2.5, "nomeEn": "Shovel", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Pé de cabra", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 2.5, "nomeEn": "Crowbar", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Rações (1 dia)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pp", "peso": 1, "nomeEn": "Rations (1 day)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Rolamentos (saco com 1.000)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 1, "nomeEn": "Ball bearings (bag of 1,000)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Roldana", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 2.5, "nomeEn": "Block and tackle", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Roupas comuns", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pp", "peso": 1.5, "nomeEn": "Clothes, common", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Roupas de viajante", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 2, "nomeEn": "Clothes, traveler's", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Roupas finas", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 15, "moeda": "po", "peso": 3, "nomeEn": "Clothes, fine", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Sabão", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "pc", "peso": 0, "nomeEn": "Soap", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Saco", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pc", "peso": 0.25, "nomeEn": "Sack", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Saco de dormir", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 3.5, "nomeEn": "Bedroll", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Saquinho de areia", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 0, "moeda": "pc", "peso": 0, "nomeEn": "Little bag of sand", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Sino", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "po", "peso": 0, "nomeEn": "Bell", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Tenda para duas pessoas", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 10, "nomeEn": "Tent, two-person", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Tinta (frasco de 30 ml)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 10, "moeda": "po", "peso": 0, "nomeEn": "Ink (1 ounce bottle)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Tocha", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pc", "peso": 0.5, "nomeEn": "Torch", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Vara (3 m)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 5, "moeda": "pc", "peso": 3.5, "nomeEn": "Pole (10-foot)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Vela", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pc", "peso": 0, "nomeEn": "Candle", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Veneno básico (frasco)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 100, "moeda": "po", "peso": 0, "nomeEn": "Poison, basic (vial)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Vestes", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 0, "moeda": "pc", "peso": 0, "nomeEn": "Vestments", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Ábaco", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 2, "moeda": "po", "peso": 1, "nomeEn": "Abacus", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Ácido (frasco)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 25, "moeda": "po", "peso": 0.5, "nomeEn": "Acid (vial)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Água benta (frasco)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 25, "moeda": "po", "peso": 0.5, "nomeEn": "Holy water (flask)", "subEn": "Standard Gear", "propsEn": []},
    {"nome": "Óleo (frasco)", "cat": "adventuring-gear", "sub": "Equipamento padrão", "custo": 1, "moeda": "pp", "peso": 0.5, "nomeEn": "Oil (flask)", "subEn": "Standard Gear", "propsEn": []}
  ],
  "Munição": [
    {"nome": "Bala de funda", "cat": "adventuring-gear", "sub": "Munição", "custo": 4, "moeda": "pc", "peso": 0.75, "nomeEn": "Sling bullet", "subEn": "Ammunition", "propsEn": []},
    {"nome": "Dardo de zarabatana", "cat": "adventuring-gear", "sub": "Munição", "custo": 1, "moeda": "po", "peso": 0.5, "nomeEn": "Blowgun needle", "subEn": "Ammunition", "propsEn": []},
    {"nome": "Flecha", "cat": "adventuring-gear", "sub": "Munição", "custo": 1, "moeda": "po", "peso": 0.5, "nomeEn": "Arrow", "subEn": "Ammunition", "propsEn": []},
    {"nome": "Virote", "cat": "adventuring-gear", "sub": "Munição", "custo": 1, "moeda": "po", "peso": 0.75, "nomeEn": "Crossbow bolt", "subEn": "Ammunition", "propsEn": []}
  ],
  "Focos arcanos": [
    {"nome": "Cajado", "cat": "adventuring-gear", "sub": "Focos arcanos", "custo": 5, "moeda": "po", "peso": 2, "nomeEn": "Staff", "subEn": "Arcane Foci", "propsEn": []},
    {"nome": "Cetro", "cat": "adventuring-gear", "sub": "Focos arcanos", "custo": 10, "moeda": "po", "peso": 1, "nomeEn": "Rod", "subEn": "Arcane Foci", "propsEn": []},
    {"nome": "Cristal", "cat": "adventuring-gear", "sub": "Focos arcanos", "custo": 10, "moeda": "po", "peso": 0.5, "nomeEn": "Crystal", "subEn": "Arcane Foci", "propsEn": []},
    {"nome": "Orbe", "cat": "adventuring-gear", "sub": "Focos arcanos", "custo": 20, "moeda": "po", "peso": 1.5, "nomeEn": "Orb", "subEn": "Arcane Foci", "propsEn": []},
    {"nome": "Varinha", "cat": "adventuring-gear", "sub": "Focos arcanos", "custo": 10, "moeda": "po", "peso": 0.5, "nomeEn": "Wand", "subEn": "Arcane Foci", "propsEn": []}
  ],
  "Focos druídicos": [
    {"nome": "Cajado de madeira", "cat": "adventuring-gear", "sub": "Focos druídicos", "custo": 5, "moeda": "po", "peso": 2, "nomeEn": "Wooden staff", "subEn": "Druidic Foci", "propsEn": []},
    {"nome": "Ramo de visco", "cat": "adventuring-gear", "sub": "Focos druídicos", "custo": 1, "moeda": "po", "peso": 0, "nomeEn": "Sprig of mistletoe", "subEn": "Druidic Foci", "propsEn": []},
    {"nome": "Totem", "cat": "adventuring-gear", "sub": "Focos druídicos", "custo": 1, "moeda": "po", "peso": 0, "nomeEn": "Totem", "subEn": "Druidic Foci", "propsEn": []},
    {"nome": "Varinha de teixo", "cat": "adventuring-gear", "sub": "Focos druídicos", "custo": 10, "moeda": "po", "peso": 0.5, "nomeEn": "Yew wand", "subEn": "Druidic Foci", "propsEn": []}
  ],
  "Símbolos sagrados": [
    {"nome": "Amuleto", "cat": "adventuring-gear", "sub": "Símbolos sagrados", "custo": 5, "moeda": "po", "peso": 0.5, "nomeEn": "Amulet", "subEn": "Holy Symbols", "propsEn": []},
    {"nome": "Emblema", "cat": "adventuring-gear", "sub": "Símbolos sagrados", "custo": 5, "moeda": "po", "peso": 0, "nomeEn": "Emblem", "subEn": "Holy Symbols", "propsEn": []},
    {"nome": "Relicário", "cat": "adventuring-gear", "sub": "Símbolos sagrados", "custo": 5, "moeda": "po", "peso": 1, "nomeEn": "Reliquary", "subEn": "Holy Symbols", "propsEn": []}
  ],
  "Kits": [
    {"nome": "Kit de disfarce", "cat": "adventuring-gear", "sub": "Kits", "custo": 25, "moeda": "po", "peso": 1.5, "nomeEn": "Disguise Kit", "subEn": "Kits", "propsEn": []},
    {"nome": "Kit de envenenador", "cat": "adventuring-gear", "sub": "Kits", "custo": 50, "moeda": "po", "peso": 1, "nomeEn": "Poisoner's Kit", "subEn": "Kits", "propsEn": []},
    {"nome": "Kit de escalada", "cat": "adventuring-gear", "sub": "Kits", "custo": 25, "moeda": "po", "peso": 6, "nomeEn": "Climber's Kit", "subEn": "Kits", "propsEn": []},
    {"nome": "Kit de falsificação", "cat": "adventuring-gear", "sub": "Kits", "custo": 15, "moeda": "po", "peso": 2.5, "nomeEn": "Forgery Kit", "subEn": "Kits", "propsEn": []},
    {"nome": "Kit de herbalismo", "cat": "adventuring-gear", "sub": "Kits", "custo": 5, "moeda": "po", "peso": 1.5, "nomeEn": "Herbalism Kit", "subEn": "Kits", "propsEn": []},
    {"nome": "Kit de primeiros-socorros", "cat": "adventuring-gear", "sub": "Kits", "custo": 5, "moeda": "po", "peso": 1.5, "nomeEn": "Healer's Kit", "subEn": "Kits", "propsEn": []},
    {"nome": "Kit de refeição", "cat": "adventuring-gear", "sub": "Kits", "custo": 2, "moeda": "pp", "peso": 0.5, "nomeEn": "Mess Kit", "subEn": "Kits", "propsEn": []}
  ],
  "Pacotes de equipamento": [
    {"nome": "Pacote de artista", "cat": "adventuring-gear", "sub": "Pacotes de equipamento", "custo": 40, "moeda": "po", "peso": 0, "nomeEn": "Entertainer's Pack", "subEn": "Equipment Packs", "propsEn": []},
    {"nome": "Pacote de assaltante", "cat": "adventuring-gear", "sub": "Pacotes de equipamento", "custo": 16, "moeda": "po", "peso": 0, "nomeEn": "Burglar's Pack", "subEn": "Equipment Packs", "propsEn": []},
    {"nome": "Pacote de aventureiro", "cat": "adventuring-gear", "sub": "Pacotes de equipamento", "custo": 12, "moeda": "po", "peso": 0, "nomeEn": "Dungeoneer's Pack", "subEn": "Equipment Packs", "propsEn": []},
    {"nome": "Pacote de diplomata", "cat": "adventuring-gear", "sub": "Pacotes de equipamento", "custo": 39, "moeda": "po", "peso": 0, "nomeEn": "Diplomat's Pack", "subEn": "Equipment Packs", "propsEn": []},
    {"nome": "Pacote de estudioso", "cat": "adventuring-gear", "sub": "Pacotes de equipamento", "custo": 40, "moeda": "po", "peso": 0, "nomeEn": "Scholar's Pack", "subEn": "Equipment Packs", "propsEn": []},
    {"nome": "Pacote de explorador", "cat": "adventuring-gear", "sub": "Pacotes de equipamento", "custo": 10, "moeda": "po", "peso": 0, "nomeEn": "Explorer's Pack", "subEn": "Equipment Packs", "propsEn": []},
    {"nome": "Pacote de sacerdote", "cat": "adventuring-gear", "sub": "Pacotes de equipamento", "custo": 19, "moeda": "po", "peso": 0, "nomeEn": "Priest's Pack", "subEn": "Equipment Packs", "propsEn": []}
  ],
  "Ferramentas de artesão": [
    {"nome": "Ferramentas de carpinteiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 8, "moeda": "po", "peso": 3, "nomeEn": "Carpenter's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de cartógrafo", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 15, "moeda": "po", "peso": 3, "nomeEn": "Cartographer's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de coureiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 5, "moeda": "po", "peso": 2.5, "nomeEn": "Leatherworker's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de entalhador", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 1, "moeda": "po", "peso": 2.5, "nomeEn": "Woodcarver's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de ferreiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 20, "moeda": "po", "peso": 4, "nomeEn": "Smith's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de funileiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 50, "moeda": "po", "peso": 5, "nomeEn": "Tinker's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de joalheiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 25, "moeda": "po", "peso": 1, "nomeEn": "Jeweler's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de oleiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 10, "moeda": "po", "peso": 1.5, "nomeEn": "Potter's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de pedreiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 10, "moeda": "po", "peso": 4, "nomeEn": "Mason's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de sapateiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 5, "moeda": "po", "peso": 2.5, "nomeEn": "Cobbler's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de tecelão", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 1, "moeda": "po", "peso": 2.5, "nomeEn": "Weaver's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Ferramentas de vidreiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 30, "moeda": "po", "peso": 2.5, "nomeEn": "Glassblower's Tools", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Suprimentos de alquimista", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 50, "moeda": "po", "peso": 4, "nomeEn": "Alchemist's Supplies", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Suprimentos de caligrafia", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 10, "moeda": "po", "peso": 2.5, "nomeEn": "Calligrapher's Supplies", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Suprimentos de cervejeiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 20, "moeda": "po", "peso": 4.5, "nomeEn": "Brewer's Supplies", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Suprimentos de pintor", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 10, "moeda": "po", "peso": 2.5, "nomeEn": "Painter's Supplies", "subEn": "Artisan's Tools", "propsEn": []},
    {"nome": "Utensílios de cozinheiro", "cat": "tools", "sub": "Ferramentas de artesão", "custo": 1, "moeda": "po", "peso": 4, "nomeEn": "Cook's utensils", "subEn": "Artisan's Tools", "propsEn": []}
  ],
  "Instrumentos musicais": [
    {"nome": "Alaúde", "cat": "tools", "sub": "Instrumento musical", "custo": 35, "moeda": "po", "peso": 1, "nomeEn": "Lute", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Charamela", "cat": "tools", "sub": "Instrumento musical", "custo": 2, "moeda": "po", "peso": 0.5, "nomeEn": "Shawm", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Flauta", "cat": "tools", "sub": "Instrumento musical", "custo": 2, "moeda": "po", "peso": 0.5, "nomeEn": "Flute", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Flauta de Pã", "cat": "tools", "sub": "Instrumento musical", "custo": 12, "moeda": "po", "peso": 1, "nomeEn": "Pan flute", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Gaita de foles", "cat": "tools", "sub": "Instrumento musical", "custo": 30, "moeda": "po", "peso": 3, "nomeEn": "Bagpipes", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Lira", "cat": "tools", "sub": "Instrumento musical", "custo": 30, "moeda": "po", "peso": 1, "nomeEn": "Lyre", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Saltério", "cat": "tools", "sub": "Instrumento musical", "custo": 25, "moeda": "po", "peso": 5, "nomeEn": "Dulcimer", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Tambor", "cat": "tools", "sub": "Instrumento musical", "custo": 6, "moeda": "po", "peso": 1.5, "nomeEn": "Drum", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Trompa", "cat": "tools", "sub": "Instrumento musical", "custo": 3, "moeda": "po", "peso": 1, "nomeEn": "Horn", "subEn": "Musical Instrument", "propsEn": []},
    {"nome": "Viola", "cat": "tools", "sub": "Instrumento musical", "custo": 30, "moeda": "po", "peso": 0.5, "nomeEn": "Viol", "subEn": "Musical Instrument", "propsEn": []}
  ],
  "Jogos": [
    {"nome": "Baralho", "cat": "tools", "sub": "Jogos", "custo": 5, "moeda": "pp", "peso": 0, "nomeEn": "Playing Card Set", "subEn": "Gaming Sets", "propsEn": []},
    {"nome": "Conjunto de dados", "cat": "tools", "sub": "Jogos", "custo": 1, "moeda": "pp", "peso": 0, "nomeEn": "Dice Set", "subEn": "Gaming Sets", "propsEn": []}
  ],
  "Outras ferramentas": [
    {"nome": "Ferramentas de ladrão", "cat": "tools", "sub": "Outras ferramentas", "custo": 25, "moeda": "po", "peso": 0.5, "nomeEn": "Thieves' Tools", "subEn": "Other Tools", "propsEn": []},
    {"nome": "Ferramentas de navegador", "cat": "tools", "sub": "Outras ferramentas", "custo": 25, "moeda": "po", "peso": 1, "nomeEn": "Navigator's Tools", "subEn": "Other Tools", "propsEn": []}
  ],
  "Montarias e outros animais": [
    {"nome": "Burro", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 8, "moeda": "po", "peso": 0, "nomeEn": "Donkey", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Camelo", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 50, "moeda": "po", "peso": 0, "nomeEn": "Camel", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Cavalo de guerra", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 400, "moeda": "po", "peso": 0, "nomeEn": "Warhorse", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Cavalo de montaria", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 75, "moeda": "po", "peso": 0, "nomeEn": "Horse, riding", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Cavalo de tração", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 50, "moeda": "po", "peso": 0, "nomeEn": "Horse, draft", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Elefante", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 200, "moeda": "po", "peso": 0, "nomeEn": "Elephant", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Mastim", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 25, "moeda": "po", "peso": 0, "nomeEn": "Mastiff", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Mula", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 8, "moeda": "po", "peso": 0, "nomeEn": "Mule", "subEn": "Mounts and Other Animals", "propsEn": []},
    {"nome": "Pônei", "cat": "mounts-and-vehicles", "sub": "Montarias e outros animais", "custo": 30, "moeda": "po", "peso": 0, "nomeEn": "Pony", "subEn": "Mounts and Other Animals", "propsEn": []}
  ],
  "Arreios, selas e veículos de tração": [
    {"nome": "Alforjes", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 4, "moeda": "po", "peso": 4, "nomeEn": "Saddlebags", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Acolchoada", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 20, "moeda": "po", "peso": 8, "nomeEn": "Barding: Padded", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Brunea", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 200, "moeda": "po", "peso": 45, "nomeEn": "Barding: Scale mail", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Camisão de malha", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 200, "moeda": "po", "peso": 20, "nomeEn": "Barding: Chain shirt", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Cota de anéis", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 12, "moeda": "po", "peso": 40, "nomeEn": "Barding: Ring mail", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Cota de malha", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 300, "moeda": "po", "peso": 55, "nomeEn": "Barding: Chain mail", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Cota de talas", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 800, "moeda": "po", "peso": 60, "nomeEn": "Barding: Splint", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Couro", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 40, "moeda": "po", "peso": 10, "nomeEn": "Barding: Leather", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Couro batido", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 180, "moeda": "po", "peso": 13, "nomeEn": "Barding: Studded Leather", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Gibão de peles", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 40, "moeda": "po", "peso": 12, "nomeEn": "Barding: Hide", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Meia-armadura", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 3000, "moeda": "po", "peso": 40, "nomeEn": "Barding: Half plate", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Peitoral", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 1600, "moeda": "po", "peso": 20, "nomeEn": "Barding: Breastplate", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Barda: Placas", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 6000, "moeda": "po", "peso": 65, "nomeEn": "Barding: Plate", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Biga", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 250, "moeda": "po", "peso": 50, "nomeEn": "Chariot", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Carroça", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 15, "moeda": "po", "peso": 100, "nomeEn": "Cart", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Carroção", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 35, "moeda": "po", "peso": 200, "nomeEn": "Wagon", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Carruagem", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 100, "moeda": "po", "peso": 300, "nomeEn": "Carriage", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Estábulo (1 dia)", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 5, "moeda": "pp", "peso": 0, "nomeEn": "Stabling (1 day)", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Freio e rédeas", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 2, "moeda": "po", "peso": 0.5, "nomeEn": "Bit and bridle", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Ração animal (1 dia)", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 5, "moeda": "pc", "peso": 5, "nomeEn": "Animal Feed (1 day)", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Sela de carga", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 5, "moeda": "po", "peso": 7.5, "nomeEn": "Saddle, Pack", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Sela de montaria", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 10, "moeda": "po", "peso": 12.5, "nomeEn": "Saddle, Riding", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Sela exótica", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 60, "moeda": "po", "peso": 25, "nomeEn": "Saddle, Exotic", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Sela militar", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 20, "moeda": "po", "peso": 15, "nomeEn": "Saddle, Military", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []},
    {"nome": "Trenó", "cat": "mounts-and-vehicles", "sub": "Arreios, selas e veículos de tração", "custo": 20, "moeda": "po", "peso": 150, "nomeEn": "Sled", "subEn": "Tack, Harness, and Drawn Vehicles", "propsEn": []}
  ],
  "Veículos aquáticos": [
    {"nome": "Barco a remo", "cat": "mounts-and-vehicles", "sub": "Veículos aquáticos", "custo": 50, "moeda": "po", "peso": 0, "nomeEn": "Rowboat", "subEn": "Waterborne Vehicles", "propsEn": []},
    {"nome": "Barco de quilha", "cat": "mounts-and-vehicles", "sub": "Veículos aquáticos", "custo": 3000, "moeda": "po", "peso": 0, "nomeEn": "Keelboat", "subEn": "Waterborne Vehicles", "propsEn": []},
    {"nome": "Barco longo", "cat": "mounts-and-vehicles", "sub": "Veículos aquáticos", "custo": 10000, "moeda": "po", "peso": 0, "nomeEn": "Longship", "subEn": "Waterborne Vehicles", "propsEn": []},
    {"nome": "Galé", "cat": "mounts-and-vehicles", "sub": "Veículos aquáticos", "custo": 30000, "moeda": "po", "peso": 0, "nomeEn": "Galley", "subEn": "Waterborne Vehicles", "propsEn": []},
    {"nome": "Navio de guerra", "cat": "mounts-and-vehicles", "sub": "Veículos aquáticos", "custo": 25000, "moeda": "po", "peso": 0, "nomeEn": "Warship", "subEn": "Waterborne Vehicles", "propsEn": []},
    {"nome": "Veleiro", "cat": "mounts-and-vehicles", "sub": "Veículos aquáticos", "custo": 10000, "moeda": "po", "peso": 0, "nomeEn": "Sailing ship", "subEn": "Waterborne Vehicles", "propsEn": []}
  ]
};
