export const roguelikePrizes = {
  winBits: 500,
  lossBits: 250,
  botWinBits: 250,
  botLossBits: 100,
  byWins: [
    { repeatWins: 0.5, packs: 1 },
    { repeatWins: 1, packs: 1 },
    { repeatWins: 2, packs: 2 },
    { repeatWins: 3, packs: 3 },
    { repeatWins: 4, packs: 4 },
    { repeatWins: 6, packs: 6 },
  ],
} as const;
