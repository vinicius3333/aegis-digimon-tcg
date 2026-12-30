import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersFr: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "Défis",
  "careerPlayers.challenges.stars": "Objectifs bonus",
  "careerPlayers.challenges.starsHint": "Validez des objectifs bonus dans le Voyage",
  "careerPlayers.challenges.collection": "Collection",
  "careerPlayers.challenges.collectionHint": "Obtenez des cartes différentes",
  "careerPlayers.challenges.playerWins": "Victoires contre des joueurs",
  "careerPlayers.challenges.playerWinsHint": "Gagnez des parties récompensées en mode classé ou contre des amis",
  "careerPlayers.challenges.ready": "Récompense à récupérer",
  "careerPlayers.challenges.claimed": "Reçu : {prize}",
  "careerPlayers.result.opponent": "Adversaire : {name}",
  "careerPlayers.result.unpaid":
    "Pas de récompense cette fois. La partie s'est terminée trop tôt, ou vous avez déjà eu {count} parties récompensées contre ce joueur en 24 heures.",
  "careerPlayers.result.toRanked": "Retour en Classé",
  "careerPlayers.result.toFriends": "Retour aux amis",
  "careerPlayers.league.rules": "Règles et récompenses",
  "careerPlayers.league.win": "Victoire : {bits} Bits et {packs} pour votre collection du Voyage.",
  "careerPlayers.league.loss": "Défaite ou égalité : {bits} Bits à partir du tour {turn}.",
  "careerPlayers.league.limit": "Jusqu'à {count} récompenses contre le même joueur en 24 heures.",
};
