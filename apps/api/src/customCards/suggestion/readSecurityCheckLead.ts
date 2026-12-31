import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Checked = { clause: ClauseTemplate; frame: TimingFrame };

const lead = /^when(?:ever)? this digimon checks (?:(?:your|an) opponent's |a )?security(?: stack| cards?)?, ?(?=.)/;

export function readSecurityCheckLead({ clause, frame }: Checked): Checked | undefined {
  const [printed] = lead.exec(clause.template) ?? [];
  return printed && frame.effects.every(({ trigger }) => trigger === "YourTurn")
    ? {
        clause: sliceClauseTemplate({ clause, start: printed.length }),
        frame: {
          group: TimingGroup.TRIGGERED.value,
          effects: frame.effects.map((effect) => ({
            ...effect,
            trigger: "OnSecurityCheck",
            turnCondition: "yourTurn",
            condition: { kind: "triggerAttackerIsSelf" },
          })),
        },
      }
    : undefined;
}
