import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersEs: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "Desafíos",
  "careerPlayers.challenges.stars": "Objetivos extra",
  "careerPlayers.challenges.starsHint": "Cumple objetivos extra en el Viaje",
  "careerPlayers.challenges.collection": "Colección",
  "careerPlayers.challenges.collectionHint": "Consigue cartas diferentes",
  "careerPlayers.challenges.playerWins": "Victorias contra jugadores",
  "careerPlayers.challenges.playerWinsHint": "Gana partidas con recompensa en Ranked o contra amigos",
  "careerPlayers.challenges.ready": "Recompensa por reclamar",
  "careerPlayers.challenges.claimed": "Recibiste: {prize}",
  "careerPlayers.result.opponent": "Oponente: {name}",
  "careerPlayers.result.unpaid":
    "Esta vez no hay recompensa. La partida terminó muy pronto o ya tuviste {count} partidas con recompensa contra este jugador en 24 horas.",
  "careerPlayers.result.toRanked": "Volver a Ranked",
  "careerPlayers.result.toFriends": "Volver a Amigos",
  "careerPlayers.league.rules": "Reglas y recompensas",
  "careerPlayers.league.win": "Victoria: {bits} Bits y {packs} para tu colección del Viaje.",
  "careerPlayers.league.loss": "Derrota o empate: {bits} Bits a partir del turno {turn}.",
  "careerPlayers.league.limit": "Hasta {count} recompensas contra el mismo jugador cada 24 horas.",
};
