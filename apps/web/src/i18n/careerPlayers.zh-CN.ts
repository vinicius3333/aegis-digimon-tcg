import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersZhCN: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "挑战",
  "careerPlayers.challenges.stars": "奖励目标",
  "careerPlayers.challenges.starsHint": "在旅程中完成奖励目标",
  "careerPlayers.challenges.collection": "收藏",
  "careerPlayers.challenges.collectionHint": "收集不同的卡牌",
  "careerPlayers.challenges.playerWins": "战胜玩家",
  "careerPlayers.challenges.playerWinsHint": "在排位或好友对战中获胜（仅计有奖励的对战）",
  "careerPlayers.challenges.ready": "有奖励可领取",
  "careerPlayers.challenges.claimed": "已获得：{prize}",
  "careerPlayers.result.opponent": "对手：{name}",
  "careerPlayers.result.unpaid": "本次没有奖励。对战结束得太早，或 24 小时内你与该玩家的对战已获得 {count} 次奖励。",
  "careerPlayers.result.toRanked": "返回排位",
  "careerPlayers.result.toFriends": "返回好友",
  "careerPlayers.league.rules": "规则与奖励",
  "careerPlayers.league.win": "获胜：{bits} Bits 和 {packs}（加入旅程收藏）。",
  "careerPlayers.league.loss": "战败或平局：第 {turn} 回合起可得 {bits} Bits。",
  "careerPlayers.league.limit": "同一玩家：24 小时内最多获得 {count} 次奖励。",
};
