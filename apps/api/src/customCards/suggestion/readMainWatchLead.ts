import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Lead = { clause: ClauseTemplate; frame: TimingFrame };

const event = /^when(?:ever)? [^.:・"]+? would [^.:・"]+,/;

export function readMainWatchLead({ clause, frame }: Lead): Lead | undefined {
  const isMain = frame.effects.every(
    ({ trigger, isSecurity, isFromTrash, isFromHand, isBreeding, condition }) =>
      trigger === "Main" && !isSecurity && !isFromTrash && !isFromHand && !isBreeding && !condition,
  );
  return isMain && event.test(clause.template)
    ? {
        clause,
        frame: {
          group: TimingGroup.CONTINUOUS.value,
          effects: frame.effects.map((effect) => ({
            ...effect,
            trigger: "YourTurn",
            condition: { kind: "phaseIs", phase: "Main" },
          })),
        },
      }
    : undefined;
}
