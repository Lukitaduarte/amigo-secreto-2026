// ============================================================
//  EDITE AQUI: textos, nome, meta e fotos do cartão-jogo
// ============================================================
window.CONFIG = {
  nome: "Penha",
  assinatura: "Seu amigo secreto 🎁",

  meta: 30000,                 // milhas para chegar à Ceia de Natal (~30-40s de jogo)

  // rosto que pilota o avião (normal) e rostos que aparecem quando ela bate
  rostoPiloto: "assets/rostos/piloto.jpg",
  rostosBatida: ["assets/rostos/a.jpg", "assets/rostos/b.jpg", "assets/rostos/f.jpg", "assets/rostos/g.jpg"],

  // áudio opcional: coloque um mp3 da risada dela aqui (toca no game over e no final)
  risada: "assets/risada.mp3",

  // escalas da viagem (milhas mínimas para chegar em cada uma)
  escalas: [
    { milhas: 0,     nome: "São Paulo",    tipo: "sp" },
    { milhas: 8000,  nome: "Lisboa",       tipo: "lisboa" },
    { milhas: 16000, nome: "Paris",        tipo: "paris" },
    { milhas: 23000, nome: "Nova York",    tipo: "ny" },
    { milhas: 28000, nome: "Polo Norte",   tipo: "polo" },
  ],

  // placas dos obstáculos
  placas: [
    ["TARIFA CHEIA", "R$ 4.890"],
    ["TAXA DE EMBARQUE", "R$ 389"],
    ["BAGAGEM", "+R$ 300"],
    ["ASSENTO", "+R$ 129"],
    ["SEM PROMO", "0% BÔNUS"],
    ["DATA BLOQUEADA", "BLACKOUT"],
    ["TARIFA FLEX", "R$ 7.250"],
  ],

  // frases do game over (vão rodando a cada tentativa)
  frasesGameOver: [
    "Relaxa: ainda não inventaram taxa pra gargalhada.",
    "Caiu? Nada que um bônus de 100% na transferência não resolva.",
    "Até a tarifa cheia se assustou com essa risada.",
    "Nem o Papai Noel tem tanta milha quanto você. Bora de novo!",
    "Voo cancelado. Pode reclamar no SAC, que nisso você é especialista 😂",
    "Quem desiste paga tarifa cheia. Tenta mais uma!",
    "Sem papas na língua: esse obstáculo foi sacanagem.",
    "Overbooking de obstáculos. Reacomodando você no próximo voo...",
    "Faltou pouco! E na família nunca falta lugar pra você na executiva.",
  ],

  // mensagem final (cada item vira um parágrafo)
  mensagem: [
    "Eu te tirei no amigo secreto e fiquei pensando: o que dar pra quem consegue emitir executiva pelo preço de econômica? Um voo que não gasta milha nenhuma.",
    "Obrigado pelas gargalhadas que dá pra ouvir do outro lado da festa, pelas opiniões sinceras (sinceríssimas), pelos abraços apertados e por transformar qualquer encontro em festa.",
    "Que 2027 venha cheio de promoção relâmpago, bônus de 100%, upgrade inesperado e destino novo. E que sempre sobre um assento na janela pra gente.",
    "Feliz Natal! 🎄✈️",
  ],

  fotos: [
    "assets/fotos/01.jpg", "assets/fotos/07.jpg", "assets/fotos/10.jpg", "assets/fotos/03.jpg",
    "assets/fotos/05.jpg", "assets/fotos/08.jpg", "assets/fotos/02.jpg", "assets/fotos/06.jpg",
    "assets/fotos/11.jpg", "assets/fotos/09.jpg", "assets/fotos/16.jpg", "assets/fotos/12.jpg",
    "assets/fotos/15.jpg", "assets/fotos/13.jpg", "assets/fotos/14.jpg", "assets/fotos/17.jpg",
  ],
};
