import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersKo: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "도전 과제",
  "careerPlayers.challenges.stars": "보너스 목표",
  "careerPlayers.challenges.starsHint": "여정에서 보너스 목표 달성",
  "careerPlayers.challenges.collection": "컬렉션",
  "careerPlayers.challenges.collectionHint": "서로 다른 카드 모으기",
  "careerPlayers.challenges.playerWins": "플레이어 상대 승리",
  "careerPlayers.challenges.playerWinsHint": "랭크전 또는 친구 대전에서 승리 (보상 받은 대전만)",
  "careerPlayers.challenges.ready": "받을 보상이 있습니다",
  "careerPlayers.challenges.claimed": "획득: {prize}",
  "careerPlayers.result.opponent": "상대: {name}",
  "careerPlayers.result.unpaid":
    "이번에는 보상이 없습니다. 대전이 너무 빨리 끝났거나, 24시간 안에 이 플레이어와의 대전에서 이미 보상을 {count}회 받았습니다.",
  "careerPlayers.result.toRanked": "랭크전으로 돌아가기",
  "careerPlayers.result.toFriends": "친구로 돌아가기",
  "careerPlayers.league.rules": "규칙과 보상",
  "careerPlayers.league.win": "승리: {bits} Bits, {packs}(여정 컬렉션에 추가).",
  "careerPlayers.league.loss": "패배 또는 무승부: {turn}턴부터 {bits} Bits.",
  "careerPlayers.league.limit": "같은 플레이어: 24시간에 보상 {count}회까지.",
};
