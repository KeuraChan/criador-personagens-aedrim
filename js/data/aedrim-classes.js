/**
 * aedrim-classes.js — Texto das classes, subclasses e magias retrabalhadas de Aedrim
 * (window.AEDRIM_EXTRAIDO).
 *
 * Gerado por scripts/extract.py a partir do documento "AEDRIM: Mundo, Deuses e Histórias" e depois
 * revisado à mão (níveis das características e os textos do Cavaleiro Arcano e do Ladrão Arcano,
 * que vieram embaralhados do PDF).
 *
 * Estrutura: { <chave>: { intro, features:[{ nome, nivel, texto }] }, magias:[{ nome, nivel, escola, classes, texto }] }
 * As chaves são as usadas no campo "aedrim" de classes.js (ex.: 'monge', 'guardiao', 'campeao').
 *
 * COMO EDITAR: pode corrigir textos e níveis direto aqui. Se rodar o extract.py de novo, as
 * correções manuais se perdem; refaça-as.
 */
window.AEDRIM_EXTRAIDO = {
 "monge": {
  "intro": "O Monge",
  "features": [
   {
    "nome": "Artes Marciais",
    "nivel": 1,
    "texto": "No 1° nível, sua pratica nas artes marciais concede a você maestria nos estilos de combate que utilizam golpes desarmados e armas de monge, que são as espadas curtas e quaisquer armas simples corpo-a-corpo que não tenham a propriedades duas mãos, especial ou pesada. Você ganha os seguintes benefícios enquanto estiver desarmado ou empunhando uma arma de monge e não estiver vestindo nenhuma armadura ou empunhando um escudo: Você pode usar Destreza ao invés de Força para as jogadas de ataque e dano dos seus golpes desarmados e de suas armas de monge. Você pode rolar um d4 no lugar do dano normal dos seus golpes desarmados e armas de monge. Esse dado muda à medida que você adquire níveis de monge, como mostrado na coluna Artes Marciais na tabela O Monge. Quando você usa a ação de Ataque com um golpe desarmado ou uma arma de monge no seu turno, você pode realizar um golpe desarmado com uma ação bônus. Por exemplo, se você realizar a ação de Ataque com um bastão, você também poderá realizar um golpe desarmado com uma ação bônus, assumindo que você ainda não realizou uma ação bônus nesse turno. Determinados monastérios usam formas especializadas de armas de monge. Por exemplo, você pode usar uma clava feita por dois pedaços de madeira conectados por uma pequena corrente (chamado de nunchaku) ou uma foice com uma estranha lâmina fina (chamada de kama). Qualquer que seja o nome que você use para uma arma de monge, você pode usar as estatísticas de jogo mostradas para as armas no capítulo 5."
   },
   {
    "nome": "Defesa Sem Armadura",
    "nivel": 1,
    "texto": "A partir do 1° nível, quando você não estiver vestindo nenhuma armadura nem empunhando um escudo, sua Classe de Armadura será 10 + seu modificador de Destreza + seu modificador de Sabedoria."
   },
   {
    "nome": "Chi",
    "nivel": 2,
    "texto": "A partir do 2° nível, seu treinamento permitiu que você controlasse a energia mística do chi. Seu acesso a essa energia é representado por um número de pontos de chi. Seu nível de monge determina o número de pontos que você tem, como mostrado na coluna Pontos de Chi da tabela O Monge. Você pode gastar esses pontos para abastecer várias características de chi. Você começa conhecendo três dessas características: Rajada de Golpes, Defesa Paciente e Passo do Vento. Você aprende mais características de chi à medida que adquire níveis nessa classe. Quando você gasta um ponto de chi, ele se torna indisponível até você terminar um descanso curto ou longo, no fim deste, todos os pontos de chi gastos voltam para você. Você deve gastar, pelo menos, 30 minutos do descanso meditando para recuperar seus pontos de chi. Algumas das características de chi requerem que seu alvo realize um teste de resistência para resistir ao efeito da característica. A CD do teste de resistência é calculada a seguir: CD de resistência de Chi = 8 + bônus de proficiência + seu modificador de Sabedoria."
   },
   {
    "nome": "Rajada De Golpes",
    "nivel": 2,
    "texto": "Você pode gastar 1 ponto de chi para realizar dois golpes desarmados com uma ação bônus. Você não pode estar vestindo nenhuma armadura, empunhando um escudo ou armas com as propriedades pesada, duas mãos ou especial."
   },
   {
    "nome": "Passo Do Vento",
    "nivel": 2,
    "texto": "Você pode realizar a Ação de Desengajar, Correr ou Esquivar, com uma ação bônus, no seu turno. Além disso, você pode gastar 1 ponto de chi, para dobrar sua distância de salto nesse turno."
   },
   {
    "nome": "Movimento Sem Armadura",
    "nivel": 2,
    "texto": "A partir do 2° nível, seu deslocamento aumenta em 3 metros enquanto você não estiver usando armadura nem empunhando um escudo. Esse bônus aumenta quando você alcança determinados níveis, como mostrado na tabela O Monge. No 9° nível, você ganha a habilidade de se mover através de superfícies verticais e sobre líquidos, no seu turno, sem cair durante o movimento."
   },
   {
    "nome": "Tradição Monástica",
    "nivel": 3,
    "texto": "Quando você alcança o 3° nível, você ingressa numa tradição monástica. Sua tradição concede a você características no 3° nível e novamente no 6°, 11° e 17° nível."
   },
   {
    "nome": "Defletir Ataques",
    "nivel": 3,
    "texto": "A partir do 3° nível, você pode usar sua reação para defletir ou contra atacar quando você é atingido por um ataque corpo à corpo ou a distância. Quando o fizer, o dano que você sofrer do ataque é reduzido em 1d10 + seu modificador de Destreza + seu nível de monge. Se o dano for reduzido a 0: Caso alvo estiver a 1,5 metros de você, você pode gastar 1 ponto de chi para realizar um ataque corpo-a-corpo desarmado contra o alvo; Caso o ataque tenha sido um ataque a distância, você pode apanhar o projétil se ele for pequeno o suficiente para ser segurado em uma mão e você tenha, pelo menos, uma mão livre. Se você apanhar um projétil dessa forma, você pode gastar 1 ponto de chi para realizar uma ataque à distância com a arma ou munição que você acabou de pegar, como parte da mesma reação. Você realiza esse ataque com proficiência, independentemente das armas em que você é proficiente, e o projétil conta como uma arma de monge para o ataque. A distância do ataque do monge é de 9/18 metros."
   },
   {
    "nome": "Pureza De Corpo",
    "nivel": 3,
    "texto": "A partir do 3° nível, sua maestria do chi flui através de você, você tem vantagem em salvaguardas contra venenos e doenças e resistência contra dano de veneno. No 10º nível você se torna imune a doenças, dano de veneno e a condição envenenado."
   },
   {
    "nome": "Incremento No Valor De Habilidade",
    "nivel": 4,
    "texto": "Quando você atinge o 4° nível e novamente no 8°, 10, 12°, 16° e 19° nível, você pode aumentar um valor de habilidade, à sua escolha, em 2 ou você pode aumentar dois valores de habilidade, à sua escolha, em 1. Como padrão, você não pode elevar um valor de habilidade acima de 20 com essa característica."
   },
   {
    "nome": "Queda Lenta",
    "nivel": 4,
    "texto": "Começando no 4° nível, você pode usar sua reação, quando você cai, para reduzir o dano de queda sofrido por um valor igual a cinco vezes seu nível de monge."
   },
   {
    "nome": "Fluxo De Chi",
    "nivel": 4,
    "texto": "A partir do 4º nível, você mantém um fluxo de Chi constante pelo seu corpo, organizando-o para recuperar suas feridas. Sempre que receber pontos de vida de qualquer fonte, você pode recuperar uma quantidade de vida adicional igual ao seu modificador de sabedoria. Além disso, ao final de um descanso curto, se você utilizou ao menos um ou mais dados de vida para recuperar pontos de vida, você pode recupera uma quantidade adicional igual ao dado de Artes Marciais pontos de vida."
   },
   {
    "nome": "Ataque Atordoante",
    "nivel": 5,
    "texto": "A partir do 5° nível, você pode interferir no fluxo de chi do corpo de um oponente. Quando você atingir outra criatura com um ataque corpo-a-corpo com arma, você pode gastar 1 ponto de chi para tentar um ataque atordoante. O alvo deve ser bem sucedido num teste de resistência de Constituição ou ficará atordoado até o final do seu próximo turno."
   },
   {
    "nome": "Ataque Extra",
    "nivel": 5,
    "texto": "A partir do 5° nível, você pode atacar duas vezes, ao invés de uma, sempre que você realizar a ação de Ataque no seu turno."
   },
   {
    "nome": "Golpes De Chi",
    "nivel": 6,
    "texto": "A partir do 6° nível, seus golpes desarmados contam como armas mágicas com o propósito de ultrapassar a resistência ou imunidade a ataque e danos não-mágicos. Além disso, ao obter um acerto crítico em um ataque desarmado, recupera 1 ponto de chi."
   },
   {
    "nome": "Evasão",
    "nivel": 7,
    "texto": "A partir do 7º nível, você pode esquivar-se agilmente de certos efeitos em área, como o sopro elétrico de um dragão azul ou uma magia bola de fogo. Quando você for alvo de um efeito que exige um teste de resistência de Destreza para sofrer metade do dano, você não sofre dano algum se passar, e somente metade do dano se falhar."
   },
   {
    "nome": "Mente Tranquila",
    "nivel": 7,
    "texto": "A partir do 7° nível, sua maestria do chi concede a você proficiência em todos os testes de resistência."
   },
   {
    "nome": "Idiomas Do Sol E Da Lua",
    "nivel": 13,
    "texto": "A partir do 13° nível, você aprende a tocar o chi de outras mentes fazendo com que você compreenda todos os idiomas falados. Além do mais, qualquer criatura que possa entender um idioma poderá entender o que você fala."
   },
   {
    "nome": "Pureza De Mente",
    "nivel": 14,
    "texto": "A partir do 14° nível, sua maestria de sua mente permite-o ver através de efeitos que a tomariam. Você se torna imune às condições de encantado e amedrontado. Além disso, toda vez que você realizar um teste de resistência e falha, você pode gastar 1 ponto de chi para jogar novamente e ficar com o segundo resultado."
   },
   {
    "nome": "Pureza De Alma",
    "nivel": 15,
    "texto": "No 15° nível, seu chi sustenta você tanto que você não sofre os efeitos da velhice e não pode envelhecer magicamente. Você ainda morrerá de velhice, no entanto. Além disso, você não precisa mais de comida ou água."
   },
   {
    "nome": "Auto Aperfeiçoamento",
    "nivel": 15,
    "texto": "No 15° nível, quando você rolar iniciativa e não tiver nenhum ponto de chi restante, você recupera 4 pontos de chi."
   },
   {
    "nome": "Corpo Vazio",
    "nivel": 18,
    "texto": "A partir do 18° nível, você pode usar sua ação para gastar 4 pontos de chi e ficar invisível por 1 minuto. Durante esse tempo, você também adquire resistência a todos os danos, exceto dano de energia. Além disso, você pode gastar 8 pontos de chi para conjurar a magia projeção astral, sem precisar de componentes materiais. Quando o fizer, você não pode levar qualquer outra criatura com você."
   },
   {
    "nome": "Existência Pura",
    "nivel": 20,
    "texto": "No 20° nível, você aperfeiçoou seu corpo alma e mente a um estado elevado, se tornando um com o chi. Rajada de Golpes, Passo do Vento e Defletir Ataques custam 0 pontos de chi para serem utilizados. Além disso, aumente seus valores de Destreza, Sabedoria e Constituição em +2 até um máximo de 22."
   }
  ]
 },
 "guardiao": {
  "intro": "O Guardião",
  "features": [
   {
    "nome": "Inimigo Favorito",
    "nivel": 1,
    "texto": "A partir do 1° nível, você tem experiência significativa estudando, rastreando, caçando e, até mesmo, falando com certos tipos de inimigos. Escolha um tipo de inimigo favorito: aberrações, bestas, celestiais, constructos, corruptores, dragões, elementais, fadas, gigantes, gosmas, monstruosidades, mortos-vivos ou plantas. Alternativamente, você pode escolher duas raças de humanoides (Anões, Draconatos, Elfos Gnolls, Gnomos, Goblinoides, Humanos, Kobolds, Orcs, Pequeninos, Tiferinos) para seus inimigos favoritos. Você ganha os seguintes benefícios: ● Você tem vantagem em testes de Sabedoria (Sobrevivência) para rastrear seus inimigos favoritos, assim como em testes de Inteligência para lembrar informações sobre eles. ● Quando atingir uma criatura que seja um de seus Inimigos Favoritos com um ataque armado, você causa 1d4 de dano extra. Esse dado muda à medida que você adquire níveis de guardião, como mostrado na coluna Arte do Caçador na tabela O Guardião. ● Você também aprende um idioma, à sua escolha, que seja falado pelos seus inimigos favoritos, se eles falarem algum. Você escolhe um inimigo favorito adicional, assim como um idioma associado, no 3º, 6°, 9º e 12° nível. A medida que você ganha níveis, suas escolhas deverão refletir os tipos de monstros que você encontrou nas suas aventuras."
   },
   {
    "nome": "Explorador Natural",
    "nivel": 1,
    "texto": "Você se acostumou à vida natural dos ermos. Você pode adicionar o seu dado de Arte do Caçador a seus testes de Sabedoria(Sobrevivência) relacionados a guiar, encontrar rastros e forragear. Você está particularmente familiarizado com um tipo de ambiente natural e é perito em viajar e sobreviver em tais regiões. Escolha um tipo de terreno favorito: ártico, costa, deserto, floresta, montanha, pântano, planície ou subterrâneo. Quando você fizer um teste de Inteligência ou de Sabedoria relacionado ao seu terreno favorito, seu bônus de proficiência será dobrado se você estiver usando uma perícia na qual seja proficiente. Enquanto viajar por uma hora ou mais em seu terreno favorito, você ganha os seguintes benefícios: ● Terreno difícil não retarda a viagem do seu grupo. ● Seu grupo não pode se perder, exceto por meios mágicos. ● Mesmo quando você estiver engajado em outra atividade enquanto viaja (como forragear, navegar ou rastrear), você se mantem alerta ao perigo. ● Se vocês estiver viajando sozinho, você pode se mover furtivamente com seu ritmo de viagem normal. ● Quando você forrageia, você encontra o dobro de comida que normalmente encontraria. ● Enquanto estiver rastreando outras criaturas, você também descobre a quantidade exata delas, seus tamanhos e a quanto tempo elas passaram pela área. Você escolhe um tipo de terreno favorito adicional no 4°, 6° e 10º nível, suas escolhas deverão refletir os tipos de ambiente explorados nas suas aventuras."
   },
   {
    "nome": "Estilo De Luta",
    "nivel": 1,
    "texto": "No 1° nível, você adota um estilo de combate particular que será sua especialidade. Escolha uma das opções a seguir. Você não pode escolher o mesmo Estilo de Combate mais de uma vez, mesmo se puder escolher de novo."
   },
   {
    "nome": "Estilo de Luta: Arquearia",
    "nivel": 1,
    "texto": "Você ganha +2 de bônus nas jogadas de ataque realizadas com uma arma de ataque à distância."
   },
   {
    "nome": "Estilo de Luta: Combate Com Duas Armas",
    "nivel": 1,
    "texto": "Quando você estiver engajado em uma luta com duas armas, você pode adicionar o seu modificador de habilidade na jogada de dano do seu segundo ataque."
   },
   {
    "nome": "Estilo de Luta: Defesa",
    "nivel": 1,
    "texto": "Enquanto estiver usando armadura, você ganha +1 de bônus em sua CA."
   },
   {
    "nome": "Estilo de Luta: Duelismo",
    "nivel": 1,
    "texto": "Quando você empunhar uma arma de ataque corpo-a-corpo em uma mão e nenhuma outra arma, você ganha +2 de bônus nas jogadas de dano com essa arma."
   },
   {
    "nome": "Conjuração",
    "nivel": 2,
    "texto": "Quando você alcança o 2° nível, você aprende a usar a essência mágica da natureza para conjurar magias, como um druida faz. Veja o capítulo 10 para as regras gerais de conjuração e o capítulo 11 para a lista de magias de Guardião."
   },
   {
    "nome": "Espaços De Magia",
    "nivel": 2,
    "texto": "A tabela O Guardião mostra quantos espaços de magia você tem para conjurar suas magias de 1° nível e superiores. Para conjurar uma dessas magias, você deve gastar uma espaço de magia do nível da magia ou superior. Você recobra todos os espaços de magia gastos quando você completa um descanso longo. Por exemplo, se você quiser conjurar a magia de 1° nível amizade animal e você tiver um espaço de magia de 1° nível e um de 2° nível disponíveis, você poderá conjurar amizade animal usando qualquer dos dois espaços."
   },
   {
    "nome": "Magias Conhecidas de 1º Nível e Superiores",
    "nivel": 2,
    "texto": "Você conhece duas magias de 1° nível, à sua escolha, da lista de magias de guardião. A coluna Magias Conhecidas na tabela O Guardião mostra quando você aprende mais magias de guardião, à sua escolha. Cada uma dessas magias deve ser de um nível a que você tenha acesso, como mostrado na tabela. Por exemplo, quando você alcança o 5° nível da classe, você pode aprender uma nova magia de 1° ou 2° nível. Além disso, quando você adquire um nível nessa classe, você pode escolher uma magia de guardião que você conheça e substituí-la por outra magia da lista de magias de guardião, que também deve ser de um nível ao qual você tenha espaços de magia."
   },
   {
    "nome": "Habilidade De Conjuração",
    "nivel": 2,
    "texto": "Sabedoria é a sua habilidade para conjurar suas magias de guardião, já que sua magia vem da sua sintonia com a natureza. Você usa sua Sabedoria sempre que alguma magia se referir a sua habilidade de conjurar magias. Além disso, você usa o seu modificador de Sabedoria para definir a CD dos testes de resistência para as magias de guardião que você conjura e quando você realiza uma jogada de ataque com uma magia. CD para suas magias = 8 + bônus de proficiência + seu modificador de Sabedoria Modificador de ataque de magia = seu bônus de proficiência + seu modificador de Sabedoria"
   },
   {
    "nome": "Perseverança Do Caçador",
    "nivel": 2,
    "texto": "Quando você alcança o 2° nível, você sobreviveu embates para aperfeiçoar suas táticas de combate, utilizando de sua conexão com a natureza para fazer delas maiores ainda. Quando uma criatura o atingir com um ataque, você pode utilizar uma reação para reduzir aquele dano em uma quantidade igual ao seu dado de Arte do Caçador + Seu Modificador de Força ou Destreza (o que for maior). Caso a criatura que lhe causou dano for um de seus inimigos favoritos, você pode reduzir o dano utilizando o dobro de dados de Arte do Caçador. Você pode utilizar essa habilidade um número de vezes igual ao seu modificador de Sabedoria, recuperando seus usos ao final de um descanso longo."
   },
   {
    "nome": "Arquétipo De Patrulheiro",
    "nivel": 3,
    "texto": "No 3° nível, você escolhe um arquétipo que você se esforça para imitar. Sua escolha lhe concede características no 3° nível e novamente no 7°, 11° e 15° nível."
   },
   {
    "nome": "Prontidão Primitiva",
    "nivel": 3,
    "texto": "A partir do 3º nível, seu domínio do conhecimento do guardião permite que você estabeleça uma ligação poderosa com as feras e com a terra ao seu redor. Você tem uma habilidade inata para se comunicar com as feras, e elas o reconhecem como um espírito afim. Através de sons e gestos, você pode comunicar ideias simples a uma fera como uma ação, e pode ler seu humor e intenções básicas. Você aprende seu estado emocional, se está sendo afetada por algum tipo de magia, suas necessidades de curto prazo (como comida ou segurança) e ações que você pode tomar (se houver) para persuadi-la a não atacar. Você não pode usar essa habilidade contra uma criatura que você tenha atacado nos últimos 10 minutos. Além disso, você pode usar sua ação e gastar um espaço de magia de patrulheiro para focar sua atenção na região a seu redor. Por 1 minuto por nível do espaço de magia gasto, você pode sentir se os seguintes tipos de criaturas estão presentes a 1,5 quilômetro de você (ou dentro de até 9 quilômetros se você estiver em seu terreno favorito): aberrações, celestiais, corruptores, dragões, elementais, fadas e mortos-vivos e qualquer Inimigo Favorito que você possua. Essa característica não revela a localização ou quantidade de criaturas."
   },
   {
    "nome": "Incremento No Valor De Habilidade",
    "nivel": 4,
    "texto": "Quando você atinge o 4° nível e novamente no 8°, 12°, 16° e 19° nível, você pode aumentar um valor de habilidade, à sua escolha, em 2 ou você pode aumentar dois valores de habilidade, à sua escolha, em 1. Como padrão, você não pode elevar um valor de habilidade acima de 20 com essa característica."
   },
   {
    "nome": "Ataque Extra",
    "nivel": 5,
    "texto": "A partir do 5° nível, você pode atacar duas vezes, ao invés de uma, sempre que você realizar a ação de Ataque no seu turno."
   },
   {
    "nome": "Caminhos Da Floresta",
    "nivel": 5,
    "texto": "Começando no 5° nível, se mover através de terreno difícil não-mágico não lhe custa deslocamento adicional. Você também pode passar através de plantas sem ter seu deslocamento reduzido por elas e sem sofrer dano delas caso apresentem espinhos, acúleos ou perigo similar. Além disso, você tem vantagem em testes de resistência contra plantas criadas ou manipuladas magicamente para impedir movimento, como as criaturas pela magia constrição."
   },
   {
    "nome": "Pés Leves",
    "nivel": 8,
    "texto": "No 8° nível, você pode Correr, Desengajar ou se Esconder com uma ação bônus. Além disso, você recebe +3 metros de deslocamento quando realizar uma dessas ações."
   },
   {
    "nome": "Executor De Monstros",
    "nivel": 9,
    "texto": "Ao atingir o 9º nível, quando atingir um inimigo com um ataque com arma, você pode pode gastar um espaço de magia de qualquer nível, se o fizer você causa um dano adicional igual ao seu modificador de Sabedoria + o nível do espaço de magia gasto. Se o alvo for um de seus Inimigos Favoritos, você causa dano extra igual ao seu dado de Arte do Caçador + um dado de Arte do Caçador para cada nível do espaço de magia acima do primeiro. Por exemplo, se o seu guardião nível 9 com Modificador de Sabedoria +3 atingir uma criatura que é um de seus Inimigos Favoritos, e utilizar um espaço de magia de 2º nível, ele causara um dano extra de 3+2+2d6 de dano extra neste ataque. Você só pode utilizar essa habilidade uma vez por rodada."
   },
   {
    "nome": "Esconder À Vista",
    "nivel": 10,
    "texto": "Quando tentar se esconder no seu turno, você pode escolher não se mover nesse turno. Enquanto não se mexer, criaturas tem uma penalidade de -10 em seus testes de Sabedoria (Percepção) até o começo do seu próximo turno. Você perde esse benefício se você se mover, voluntariamente ou por um fator externo. Você ainda é automaticamente detectado se qualquer efeito ou ação fazer com que você não esteja mais escondido. Se você ainda estiver escondido no seu próximo turno, você pode continuar imóvel para receber esses benefícios até ser detectado."
   },
   {
    "nome": "Desaparecer",
    "nivel": 14,
    "texto": "Começando no 14º nível. Você não pode ser rastreado por meios não-mágicos, a não ser que você decida deixar um rastro. Além disso, sempre que realizar um ataque armado contra uma criatura que não possa o ver, uma vez por rodada, você causa dano extra igual a seu dado de Arte do Caçador."
   },
   {
    "nome": "Sentidos Selvagens",
    "nivel": 18,
    "texto": "No 18° nível, você ganha sentidos preternaturais que o ajudam a lutar contra criaturas que você não pode ver. Quando você atacar uma criatura que você não possa ver, sua incapacidade em vê-la não impõem desvantagem nas suas jogadas de ataque contra ela. Você também está ciente da localização de qualquer criatura invisível a até 9 metros de você, considerando que a criatura não esteja se escondendo de você e você não esteja cego ou surdo."
   },
   {
    "nome": "Mestre Caçador",
    "nivel": 20,
    "texto": "No 20° nível, você se tornou um caçador incomparável, sabendo estudar seus inimigos e identificar suas fraquezas. Com uma ação no seu turno, você pode fazer com que, por 1 minuto, todas as criaturas hostis a você sejam considerados seus inimigos favoritos. Uma vez que você utilize essa habilidade, você não pode o fazer de novo até finalizar um descanso longo. Além disso, quando rolar 1 ou mais dados de Arte do Caçador, contra um inimigo favorito, você pode gastar um espaço de magia de magia de qualquer nível para rolar novamente até um número de dados igual ao nível do espaço gasto. Você pode escolher com qual resultado ficar ao final da rolagem"
   }
  ]
 },
 "guardiao_mestre_das_bestas": {
  "intro": "Guardião: Mestre das Bestas O arquétipo Mestre das Bestas incorpora a amizade entre as raças civilizadas e as bestas do mundo. Unidos com um propósito, besta e patrulheiro trabalham como um para lutar contra inimigos monstruosos que ameaçam tanto a civilização quanto as terras selvagens. Emular o arquétipo Mestre das Bestas significa se empenhar no seu ideal, trabalhando em parceria com um animal como seu companheiro e amigo. Nível Características 3 Companheiro Animal 7 Treinamento Excepcional 11 Fúria Bestial 15 Conjuração Instruída",
  "features": [
   {
    "nome": "Companheiro Animal",
    "nivel": 3,
    "texto": "No 3° nível, você ganha um companheiro bestial que acompanha você em suas aventuras e é treinado para lutar ao seu lado. Escolha uma besta que não seja maior que Grande e tenha um nível de desafio 1 ou inferior. Adicione seu bônus de proficiência à CA, jogadas de ataque, jogadas de dano, assim como a todos os testes de resistência e perícias em que a besta for proficiente. O máximo de pontos de vida dela será igual ao máximo possível dos dados de vida da criatura ou a cinco vezes seu nível de patrulheiro, o que for maior. Como qualquer criatura, seu companheiro pode gastar Dados de Vida durante um descanso curto. O número de dados de vida da criatura é igual ao seu nível de patrulheiro ou o número normal, o que for maior. A besta obedece os seus comandos da melhor forma que puder. A Besta tem seu próprio turno e age sempre após você na iniciativa. No seu turno, você pode comandar verbalmente a besta para onde ela deve se mover (sem ação necessária). Você pode comandá-la verbalmente para realizar uma ação disponível para ela. Seu companheiro pode adicionar seu dado de Arte do Caçador em rolagens de dano feitas contra seus Inimigos Favoritos. Enquanto estiver viajando através do seu terreno favorito apenas com a besta, você pode se mover furtivamente com ritmo de viagem normal. Se a besta morrer, você pode obter outra besta gastando 8 horas criando uma conexão mágica com outro animal que não seja hostil a você, tanto do mesmo tipo da besta anterior quanto uma diferente."
   },
   {
    "nome": "Treinamento Excepcional",
    "nivel": 7,
    "texto": "Começando no 7° nível, sempre que usar uma Ação de ataque, seu companheiro animal pode utilizar uma reação para realizar um ataque."
   },
   {
    "nome": "Fúria Bestial",
    "nivel": 11,
    "texto": "A partir do 11° nível, quando seu companheiro animal utilizar da Ação de Ataque (ou Ataque Múltiplo, caso possua), a besta pode realizar um ataque extra com qualquer uma das opções de ataque que possua."
   },
   {
    "nome": "Conjuração Instruída",
    "nivel": 15,
    "texto": "A partir do 15° nível, quando você conjurar uma magia que tenha você como alvo, você também pode afetar seu companheiro animal com a magia, se o companheiro estiver a até 9 metros de você."
   }
  ]
 },
 "guerreiro_arqueiro_arcano": {
  "intro": "Guerreiro: Arqueiro Arcano Um Arqueiro Arcano estuda um método élfico único de arquearia que mistura magia em ataques para produzir efeitos sobrenaturais. Os Arqueiros Arcanos são alguns dos maiores guerreiros de elite entre os elfos. Eles vigiam as fronteiras dos domínios élficos, mantendo um olho afiado para intrusos e usando flechas infundidas com magia para derrotar monstros e invasores antes que eles possam chegar aos povoados. Ao longo dos séculos, os métodos destes elfos arqueiros foram aprendidos por membros de outras raças que também pode equilibrar a aptidão arcana com o arco e flecha. Nível Características Tradição do Arqueiro Arcano, Disparo Arcano (2 opções) Tiro Curvado, Flecha Mágica, Disparo Arcano (4 opções) 10 Disparo Sempre Pronto, Disparo Arcano (5 opções) 15 Disparo Arcano (6 opções, disparos aperfeiçoados) 18 Artesão de Flechas, Disparo Arcano (8 opções)",
  "features": [
   {
    "nome": "Tradição Do Arqueiro Arcano",
    "nivel": 3,
    "texto": "No 3° nível, você aprende a teoria mágica de alguns cios segredos da natureza - típicos para praticantes desta tradição marcial élfica. Você escolhe ganhar proficiência entre as perícias Arcanismo ou Natureza, e você escolhe aprender entre os truques prestidigitação ou druidismo."
   },
   {
    "nome": "Disparo Arcano",
    "nivel": 3,
    "texto": "No 3° nível, você aprende a liberar efeitos mágicos especiais com alguns de seus tiros. Quando você ganha essa característica, aprende duas opções de Disparo Arcano da sua escolha (ver \"Opções de Disparo Arcano\" abaixo). Como parte de um descanso longo você pode imbuir uma quantidade de munições que você possua, para isso escolha um número de munições que você possua até metade de seu nivel de guerreiro (arredondado para baixo) mais seu modificador de inteligência, para cada uma dessas munições, você pode escolher um número de disparos arcanos das Opções de Disparo Arcano abaixo. Até duas vezes por turno, quando você pode disparar uma uma de suas flechas encantadas de um arco curto ou arco longo como parte da ação atacar. Você ganha opções adicionais de Disparo Arcano de sua escolha quando alcança certos níveis nesta classe: Conhecendo 4 no 7° nível, 5 no 10°, 6 no 15° e 8 no 18°. Cada opção também melhora quando se torna um Guerreiro de 15° nível."
   },
   {
    "nome": "Flecha Mágica",
    "nivel": 7,
    "texto": "No 7° nível, você ganha a capacidade de infundir flechas com magia. Sempre que disparar uma flecha não mágica de um arco curto ou arco longo, pode tomá-la mágico para o propósito de superar a resistência e a imunidade não mágica para ataques e danos. A magia desaparece da flecha imediatamente após acertar ou errar o alvo."
   },
   {
    "nome": "Tiro Curvado",
    "nivel": 7,
    "texto": "No 7° nível, você aprende a direcionar uma flecha sem destino em direção a um novo alvo. Quando realiza um ataque com uma flecha mágica e erra, pode usar uma ação bônus para rolar novamente a jogada de ataque contra um alvo diferente dentro de 18 metros cio alvo original."
   },
   {
    "nome": "Disparo Sempre Pronto",
    "nivel": 10,
    "texto": "A partir do 10° nível, sua habilidade de encantar suas flechas se torna cada vez mais rápida. Você pode encantar até metade do seu número máximo de munições (arredondado para baixo) como parte de um descanso curto."
   },
   {
    "nome": "Artesão De Flechas",
    "nivel": 18,
    "texto": "A partir do 18° nível, você adquiriu uma maestria para o encantamento permitindo encantar suas munições com mais do que apenas seus encantamentos comuns. Sempre que poderia encantar uma quantidade de munições com suas opções de disparo arcano, você pode utilizar um pergaminho mágico que você possua para imbuir sua magia em uma de suas munições (O pergaminho é consumido). A magia original deve ter tempo de conjuração de uma ação e duração instantânea. Quando realizar uma ação de ataque no seu turno, você pode disparar a flecha encantada, você escolhe se a flecha irá causar dano ou apenas desencadear o efeito da magia. Uma criatura pode escolher receber a flecha sem que você precise realizar testes de ataque contra ela. Ele é considerado um Disparo Arcano para você, e caso utilizará sua CD de Disparo Arcano caso requeira salvaguardas"
   },
   {
    "nome": "Opções De Disparo Arcano",
    "nivel": 3,
    "texto": "A característica Disparo Arcano permite que você escolha opções para ela em certos níveis. As opções são apresentadas aqui em ordem alfabética. Todos eles são efeitos mágicos, e cada um está associado a uma das escolas de magia. Se uma opção requer uma salvaguarda, o teste do Disparo Arcano é CD igual a 8 + seu bônus de proficiência + seu modificador de Inteligência."
   },
   {
    "nome": "Arquearia Melhorada",
    "nivel": 3,
    "texto": "Flecha de Explosão. Você infunde sua flecha com energia extraída da escola de evocação. A energia se detona após o ataque. Imediatamente após a flecha atingir a criatura, o alvo e todas as outras criaturas dentro de 3 metros de distância recebe 2d6 de dano de energia cada. O dano de energia aumenta para 4d6 quando você alcança 15° nível nesta classe. Flecha da Sedução. Sua magia de encantamento faz com que essa flecha temporariamente seduza seu alvo. A criatura acertada pela flecha recebe dano adicional psíquico de 2d6, e escolha um dos seus aliados dentro de 9 metros do alvo. O alvo deve ter sucesso em um teste de resistência de Sabedoria, ou está encantado pelo aliado escolhido até o início do seu próximo turno. Este efeito acaba se o aliado escolhido atacar o alvo encantado, causar dano a ele, ou força-lo a fazer um teste de resistência. O dano psíquico aumenta para 4d6 quando você alcança 15° nível nesta classe. Flecha do Agarrar. Quando esta flecha atinge seu alvo, a magia de conjuração cria uns emaranhados de espinheiros venenosos que agarram e envolve o alvo. A criatura atingida pela flecha recebe 2d6 de dano venenoso adicionais, o deslocamento é reduzido em 3 metros e a primeira vez que o alvo se mover 30 centímetros ou mais em um tumo sem teleportar, recebe 2d6 de dano cortante. O alvo ou qualquer criatura que possa alcança-lo pode usar sua ação para remover o espinheiro com um teste de Força (Atletismo) contra a CD do Disparo Arcano. Caso contrário, os espinheiros duram 1 minuto ou até que você use esta opção novamente. O dano do veneno e o dano de corte aumentam para 4d6 quando você alcança o 18° nível nesta classe. Flecha do Banimento. Você usa magia de abjuração para tentar temporariamente banir seu alvo para um local inofensivo em Agrestia das Fadas. A criatura atingida pela flecha deve ter sucesso em um teste de resistência de carisma ou é banido. Enquanto banido dessa forma, a velocidade do alvo é 0, e está incapacitado. No final do próximo turno da criatura, o alvo reaparece no espaço que originalmente estava ou no mais próximo desocupado caso aquele espaço estiver ocupado. Depois de atingir o 15° nível nesta classe, o alvo recebe 2d6 de dano de energia quando a flecha o atinge. Flecha do Enfraquecimento. Você tece uma magia necromante a sua flecha. A criatura atingida pela flecha leva 2d6 de dano necrótico extra. O alvo deve ter sucesso em um teste de resistência de Constituição, ou o dano causado por seus ataques de armas é reduzido para metade até o início do seu próximo turno. O dano necrótico aumenta para 4d6 quando você alcança 15° nível nesta classe. Flecha Perfurante. Você usa sua magia de transmutação para dá a sua flecha uma qualidade etérea. Quando você usa essa opção, você não faz uma rolagem de ataque para o ataque. Em vez disso, a flecha dispara em uma linha, possui 30 centímetros de largura e 9 metros de comprimento, antes de desaparecer. A flecha passa inofensivamente pelos objetos, ignorando cobertura. Cada criatura nessa linha deve fazer um teste de resistência de Destreza. Em uma falha, a criatura recebe o dano como tivesse sido acertado por uma flecha mais 1d6 de dano perfurante. Em um sucesso, o alvo recebe metade do dano. O dano perfurante aumenta para 2d6 quando você alcança 15° nível nesta classe. Flecha Perseguidora. Usando magia de adivinhação, você concede sua flecha a capacidade de perseguir um alvo. Quando você usa esta opção, você não faz uma jogada de ataque para acertar. Em vez disso, escolha uma criatura que você viu no último minuto. A flecha voa em direção àquela criatura, movendo-se em tomo de cantos e curvas se necessária e ignorando três quartos de cobertura e meia cobertura. Se o alvo estiver dentro do alcance da arma e houver um caminho grande o suficiente para que a flecha viaje para o alvo, o alvo deve fazer um teste de resistência de Destreza. Caso contrário, a flecha desaparecerá depois de viajar o máximo que puder. Em uma falha, o alvo recebe o dano como se fosse atingido pela flecha, mais 1d6 de dano de energia, e você aprende a posição atual do alvo. Em um teste com sucesso, o alvo leva metade do dano, e você não sabe sua localização. O dano de energia aumenta para 2d6 quando você alcança 15° nível nesta classe. Flecha Sombria. Você entrelaça sua magia de ilusão na sua flecha, fazendo com que cegue a visão do seu inimigo com sombras. A criatura atingida pela flecha recebe 2d6 de dano psíquico extra, e deve ter sucesso em um teste de resistência de sabedoria ou será impedido de ver qualquer coisa além dos seus 1,5 metros de distância, até o seu próximo tumo. O dano psíquico aumenta para 4d6 quando você alcança 15° nível nesta classe."
   }
  ]
 },
 "guerreiro_campeao": {
  "intro": "Guerreiro: Campeão O arquétipo Campeão foca no desenvolvimento da pura força física acompanhada por uma perfeição mortal. Aqueles que trilham o caminho desse arquétipo combinam rigorosos treinamentos com excelência física para desferir golpes devastadores. Nível Características 3 Crítico Aprimorado, Golpe Superior 7 Atletismo Extraordinário 10 Estilo de Luta Adicional 15 Guerreiro Superior, Crítico Aprimorado 18 Sobrevivente",
  "features": [
   {
    "nome": "Crítico Aprimorado",
    "nivel": 3,
    "texto": "A partir do 3º nível, a sua margem de acerto crítico para ataques feitos com arma é reduzida em +1 (20 se torna 19 ou 20), essa margem é reduzida em +1 quando atingir o 15º nível."
   },
   {
    "nome": "Golpe Superior",
    "nivel": 3,
    "texto": "Você sabe realizar as pequenas pausas entre seus golpes para golpear com precisão. Ao fazer um ataque com arma, você pode gastar um uso de Recuperar Fôlego. Você recupera os pontos de vida normalmente e soma o resultado da rolagem à jogada de ataque. Você pode usar esta característica depois de rolar o d20, mas antes do Mestre dizer se a rolagem foi bem ou mal sucedida."
   },
   {
    "nome": "Atletismo Extraordinário",
    "nivel": 7,
    "texto": "A partir do 7º Nível, você adiciona metade de seu bônus de profici proficiência (arredondado para cima) em qualquer teste de Força, Destreza ou Constituição que você já não aplique seu bônus de proficiência e você tem vantagem em testes para empurrar, agarrar e desarmar . Além disso, sua quantidade de usos de recuperar fôlego se torna 3 antes de precisar terminar um descanso curto ou longo."
   },
   {
    "nome": "Estilo De Luta Adicional",
    "nivel": 10,
    "texto": "No 10º nível, você pode escolher um segundo Estilo de Combate da sua característica de classe ou escolher uma das seguintes melhorias que substituem um de seus estilos de combate:"
   },
   {
    "nome": "Estilo Adicional: Arquearia Melhorada",
    "nivel": 10,
    "texto": "Pré-Requisito: Arquearia. Você ganha +3 de bônus nas jogadas de ataque realizadas com uma arma de ataque à distância e ignora 1/2 cobertura."
   },
   {
    "nome": "Estilo Adicional: Combate Com Armas Grandes Melhorada",
    "nivel": 10,
    "texto": "Pré-Requisito: Combate com Armas Grandes Quando você rolar um ou mais dados de dano de um ataque com arma, você pode rolar os dados novamente e usar a nova rolagem. Quando obter um acerto crítico, você pode considerar um dos dados de dano que não obteve o resultado máximo no dado, como a quantia máxima da rolagem. Você precisa ter feito um ataque corpo-a-corpo com arma que você esteja empunhando com duas mãos, a arma deve ter a propriedade duas mãos ou versátil para ganhar esses benefícios."
   },
   {
    "nome": "Estilo Adicional: Combate Com Duas Armas Melhorada",
    "nivel": 10,
    "texto": "Pré-Requisito: Combate com Duas Armas Quando você estiver engajado em uma luta com duas armas, você pode adicionar o seu modificador de habilidade de dano na jogada de dano de seu segundo ataque. Você pode atacar duas vezes, ao invés de uma, quando usar a ação-bônus para Atacar durante o seu turno."
   },
   {
    "nome": "Estilo Adicional: Defesa Melhorada",
    "nivel": 10,
    "texto": "Pré-Requisito: Defesa Enquanto estiver usando armadura, você ganha +2 de bônus em sua CA. Enquanto estiver utilizando uma armadura, sempre que receber dano cortante, perfurante ou de contusão, reduza em 2 do dano sofrido."
   },
   {
    "nome": "Estilo Adicional: Duelismo Melhorado",
    "nivel": 10,
    "texto": "Pré-Requisito: Duelismo Quando você empunhar uma arma de ataque corpo-a-corpo em uma mão e nenhuma outra arma, você ganha +2 de bônus nas jogadas de dano com essa arma, além disso, quando uma criatura hostil realizar um ataque corpo-a-corpo contra você, você pode usar sua reação para realizar um ataque com essa arma contra a criatura."
   },
   {
    "nome": "Estilo Adicional: Proteção Melhorada",
    "nivel": 10,
    "texto": "Pré-Requisito: Proteção Quando uma criatura que você possa ver atacar um alvo que esteja a até 1,5 metro de você, você pode usar sua reação para utilizar uma das seguintes opções: ● Você impõe desvantagem nas jogadas de ataque da criatura e reduza pela metade (arredondado para baixo) todo dano que a criatura causar em seus ataques contra o alvo nesse turno. ● Você pode fazer com que o ataque tenha você como alvo você em vez disso. Você deve estar empunhando um escudo para utilizar essa habilidade."
   },
   {
    "nome": "Crítico Aprimorado",
    "nivel": 15,
    "texto": "A margem de acerto crítico de Crítico Aprimorado é reduzida em +1 (18 a 20)."
   },
   {
    "nome": "Guerreiro Superior",
    "nivel": 15,
    "texto": "Quando utilizar sua habilidade Surto de Ação, dobre seu movimento nesse turno e você ganha uma ação bônus adicional. Quando utilizar sua habilidade Indomável, você automaticamente passa no teste em vez de refazer."
   },
   {
    "nome": "Sobrevivente",
    "nivel": 18,
    "texto": "No 18º nível, você alcança o topo da resiliência em batalha. Ao rolar iniciativa, você recupera um uso de Recuperar o Fôlego e Indomável caso não possua nenhum. No início de seu turno, caso esteja abaixo de metade dos seus pontos de vida, você recupera uma quantidade de pontos de vida igual a 8 + seu modificador de Constituição. Você não recebe esse benefício se estiver com 0 pontos de vida"
   }
  ]
 },
 "guerreiro_cavaleiro_arcano": {
  "intro": "Guerreiro: Cavaleiro Arcano O arquétipo de Cavaleiro Arcano combina a maestria marcial comum a todos os guerreiros, com um cuidadoso estudo de magia. Os cavaleiros arcanos usam técnicas mágicas similares as praticadas pelos magos. Eles focam seu estudo em duas das oito escolas: abjuração e evocação. As magia de abjuração concedem proteção adicional em batalha ao Cavaleiro Arcano, e as magias de evocação causam dano a vários oponentes de uma vez, estendendo o alcance do guerreiro em combate. Esses cavaleiros aprendem, comparativamente, um pequeno número de magias, guardando-as na memória ao invés de mantê-las em um grimório. Tabela: Cavaleiro Arcano",
  "features": [
   {
    "nome": "Conjuração",
    "nivel": 3,
    "texto": "No 3º nível você aprende a conjurar magias de mago usando Inteligência como habilidade de conjuração (CD = 8 + proficiência + mod. Int; ataque = proficiência + mod. Int). Segue a tabela de conjuração do Cavaleiro Arcano (terço de conjurador). Consulte o documento de Aedrim para as escolas permitidas e as trocas nos níveis 8, 14 e 20."
   },
   {
    "nome": "Vínculo com Arma",
    "nivel": 3,
    "texto": "Você aprende um ritual de 1 hora (pode ser feito durante um descanso curto) que cria um vínculo mágico com uma arma ao seu alcance. Você não pode ser desarmado dessa arma, a menos que esteja incapacitado. Se ela estiver no mesmo plano, você pode invocá-la com uma ação bônus, teleportando-a para sua mão. A arma pode ser usada como foco arcano para as magias desta classe. Você pode ter um número de armas vinculadas igual ao seu modificador de Inteligência (mín. 1), mas só invoca uma por vez com a ação bônus."
   },
   {
    "nome": "Magia de Guerra",
    "nivel": 7,
    "texto": "Quando usar a ação de Ataque, você pode conjurar um truque no lugar de um destes ataques."
   },
   {
    "nome": "Golpe Místico",
    "nivel": 10,
    "texto": "Você pode adicionar seu modificador de Inteligência às jogadas de ataque com suas armas vinculadas. Quando atinge uma criatura com essa arma, ela tem desvantagem no próximo teste de resistência contra uma magia sua antes do fim do seu próximo turno."
   },
   {
    "nome": "Investida Arcana",
    "nivel": 15,
    "texto": "Quando usar seu Surto de Ação, você pode se teletransportar até 9 metros para um espaço desocupado que possa ver, antes ou depois da ação adicional."
   },
   {
    "nome": "Magia de Guerra Aprimorada",
    "nivel": 18,
    "texto": "Quando utilizar a ação de Ataque, você pode conjurar uma magia no lugar de um destes ataques. Você tem vantagem no primeiro ataque contra uma criatura afetada por uma magia conjurada por você neste turno."
   }
  ]
 },
 "ladino_ladrao_arcano": {
  "intro": "Ladino: Ladrão Arcano Alguns ladinos aprimoram suas finas perícias de furtividade e agilidade com magia, aprendendo truques de encantamento e ilusão. Esses ladinos incluem não somente batedores de carteira e assaltantes, mas também trapaceiros, enganadores e um número significativo de aventureiros. Tabela: Conjuração de Ladrão Arcano",
  "features": [
   {
    "nome": "Conjuração",
    "nivel": 3,
    "texto": "No 3º nível você aprende a conjurar magias de mago usando Inteligência como habilidade de conjuração. Conhece o truque Mãos Mágicas e segue a tabela de conjuração do Ladrão Arcano (terço de conjurador). Consulte o documento de Aedrim para as escolas permitidas e as trocas nos níveis 8, 14 e 20."
   },
   {
    "nome": "Mãos Mágicas Malabaristas",
    "nivel": 3,
    "texto": "Quando conjura Mãos Mágicas, a mão espectral pode ficar invisível e realizar tarefas adicionais (guardar ou pegar objetos de contêineres usados por outra criatura, usar ferramentas de ladrão à distância). Você pode realizá-las sem ser notado com sucesso em Destreza (Prestidigitação) contra Sabedoria (Percepção) da criatura, e pode controlar a mão com a ação bônus da Ação Ardilosa."
   },
   {
    "nome": "Emboscada Mágica",
    "nivel": 9,
    "texto": "Se estiver escondido de uma criatura quando conjurar uma magia nela, ela tem desvantagem em qualquer teste de resistência contra a magia nesse turno. Quando isso ocorrer e a magia causar dano, você pode adicionar seu dano de Ataque Furtivo como dano extra; depois disso, só pode fazê-lo novamente após um descanso curto ou longo."
   },
   {
    "nome": "Trapaceiro Versátil",
    "nivel": 13,
    "texto": "Com uma ação bônus, você designa uma criatura a até 1,5 m da mão espectral de Mãos Mágicas. Você tem vantagem nas jogadas de ataque contra essa criatura até o fim do turno."
   },
   {
    "nome": "Ladrão de Magia",
    "nivel": 17,
    "texto": "Imediatamente após uma criatura conjurar uma magia que tenha você como alvo ou inclua você na área, você pode usar sua reação para forçá-la a um teste de resistência com o modificador de conjuração dela contra a CD das suas magias. Na falha, o efeito da magia termina (como Dissipar Magia) e, se for de 1º nível ou mais e de um nível que você possa conjurar, você conhece a magia pelas próximas 8 horas e pode conjurá-la com seus espaços. A criatura não pode conjurá-la nesse período. Uso: 1 por descanso longo."
   }
  ]
 },
 "mago_escola_de_conjuracao": {
  "intro": "Mago: Escola de Conjuração Como um conjurador, você prefere magias que produzam objetos e criaturas do nada. Você pode conjurar nuvens esvoaçantes de gás mortal ou invocar criaturas de outros lugares para lutar por você. À medida que seu domínio cresce, você aprende magias de teletransporte e pode se teletransportar por vastas distâncias, até mesmo para outros planos de existência, em um instante. Nível Características Conjuração Instruída, Conjuração Menor, Transposição Benigna 6 Conjuração Aprimorada 10 Conjuração Focada 14 Invocações Resistentes.",
  "features": [
   {
    "nome": "Conjuração Instruída",
    "nivel": 2,
    "texto": "Quando você escolhe essa escola no 2º nível, o ouro e o tempo que você precisa gastar para copiar uma magia da escola de conjuração em seu grimório é reduzido à metade."
   },
   {
    "nome": "Conjuração Menor",
    "nivel": 2,
    "texto": "A partir do 2° nível, quando você escolhe essa escola, você pode usar sua ação para conjurar até um objeto inanimado em sua mão ou no chão, em um espaço desocupado que você possa ver, a até 3 metros de você. Esse objeto não pode ter mais de 90 centímetros de largura nem pesar mais de 5 quilos e sua forma deve ser de um objeto não-mágico que você tenha visto. O objeto é visivelmente mágico, emanando penumbra a 1,5 metro. O objeto desaparece depois de 1 hora, quando você usa essa característica novamente ou se ele sofrer qualquer dano."
   },
   {
    "nome": "Transposição Benigna",
    "nivel": 2,
    "texto": "A partir do 2° nível, você pode usar sua ação para se teletransportar até 9 metros em um espaço desocupado que você possa ver. Alternativamente, você pode escolher um espaço ao alcance que seja ocupado por uma criatura. Se essa criatura for voluntária, vocês dois teletransportam-se, trocando de lugar. Uma vez que você usa essa característica, não pode usá-la novamente até terminar um descanso longo ou até conjurar uma magia de conjuração de 1° círculo ou superior."
   },
   {
    "nome": "Conjuração Aprimorada",
    "nivel": 6,
    "texto": "No 6º nível, quando conjurar uma magia da escola de conjuração, você pode escolher um dos seguintes benefícios: ● Você pode conjurar uma magia de 1º círculo ou superior neste turno, mesmo que tenha gasto uma ação ou ação bônus para conjurar uma outra magia da escola de conjuração. ● Caso sua magia crie ou invoque uma ou mais criaturas, elas adicionam seu bônus de proficiência nos testes de ataque e dano enquanto manter sua concentração naquela magia. ● Caso a magia tenha um tempo de conjuração de 1 minuto, você pode a realizar como uma ação. ● Você pode estender a duração da magia. Caso a magia tenha uma duração, que não seja instantânea, que tenha duração menor que 1 hora se torna 1 hora, além disso se a duração for de 1 hora ou mais, a duração se torna 8 horas."
   },
   {
    "nome": "Conjuração Focada",
    "nivel": 10,
    "texto": "Começando no 10° nível, enquanto você estiver concentrado em uma magia de conjuração, você tem vantagem em testes de resistência de constituição para manter sua concentração e ela não pode ser interrompida como resultado de ter sofrido dano."
   },
   {
    "nome": "Invocações Resistentes",
    "nivel": 14,
    "texto": "A partir do 14° nível, qualquer criatura que você invocar ou criar com uma magia de conjuração, terá 30 pontos de vida temporários."
   }
  ]
 },
 "monge_quatro_elementos": {
  "intro": "Monge: Tradição Monástica dos Quatro Elementos Rework baseado em: wayof4elements_remastered (1).pdf autor: SpiketailDrake em: Reddit. Esta tradição monástica se concentra na manipulação dos quatro elementos — terra, ar, fogo e água. Ao canalizar seu ki, você aprende a se harmonizar com essas forças elementares, dobrando-as à sua vontade em combate e em outras situações. Seja por meio de um controle sutil ou de uma força avassaladora, você se torna uma extensão da própria natureza. Nível Características Quantidade de Disciplinas Máximo de Ki p Disciplina Discipulo dos Elementos Iniciado no Caminho 2 — Disciplinas Elementares, Iniciado no Caminho 4 3 11 Disciplinas Elementares 6 4 17 Disciplinas Elementares 8 5",
  "features": [
   {
    "nome": "Discípulo Dos Elementos",
    "nivel": 3,
    "texto": "No 3º nível, você aprende disciplinas mágicas que canalizam o poder dos quatro elementos. Algumas disciplinas requerem que você gaste pontos de ki ao usá-las. Você aprende duas disciplinas elementares à sua escolha, descritas nas seções abaixo. Você aprende duas disciplinas elementares adicionais à sua escolha no 6º, 11º e 17º nível. Sempre que você aprender uma nova disciplina elemental, poderá substituir uma disciplina elemental que já conhece por uma disciplina diferente. Conjuração de Magias Elementais: Algumas disciplinas elementares permitem que você lance magias. Consulte o capítulo 10 do Livro do Jogador para as regras gerais de conjuração. Ao conjurar uma dessas magias, você usa seu tempo de conjuração e outras regras normais, mas não precisa fornecer componentes materiais para a magia. Quando você conjura uma magia através de uma disciplina, ela é lançada no nível mais baixo da magia, a menos que especificado de outra forma. A partir do 6º nível nesta classe, você pode gastar pontos de ki adicionais para aumentar o nível de uma magia elemental que você lançar, desde que a magia tenha um efeito aprimorado em níveis superiores, como Mãos Flamejantes. O nível da magia aumenta em 1 para cada ponto de ki adicional que você gastar. Por exemplo, se você for um monge de 6º nível e usar o Golpe de Faísca Varrente para conjurar Mãos Flamejantes, você pode gastar 2 pontos de ki para conjura-la como uma magia de 2º nível (1 ponto de ki base mais 1 adicional). O número máximo de pontos de ki (seu custo base mais quaisquer pontos adicionais) que você pode gastar em uma magia é 3, a menos que especificado de outra forma. Esse máximo aumenta para 4 no 11º círculo e 5 no 17º círculo."
   },
   {
    "nome": "Iniciado No Caminho",
    "nivel": 3,
    "texto": "No 3º nível, você ganha a habilidade de manipular os elementos de forma sutil. Você aprende dois truques da seguinte lista: Criar Chamas, Taumaturgia, Lufada*, Moldar Água*, Moldar Terra*. Você aprende mais dois truques dessa lista no 6º nível. DISCIPLINAS ELEMENTARES DE 3º NÍVEL Passo Esforçado. O ar ao seu redor trabalha em uníssono com seus movimentos, elevando-o ao pular. Sua altura e distância de salto são dobradas (quadruplicadas com Passo do Vento), e você ganha vantagem em testes de Força (Atletismo) relacionados ao salto. Postura da Montanha Duradoura. Seu corpo e mente tornam-se tão rígidos e inflexíveis quanto o solo abaixo de você. Seu ki enraíza seus pés no chão e você se torna imóvel. Quando você usa a ação de Esquiva, você não pode ser movido, empurrado, agarrado, amedrontado ou derrubado contra sua vontade até o início do seu próximo turno, mesmo que seja magicamente compelido a fazê-lo. Você precisa estar de pé no solo para usar essa habilidade. Presas da Serpente de Fogo. Seus braços e pernas ficam envoltos em labaredas flamejantes. Quando você faz um ataque desarmado, pode optar por estender tentáculos de chamas que se estendem além de seu alcance normal. Seu alcance aumenta em 1,5 metros para esse ataque, e ele causa dano de fogo em vez de dano contundente. Se o ataque atingir, você pode gastar 1 ponto de ki para causar 1d10 de dano ígneo extra.Punho dos Quatro Trovões. Você bate seus punhos juntos à sua frente, causando um estrondo trovejante que empurra tudo ao redor. Você pode gastar 1 ponto de ki para conjurar Onda Trovejante. Punho do Ar Inquebrável. Você invoca um redemoinho de vento e o concentra em torno do seu punho. Quando faz um ataque desarmado, pode optar por lançar rajadas de ar condensado que se estendem além de seu alcance normal. Seu alcance aumenta em 3 metros para esse ataque. Se o ataque atingir, você pode gastar 1 ponto de ki para forçar o alvo a fazer um teste de resistência de Força ou ser empurrado 3 metros para trás e ser derrubado no chão. Caminho de Gelo da Serpente Dourada. Sempre que você usar a ação Disparada você pode gastar 1 ponto de ki, até o fim do seu turno, qualquer movimento que fizer sobre uma superfície deixa um rastro de gelo escorregadio. Este gelo conta como terreno difícil e dura até o início do seu próximo turno. Corrente de Espíritos da Brisa. Você envia uma rajada de ar para fora com um empurrão de sua mão aberta. Você pode gastar 2 pontos de ki para conjurar Rajada de Vento. Moldar a Nuvem de Chuva. Você pode gastar 1 ponto de ki para conjurar Criar ou Destruir Água. Golpe de Faísca Varrente. Com um gesto amplo, você invoca uma barragem de brasas quentes. Você pode gastar 1 ponto de ki para conjurar Mãos Flamejantes. Chicote de Água. Você invoca um longo chicote elástico de pura água, que você segura por uma extremidade. Você pode gastar 1 ponto de ki como uma ação bônus para criar um chicote de água que empurra ou puxa uma criatura para desequilibra-la. Uma criatura que você possa ver, dentro de 9 metros de você, deve fazer um teste de resistência de Destreza. Em uma falha, a criatura sofre dano contundente igual ao seu dado de Artes Marciais + seu modificador de Sabedoria, além de 1d10 de dano contundente extra para cada ponto de ki adicional que você gastar, e você pode ou derrubá-la ou puxá-la até 7,5 metros mais perto de você. Em um sucesso, a criatura sofre metade do dano, e você não a puxa nem a derruba. Você não pode usar Chicote de Água e conjurar uma magia no mesmo turno. DISCIPLINAS ELEMENTARES DE 6º NÍVEL Folha ao Vento. Um vento poderoso se ergue para amparar sua queda. Sua habilidade de Queda Lenta não requer mais uma reação para ser usada, e agora pode ser ativada automaticamente sempre que você estiver consciente e não incapacitado, anulando todo o dano de queda, independentemente da altura. Quando usar Queda Lenta, você também pode planar pelo ar, movendo-se 1,5 metros em qualquer direção horizontal para cada 1,5 metros que cair. Gongo da Montanha. Você golpeia o ar como se fosse um gongo. Você pode gastar 2 pontos de ki para conjurar Despedaçar. Carapaça de Tartaruga de Ferro Impenetrável. Você invoca uma barreira de terra para se defender ou proteger um aliado. Como uma reação, você pode gastar 2 pontos de ki para usar sua habilidade Desviar Projéteis contra um ataque que você possa ver dentro de 9 metros de você. Qualquer dano não evitado por essa habilidade será sofrido pelo alvo original do ataque. Se você reduzir o dano a 0, não pode fazer um ataque com isso. Partícula do Sol. Seu ki se manifesta como uma esfera flamejante. Você pode gastar 2 pontos de ki para conjurar esfera flamejante. Garras do Dragão Vermelho. Raios de fogo emanam de sua mão estendida para queimar seus inimigos. Você pode gastar 2 pontos de ki para conjurar raio ardente. Jato de Água. Você pode gastar 2 pontos de ki como uma ação para liberar um jato de água em uma linha de 9 metros de comprimento 1,5 metros de largura. Cada criatura na linha deve fazer um teste de resistência de Força, sofrendo dano de concussão igual ao seu dado de Artes Marciais + seu modificador de Sabedoria se falhar, ou metade desse dano se tiver sucesso. Além disso, você pode mover cada alvo que falhar para qualquer espaço desocupado tocando a linha. DISCIPLINAS ELEMENTARES DE 11º NÍVEL Defesa da Montanha Eterna. Seu corpo se endurece como pedra, tornando-se quase imune a armas. Você pode gastar 4 pontos de ki para conjurar pele de pedra, em si mesmo. Chamas da Fênix. Com um movimento de mão, você conjura uma pequena esfera de energia ardente. Você gasta 3 pontos de ki para conjurar bola de fogo. Forma de Névoa. Uma névoa rodopiante envolve seu corpo e você se funde a ela, tornando-se uma nuvem. Você pode gastar 3 pontos de ki para conjurar forma gasosa, direcionando a si mesmo. Um com as Marés. Você estende seu ki e se torna um com a água. Você gasta 2 pontos de ki como uma ação para ganhar adaptações subaquáticas por 8 horas. Enquanto essa habilidade estiver ativa, você pode respirar normalmente debaixo d'água, ganha uma velocidade de natação igual à sua velocidade de caminhada e adquire Visão às Cegas com um raio de 18 metros enquanto estiver debaixo d'água. DISCIPLINAS ELEMENTARES DE 11º NÍVEL ● Avatar dos Elementos. Como uma demonstração máxima de seu domínio sobre os elementos, você pode gastar 7 pontos de ki como uma ação para fazer com que os elementos da terra, fogo, ar e água formem uma esfera protetora ao redor de seu corpo, concedendo múltiplos benefícios por 1 minuto. Enquanto esta habilidade estiver ativa, você ganha resistência a dano contundente, perfurante, cortante, frio, fogo, elétrico e trovejante. Você também ganha uma velocidade de escavação, voo e natação igual à sua velocidade de movimento. Por fim, você pode usar qualquer uma das seguintes habilidades como uma ação bônus: ○ Você cria um pequeno terremoto no chão em um raio de 4,5 m ao seu redor. Cada criatura nessa área deve fazer um teste de resistência de Destreza. Em caso de falha, a criatura sofre 1d6 de dano contundente e é derrubada no chão. ○ Você cria uma linha de fogo de 4,5 metros de comprimento e 1,5 metros de largura, estendendo-se de você na direção que escolher. Cada criatura na linha deve fazer um teste de resistência de Destreza. Uma criatura sofre 3d6 de dano de fogo se falhar, ou metade desse dano em caso de sucesso. ○ Você cria um cubo de 4,5 m de ventos rodopiantes centrado em um ponto que você possa ver dentro de 18 m de você. Cada criatura nessa área deve fazer um teste de resistência de Constituição. Uma criatura sofre 1d10 de dano contundente em caso de falha, ou metade do dano em caso de sucesso. Se uma criatura de tamanho Grande ou menor falhar no teste, ela também é empurrada até 3 m para longe do centro do cubo. ○ Você cria um cone de 4,5 m de estilhaços de gelo estendendo-se de sua mão em uma direção que escolher. Cada criatura no cone deve fazer um teste de resistência de Constituição. Uma criatura sofre 2d6 de dano de frio em caso de falha, ou metade do dano em caso de sucesso. Uma criatura que falhar no teste tem sua velocidade reduzida pela metade até o início do seu próximo turno. ● Sopro do Inverno. Você inala profundamente e exala, lançando um cone de ar gelado à sua frente que congela tudo em seu caminho. Você pode gastar 4 pontos de ki para conjurar cone de frio. ● Onda de Terra Rolante. O chão treme e emite um estrondo baixo enquanto uma parede de pedra irrompe. Você pode gastar 4 pontos de ki para conjurar muralha de pedra. *Magias Não Descritas no Livro do Jogador:"
   },
   {
    "nome": "Lufada",
    "nivel": 3,
    "texto": "truque de transmutação. Tempo De Conjuração: 1 ação Alcance: 90 metros Componentes: V S. Duração: instantâneo Você controla o ar de forma rápida afim de realizar um dos seguintes efeitos: ● Uma criatura Média ou menor que você escolher deve ser bem sucedida num teste de resistência de Força ou será afastada 1,5 metro de você. ● Você cria uma pequena rajada de ar capaz de mover um objeto que não esteja sendo segurado nem carregado e que não pese mais de 2,5 quilos. O objeto é afastado 3 metros de você. Ele não é empurrado com força suficiente para causar dano. ● Você cria um efeito sensorial inofensivo usando o ar, como fazer folhas farfalharem, ventos fecharem persianas ou suas roupas balançarem com uma brisa. Fonte: Guia de Xanathar para tudo pg 157"
   },
   {
    "nome": "Moldar Água",
    "nivel": 3,
    "texto": "truque de transmutação Tempo De Conjuração: 1 ação Alcance: 9 metros. Componentes: S Duração: especial Você escolhe uma área de água que você possa ver, dentro do alcance, e que caiba num cubo de 1,5 metro. Você manipula-a de uma das seguintes maneiras: ● Você move instantaneamente ou, de alguma outra forma, muda o curso da água como você ordenar, até 1,5 metro em qualquer direção. Esse movimento não tem força suficiente para causar dano. ● Você faz com que a água forme formas simples e se anime como você ordena. Essa mudança dura por 1 hora. ● Você muda a cor ou opacidade da água. A água deve ser modificada da mesma forma por inteiro. Essa mudança dura por 1 hora. ● Você congela a água, considerando que não haja criaturas nela. A água descongela em 1 hora. Se você conjurar essa magia diversas vezes, você pode ter até dois dos seus efeitos não-instantâneos ativos ao mesmo tempo, e você pode dissipar um efeito desses com uma ação. Fonte: Guia de Xanathar para tudo pg 164"
   },
   {
    "nome": "Moldar Terra",
    "nivel": 3,
    "texto": "truque de transmutação Tempo De Conjuração: 1 ação Alcance: 9 metros. Componentes: S Duração: especial Você escolhe uma porção de detritos ou pedra que você possa ver, dentro do alcance, e que caiba num cubo de 1,5 metros. Você manipula-a de uma das seguintes maneiras: ● Se você afetar uma área de terra solta, você pode escava-la instantaneamente, movendo-a pelo solo e depositando-a a 1,5 metro de distância. Esse movimento não tem força suficiente para causar dano. ● Você faz com que formas, cores ou ambos apareçam na terra ou pedra, escrevendo palavras, criando imagens ou moldando padrões. As mudanças duram por 1 hora. ● Se a terra ou pedra que você afetou estiver no solo, você faz com que ele se torne terreno difícil. Alternativamente, você pode fazer com que solo se torne terreno normal, caso ele já seja terreno difícil. Essa mudança dura por 1 hora. Se você conjurar essa magia diversas vezes, você pode ter até dois dos seus efeitos não-instantâneos ativos ao mesmo tempo, e você pode dissipar um efeito desses com uma ação. Fonte: Guia de Xanathar para tudo pg 162. Antecedentes"
   }
  ]
 },
 "magias": [
  {
   "nome": "Abraço De Liara",
   "nivel": 4,
   "escola": "Evocação",
   "classes": "Clérigos, Druidas, Feiticeiros e Magos",
   "texto": "4° nível de Evocação Conjuradores: Clérigos, Druidas, Feiticeiros e Magos. Tempo de Conjuração: 1 ação Alcance: 36 metros Componentes: V, S, M (Pó de prata fria com valor de, no mínimo, 200 po) Duração: especial. Você pode sepultar a criatura alvo em gelo. Quando conjurar essa magia, a criatura alvo que você pode ver dentro do alcance deve fazer um teste de resistência de Constituição, a criatura pode escolher falhar neste teste, em caso de falha, a mesma ganha 50 pontos de vida temporários e não pode receber pontos de vida temporários de qualquer outra forma. A criatura ganha vulnerabilidade a danos de fogo, sua velocidade é reduzida para 0 e se torna incapacitada. Esses efeitos duram enquanto a criatura possuir pontos de vida temporários. No começo de cada um dos turnos da criatura afetada, a mesma deve realizar um teste de resistência de força, perdendo 20 pontos de vida temporários em caso de sucesso, ou metade disso em caso de falha. Em Níveis Superiores. Se você conjurar essa magia usando um espaço de magia de 5° nível ou superior, a vida temporária concedida por essa magia aumenta em 25 para cada nível de espaço acima do 4°."
  },
  {
   "nome": "Areia Movediça",
   "nivel": 2,
   "escola": "transmutação",
   "classes": "Druidas, Feiticeiros, Guardiões e Magos",
   "texto": "2° nível de transmutação. Conjuradores: Druidas, Feiticeiros, Guardiões e Magos. Tempo de Conjuração: 1 ação Alcance: 18 metros Componentes: V, S, M (Um saco de areia do deserto morto) Duração: Concentração, até 1 minuto. Você aponta para um espaço de terra, pedra ou areia, o espaço selecionado e toda área a 1,5 metros do ponto se torna areia movediça. Areia Movediça é considerada terreno difícil. Toda vez que uma criatura grande ou menor entrar pela primeira vez na área, ou terminar seu turno nela, essa criatura deve realizar um teste de resistência de Força, se tornando Impedido em caso de falha. Uma criatura Impedida pela magia pode gastar sua ação em cada um dos seus turnos para repetir o teste de resistência, encerrando o efeito sobre si em caso de sucesso."
  },
  {
   "nome": "Catatonia",
   "nivel": 4,
   "escola": "Necromancia",
   "classes": "Bardos, Feiticeiros e Magos",
   "texto": "4° nível de Necromancia Conjuradores: Bardos, Feiticeiros e Magos. Tempo de Conjuração: 1 ação Alcance: 18 metros Componentes: V, S, M (Pó de uma pedra de mármore esmagada valendo, no mínimo, 100 po que é consumida durante a conjuração) Duração: Especial. Usando de energia necromântica, você induz a criatura a um estado catatônico que não deve ser interrompido. Escolha um humanoide que você possa ver dentro do alcance, o alvo deve realizar um teste de resistência de constituição, caso falhe, o mesmo recebe 5d10 de dano necrótico e fica atordoado durante a duração da magia, o mesmo recebe metade do dano em caso de sucesso, não se torna atordoado e a magia se encerra. No começo do turno da criatura afetada, a mesma recebe 1d10 de dano necrótico, ao final de seu turno a mesma pode repetir o teste de resistência de constituição encerrando a magia sobre si em caso de sucesso. Caso a criatura afetada seja alvo de um ataque ou uma magia diferente que a afete, a magia se encerra sobre ela. O dono do ataque ou conjurador, que fez a magia se encerrar desta forma, passa a ser afetado por essa magia. Em Níveis Superiores. Se você conjurar essa magia usando um espaço de magia de 6° nível ou superior, a criatura afetada tem desvantagens em todos os testes de resistência de constituição feitos enquanto afetado pela magia."
  },
  {
   "nome": "Escudo Inquebrável De Vargoth",
   "nivel": 2,
   "escola": "Abjuração",
   "classes": "Magos e Paladinos",
   "texto": "2° nível de Abjuração Conjuradores: Magos e Paladinos. Tempo de Conjuração: 1 ação bônus Alcance: Pessoal Componentes: V, S, M (Um escudo que com valor de ao menos 10 po) Duração: 1 minuto Você imbuí o ar ao seu redor com energia protetiva designando seus aliados dignos. Quando conjurar essa magia, escolha até duas outras criaturas que você possa ver. Você e as criaturas escolhidas que estiverem a até 3 metros de você recebem +1 em suas Classes de Armaduras. …. Em Níveis Superiores. Se você conjurar essa magia usando um espaço de 3° nível ou superior, você pode escolher 1 criatura adicional para cada nível de espaço acima do 2°."
  },
  {
   "nome": "Livros Falantes De Raz’Kal",
   "nivel": 1,
   "escola": "Adivinhação",
   "classes": "Bardos, Bruxos e Magos",
   "texto": "1° nível de Adivinhação (Ritual) Conjuradores: Bardos, Bruxos e Magos. Tempo de Conjuração: 1 ação Alcance: toque Componentes: V, S, M (Um livro) Duração: Até 8 horas. Você toca em um livro que tenha mensagens escritas, que será lido pela magia. Quando conjurar essa magia, você precisa estar em contato com o livro, que terá todo seu conteúdo lido em voz alta, com a voz do conjurador. A magia pode começar a ler de qualquer ponto do texto em questão. Se você conhecer o idioma no qual o livro está escrito, é possível escolher o idioma que ele será lido, você precisa conhecer o novo idioma. Você pode escolher que a magia não leia o conteúdo em voz alta, desta forma apenas o conjurador ouvirá o conteúdo que está sendo recitado pela magia. Quando recitada desta forma, você ouve a voz de Razkal em sua mente lendo o texto Você pode interromper a magia a qualquer momento, sem nenhuma ação necessária."
  },
  {
   "nome": "Manto De Elementos",
   "nivel": 4,
   "escola": "Evocação",
   "classes": "Magos e Feiticeiros",
   "texto": "4° nível de Evocação. Conjuradores: Magos e Feiticeiros Tempo de Conjuração: 1 Ação Alcance: Pessoal Componentes: V, S, M (Um braseiro de cobre e pó de uma criatura que tenha morrida por ação de um elemento) Duração: Concentração, até 1 minuto Você imbuí seu corpo em um manto ofuscante de elementos primitivos. Quando conjurar esta magia, escolha um dos seguintes tipos de dano: Ácido, Elétrico, Fogo, Frio ou Trovejante. Quando conjurar esta magia, todas as criaturas em um círculo de 3 metros de raio centrado em você devem realizar um teste de resistência de Destreza, recebendo 5d6 de dano do tipo escolhido em caso de falha, ou metade em um sucesso. Quando uma criatura entrar na área pela primeira vez em seu turno, ou terminar seu turno nela, essa deve realizar um teste de resistência de Destreza, recebendo 2d6 de dano do tipo escolhido em caso de falha, ou metade em um sucesso. Enquanto sob o efeito da magia, o conjurador recebe +1 em sua Classe de Armadura. Em Níveis Superiores. Se você conjurar essa magia usando um espaço de magia de 5° nível ou superior, todo dano causado pela magia aumenta em 1d6 para cada nível de espaço acima do 4°."
  },
  {
   "nome": "Pesadelos De Raz’Kal",
   "nivel": 8,
   "escola": "Ilusão",
   "classes": "ver descrição",
   "texto": "8° nível de Ilusão Tempo de Conjuração: 1 ação Alcance: Pessoal (12 metros) Componentes: V, S, M (Coração de Um Dragão Verde ) Duração: Concentração, até 10 minutos; Você projeta a visão da morte de cada criatura que o veja, perturbando até as profundezas de sua alma. Cada criatura em um cone de 12 metros deve ter sucesso em uma salvaguarda de Sabedoria ou se tornará amedrontada por você pela duração. Enquanto amedrontada desta forma, a criatura tem vulnerabilidade a todos os danos que você causaria e não pode recuperar pontos de vida. Uma criatura que receba dano pode realizar uma salvaguarda de Sabedoria, encerrando o efeito da magia em si em caso de sucesso."
  },
  {
   "nome": "Rito Da Passagem",
   "nivel": 2,
   "escola": "Necromancia",
   "classes": "Clérigos e Magos",
   "texto": "2° nível de Necromancia Conjuradores: Clérigos e Magos. Tempo de Conjuração: 1 Ação Alcance: 9 metros Componentes: V, S, M (Ossos de um humanóide) Duração: Instantâneo Você preenche o ar de energia necromântica, fortalecendo mortos-vivos e danificando os vivos. Escolha até 2 criaturas diferentes. Criaturas não morto-vivos devem realizar uma salvaguarda de constituição, recebendo 2d10 de dano necrótico em caso de falha, ou metade deste dano em um sucesso. Mortos-Vivos afetados por essa magia, em vez disso, recuperam pontos de vida igual à metade do dano que seria causado mais o seu modificador de conjuração. Em Níveis Superiores. Se você conjurar essa magia usando um espaço de magia de 3° nível ou superior, você pode escolher alvos adicionais até um alvo adicional dentro do alcance para cada espaço de magia acima do 2° além disso, a magia causa 1d10 de dano necrótico extra para cada espaço de magia gasto acima do 2°."
  },
  {
   "nome": "Vínculo De Norb",
   "nivel": 2,
   "escola": "Necromancia",
   "classes": "Clérigos e Magos",
   "texto": "2° nível de Necromancia Conjuradores: Clérigos e Magos. Tempo de Conjuração: 1 ação Alcance: 18 metros. Componentes: V, S, M (um anel de prata valendo, no mínimo, 5 po) Duração: Concentração, até 10 minutos. Você cria um vínculo com um morto-vivo curando a si mesmo com a vitalidade que aquele corpo não precisa mais. Quando você conjurar essa magia escolha um morto-vivo dentro do alcance, o mesmo deve realizar um teste de resistência de carisma. Se o alvo tiver Inteligência 8 ou superior, ele terá vantagem no teste de resistência. Se ele fracassar no teste de resistência e tiver Inteligência 12 ou superior, ele poderá repetir o teste de resistência ao final de cada um de seus turnos, no entanto, se você o reanimou usando uma magia como Animar Mortos, ou magias similares, o mesmo falha automaticamente. Alvos que falharem no teste são vinculados a você, toda vez que o morto-vivo afetado receber dano, você recebe pontos de vida igual a metade do dano recebido pelo morto-vivo, não podendo ultrapassar metade da vida máxima do alvo vinculado em uma única rodada. Caso todos os alvos vinculados sejam reduzidos a 0 pontos de vida, a magia se encerra. Em Níveis Superiores. Se você conjurar essa magia usando de um espaço de magia de nível 3° ou superior, você pode dar alvo em um morto-vivo adicional para cada nível de espaço acima do 2°. Os mortos-vivos precisam estar a até no máximo de 18 metros de distância um do outro quando você os alvejar"
  },
  {
   "nome": "Visão De Guarnição",
   "nivel": 3,
   "escola": "Abjuração",
   "classes": "Mago, Guardião e Paladino",
   "texto": "3° nível de Abjuração Conjuradores: Mago, Guardião e Paladino Tempo de Conjuração: 1 ação Alcance: Pessoal Componentes: V, S. Duração: Concentração, Até 10 minutos Uma aura de energia protetiva emana de você em uma aura de 4,5 metros de raio, a aura se move mantendo-se centrada em você. Até a magia terminar, Todas as criaturas não-hostis na aura (incluindo você) possuem vantagem em testes de Sabedoria (percepção), além disso a Percepção Passiva das criaturas afetadas pela aura aumenta em +5 e criaturas hostis não recebem vantagens em suas jogadas de ataque como resultado não estarem sendo vistas em relação a criaturas afetadas por essa magia."
  }
 ]
};
