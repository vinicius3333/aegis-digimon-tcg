import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isTamerFilter } from "#api/customCards/suggestion/printed/isTamerFilter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

type PlayPlace = { zone: ZoneRef; hostFilter?: Filter; isOwnStack?: boolean; faceUp?: true };

const anyOfYours = "(?:(?:one|any|#) of )?your";

export const playPlaces: readonly PrintedForm<PlayPlace>[] = [
  [/^hand$/, () => ({ zone: "hand" })],
  [/^trash$/, () => ({ zone: "trash" })],
  [/^(?:this digimon's|its) digivolution cards$/, () => ({ zone: "digivolutionCards", isOwnStack: true })],
  [/^(?:this (?:digimon|tamer)'s|its) link cards$/, () => ({ zone: "linked", hostFilter: { isSelfRef: true } })],
  [/^under this tamer$/, () => ({ zone: "underThisTamer" })],
  [/^your face-up security (?:cards|stack)$/, () => ({ zone: "security", faceUp: true })],
  [/^your security (?:cards|stack)$/, () => ({ zone: "security" })],
  [
    new RegExp(`^under ${anyOfYours} (?<host>\\{cards\\}) on the field$`),
    ({ host }) => {
      const place = readHostedPlace({ host: host?.filters[0] });
      return isTamerFilter(host?.filters[0]) || !place
        ? undefined
        : { ...place, hostFilter: { ...place.hostFilter, zone: ["battleArea", "breeding"] } };
    },
  ],
  [
    new RegExp(`^under ${anyOfYours} (?<host>\\{cards\\})$`),
    ({ host }) => (isTamerFilter(host?.filters[0]) ? { zone: "underTamers" } : undefined),
  ],
  [
    new RegExp(`^${anyOfYours} (?<host>\\{cards\\})'s digivolution cards$`),
    ({ host }) => readHostedPlace({ host: host?.filters[0] }),
  ],
  [
    /^the digivolution cards of your (?<host>\{cards\}) in the breeding area$/,
    ({ host }) => readHostedPlace({ host: host?.filters[0], zone: "breeding" }),
  ],
  [
    /^that digimon's digivolution cards$/,
    (_, subject) =>
      subject?.sourceRef === "triggerSubject"
        ? { zone: "digivolutionCards", hostFilter: { sourceRef: "triggerSubject" } }
        : undefined,
  ],
];

function readHostedPlace({ host, zone }: { host: Filter | undefined; zone?: "breeding" }): PlayPlace | undefined {
  return host && isFieldFilter(host)
    ? { zone: "digivolutionCards", hostFilter: { ...host, controller: "mine", ...(zone && { zone }) } }
    : undefined;
}
