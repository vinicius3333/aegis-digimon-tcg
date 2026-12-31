import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { grantKeywords } from "#api/customCards/suggestion/grantKeywords";
import { printedDurations } from "#api/customCards/suggestion/printedDurations";

const timedGrant = new RegExp(
  `^this digimon gains ?(?<keywords><[^<>]+>(?:(?:, ?|,? ?and ?)<[^<>]+>)*) ?(?<duration>${Object.keys(printedDurations).join("|")})$`,
);

export function readTimedKeywords(text: string): Action[] | undefined {
  const { keywords, duration = "" } = timedGrant.exec(text)?.groups ?? {};
  const lasts = printedDurations[duration];
  return keywords && lasts
    ? grantKeywords({ keywords, target: { filter: { isSelfRef: true }, count: 1, isSelf: true }, duration: lasts })
    : undefined;
}
