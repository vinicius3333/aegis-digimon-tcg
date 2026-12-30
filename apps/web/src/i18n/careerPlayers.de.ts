import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersDe: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "Herausforderungen",
  "careerPlayers.challenges.stars": "Bonusziele",
  "careerPlayers.challenges.starsHint": "Bonusziele auf der Reise schaffen",
  "careerPlayers.challenges.collection": "Sammlung",
  "careerPlayers.challenges.collectionHint": "Verschiedene Karten sammeln",
  "careerPlayers.challenges.playerWins": "Siege gegen Spieler",
  "careerPlayers.challenges.playerWinsHint": "Partien mit Belohnung in Ranked oder gegen Freunde gewinnen",
  "careerPlayers.challenges.ready": "Belohnung abholbereit",
  "careerPlayers.challenges.claimed": "Erhalten: {prize}",
  "careerPlayers.result.opponent": "Gegner: {name}",
  "careerPlayers.result.unpaid":
    "Diesmal keine Belohnung. Die Partie endete zu früh, oder Sie hatten in 24 Stunden schon {count} belohnte Partien gegen diesen Spieler.",
  "careerPlayers.result.toRanked": "Zurück zu Ranked",
  "careerPlayers.result.toFriends": "Zurück zu Freunden",
  "careerPlayers.league.rules": "Regeln und Belohnungen",
  "careerPlayers.league.win": "Sieg: {bits} Bits und {packs} für Ihre Reise-Sammlung.",
  "careerPlayers.league.loss": "Niederlage oder Unentschieden: {bits} Bits ab Zug {turn}.",
  "careerPlayers.league.limit": "Höchstens {count} Belohnungen gegen denselben Spieler in 24 Stunden.",
};
