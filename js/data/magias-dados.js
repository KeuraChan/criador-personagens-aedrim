/**
 * magias-dados.js — dados de dano e cura das magias que a leitura automática da descrição não pega direito.
 *
 * Quase todas as magias seguem frases que efeitosMagia (js/firecast.js) entende: "8d6 de dano de fogo",
 * "aumenta em 1d6 para cada nível acima do 3º". Aqui ficam só as outras: dois tipos de dano, PV temporários,
 * cura sem dado, tipo escolhido na hora, dano por raio. Quem manda é esta lista; o resto sai do texto.
 *
 * Cada linha vira uma rolagem na ficha do Firecast:
 *   dano(dados, tipo, resto) ou cura(dados, resto), com resto = { mais, cada, mod, nota }
 *   mais = dados a mais em círculo superior (nos truques: no 5º, 11º e 17º nível do personagem)
 *   cada = de quantos em quantos círculos ('1', '2', '3') ou os círculos em que muda ('3,5,7')
 *   mod  = soma o modificador de conjuração
 *   nota = o que a rolagem é, quando a magia tem mais de uma ou depende de uma escolha
 *   tipo 'pv afetados' = não é dano nem cura: são os PV que a magia alcança (Sono, Leque Cromático)
 */
window.MAGIAS_DADOS = (() => {
  const linha = (dados, tipo, ehCura, r = {}) => ({ dados, tipo, cura: ehCura, modificador: !!r.mod, porCirculo: r.mais || '', aCada: r.mais ? r.cada || '1' : '', nota: r.nota || '' });
  const dano = (dados, tipo, r) => linha(dados, tipo, false, r), cura = (dados, r) => linha(dados, '', true, r);
  const escolhido = 'tipo escolhido', temp = 'PV temporários';
  return {
    // ----- truques
    'Dobre pelos Mortos': [dano('1d8', 'necrótico', { mais: '1d8', nota: 'alvo com todos os PV' }), dano('1d12', 'necrótico', { mais: '1d12', nota: 'alvo ferido' })],
    'Lâmina da Chama Verde': [dano('', 'fogo', { mais: '1d8', nota: 'a mais no ataque' }), dano('', 'fogo', { mais: '1d8', mod: true, nota: 'segunda criatura' })],
    'Lâmina Estrondosa': [dano('', 'trovejante', { mais: '1d8', nota: 'a mais no ataque' }), dano('1d8', 'trovejante', { mais: '1d8', nota: 'se o alvo se mover' })],
    'Pedra Mágica': [dano('1d6', 'concussão', { mod: true })],
    'Rajada Mística': [dano('1d10', 'energia', { nota: 'por feixe' })],
    'Bordão Místico': [dano('1d8', 'concussão', { mod: true })],
    'Toque Chocante': [dano('1d8', 'elétrico', { mais: '1d8' })],
    // ----- 1º círculo
    'Absorver Elementos': [dano('1d6', '', { mais: '1d6', nota: 'tipo absorvido' })],
    'Armadura de Agathys': [cura('5', { mais: '5', nota: temp }), dano('5', 'frio', { mais: '5', nota: 'quem acertar você' })],
    'Bom Fruto': [cura('1', { nota: 'por fruto' })],
    'Destruição Abrasadora': [dano('1d6', 'fogo', { mais: '1d6', nota: 'no ataque' }), dano('1d6', 'fogo', { nota: 'por turno' })],
    'Heroísmo': [cura('', { mod: true, nota: temp + ' por turno' })],
    'Leque Cromático': [dano('6d10', 'pv afetados', { mais: '2d10' })],
    'Marca do Caçador': [dano('1d6', '', { nota: 'tipo da arma' })],
    'Mísseis Mágicos': [dano('3d4+3', 'energia', { mais: '1d4+1', nota: 'os três dardos' })],
    'Orbe Cromático': [dano('3d8', '', { mais: '1d8', nota: escolhido })],
    'Raio de Bruxa': [dano('1d12', 'elétrico', { mais: '1d12', nota: 'no ataque' }), dano('1d12', 'elétrico', { nota: 'por turno' })],
    'Raio do Caos': [dano('2d8', '', { nota: 'tipo pelos d8' }), dano('1d6', '', { mais: '1d6', nota: 'tipo pelos d8' })],
    'Sono': [dano('5d8', 'pv afetados', { mais: '2d8' })],
    'Vitalidade Falsa': [cura('1d4+4', { mais: '5', nota: temp })],
    // ----- 2º círculo
    'Aprimorar Habilidade': [cura('2d6', { nota: temp + ', só no Vigor do Urso' })],
    'Aumentar/Reduzir': [dano('1d4', '', { nota: 'a mais ou a menos na arma' })],
    'Auxílio': [cura('5', { mais: '5', nota: 'PV atuais e máximos' })],
    'Flecha Ácida': [dano('4d4', 'ácido', { mais: '1d4' }), dano('2d4', 'ácido', { mais: '1d4', nota: 'fim do próximo turno' })],
    'Lâmina Sombria': [dano('2d8', 'psíquico', { mais: '1d8', cada: '3,5,7' })],
    'Raio Ardente': [dano('2d6', 'fogo', { nota: 'por raio; +1 raio por círculo acima do 2º' })],
    'Sopro do Dragão': [dano('3d6', '', { mais: '1d6', nota: escolhido })],
    // ----- 3º círculo
    'Arma Elemental': [dano('1d4', '', { mais: '1d4', cada: '5,7', nota: escolhido })],
    'Conjurar Rajada': [dano('3d8', '', { nota: 'tipo da arma ou munição' })],
    'Flecha Relâmpago': [dano('4d8', 'elétrico', { mais: '1d8', nota: 'alvo' }), dano('2d8', 'elétrico', { mais: '1d8', nota: 'a até 3 m do alvo' })],
    'Fome de Hadar': [dano('2d6', 'frio', { nota: 'começo do turno' }), dano('2d6', 'ácido', { nota: 'fim do turno' })],
    'Glifo de Proteção': [dano('5d8', '', { mais: '1d8', nota: escolhido })],
    'Guardiões Espirituais': [dano('3d8', 'radiante', { mais: '1d8', nota: 'necrótico se você for mau' })],
    'Mortalha Espiritual': [dano('1d8', '', { mais: '1d8', cada: '2', nota: 'radiante, necrótico ou frio' })],
    'Toque Vampírico': [dano('3d6', 'necrótico', { mais: '1d6', nota: 'você recupera metade' })],
    'Transferência de Vida': [dano('4d8', 'necrótico', { mais: '1d8', nota: 'em você; o aliado recupera o dobro' })],
    // ----- 4º círculo
    'Aura de Vida': [cura('1', { nota: 'aliado com 0 PV' })],
    'Escudo de Fogo': [dano('2d8', 'fogo', { nota: 'ou frio' })],
    'Esfera da Tempestade': [dano('2d6', 'concussão', { mais: '1d6', nota: 'na esfera' }), dano('4d6', 'elétrico', { mais: '1d6', nota: 'raio, ação bônus' })],
    'Esfera Vitriólica': [dano('10d4', 'ácido', { mais: '2d4' }), dano('5d4', 'ácido', { nota: 'fim do próximo turno' })],
    'Guardião da Fé': [dano('20', 'radiante')],
    'Guardião da Natureza': [dano('1d6', 'energia', { nota: 'a mais no corpo a corpo' }), cura('10', { nota: temp + ', na forma de árvore' })],
    'Porta Dimensional': [dano('4d6', 'energia', { nota: 'só se o destino estiver ocupado' })],
    'Ruína Elemental': [dano('2d6', '', { nota: escolhido })],
    // ----- 5º círculo
    'Animar Objetos': [dano('1d4+4', '', { nota: 'por objeto Miúdo' })],
    'Arma Sagrada': [dano('2d8', 'radiante', { nota: 'a mais no ataque' }), dano('4d8', 'radiante', { nota: 'explosão' })],
    'Conjurar Saraivada': [dano('8d8', '', { nota: 'tipo da munição' })],
    'Contatar Outro Plano': [dano('6d6', 'psíquico', { nota: 'em você, se falhar' })],
    'Enervação': [dano('4d8', 'necrótico', { mais: '1d8', nota: 'você recupera metade' }), dano('2d8', 'necrótico', { mais: '1d8', nota: 'se passar no teste' })],
    'Fúria da Natureza': [dano('4d6', 'cortante', { nota: 'árvores' }), dano('3d8', 'concussão', { nota: 'pedras' })],
    'Imolação': [dano('8d6', 'fogo'), dano('4d6', 'fogo', { nota: 'por turno' })],
    'Mão Arcana': [dano('4d8', 'energia', { mais: '2d8', nota: 'punho cerrado' }), dano('2d6', 'concussão', { mais: '2d6', mod: true, nota: 'mão esmagadora' })],
    'Onda Destrutiva': [dano('5d6', 'trovejante'), dano('5d6', 'radiante', { nota: 'ou necrótico' })],
    // ----- 6º círculo
    'Banquete de Heróis': [cura('2d10', { nota: 'PV atuais e máximos' })],
    'Criar Homúnculo': [dano('2d4', 'perfurante', { nota: 'em você' })],
    'Cura Completa': [cura('70', { mais: '10' })],
    'Investidura da Chama': [dano('1d10', 'fogo', { nota: 'perto de você' }), dano('4d8', 'fogo', { nota: 'linha de fogo' })],
    'Muralha de Espinhos': [dano('7d8', 'perfurante', { mais: '1d8', nota: 'ao surgir' }), dano('7d8', 'cortante', { mais: '1d8', nota: 'ao entrar' })],
    'Muralha de Gelo': [dano('10d6', 'frio', { mais: '2d6', nota: 'ao surgir' }), dano('5d6', 'frio', { mais: '1d6', nota: 'ar gélido' })],
    'Prisão Mental': [dano('5d10', 'psíquico'), dano('10d10', 'psíquico', { nota: 'ao sair da prisão' })],
    'Transformação de Tenser': [cura('50', { nota: temp }), dano('2d12', 'energia', { nota: 'a mais no ataque com arma' })],
    // ----- 7º círculo
    'Bola de Fogo Controlável': [dano('12d6', 'fogo', { mais: '1d6', nota: '+1d6 por turno segurada' })],
    'Regeneração': [cura('4d8+15'), cura('1', { nota: 'por turno' })],
    'Spray Prismático': [dano('10d6', '', { nota: 'tipo pela cor' })],
    'Teletransporte': [dano('3d10', 'energia', { nota: 'só em contratempo' })],
    // ----- 8º círculo
    'Dragão Ilusório': [dano('7d6', '', { nota: escolhido })],
    'Terremoto': [dano('5d6', 'concussão', { nota: 'desabamento' })],
    'Tsunami': [dano('6d10', 'concussão', { nota: 'ao surgir' }), dano('5d10', 'concussão', { nota: 'ao avançar, -1d10 por rodada' })],
    // ----- 9º círculo
    'Cura Completa em Massa': [cura('700', { nota: 'dividida entre os alvos' })],
    'Desejo': [dano('1d10', 'necrótico', { nota: 'em você, por círculo, se houver estresse' })],
    'Muralha Prismática': [dano('10d6', '', { nota: 'tipo pela camada' })],
    'Tempestade da Vingança': [dano('2d6', 'trovejante', { nota: '1ª rodada' }), dano('1d6', 'ácido', { nota: '2ª rodada' }), dano('10d6', 'elétrico', { nota: '3ª rodada' }),
      dano('2d6', 'concussão', { nota: '4ª rodada' }), dano('1d6', 'frio', { nota: '5ª à 10ª rodada' })]
  };
})();
