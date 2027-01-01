import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ReplacementEvent } from "@aegis/shared/effects/ir/actions/replacement";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

type Params = { clause: FoldedClause; event: ReplacementEvent | undefined; isAnotherCard?: boolean };

const staying =
  /^(?:it|this digimon) doesn't leave(?: the battle area)?$|^prevent (?:(?:it|this digimon) from leaving(?: play| the battle area)?|it|(?:that|the|its) removal)$/;
const surviving = /^(?:it|this digimon) isn't deleted$|^prevent (?:it|(?:that|the|its) deletion)$/;
const members = String.raw`# of (?:them|(?:those|the) (?:digimon|tamers)(?: (?:or|and) (?:digimon|tamers|\{cards\}))?)`;
const oneStays = new RegExp(
  `^(?:${members} doesn't leave(?: play| the battle area)?|prevent ${members} from leaving(?: play| the battle area)?)$`,
);
const oneSurvives = new RegExp(`^(?:${members} isn't deleted|prevent ${members} from being deleted)$`);

export function readPrintedPrevention({ clause: { text, values }, event, isAnotherCard }: Params): Action | undefined {
  if (isAnotherCard) {
    const isSpared = (event === "wouldLeavePlay" ? oneStays : oneSurvives).test(text);
    return isSpared && values[0] === 1 && !/# /.test(text.replace(/^(?:prevent )?# /, ""))
      ? { kind: "Prevent" }
      : undefined;
  }
  const isPrevented =
    (event === "wouldLeavePlay" && staying.test(text)) || (event === "wouldBeDeleted" && surviving.test(text));
  return isPrevented ? { kind: "Prevent" } : undefined;
}
