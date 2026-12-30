import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersId: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "Tantangan",
  "careerPlayers.challenges.stars": "Target bonus",
  "careerPlayers.challenges.starsHint": "Capai target bonus di Perjalanan",
  "careerPlayers.challenges.collection": "Koleksi",
  "careerPlayers.challenges.collectionHint": "Kumpulkan kartu yang berbeda",
  "careerPlayers.challenges.playerWins": "Menang melawan pemain",
  "careerPlayers.challenges.playerWinsHint": "Menangi laga yang memberi hadiah di Ranked atau melawan teman",
  "careerPlayers.challenges.ready": "Hadiah siap diklaim",
  "careerPlayers.challenges.claimed": "Diterima: {prize}",
  "careerPlayers.result.opponent": "Lawan: {name}",
  "careerPlayers.result.unpaid":
    "Kali ini tidak ada hadiah. Pertandingan selesai terlalu cepat, atau Anda sudah {count} kali mendapat hadiah melawan pemain ini dalam 24 jam.",
  "careerPlayers.result.toRanked": "Kembali ke Ranked",
  "careerPlayers.result.toFriends": "Kembali ke Teman",
  "careerPlayers.league.rules": "Aturan dan hadiah",
  "careerPlayers.league.win": "Menang: {bits} Bits dan {packs} untuk koleksi Perjalanan Anda.",
  "careerPlayers.league.loss": "Kalah atau seri: {bits} Bits mulai giliran {turn}.",
  "careerPlayers.league.limit": "Maksimal {count} hadiah melawan pemain yang sama dalam 24 jam.",
};
