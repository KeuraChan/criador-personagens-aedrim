/**
 * rules.js — Regras gerais usadas em todo o assistente.
 *
 * Aqui ficam as listas "de tabela" que não dependem de raça ou classe: atributos, perícias,
 * compra de pontos, idiomas de Aedrim, alinhamentos, antecedentes, regras da casa e livros extras.
 * Tudo é exposto em window.* porque o site não usa módulos (abre direto pelo arquivo, sem servidor).
 *
 * COMO EDITAR: mudar um valor aqui muda o site inteiro (ex.: o total da compra de pontos).
 */
// Os ids curtos (for, des...) são usados como chave em toda a ficha e no XML.
window.ATRIBUTOS = [
  { id: 'for', nome: 'Força' }, { id: 'des', nome: 'Destreza' }, { id: 'con', nome: 'Constituição' },
  { id: 'int', nome: 'Inteligência' }, { id: 'sab', nome: 'Sabedoria' }, { id: 'car', nome: 'Carisma' }
];

// Cada perícia e o atributo que ela usa. Lista em pares para ficar fácil de ler e editar.
window.PERICIAS = [
  ['Acrobacia', 'des'], ['Adestrar Animais', 'sab'], ['Arcanismo', 'int'], ['Atletismo', 'for'],
  ['Atuação', 'car'], ['Enganação', 'car'], ['Furtividade', 'des'], ['História', 'int'],
  ['Intimidação', 'car'], ['Intuição', 'sab'], ['Investigação', 'int'], ['Medicina', 'sab'],
  ['Natureza', 'int'], ['Percepção', 'sab'], ['Persuasão', 'car'], ['Prestidigitação', 'des'],
  ['Religião', 'int'], ['Sobrevivência', 'sab']
].map(([nome, attr]) => ({ nome, attr }));

// Compra de pontos (27 pontos, valores de 8 a 15), igual à calculadora chicken-dinner.com/5e/5e-point-buy.html
window.COMPRA_PONTOS = { total: 27, min: 8, max: 15, custo: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 } };

// Línguas de Aedrim (capítulo "Línguas de Aedrim"). Badüris é o idioma comum.
// Imperial (sul de Yukóvia) e Nortenha (norte de Yukóvia) entraram no documento de 27/12.
window.IDIOMAS = ['Badüris (Comum)', 'Língua dos Montes', 'Élfico (Arhönimön)', 'Talhar', 'Cabusiano', 'Língua Arcana',
  'Abissal', 'Druídico', 'Lamaico', 'Profundo', 'Mãos Livres', 'Sussurros da Sombra', 'Alto Celestial', 'Lunarion',
  'Erma', 'Dracônico', 'Jargão dos Ladrões', 'Imperial', 'Nortenha'];

window.ALINHAMENTOS = ['Leal e Bom', 'Neutro e Bom', 'Caótico e Bom', 'Leal e Neutro', 'Neutro', 'Caótico e Neutro', 'Leal e Mau', 'Neutro e Mau', 'Caótico e Mau'];

// Antecedentes: Livro do Jogador (2014) + Aedrim.
// pericias: fixas; periciasEscolha: {qtd, de}; idiomas: quantidade livre; po: ouro incluído no equipamento.
window.ANTECEDENTES = [
  { id: 'andarilho-pantano', nome: 'Andarilho do Pântano de Sangue', fonte: 'Aedrim', pericias: ['Investigação', 'Sobrevivência'], ferramentas: 'Kit de herbalismo', idiomas: 0,
    equipamento: 'Amuleto de proteção pantaneiro, bastão de caminhada, kit de herbalismo, roupas impermeáveis improvisadas, faca afiada, odre de água',
    moedas: { pp: 50 },
    recurso: { nome: 'Sobrevivente dos Ermos', texto: 'Encontra abrigo, água potável e plantas medicinais em pântanos e áreas úmidas. Em um descanso, com a carcaça de uma criatura Grande ou maior e uma adaga, cria um escudo, porrete, azagaia ou 1d4 setas de zarabatana ou dardos.' } },
  { id: 'descendente-aventureiros', nome: 'Descendente de Aventureiros', fonte: 'Aedrim', pericias: ['História', 'Sobrevivência'], ferramentas: '', idiomas: 1,
    equipamento: 'Anotações antigas de um ancestral (mapas incompletos), pingente ou lembrança de família, roupas de viagem, mochila com 3 bugigangas',
    moedas: { po: 23 },
    recurso: { nome: 'Herança de Jornada', texto: 'Ao chegar a uma vila, cidade ou enclave, gaste 1 hora perguntando ou citando histórias para descobrir rumores sobre ruínas, cavernas, tumbas ou criaturas lendárias da região.' } },
  { id: 'ex-companhia-negra', nome: 'Ex-Membro da Companhia Negra', fonte: 'Aedrim', pericias: [], periciasEscolha: { qtd: 2, de: ['Enganação', 'Furtividade', 'Sobrevivência'] }, ferramentas: '', idiomas: 2,
    equipamento: 'Manto preto gasto da Companhia, uma arma simples da guerra, diário de campanha com páginas rasgadas, lembrança de um companheiro perdido, roupas comuns',
    moedas: { po: 10 },
    recurso: { nome: 'Sombras da Companhia', texto: 'Veteranos e simpatizantes reconhecem a marca e oferecem abrigo, comida modesta, informações e apoio discreto. Você conhece códigos e cifras da Companhia.' } },

  { id: 'acolito', nome: 'Acólito', fonte: 'Livro do Jogador', pericias: ['Intuição', 'Religião'], ferramentas: '', idiomas: 2,
    equipamento: 'Símbolo sagrado, livro de orações ou conta de oração, 5 varetas de incenso, vestimentas, roupas comuns', moedas: { po: 15 },
    recurso: { nome: 'Abrigo dos Fiéis', texto: 'Você e seus companheiros recebem cura e cuidados gratuitos em templos da sua fé.' } },
  { id: 'artesao-guilda', nome: 'Artesão de Guilda', fonte: 'Livro do Jogador', pericias: ['Intuição', 'Persuasão'], ferramentas: 'Uma ferramenta de artesão', idiomas: 1,
    equipamento: 'Ferramentas de artesão (uma), carta de apresentação da guilda, roupas de viajante', moedas: { po: 15 },
    recurso: { nome: 'Associado da Guilda', texto: 'A guilda oferece hospedagem e apoio; taxa de 5 po por mês.' } },
  { id: 'artista', nome: 'Artista', fonte: 'Livro do Jogador', pericias: ['Acrobacia', 'Atuação'], ferramentas: 'Kit de disfarce, um instrumento musical', idiomas: 0,
    equipamento: 'Instrumento musical, presente de um admirador, fantasia', moedas: { po: 15 },
    recurso: { nome: 'Por Demanda Popular', texto: 'Encontra lugar para se apresentar em troca de hospedagem e comida modestas.' } },
  { id: 'charlatao', nome: 'Charlatão', fonte: 'Livro do Jogador', pericias: ['Enganação', 'Prestidigitação'], ferramentas: 'Kit de disfarce, kit de falsificação', idiomas: 0,
    equipamento: 'Roupas finas, kit de disfarce, ferramentas de trapaça', moedas: { po: 15 },
    recurso: { nome: 'Identidade Falsa', texto: 'Você possui uma segunda identidade com documentos e contatos.' } },
  { id: 'criminoso', nome: 'Criminoso', fonte: 'Livro do Jogador', pericias: ['Enganação', 'Furtividade'], ferramentas: 'Um tipo de kit de jogo, ferramentas de ladrão', idiomas: 0,
    equipamento: 'Pé de cabra, roupas escuras comuns com capuz', moedas: { po: 15 },
    recurso: { nome: 'Contato Criminal', texto: 'Você tem um contato confiável na rede criminosa.' } },
  { id: 'eremita', nome: 'Eremita', fonte: 'Livro do Jogador', pericias: ['Medicina', 'Religião'], ferramentas: 'Kit de herbalismo', idiomas: 1,
    equipamento: 'Estojo de pergaminhos com anotações, cobertor de inverno, roupas comuns, kit de herbalismo', moedas: { po: 5 },
    recurso: { nome: 'Descoberta', texto: 'Seu isolamento revelou uma descoberta única e importante.' } },
  { id: 'forasteiro', nome: 'Forasteiro', fonte: 'Livro do Jogador', pericias: ['Atletismo', 'Sobrevivência'], ferramentas: 'Um instrumento musical', idiomas: 1,
    equipamento: 'Bordão, armadilha de caça, troféu de animal, roupas de viajante', moedas: { po: 10 },
    recurso: { nome: 'Andarilho', texto: 'Memória excelente para mapas e geografia. Em Aedrim: ao passar no teste de Sabedoria (Sobrevivência) em áreas com comida em abundância, obtém no mínimo comida para 5 pessoas durante a viagem.' } },
  { id: 'heroi-povo', nome: 'Herói do Povo', fonte: 'Livro do Jogador', pericias: ['Adestrar Animais', 'Sobrevivência'], ferramentas: 'Uma ferramenta de artesão, veículos terrestres', idiomas: 0,
    equipamento: 'Ferramentas de artesão (uma), pá, pote de ferro, roupas comuns', moedas: { po: 10 },
    recurso: { nome: 'Hospitalidade Rústica', texto: 'O povo comum o abriga e esconde.' } },
  { id: 'marinheiro', nome: 'Marinheiro', fonte: 'Livro do Jogador', pericias: ['Atletismo', 'Percepção'], ferramentas: 'Ferramentas de navegador, veículos aquáticos', idiomas: 0,
    equipamento: 'Malagueta (porrete), 15 m de corda de seda, amuleto da sorte, roupas comuns', moedas: { po: 10 },
    recurso: { nome: 'Passagem de Navio', texto: 'Consegue passagem gratuita em navios para você e seus companheiros.' } },
  { id: 'nobre', nome: 'Nobre', fonte: 'Livro do Jogador', pericias: ['História', 'Persuasão'], ferramentas: 'Um tipo de kit de jogo', idiomas: 1,
    equipamento: 'Roupas finas, anel de sinete, pergaminho de linhagem', moedas: { po: 25 },
    recurso: { nome: 'Posição de Privilégio', texto: 'É bem recebido na alta sociedade.' } },
  { id: 'orfao', nome: 'Órfão', fonte: 'Livro do Jogador', pericias: ['Furtividade', 'Prestidigitação'], ferramentas: 'Kit de disfarce, ferramentas de ladrão', idiomas: 0,
    equipamento: 'Faca pequena, mapa da sua cidade natal, rato de estimação, lembrança dos pais, roupas comuns', moedas: { po: 10 },
    recurso: { nome: 'Segredos da Cidade', texto: 'Move-se pela cidade com o dobro da velocidade por rotas secretas.' } },
  { id: 'sabio', nome: 'Sábio', fonte: 'Livro do Jogador', pericias: ['Arcanismo', 'História'], ferramentas: '', idiomas: 2,
    equipamento: 'Vidro de tinta, pena, faca pequena, carta de um colega morto com uma pergunta sem resposta, roupas comuns', moedas: { po: 10 },
    recurso: { nome: 'Pesquisador', texto: 'Sabe onde e com quem obter informações que não conhece.' } },
  { id: 'soldado', nome: 'Soldado', fonte: 'Livro do Jogador', pericias: ['Atletismo', 'Intimidação'], ferramentas: 'Um tipo de kit de jogo, veículos terrestres', idiomas: 0,
    equipamento: 'Insígnia de patente, troféu de inimigo, kit de jogo, roupas comuns', moedas: { po: 10 },
    recurso: { nome: 'Patente Militar', texto: 'Soldados leais à sua antiga organização reconhecem sua autoridade.' } }
];

// Regras da casa de Aedrim que afetam a ficha (resumo; ver documento para o texto completo).
window.REGRAS_AEDRIM = [
  { nome: 'Criação de personagem', texto: 'Atributos por compra de pontos (27). Permitidos: Livro do Jogador, material de Aedrim e UM livro extra oficial da 5e (2014). Proibido conteúdo de livros de cenário (ex.: Silvery Barbs, de Strixhaven).' },
  { nome: 'Equipamento e Riqueza', texto: 'Comece com o equipamento do antecedente + a riqueza inicial da classe. Você NÃO recebe o equipamento inicial da classe.' },
  { nome: 'Conjuração de Pacto', texto: 'Bruxos usam Inteligência no lugar de Carisma e têm salvaguarda de Inteligência no lugar de Carisma (exceto onde a classe impõe salvaguardas de Carisma).' },
  { nome: 'Inteligência e Leitura', texto: 'Inteligência 10 ou menos: lê e escreve apenas uma língua que conheça. 8 ou menos: não lê nem escreve.' },
  { nome: 'Sobrecarga', texto: 'Até For × 2,5 kg sem penalidade; acima disso até For × 5: −3 m de deslocamento; acima de For × 5: −6 m e desvantagem em testes, ataques e salvaguardas de For, Des e Con.' },
  { nome: 'Descansos', texto: 'Descanso longo só em santuários (comida, água, segurança e calor; 8 h, 4 h para elfos, saciado). Gastar dados de vida exige que alguém use um uso de pacote de curandeiro.' },
  { nome: 'Poções', texto: 'Poções de cura podem ser usadas com ação ou ação bônus.' },
  { nome: 'Aliados Caídos', texto: 'Falhas em testes de morte persistem até o fim do combate, mesmo após ser curado. Ação: teste de Medicina (CD 8 + 3 × falhas) concede 1 sucesso.' }
];

// Livros extras OFICIAIS da 5e (2014) que não são de cenário. O jogador escolhe apenas UM por personagem.
// Livros de cenário (Eberron, Ravnica, Theros, Strixhaven, Wildemount, Spelljammer, Costa da Espada etc.) não são permitidos.
window.LIVROS_EXTRAS = [
  'Guia de Xanathar para Todas as Coisas',
  'Caldeirão de Tasha para Tudo',
  'Guia de Volo para Monstros',
  'Tomo de Inimigos de Mordenkainen',
  'Monstros do Multiverso',
  'Tesouro de Dragões de Fizban',
  'Companheiro do Jogador: Mal Elemental'
];

// O Guia do Mestre (Domínio da Morte, Quebrador de Juramento) vale para todos por padrão (LIVRO_PADRAO em app.js),
// então não aparece como opção de livro extra.

// Subclasses de cada livro extra oficial (apenas os nomes). Esses livros não são conteúdo aberto,
// então nenhuma API pública fornece o texto das características: o jogador as consulta no livro.
window.SUBCLASSES_LIVROS = {
  'Guia de Xanathar para Todas as Coisas': {
    barbaro: ['Caminho do Guardião Ancestral', 'Caminho do Arauto da Tempestade', 'Caminho do Fanático'],
    bardo: ['Colégio do Glamour', 'Colégio das Espadas', 'Colégio dos Sussurros'],
    bruxo: ['O Celestial', 'A Lâmina Maldita'],
    clerigo: ['Domínio da Forja', 'Domínio da Sepultura'],
    druida: ['Círculo dos Sonhos', 'Círculo do Pastor'],
    feiticeiro: ['Alma Divina', 'Magia das Sombras', 'Feitiçaria da Tempestade'],
    guardiao: ['Perseguidor Sombrio', 'Andarilho do Horizonte', 'Matador de Monstros'],
    guerreiro: ['Arqueiro Arcano', 'Cavaleiro (Cavalier)', 'Samurai'],
    ladino: ['Inquisitivo', 'Mentor', 'Batedor', 'Espadachim'],
    mago: ['Magia de Guerra'],
    monge: ['Caminho do Mestre Bêbado', 'Caminho do Kensei', 'Caminho da Alma Solar'],
    paladino: ['Juramento da Conquista', 'Juramento da Redenção']
  },
  'Caldeirão de Tasha para Tudo': {
    barbaro: ['Caminho da Besta', 'Caminho da Magia Selvagem'],
    bardo: ['Colégio da Criação', 'Colégio da Eloquência'],
    bruxo: ['O Gênio', 'O Insondável'],
    clerigo: ['Domínio da Ordem', 'Domínio da Paz', 'Domínio do Crepúsculo'],
    druida: ['Círculo dos Esporos', 'Círculo das Estrelas', 'Círculo do Fogo Selvagem'],
    feiticeiro: ['Mente Aberrante', 'Alma Mecânica'],
    guardiao: ['Andarilho Feérico', 'Guardião do Enxame'],
    guerreiro: ['Guerreiro Psiônico', 'Cavaleiro Rúnico'],
    ladino: ['Fantasma', 'Lâmina da Alma'],
    mago: ['Canto da Lâmina', 'Ordem dos Escribas'],
    monge: ['Caminho da Misericórdia', 'Caminho do Eu Astral'],
    paladino: ['Juramento da Glória', 'Juramento dos Vigilantes']
  },
  'Tesouro de Dragões de Fizban': {
    monge: ['Caminho do Dragão Ascendente'],
    guardiao: ['Guardião Dracônico (Drakewarden)']
  },
  'Guia do Mestre': {
    clerigo: ['Domínio da Morte'],
    paladino: ['Quebrador de Juramento']
  }
};

// Nome em inglês de cada subclasse dos livros extras, igual ao campo "en" do compêndio (js/data/compendio.js).
// É por ele que o app acha as características e as magias de subclasse (ex.: "Cleric (Forge)" nas listas de magia).
window.SUB_EN_LIVRO = {
  // Guia de Xanathar
  'Caminho do Guardião Ancestral': 'Path of the Ancestral Guardian', 'Caminho do Arauto da Tempestade': 'Path of the Storm Herald', 'Caminho do Fanático': 'Path of the Zealot',
  'Colégio do Glamour': 'College of Glamour', 'Colégio das Espadas': 'College of Swords', 'Colégio dos Sussurros': 'College of Whispers',
  'O Celestial': 'The Celestial', 'A Lâmina Maldita': 'The Hexblade', 'Domínio da Forja': 'Forge', 'Domínio da Sepultura': 'Grave',
  'Círculo dos Sonhos': 'Circle of Dreams', 'Círculo do Pastor': 'Circle of the Shepherd',
  'Alma Divina': 'Divine Soul', 'Magia das Sombras': 'Shadow Magic', 'Feitiçaria da Tempestade': 'Storm Sorcery',
  'Perseguidor Sombrio': 'Gloom Stalker', 'Andarilho do Horizonte': 'Horizon Walker', 'Matador de Monstros': 'Monster Slayer',
  'Arqueiro Arcano': 'Arcane Archer', 'Cavaleiro (Cavalier)': 'Cavalier', 'Samurai': 'Samurai',
  'Inquisitivo': 'Inquisitive', 'Mentor': 'Mastermind', 'Batedor': 'Scout', 'Espadachim': 'Swashbuckler', 'Magia de Guerra': 'War Magic',
  'Caminho do Mestre Bêbado': 'Way of the Drunken Master', 'Caminho do Kensei': 'Way of the Kensei', 'Caminho da Alma Solar': 'Way of the Sun Soul',
  'Juramento da Conquista': 'Oath of Conquest', 'Juramento da Redenção': 'Oath of Redemption',
  // Caldeirão de Tasha
  'Caminho da Besta': 'Path of the Beast', 'Caminho da Magia Selvagem': 'Path of Wild Magic', 'Colégio da Criação': 'College of Creation', 'Colégio da Eloquência': 'College of Eloquence',
  'O Gênio': 'The Genie', 'O Insondável': 'The Fathomless', 'Domínio da Ordem': 'Order', 'Domínio da Paz': 'Peace', 'Domínio do Crepúsculo': 'Twilight',
  'Círculo dos Esporos': 'Circle of Spores', 'Círculo das Estrelas': 'Circle of Stars', 'Círculo do Fogo Selvagem': 'Circle of Wildfire',
  'Mente Aberrante': 'Aberrant Mind', 'Alma Mecânica': 'Clockwork Soul', 'Andarilho Feérico': 'Fey Wanderer', 'Guardião do Enxame': 'Swarmkeeper',
  'Guerreiro Psiônico': 'Psi Warrior', 'Cavaleiro Rúnico': 'Rune Knight', 'Fantasma': 'Phantom', 'Lâmina da Alma': 'Soulknife',
  'Canto da Lâmina': 'Bladesinging', 'Ordem dos Escribas': 'Order of Scribes', 'Caminho da Misericórdia': 'Way of Mercy', 'Caminho do Eu Astral': 'Way of the Astral Self',
  'Juramento da Glória': 'Oath of Glory', 'Juramento dos Vigilantes': 'Oath of the Watchers',
  // Guia do Mestre
  'Domínio da Morte': 'Death', 'Quebrador de Juramento': 'Oathbreaker'
};

/**
 * Deuses de Aedrim (documento "AEDRIM: Mundo, Deuses e Histórias", Apêndice A e "Os Deuses Menores").
 * Usados na pergunta "Seu personagem segue um dos deuses de Aedrim?" do passo Detalhes.
 * dominios/tendencia vêm da tabela do Apêndice A; os Deuses Menores têm só o título.
 */
window.DEUSES = {
  maiores: [
    { nome: 'Thalhos', dominios: 'Tempestade, Natureza', tendencia: 'CM', resumo: 'Deus dos raios e tempestades; seus seguidores são mensageiros que perseguem os indignos.' },
    { nome: 'Cabus', dominios: 'Tempestade', tendencia: 'CB', resumo: 'O primeiro Deus Maior, mestre dos ventos; orgulhoso, adora desafios e testa a devoção dos seguidores.' },
    { nome: 'Allure', dominios: 'Arcano, Sabedoria, Ordem', tendencia: 'OB', resumo: 'A Mãe da Sabedoria e Magia, deusa do saber; seguida por magos e estudiosos.' },
    { nome: 'Markhath', dominios: 'Arcano, Sabedoria, Enganação', tendencia: 'ON', resumo: 'Deus da música e da magia dos bardos; incentiva a busca pelo conhecimento.' },
    { nome: 'Norb', dominios: 'Túmulo, Morte', tendencia: 'OB', resumo: 'Deus do Salão da Passagem, responsável pelo julgamento das almas.' },
    { nome: 'Morduür', dominios: 'Morte', tendencia: 'NM', resumo: 'Criador da mortalidade; símbolo: um crânio com estrelas nas órbitas.' },
    { nome: 'Morgana', dominios: 'Vida, Paz', tendencia: 'NB', resumo: 'Deusa do sangue, mãe da humanidade; seus clérigos evitam derramar sangue violentamente.' },
    { nome: 'Imae', dominios: 'Vida, Natureza', tendencia: 'N', resumo: 'Criadora da vida no mundo; seus clérigos preservam a vida e combatem mortos-vivos.' },
    { nome: 'Tallar', dominios: 'Guerra, Forja', tendencia: 'CB', resumo: 'O Criador do Aço, gêmeo de Kirano; prova guerreiros em lutas justas.' },
    { nome: 'Kirano', dominios: 'Guerra, Morte', tendencia: 'CM', resumo: 'Gêmeo de Tallar; resolve conflitos pela guerra e comanda os Cavaleiros Conquistadores.' },
    { nome: 'Chanatae', dominios: 'Natureza, Vida', tendencia: 'NB', resumo: 'Mãe das estações, plantações e cultivos; seus seguidores protegem a natureza.' },
    { nome: 'Ionadis', dominios: 'Natureza, Enganação, Morte', tendencia: 'NM', resumo: 'Deus dos venenos, doenças e pestes; protege Elfos Negros e criaturas da escuridão.' },
    { nome: 'Gothgen', dominios: 'Enganação, Crepúsculo', tendencia: 'CN', resumo: 'Senhor dos Ladrões e guardião dos segredos: conhecimento é poder e deve ficar escondido.' },
    { nome: 'Huror', dominios: 'Enganação', tendencia: 'CB', resumo: 'Deus da Desinformação e das Mentiras, imprevisível e sem forma.' },
    { nome: 'Embrace', dominios: 'Luz, Ordem', tendencia: 'OB', resumo: 'A Criadora do Sol, deusa do verão e da primavera; a igreja da Aurora caça mortos-vivos.' },
    { nome: 'Sig', dominios: 'Luz, Crepúsculo, Enganação', tendencia: 'ON', resumo: 'Deusa da noite, da lua e das estrelas; ligada à igreja da Noite.' },
    { nome: 'Chronok', dominios: 'Destino, Túmulo, Ordem', tendencia: 'ON', resumo: 'Guardião do destino, registra os nascimentos; seus clérigos buscam seguir o próprio destino.' },
    { nome: 'Limuro', dominios: 'Destino, Enganação, Morte', tendencia: 'OM', resumo: 'O primeiro Deus Maligno, criador dos Diabos; adorado em sociedades secretas.' }
  ],
  menores: [
    { nome: 'Laevatein e Morrigan', resumo: 'Deus dos Desesperados e da Miséria.' },
    { nome: 'Renastere e Nezh’it', resumo: 'Deus da Renascença e dos Mortos-Vivos.' },
    { nome: 'Dremarak', resumo: 'Deus da Riqueza, do Ouro e da Redenção.' }
  ]
};
