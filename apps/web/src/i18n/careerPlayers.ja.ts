import type { careerPlayersEn } from "@/i18n/careerPlayers.en";

export const careerPlayersJa: Record<keyof typeof careerPlayersEn, string> = {
  "careerPlayers.challenges.title": "チャレンジ",
  "careerPlayers.challenges.stars": "ボーナス目標",
  "careerPlayers.challenges.starsHint": "旅路でボーナス目標を達成",
  "careerPlayers.challenges.collection": "コレクション",
  "careerPlayers.challenges.collectionHint": "違うカードを集める",
  "careerPlayers.challenges.playerWins": "対人戦の勝利",
  "careerPlayers.challenges.playerWinsHint": "ランクマッチかフレンド戦で勝つ（報酬ありの対戦のみ）",
  "careerPlayers.challenges.ready": "受け取れる報酬があります",
  "careerPlayers.challenges.claimed": "獲得：{prize}",
  "careerPlayers.result.opponent": "対戦相手：{name}",
  "careerPlayers.result.unpaid":
    "今回は報酬がありません。対戦が早く終わりすぎたか、このプレイヤーとの対戦で24時間以内に報酬を{count}回受け取っています。",
  "careerPlayers.result.toRanked": "ランクマッチに戻る",
  "careerPlayers.result.toFriends": "フレンドに戻る",
  "careerPlayers.league.rules": "ルールと報酬",
  "careerPlayers.league.win": "勝利：{bits} Bitsと{packs}（旅路のコレクションに追加）。",
  "careerPlayers.league.loss": "敗北・引き分け：{turn}ターン目以降で{bits} Bits。",
  "careerPlayers.league.limit": "同じプレイヤーとの対戦：報酬は24時間に{count}回まで。",
};
