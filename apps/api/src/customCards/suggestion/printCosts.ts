import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { isFields } from "#api/customCards/suggestion/isFields";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";
import { splitPrintedChoice } from "#api/customCards/suggestion/splitPrintedChoice";

type Params = { text: string; actions: readonly Action[] };

const watcherKinds: ReadonlySet<Action["kind"]> = new Set(["Replacement", "SubTrigger"]);
const printedCost =
  /\bby (?!dropping\b|having \d+ dp\b|moving this digimon from the breeding area\b)[a-z-]+ing\b(?:\[[^\]]*\]|[^.:・"[\]])*?(?=,(?!\s*(?:\[|or |and )))/gi;

export function printCosts({ text, actions }: Params): Action[] | undefined {
  const [first, ...others] = actions;
  if (first && others.length > 0 && others.every((other) => isSameReaction({ first, other }))) {
    const [known] = printCosts({ text, actions: [first] }) ?? [];
    return known && "actions" in known
      ? actions.map((action) => ({ ...action, actions: known.actions }) as Action)
      : undefined;
  }
  const isDigivolvedFromTrash = JSON.stringify(actions).includes('"digivolveFromTrash":true');
  const wordings = [...text.matchAll(printedCost)]
    .map(([wording]) => wording)
    .filter((wording) => !(isDigivolvedFromTrash && /^by digivolving it into this card\b/i.test(wording)));
  const printed = printWordings({ wordings, actions });
  if (printed || actions.length < 2 || !actions.every(({ kind }) => watcherKinds.has(kind))) {
    return printed;
  }
  const shared = actions.flatMap((watcher) => printWordings({ wordings, actions: [watcher] }) ?? []);
  return shared.length === actions.length ? shared : undefined;
}

type WordingParams = { wordings: readonly string[]; actions: readonly Action[] };

function printWordings({ wordings, actions }: WordingParams): Action[] | undefined {
  const choices = new Set<unknown>();
  let position = 0;
  const printed = JSON.parse(JSON.stringify(actions), (key: string, value: unknown) => {
    if (key === "playAndRelocateSourceUnder") {
      position += 1;
      return value;
    }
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

function isSameReaction({ first, other }: Record<"first" | "other", Action>): boolean {
  return (
    first.kind === "SubTrigger" &&
    other.kind === "SubTrigger" &&
    !first.cost &&
    !other.cost &&
    JSON.stringify(first.actions) === JSON.stringify(other.actions)
  );
}

function getLabel(wording: string): string {
  const cost = wording.replace(/^by /i, "");
  return `${cost.charAt(0).toUpperCase()}${cost.slice(1)}`;
}
