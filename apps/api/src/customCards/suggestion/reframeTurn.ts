import type { CardEffect } from "@aegis/shared/effects/ir/card";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { EffectFrame, TimingFrame } from "#api/customCards/suggestion/TimingFrame";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Params = { frame: TimingFrame; trigger: EffectFrame["trigger"]; condition?: Condition };

const turns: Readonly<Record<string, Pick<CardEffect, "turnCondition">>> = {
  AllTurns: {},
  YourTurn: { turnCondition: "yourTurn" },
  OpponentsTurn: { turnCondition: "opponentsTurn" },
};

export function reframeTurn({ frame, trigger, condition }: Params): TimingFrame | undefined {
  const isInPlay = frame.effects.every(
    (effect) => effect.trigger in turns && !effect.isSecurity && !effect.isFromTrash && !effect.isBreeding,
  );
  return isInPlay
    ? {
        group: TimingGroup.TRIGGERED.value,
        effects: frame.effects.map((effect): EffectFrame => ({
          ...effect,
          ...turns[effect.trigger],
          trigger,
          ...(condition && { condition }),
        })),
      }
    : undefined;
}
