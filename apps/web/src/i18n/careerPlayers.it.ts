import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersIt: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "Sfide",
  "careerPlayers.challenges.stars": "Obiettivi bonus",
  "careerPlayers.challenges.starsHint": "Completa gli obiettivi bonus nel Viaggio",
  "careerPlayers.challenges.collection": "Collezione",
  "careerPlayers.challenges.collectionHint": "Ottieni carte diverse",
  "careerPlayers.challenges.playerWins": "Vittorie contro giocatori",
  "careerPlayers.challenges.playerWinsHint": "Vinci partite con ricompensa in Classificata o contro amici",
  "careerPlayers.challenges.ready": "Ricompensa da ritirare",
  "careerPlayers.challenges.claimed": "Hai ricevuto: {prize}",
  "careerPlayers.result.opponent": "Avversario: {name}",
  "careerPlayers.result.unpaid":
    "Nessuna ricompensa stavolta. La partita è finita troppo presto, oppure hai già avuto {count} partite con ricompensa contro questo giocatore in 24 ore.",
  "careerPlayers.result.toRanked": "Torna alla Classificata",
  "careerPlayers.result.toFriends": "Torna agli Amici",
  "careerPlayers.league.rules": "Regole e ricompense",
  "careerPlayers.league.win": "Vittoria: {bits} Bits e {packs} per la tua collezione del Viaggio.",
  "careerPlayers.league.loss": "Sconfitta o pareggio: {bits} Bits dal turno {turn}.",
  "careerPlayers.league.limit": "Fino a {count} ricompense contro lo stesso giocatore in 24 ore.",
};
