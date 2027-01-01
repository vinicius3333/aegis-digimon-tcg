import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { playPlaces } from "#api/customCards/suggestion/printed/playPlaces";
import { playSourcePatterns } from "#api/customCards/suggestion/printed/playSourcePatterns";
import { readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

type PlaySource = {
  from: ZoneRef[];
  facts: Pick<Filter, "hostFilter" | "faceUp">;
  isOwnStack: boolean;
  isOneHost: boolean;
};
type Params = { clause: FoldedClause | undefined; subject?: Target };

const looseZones: readonly ZoneRef[] = ["hand", "trash"];
const oneHost = /(?:^|from |under )(?:one|#) of your /;

export function readPlaySource({ clause, subject }: Params): PlaySource | undefined {
  const { first, second, third } = (clause && matchFoldedClause({ clause, pattern: playSourcePatterns.listed })) ?? {};
  const printed = [first, second, third].filter((place) => place !== undefined);
  const places = printed
    .map((place) => readFirstMatch({ clause: place, forms: playPlaces, subject }))
    .filter((place) => place !== undefined);
  const hosted = places.filter(({ zone }) => !looseZones.includes(zone));
  const isSingleHost = printed.every(({ text, values }) => !text.includes("# of") || values[0] === 1);
  if (places.length === 0 || places.length < printed.length || hosted.length > 1 || !isSingleHost) {
    return undefined;
  }
  const zones = places.map(({ zone }) => zone);
  const [host] = hosted;
  return {
    from: [...looseZones.filter((zone) => zones.includes(zone)), ...hosted.map(({ zone }) => zone)],
    facts: {
      ...(host?.hostFilter && { hostFilter: host.hostFilter }),
      ...(host?.faceUp && { faceUp: true }),
    },
    isOwnStack: host?.isOwnStack === true,
    isOneHost: oneHost.test(clause?.text ?? ""),
  };
}
