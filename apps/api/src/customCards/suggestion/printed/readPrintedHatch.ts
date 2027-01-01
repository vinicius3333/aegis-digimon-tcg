import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";
import { zoneMoveForms } from "#api/customCards/suggestion/printed/zoneMoveForms";

const forms: readonly PrintedForm<Action>[] = [
  [
    /^(?<choice>you may )?hatch(?: (?<cards># \{cards\}))?(?: (?:in|to an empty space in) your breeding area)?$/,
    ({ choice, cards }) =>
      !cards || (cards.values[0] === 1 && cards.filters[0]?.kind?.join() === "DigiEgg")
        ? { kind: "Hatch", ...(choice && { optional: true }) }
        : undefined,
  ],
  [
    /^you may (?<play>play .+),or hatch in your breeding area$/,
    ({ play }) => {
      const played = play && readPrintedPlay({ clause: play });
      return played && { kind: "Modal", choose: 1, options: [[played], [{ kind: "Hatch" }]], optional: true };
    },
  ],
  [
    /^hatch(?: (?<cards># \{cards\}))?(?: (?:in|to an empty space in) your breeding area)?,? ?or (?<move>move # \{cards\} from your breeding area to (?:your|the) battle area)$/,
    ({ cards, move }) => {
      const isEgg = !cards || (cards.values[0] === 1 && cards.filters[0]?.kind?.join() === "DigiEgg");
      const moved =
        move &&
        readFirstMatch({
          clause: { ...move, text: move.text.replace("move # {cards}", "move # of your {cards}") },
          forms: zoneMoveForms,
        });
      return isEgg && moved?.kind === "MovePermanent" && moved.target
        ? {
            kind: "Modal",
            choose: 1,
            options: [[{ kind: "Hatch" }], [moved]],
            optionConditions: [{ kind: "breedingAreaEmpty" }, { kind: "youHave", filter: moved.target.filter }],
          }
        : undefined;
    },
  ],
];

export function readPrintedHatch(clause: FoldedClause): Action | undefined {
  return readFirstMatch({ clause, forms });
}
