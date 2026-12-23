import type { EffectTargetOutcomeKind } from "#shared/protocol/EffectTargetOutcomeKind";

type Kind = typeof EffectTargetOutcomeKind;

export type EffectTargetResult =
  | { kind: Kind["PROTECTED"]["value"] }
  | { kind: Kind["KEYWORD"]["value"]; keyword: string; amount?: number }
  | {
      kind: Kind["RESTRICTION"]["value"];
      restriction: string;
      byOpponentEffectsOnly?: boolean;
      fromSourceKind?: string[];
    };

export type EffectTargetOutcome = EffectTargetResult & { permanentId: string; cardId: string };
