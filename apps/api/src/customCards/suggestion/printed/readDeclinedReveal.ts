import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedDeckReveal } from "#api/customCards/suggestion/printed/readPrintedDeckReveal";
import { readRevealSlots } from "#api/customCards/suggestion/printed/readRevealSlots";

const declined =
  /^(?<opening>reveal the top [^.,]{1,20} of your deck\.)(?<choice>you may digivolve [^.]+?\.)if you (?:don't|didn't)(?: digivolve)?,(?<step>add [^.]+? to hand)\.(?:then,)?(?<end>(?:place|return|trash) the (?:rest|remaining)\b[^.]*)$/;

export function readDeclinedReveal(clause: FoldedClause): Action[] | undefined {
  const { opening, choice, step, end } = matchFoldedClause({ clause, pattern: declined }) ?? {};
  if (!opening || !choice || !step || !end) {
    return undefined;
  }
  const [reveal, ...others] = readPrintedDeckReveal(joinFoldedClauses([opening, choice, end])) ?? [];
  const added = readRevealSlots({ clause: step });
  return reveal?.kind === "RevealAdd" && reveal.digivolveOption && others.length === 0 && added
    ? [{ ...reveal, add: added.slots.map((slot) => ({ ...slot, ifDigivolveDeclined: true })) }]
    : undefined;
}
