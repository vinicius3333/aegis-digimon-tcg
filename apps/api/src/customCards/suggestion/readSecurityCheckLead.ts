import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Checked = { clause: ClauseTemplate; frame: TimingFrame };

const security = "security(?: stack| cards?)?";
const rival = "(?:your|an) opponent's";
const ownCheck = new RegExp(`^when(?:ever)? this digimon checks (?:${rival} |a )?${security}, ?(?=.)`);
const seatCheck = new RegExp(
  `^when(?:ever)? (?:your (?<mine>${security}) (?:is|are)|${rival} ${security} (?:is|are)) checked, ?(?=.)`,
);
const turns: Readonly<Record<string, TimingFrame["effects"][number]["turnCondition"] | "any">> = {
  AllTurns: "any",
  YourTurn: "yourTurn",
  OpponentsTurn: "opponentsTurn",
};

export function readSecurityCheckLead({ clause, frame }: Checked): Checked | undefined {
  const own = ownCheck.exec(clause.template);
  const checked = own ?? seatCheck.exec(clause.template);
  const isTimed = frame.effects.every(
    ({ trigger, isSecurity, isFromTrash, isBreeding }) =>
      (own ? trigger === "YourTurn" : trigger in turns) && !isSecurity && !isFromTrash && !isBreeding,
  );
  const condition: Condition = own
    ? { kind: "triggerAttackerIsSelf" }
    : { kind: "triggerRemovedSecuritySeat", seat: checked?.groups?.mine ? "mine" : "opponent" };
  return checked && isTimed
    ? {
        clause: sliceClauseTemplate({ clause, start: checked[0].length }),
        frame: {
          group: TimingGroup.TRIGGERED.value,
          effects: frame.effects.map(({ trigger, ...effect }) => {
            const turnCondition = turns[trigger];
            return {
              ...effect,
              trigger: "OnSecurityCheck",
              ...(turnCondition && turnCondition !== "any" && { turnCondition }),
              condition,
            };
          }),
        },
      }
    : undefined;
}
