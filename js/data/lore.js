/**
 * Resumos de lore de Aedrim para as raças e classes (mostrados ao selecionar no assistente).
 * Fonte: documento "AEDRIM: Mundo, Deuses e Histórias" (versão de 26/12). Os textos são resumos curtos do
 * documento; raças que ainda não têm lore escrita mostram o aviso LORE_PENDENTE. As classes têm um
 * resumo do papel no mundo e no grupo.
 * Para escrever uma nova, basta acrescentar o id aqui com uma lista de parágrafos.
 * LORE.aventura guarda a seção "<Raça> como Aventureiros" do documento: um parágrafo curto com
 * perguntas para ajudar a pensar em como o personagem virou aventureiro (aparece em destaque).
 */
window.LORE_PENDENTE = 'Não escrevi ainda ;-; Mais informações em breve...';
window.LORE = {
  racas: {
    croaxar: [
      'Anfíbios que lembram sapos e rãs, os Croaxares têm uma das ligações mais antigas com o Pântano de Sangue e vivem em regiões úmidas e florestas tropicais. Os Pequenos Coloridos têm pele viscosa de cores únicas e podem cobri-la com veneno; os Grandes Marrons são largos, de pele seca e língua ainda mais forte.',
      'São solitários e distantes: amor, raiva e afeição são para eles mais conceitos do que sentimentos. Muitos vivem como mercadores errantes, vasculhando pântanos e ruínas atrás de bugigangas para oferecer a viajantes.'
    ],
    constructo: [
      'Os Constructos Menores nascem da fusão de energia arcana com pedra, metal ou argila, com fragmentos de alma entrelaçados no corpo. O mago Loner Thalamar foi o pioneiro no estudo dessas criações. Despertam com apenas vislumbres de quem foram, e o material de que são feitos muda sua aparência e o fluxo da magia que os anima.',
      'Servem como ajudantes em laboratórios, guardiões de templos e trabalhadores de minas e forjas. Alguns, livres após a morte de seus mestres, tornam-se aventureiros em busca do próprio propósito.'
    ],
    eco: [
      'Descendentes de humanos, os Ecos tiveram a identidade roubada pelo Senhor Oculto (Gothgen): no lugar do rosto cresce uma máscara de vidro, e a própria voz se foi, de modo que só falam imitando vozes que já ouviram. São a raça humanoide mais jovem do mundo.',
      'Tímidos, desconfiados e vistos como ladrões de segredos, vivem à margem, em ruínas, templos abandonados ou guildas de ladrões. Alguns buscam uma cura para a maldição; outros tentam provar que são mais do que homens sem face.'
    ],
    felindrum: [
      'Humanoides de traços felinos, com pelagem, garras retráteis e feições de leões, tigres, panteras ou onças. Surgiram de forma dispersa em lugares onde o véu entre o mundo material e outras forças era tênue, onde grandes felinos despertaram consciência, forma humanoide e linguagem, talvez por obra de espíritos e feéricos.',
      'Vindos em sua maioria do norte frio, espalharam-se por Aedrim em clãs e hoje vivem entre outros povos. Alguns ainda mostram instintos mais selvagens ou uma sensibilidade incomum a forças além do mundo material.'
    ],
    golias: [
      'Os golias descendem dos antigos gigantes, os menores entre o povo gigante, e vêm das montanhas de Aedrim. Não têm pelos; a pele varia entre tons de pedra acinzentada, branca e terrosa, a esclera é mais escura que a dos humanos e a pele grossa os protege do frio. Chegam a 2,8 m na fase adulta (2,5 m em média). Usam roupas curtas e práticas, e as tatuagens, feitas pelo mais velho da tribo, marcam objetivos alcançados.',
      'Competitivos, nômades e amantes de aventura, vivem pelas conquistas, sobretudo as de força: além do nome de origem gigante, na Língua dos Montes, ganham apelidos como Pedra, Rochedo, Huggins ou Urso. A religião pesa pouco, mas os caminhantes dos Sussurros pedem a Sig que os guie pelas montanhas, outros seguem Imae na caça, e algumas tribos mantêm templos antigos livres de predadores.'
    ],
    hobgoblin: [
      'Originários de Yukovia, os hobgoblins têm pele em tons de vermelho, do bordô ao carmesim, ou preta e até azul; cabelos escuros que crescem rápido, barba pelas laterais do rosto, orelhas e dentes pontudos. No norte de Aedrim muitas vezes são confundidos com orcs. Depois do período das navegações passaram a se estabelecer em vilas e cidades do continente.',
      'Honra e glória os definem. Treinados desde a infância pelo clã, ficaram conhecidos como espadas contratadas, e o imperador de Yukovia sempre veio de seus clãs. Vivem divididos entre o desejo e o dever para com o clã, o senhor e a família; os que deixam a honra para trás cortam ou raspam o cabelo e são chamados de "Oni".'
    ],
    kobold: [
      'Pequenos humanoides reptilianos criados por dragões antigos, por meio de rituais poderosíssimos, para servi-los. Com o passar de milênios espalharam-se por conta própria, e hoje raríssimos dragões ainda sabem repetir esses rituais.',
      'Vivem em clãs coletivos em cavernas, minas e ruínas, atraídos quase por instinto a covis e lugares marcados pela magia dracônica. Preferem armadilhas e emboscadas a confrontos diretos: para eles, covardia é prudência.'
    ],
    'meia-liga': [
      'Um dos primeiros povos humanoides a caminhar pelo mundo, outrora chamados de "gnomos". Pequenos, de aparência jovial e pés largos que raramente usam sapatos, são curiosos, acolhedores e abertos ao novo.',
      'Em vez de erguer muros, entrelaçaram sua identidade à de outros povos, aprendendo idiomas e costumes e formando clãs dentro de culturas maiores. Amam festas, comida, fumo, danças e cantos, e nunca perdem o senso de comunidade.'
    ],
    'meio-celestial': [
      'Descendentes de humanos que fizeram pactos com celestiais ou receberam bênçãos divinas, diretamente de anjos ou de celestiais caídos. Carregam uma luta constante entre a missão divina e o desejo pessoal, entre a luz e a escuridão.',
      'As Almas Radiantes têm pele de tons humanos, bronze ou dourado e olhos brancos, prateados ou dourados; as Almas Escuras têm pele cinza ou quase negra e olhos opacos, do preto ao roxo. Costumam vestir os símbolos de seus deuses.'
    ],
    'meio-dragao': [
      'Os clãs de meio-dragões nasceram nas antigas guerras dracônicas: dragões anciões capturavam mortais e os remodelavam com rituais para que fossem seus soldados, generais e executores. As escamas herdam as cores e características dos dragões que lhes deram origem e são, para muitos, símbolo de identidade, orgulho ou vergonha.',
      'Apesar da aparência, são mamíferos e se reproduzem naturalmente; há muito deixaram de depender dos rituais e se tornaram um povo próprio. Alguns seguem as tradições dos antigos mestres, outros as rejeitam.'
    ],
    lacertilio: [
      'Humanoides reptilianos entre os povos mais antigos de Aedrim, nascidos no Pântano de Sangue e em outras regiões úmidas dos primórdios. Suas escamas e formas variam entre indivíduos, lembrando cobras, camaleões ou crocodilos, e nadam e ficam submersos com facilidade.',
      'Na Segunda Era, o Extermínio do Pântano de Sangue, conduzido por hordas de orcs sob um general acorrentado, dizimou seu povo. Os sobreviventes se dispersaram em pequenas comunidades, muitas vezes nômades, com lealdade intensa aos poucos que restaram.'
    ],
    'sangue-de-fogo': [
      'Os Sangue de Fogo carregam no sangue a maldição de ancestrais que buscaram poder onde nenhum mortal deveria pisar, e uma ligação com os planos exteriores. Vivem à margem, cercados de preconceito, desconfiança e presságios sombrios.',
      'Alguns abraçam a herança e usam seus dons para conquistar poder e respeito; outros a rejeitam e tentam provar que são mais do que o sangue que corre em suas veias.'
    ],
    vampiro: [
      'Os Vampiros Sangue Impuro são pessoas que, após a morte, foram reanimadas por um vampiro verdadeiro, numa transformação incompleta. Não têm a imortalidade nem o poder de seus criadores e, livres quando o mestre morre ou os liberta, vagam em busca de propósito.',
      'A sede de sangue nunca vai embora. O sol não os queima, mas os enfraquece. Pálidos, de olhos escuros e presas longas, são caçados por sua própria existência, presos entre o mundo dos vivos e a escuridão da morte.'
    ]
  },
  // Raças: seção "<Raça> como Aventureiros" do documento (perguntas para criar a história).
  aventura: {
    croaxar:
      'Solitários e acostumados a vagar por pântanos e ruínas, muitos croaxares já levam uma vida de aventura sem chamá-la assim. Como você lida com sentimentos que, para você, são mais conceitos do que emoções? Você vive como mercador errante? Qual foi a bugiganga mais valiosa que já encontrou? O que te faz seguir na companhia de outros, sendo de um povo que prefere a distância?',
    constructo:
      'Despertos com apenas vislumbres de quem foram, os constructos que se aventuram costumam buscar o próprio propósito depois de libertos de seus mestres. De que material você é feito, e como isso muda sua aparência? Quem te criou, e o que aconteceu com essa pessoa? Que fragmentos da alma antiga ainda aparecem em você como memórias, hábitos ou nomes? Você busca descobrir quem foi ou prefere construir alguém novo?',
    eco:
      'Sem rosto e sem voz própria, os ecos vivem à margem, e a aventura muitas vezes é a única forma de serem vistos como algo além de ladrões de segredos. Quando e como a maldição do Senhor Oculto te alcançou? Quais vozes você mais imita, e de quem elas são? Você busca uma cura para a maldição, ou aprendeu a viver com ela? O que você faria para provar que é mais do que um homem sem face?',
    felindrum:
      'Espalhados por Aedrim em clãs e vivendo entre outros povos, os felindrum carregam instintos que nem sempre combinam com a vida nas cidades. Você se parece com qual grande felino? Seu clã ainda vive no norte frio, ou você cresceu longe dele? Seus instintos selvagens ou sua sensibilidade a forças além do mundo material já te colocaram em problemas? O que te chama para longe de casa: a caça, a curiosidade ou algo que só você sente?',
    golias:
      'Para um golias, a aventura é quase um chamado natural de sua cultura. Você pode ter vindo de uma tribo nômade ou de uma das que se estabeleceram em meio à civilização. Você cresceu dentro da sua cultura? Qual é o seu nome de nascimento e qual nome você conquistou? Ou ainda não conquistou? Qual foi o seu maior ato de força até agora? Alguém da tribo duvida dele? Você está se aventurando pela sua família ou por si mesmo?',
    hobgoblin:
      'Após as navegações e a construção de novos barcos, a migração de muitos hobgoblins espalhou membros da raça por todo o continente. Pense em um nome de família ou de clã: qual é a relação do seu hobgoblin com ele? É uma relação de honra, em que ele busca engrandecer esse nome, ou ele o rejeita e tenta viver a própria vida? Que tipo de vida ele levou até aqui? Talvez tenha rejeitado as expectativas depositadas sobre ele. Pense em como o seu personagem vê a aventura: é uma questão de honra ou de desejo?',
    kobold:
      'Criados para servir dragões e acostumados à vida em clã, os kobolds que se aventuram longe dos seus são raros, e quase sempre têm um bom motivo. Você saiu do clã por escolha, por exílio ou por ser o único sobrevivente? Seu povo ainda serve algum dragão? O que você pensa dele? Qual foi a armadilha mais engenhosa que você já montou? Para você, a covardia é prudência; o que te faria enfrentar algo de frente?',
    'meia-liga':
      'Curiosos e abertos ao novo, os meia-ligas costumam se aventurar pelo simples prazer de conhecer outros povos, idiomas e costumes. Em qual cultura maior o seu clã se entrelaçou, e o que você herdou dela? Qual idioma ou costume você mais gosta de ter aprendido? Do que você sente mais falta de casa: as festas, a comida ou as canções? Como você mantém o senso de comunidade longe dos seus?',
    'meio-celestial':
      'Divididos entre a missão divina e o desejo pessoal, os meio-celestiais encontram na aventura o lugar onde essa luta interna se torna real. Seus ancestrais fizeram um pacto ou receberam uma bênção? De qual celestial ela veio, e ele caiu? Que deus você carrega nos seus símbolos, e você o segue de verdade? Quando a missão e o seu desejo entram em conflito, qual dos dois costuma vencer?',
    'meio-dragao':
      'Herdeiros dos clãs moldados para servir nas antigas guerras dracônicas, os meio-dragões carregam nas escamas uma história que outros reconhecem à primeira vista. De qual dragão vem a linhagem do seu clã, e que cor têm suas escamas? Elas são motivo de orgulho, de identidade ou de vergonha para você? Seu clã segue as tradições dos antigos mestres ou as rejeita, e você concorda com isso? O que você quer construir que não dependa do seu sangue?',
    lacertilio:
      'Desde o Extermínio do Pântano de Sangue, os lacertílios vivem dispersos em pequenas comunidades, e muitos se aventuram por necessidade, vingança ou para proteger os poucos que restaram. Você ou sua comunidade é nômade ou se fixou em algum lugar? A quem você é leal, e o que faria por essas pessoas?',
    'sangue-de-fogo':
      'Cercados de preconceito e presságios sombrios, os sangue de fogo raramente encontram um lugar onde sejam bem-vindos, e a estrada costuma ser mais gentil do que as cidades. Que ancestral buscou poder onde nenhum mortal deveria pisar, e o que ele encontrou? Como a ligação com os planos exteriores se manifesta em você? Você abraça sua herança ou tenta provar que é mais do que o sangue que corre em suas veias? Quem foi a primeira pessoa a confiar em você?',
    vampiro:
      'Livres após a morte ou a libertação de seus mestres, os vampiros sangue impuro vagam em busca de propósito, presos entre os vivos e a escuridão da morte. Quem era você antes de morrer, e quanto disso ainda lembra? Quem te reanimou? Seu mestre morreu ou te libertou, e ele ainda te procura? Como você lida com a sede de sangue sem se tornar o monstro que te caçam por ser? Existe alguém da sua vida antiga que ainda sabe que você existe?'
  },
  // Classes: resumo do papel no mundo e no grupo (quem são e o que fazem em geral).
  // Só o Bruxo tem lore própria no documento de Aedrim; os outros são resumos gerais da classe.
  classes: {
    barbaro: [
      'Guerreiros movidos por uma fúria quase primitiva, os bárbaros costumam vir de tribos e povos das terras selvagens, longe das cidades. Para eles a força vem de dentro: da raiva, dos espíritos ancestrais ou da própria natureza.',
      'No grupo, são a linha de frente: aguentam muito dano, batem forte e protegem os aliados mais frágeis ficando no caminho dos inimigos. Fora do combate, ajudam com força bruta, sobrevivência e instinto.'
    ],
    bardo: [
      'Artistas, contadores de histórias e eruditos itinerantes, os bardos acreditam que o mundo foi feito de palavras e música, e usam esse poder para conjurar magia. Viajam de taverna em corte guardando lendas, segredos e boatos.',
      'No grupo, são o apoio versátil: inspiram os aliados, curam, controlam inimigos com magias e resolvem conversas difíceis. Aprendem um pouco de tudo, o que os torna bons em quase qualquer perícia.'
    ],
    bruxo: [
      'Em Aedrim, os bruxos fizeram pactos e, estudando-os em busca de brechas, status e mais benefícios em seus contratos, aprenderam a conjurar com a Inteligência em vez do Carisma.',
      'São pessoas que trocaram algo por poder com um patrono sobrenatural (uma fada, um corruptor, uma entidade antiga) e vivem com as consequências desse acordo. No grupo, são conjuradores ofensivos de poucos espaços de magia que voltam num descanso curto, com truques fortes (como a Rajada Mística) e invocações que mudam seu jeito de lutar.'
    ],
    clerigo: [
      'Intermediários entre os deuses e os mortais, os clérigos recebem magia pela fé e pela devoção a uma divindade. Podem ser sacerdotes de templo, missionários ou guerreiros santos, mas carregam sempre a vontade do seu deus.',
      'No grupo, são o principal curandeiro e protetor: curam, removem maldições, abençoam os aliados e enfrentam mortos-vivos. Conforme o domínio, também podem lutar de armadura pesada na linha de frente ou causar muito dano com magia.'
    ],
    druida: [
      'Guardiões do equilíbrio natural, os druidas tiram magia da própria natureza: das florestas, dos pântanos, das montanhas e dos animais. Costumam viver em círculos isolados e desconfiam de cidades e da exploração da terra.',
      'No grupo, são conjuradores versáteis: curam, controlam o campo de batalha com plantas e elementos e podem assumir a forma de animais para explorar, espionar ou lutar.'
    ],
    feiticeiro: [
      'Os feiticeiros não estudam magia: nascem com ela no sangue, herança de um ancestral dracônico, de um evento mágico ou de pura sorte do caos. O poder é parte de quem são, e nem sempre é fácil de controlar.',
      'No grupo, são conjuradores ofensivos de poucas magias conhecidas, mas que podem moldá-las com a Metamagia: mais longe, mais fortes, em dois alvos ou em silêncio. São a artilharia mágica da equipe.'
    ],
    guardiao: [
      'Em Aedrim, o Guardião é o patrulheiro retrabalhado: batedores e caçadores que vivem nas fronteiras do mundo civilizado, estudando os inimigos que ameaçam as estradas, as vilas e as terras selvagens.',
      'No grupo, são o guia e o rastreador: encontram caminhos, seguem pistas e lutam bem à distância ou com duas armas. Têm um pouco de magia da natureza e, conforme o caminho, podem ter um companheiro animal.'
    ],
    guerreiro: [
      'Soldados, mercenários, cavaleiros e campeões de arena: os guerreiros são mestres das armas e das armaduras, treinados para qualquer tipo de combate. A habilidade deles vem da disciplina e da experiência, não da magia.',
      'No grupo, são a base da linha de frente: muitos ataques por turno, resistência e flexibilidade para usar qualquer arma ou armadura. Conforme o arquétipo, ganham manobras táticas ou até um pouco de magia arcana.'
    ],
    ladino: [
      'Ladrões, espiões, assassinos e caçadores de tesouros: os ladinos vivem da astúcia, da furtividade e da precisão. Podem estar tanto nas guildas e becos das cidades quanto explorando ruínas cheias de armadilhas.',
      'No grupo, são o especialista: abrem fechaduras, desarmam armadilhas, se esgueiram e enganam. Em combate, acertam pontos fracos com o Ataque Furtivo e escapam do perigo com agilidade.'
    ],
    mago: [
      'Estudiosos da magia arcana, os magos aprendem a conjurar por anos de estudo, experimentos e leitura de tomos antigos. Guardam as magias num grimório, que é o bem mais precioso que possuem.',
      'No grupo, são o conjurador com a maior variedade de magias: controlam o campo de batalha, causam dano em área, resolvem problemas com rituais e conhecem muito sobre história e arcanismo. São frágeis e preferem ficar longe da linha de frente.'
    ],
    monge: [
      'Em Aedrim, o monge foi retrabalhado. São lutadores que treinam o corpo e a mente em mosteiros e tradições marciais, canalizando a energia interior (o ki) para golpes rápidos e feitos sobre-humanos.',
      'No grupo, são combatentes ágeis: muitos golpes desarmados ou com armas de monge, grande mobilidade e defesa sem armadura. Avançam rápido pelo campo de batalha para atingir alvos difíceis e atordoar inimigos.'
    ],
    paladino: [
      'Guerreiros sagrados ligados a um juramento, os paladinos tiram poder da força da própria promessa: proteger, vingar ou preservar a luz do mundo. Quebrar o juramento tem consequências graves.',
      'No grupo, unem linha de frente e apoio: usam armadura pesada, causam muito dano com a Destruição Divina, curam pela imposição das mãos e protegem os aliados próximos com suas auras.'
    ],
    artifice: [
      'Inventores e engenheiros da magia, os artífices canalizam poder arcano através de objetos: ferramentas, armas, poções e engenhocas. Para eles, a magia é uma técnica que pode ser construída e aperfeiçoada.',
      'No grupo, são o apoio criativo: infundem itens mágicos nos aliados, criam utensílios e, conforme a especialização, fabricam poções, armaduras arcanas, canhões elementais ou um defensor mecânico.'
    ]
  }
};
