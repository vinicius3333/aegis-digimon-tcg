export const ReplayEvaluationFactor = {
  SECURITY: { name: "SECURITY", value: "security" },
  HAND: { name: "HAND", value: "hand" },
  BOARD: { name: "BOARD", value: "board" },
  DEFENSE: { name: "DEFENSE", value: "defense" },
  ATTACK: { name: "ATTACK", value: "attack" },
  DECK: { name: "DECK", value: "deck" },
  MEMORY: { name: "MEMORY", value: "memory" },
} as const;

export type ReplayEvaluationFactor = (typeof ReplayEvaluationFactor)[keyof typeof ReplayEvaluationFactor]["value"];
