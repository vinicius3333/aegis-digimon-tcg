export const EffectTargetOutcomeKind = {
  PROTECTED: { name: "PROTECTED", value: "protected" },
  KEYWORD: { name: "KEYWORD", value: "keyword" },
  RESTRICTION: { name: "RESTRICTION", value: "restriction" },
} as const;

export type EffectTargetOutcomeKind = (typeof EffectTargetOutcomeKind)[keyof typeof EffectTargetOutcomeKind]["value"];
