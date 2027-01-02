/*
 * Versão do site, mostrada na página inicial (o que mudou em cada versão fica em CHANGELOG.md).
 * Regra de Keura: 1.0.0 = publicação inicial; cada envio para a main soma 1 ao último número (1.0.n).
 * 1.1 (28/12): troca de versão pedida por Keura, com o novo formato de exportação e a Ficha de Aedrim do Firecast.
 * Depois da 1.1, cada envio soma 1 ao último número de novo (1.1.1, 1.1.2...).
 * Ao fazer o merge na main: aumente este número e acrescente a versão no topo do CHANGELOG.md.
 */
window.VERSAO = '1.1.13';
/*
 * Versão do plugin da Ficha de Aedrim em downloads/Ficha-de-Aedrim.rpk (pedido de Keura, 30/12: o site avisa
 * qual versão está baixando). Tem que ser igual ao <version> do module.xml dentro do .rpk: troque junto com o arquivo.
 */
window.VERSAO_FICHA = '1.17.0.1';
