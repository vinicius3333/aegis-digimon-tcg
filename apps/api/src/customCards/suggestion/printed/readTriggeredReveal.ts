import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedDeckReveal } from "#api/customCards/suggestion/printed/readPrintedDeckReveal";

const underTrigger = / as (?:any of )?(?:that|those) digimon's bottom digivolution cards?(?=\.)/;

export function readTriggeredReveal({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const text = clause.text.replace(underTrigger, " under this digimon");
  if (subject?.sourceRef !== "triggerSubject" || text === clause.text || text.includes("this digimon's")) {
    return undefined;
  }
  return readPrintedDeckReveal({ ...clause, text })?.map((action) =>
    action.kind === "RevealAdd"
      ? {
          ...action,
          add: action.add.map((slot) => ({
            ...slot,
            ...(slot.underFilter?.isSelfRef && { underFilter: { isTriggerSource: true } }),
          })),
        }
      : action,
  );
}
