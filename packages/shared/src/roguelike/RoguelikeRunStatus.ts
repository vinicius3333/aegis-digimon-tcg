export const RoguelikeRunStatus = {
  PLAYING: { name: "PLAYING", value: "playing" },
  FINISHED: { name: "FINISHED", value: "finished" },
} as const;

export type RoguelikeRunStatus = (typeof RoguelikeRunStatus)[keyof typeof RoguelikeRunStatus]["value"];
