// Edite este arquivo para trocar PNG por WebP ou usar outros nomes de arquivo.
// Os caminhos abaixo são relativos a assets/jogo/.
window.EaiAssetConfig = {
  // Use true para desenhos artesanais com curvas suaves; false para pixel art.
  smooth: false,
  resolution: 2,
  characters: {
    luketa: {src:'../personagens/luketa1.png',atlas:'luketa',sheets:{cimabaixo:'../personagens/luketa2.png',badogue:'../personagens/luketabadogue.png',danca:'../personagens/luketa-dança.png'}},
    tuca: {src:'../personagens/tuca1.png',atlas:'tuca',sheets:{cimabaixo:'../personagens/tuca2.png',peao:'../personagens/tucapeao.png'}},
    jana: {src:'../personagens/jana.png',atlas:'jana',sheets:{cimabaixo:'../personagens/jana2.png',ataque:'../personagens/janaataque.png',mola:'../personagens/jana-molamaluca.png'}},
    lea: {src:'../personagens/lea1.png',atlas:'lea',sheets:{cimabaixo:'../personagens/lea2.png',ioio:'../personagens/lea-ioio.png',balanco:'../personagens/lea-ioio-balanço.png'}},
    teca: {src:'../personagens/Sprite teca fase1.png',atlas:'teca'},
    // Michelly não é jogável: aparece na batalha de dança da Escola.
    michelly: {src:'../personagens/michelly.png',atlas:'michelly',sheets:{danca:'../personagens/michelly -dança.png'}},
    // Professores da abertura (cutscene).
    katia: {src:'../personagens/diretora katia1.png',atlas:'katia',sheets:{mic:'../personagens/diretora katia.png',papel:'../personagens/diretora katiafalando.png'}},
    paty: {src:'../personagens/profpaty.png',atlas:'paty'},
    carlos: {src:'../personagens/profcarlos.png',atlas:'carlos'},
    bento: {src:'../personagens/bentofalando.png',atlas:'bento'},
    // Seu Maneco, chefe do Mercado.
    maneco: {src:'../personagens/maneco4.png',atlas:'maneco',sheets:{lado:'../personagens/maneco.png',caixa:'../personagens/maneco3.png',frente:'../personagens/maneco5.png'}},
    // Juju também não é jogável: chefe da batalha no teatro.
    juju: {src:'../personagens/juju.png',atlas:'juju',sheets:{ataques:'../personagens/juju-ataques.png'}}
  },
  ui: {
    logo:'interface/logo-principal.png',
    background:'../telas-referencia/Favela Pixelada sob o Sol.png',
    buttons:'../telas-referencia/Botões de Menu em Grafite Pixelado.png',
    screens:{
      mapBackground:'interface/mapa-fundo.png',mapArt:'interface/mapa-favela.png',
      shop:'interface/ferro-velho.png',collection:'interface/casa-da-vo.png',credits:'interface/creditos.png'
    }
  },
  scenes: {
    market: {sky:'cenarios/market-ceu.png',street:'cenarios/market-rua.png',rival:'inimigos/market-rival-sheet.png',rival2:'../personagens/Folha de sprites inimigo2 fase1.png',boss:'inimigos/market-chefe.png',flag:'objetos/novos/bandeira-vermelha.png'},
    // Campinho: montado por tools/build-campinho.py com as peças de assets/cenarios/campinho*.png.
    field: {sky:'cenarios/campinho-ceu.png',street:'cenarios/campinho-rua.png',ground:'cenarios/campinho-chao.png',platform:'cenarios/campinho-plataforma.png',bakedGate:false,rival:'inimigos/field-rival-sheet.png',boss:'inimigos/field-boss-sheet.png',flag:'objetos/bandeira-field.png'},
    school: {sky:'cenarios/school-ceu.png',street:'cenarios/school-rua.png',rival:'inimigos/school-rival-sheet.png',boss:'inimigos/school-boss-sheet.png',flag:'objetos/bandeira-school.png'},
    // Topo do Morro: céu com o morro ao fundo (tools/build-morro.py); as casas/lajes são desenhadas pelo jogo.
    rooftop: {sky:'cenarios/morro-ceu.png',rival:'inimigos/rooftop-rival-sheet.png',boss:'inimigos/rooftop-boss-sheet.png',flag:'objetos/bandeira-rooftop.png'}
  },
  objects: {ground:'objetos/chao.png',platform:'objetos/plataforma.png',crate:'objetos/caixa.png',can:'objetos/novos/latinha-vermelha.png',
    // Latinhas coloridas (recortadas por tools/cut-latinhas.py da folha Pixel Art Retro-1): vermelha 5, rosa 10, verde 15, azul 20.
    'can-vermelha':'objetos/latinha-vermelha.png','can-rosa':'objetos/latinha-rosa.png','can-verde':'objetos/latinha-verde.png','can-azul':'objetos/latinha-azul.png',juice:'objetos/novos/suco-laranja.png',bread:'objetos/sonho.png',fruit:'objetos/novos/laranja.png',cat:'objetos/juca.png'}
};
// Música de cada fase (índice da fase: 0 Mercado, 1 Escola, 2 Campinho, 3 Topo).
// Fase sem música usa a melodia simples do jogo.
window.EaiAssetConfig.music = {
  0:'../trilha sonora/musicas fases/fase 1-mercado.mp3',
  1:'../trilha sonora/musicas fases/fase2-escola.mp3',
  2:'../trilha sonora/musicas fases/fase3-campinho.mp3'
};
// Itens especiais de ataque (recortados de assets/personagens/armas1.png por tools/cut-weapon-icons.py)
window.EaiAssetConfig.weapons = {
  badogue:'interface/arma-badogue.png', peao:'interface/arma-peao.png', mola:'interface/arma-mola.png', ioio:'interface/arma-ioio.png'
};
// Cutscenes (gerado por tools/draw-cutscene-art.py; pode ser retocado no LibreSprite)
window.EaiAssetConfig.cutscenes = {
  teatro:'cutscenes/teatro.png', diretora:'cutscenes/diretora.png', professora:'cutscenes/professora.png',
  professor:'cutscenes/professor.png', bento:'cutscenes/bento.png', trofeu:'cutscenes/trofeu.png'
};
window.EaiAssetConfig.scenery = {
  marketSheet:'../cenarios/assets cenario fase1.png',
  // Rua longa: gerados por tools/build-street-panorama.py a partir de cenario_fase1_casas.png / _chao.png.
  marketHouses:'../personagens/cenario_fase1_casas_longa.png',
  marketFloorPanorama:'../personagens/cenario_fase1_chao_longa.png',
  favelaSheet:'../cenarios/assets cenario2-1 fase1.png',
  stallsSheet:'../cenarios/assets cenario3 fase1.png',
  marketParallax:'../cenarios/assetsparallax.png',
  marketGround:'../cenarios/assets_chao.png',
  streetPosts:'../cenarios/assetspostes.png',
  schoolInterior:'../cenarios/assets fase 2.png',
  // Fundo da batalha de dança da Michelly (quadra coberta da escola).
  schoolMichelly:'../cenarios/quadra escola.jpeg',
  // Teatro da escola: batalha da Juju e cutscene de abertura.
  schoolTheater:'../cenarios/teatro-escola.jpeg',
  // Versão do teatro só para a cutscene de abertura.
  schoolTheaterOpening:'../cenarios/teatro-escola2.jpeg',
  // Escola: refeitório e quadra em pixel art (tools/draw-school-art.py), 1600 px cada.
  schoolCafeteria:'cenarios/escola-refeitorio.png',
  schoolCourt:'cenarios/escola-quadra.png'
};
// Novas áreas do Mercado. PNG e WebP podem ser usados nesses mesmos caminhos.
window.EaiAssetConfig.market = {
  // Esgoto em pixel art gerado por tools/draw-sewer-art.py (sewer-bg.png antigo fica como reserva).
  'sewer-bg':'mercado/esgoto-fundo.png', 'sewer-ledge':'mercado/esgoto-laje.png', 'cart-bg':'mercado/cart-bg.png',
  // Corredor do Sacolão na fuga de carrinho: uma tela (16:9) repetida ao longo da cena.
  'cart-tile':'../cenarios/sacolao-obstaculos.jpeg',
  'mariana-bg':'mercado/mariana-bg.png', 'warehouse-bg':'mercado/warehouse-bg.png',
  'unloading-bg':'mercado/unloading-bg.png', 'garage-bg':'mercado/garage-bg.png',
  // Objetos recortados das folhas novas por tools/extract-objects.py (originais continuam em objetos/ e mercado/).
  trash:'objetos/novos/saco-lixo.png', // Caixas em vista frontal desenhadas por tools/draw-box-art.py.
  crate:'objetos/novos/caixote-frente.png', cardboard:'objetos/novos/caixa-papelao-frente.png', slingshot:'mercado/slingshot.png', cart:'mercado/cart.png',
  'garage-yard-bg':'mercado/garage-yard-bg.png', 'truck-side':'objetos/novos/caminhao-lado-vermelho.png',
  // Caminhões recortados das folhas novas de mercado/ por tools/extract-objects.py.
  truck:'objetos/novos/caminhao-frente-vermelho.png', 'truck-2':'objetos/novos/caminhao-frente-roxo.png',
  'truck-side-2':'objetos/novos/caminhao-lado-roxo.png', expired:'mercado/expired.png', mariana:'mercado/mariana.png',
  neymar:'mercado/neymar.png', 'red-banner':'mercado/red-banner.png',
  // Folha animada do Neymar (recortes em inimigos-animacoes.js); neymar.png fica como reserva.
  'neymar-sheet':'../personagens/Sprite Sheet de Neymar e Caixas fase1.png'
};
