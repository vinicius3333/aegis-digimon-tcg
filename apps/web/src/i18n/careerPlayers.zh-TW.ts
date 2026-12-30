import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersZhTW: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "挑戰",
  "careerPlayers.challenges.stars": "獎勵目標",
  "careerPlayers.challenges.starsHint": "在旅程中完成獎勵目標",
  "careerPlayers.challenges.collection": "收藏",
  "careerPlayers.challenges.collectionHint": "收集不同的卡片",
  "careerPlayers.challenges.playerWins": "戰勝玩家",
  "careerPlayers.challenges.playerWinsHint": "在排位或好友對戰中獲勝（僅計有獎勵的對戰）",
  "careerPlayers.challenges.ready": "有獎勵可領取",
  "careerPlayers.challenges.claimed": "已獲得：{prize}",
  "careerPlayers.result.opponent": "對手：{name}",
  "careerPlayers.result.unpaid": "本次沒有獎勵。對戰結束得太早，或 24 小時內你與該玩家的對戰已獲得 {count} 次獎勵。",
  "careerPlayers.result.toRanked": "返回排位",
  "careerPlayers.result.toFriends": "返回好友",
  "careerPlayers.league.rules": "規則與獎勵",
  "careerPlayers.league.win": "獲勝：{bits} Bits 和 {packs}（加入旅程收藏）。",
  "careerPlayers.league.loss": "戰敗或平手：第 {turn} 回合起可得 {bits} Bits。",
  "careerPlayers.league.limit": "同一玩家：24 小時內最多獲得 {count} 次獎勵。",
};
