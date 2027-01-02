export type CareerMatchSummary = {
  matchId: string;
  ownDeckName?: string;
  opponentDeckName?: string;
  turnCount: number;
  durationSeconds: number;
  opponentBoardCount: number;
  viewerSecurityCount: number;
  replayId?: string;
};
