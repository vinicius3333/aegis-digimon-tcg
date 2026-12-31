import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { isFields } from "#api/customCards/suggestion/isFields";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";
import { splitPrintedChoice } from "#api/customCards/suggestion/splitPrintedChoice";

type Params = { text: string; actions: readonly Action[] };

const printedCost =
  /\bby (?!dropping\b|digivolving it into this card\b)[a-z-]+ing\b(?:\[[^\]]*\]|[^.:・"[\]])*?(?=,(?!\s*(?:\[|or |and )))/gi;

export function printCosts({ text, actions }: Params): Action[] | undefined {
  const wordings = [...text.matchAll(printedCost)].map(([wording]) => wording);
  const choices = new Set<unknown>();
  let position = 0;
  const printed = JSON.parse(JSON.stringify(actions), (key: string, value: unknown) => {
    if (value === costMarks.acted) {
      return wordings[position++];
    }
    const choice = costMarks.choices.findIndex((mark) => mark === value);
    if (choice >= 0) {
      const wording = splitPrintedChoice(wordings[position] ?? "")?.[choice];
      if (key !== "raw") {
        return wording && getLabel(wording);
      }
      position += wording ? choice : wordings.length + 1;
      choices.add(wording);
      return wording;
    }
    if (key !== "cost" || !isFields(value) || choices.has(value.raw)) {
      return value;
    }
    const raw = wordings[position++];
    return value.kind === "trashBottomFaceDownUnderDigimon" ? value : { ...value, raw };
  }) as Action[];
  return position === wordings.length ? printed : undefined;
}

function getLabel(wording: string): string {
  const cost = wording.replace(/^by /i, "");
  return `${cost.charAt(0).toUpperCase()}${cost.slice(1)}`;
}
