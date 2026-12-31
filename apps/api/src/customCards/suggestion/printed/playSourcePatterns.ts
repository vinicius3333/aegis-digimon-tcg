import { playPlaces } from "#api/customCards/suggestion/printed/playPlaces";

const place = playPlaces.map(([pattern]) => pattern.source.slice(1, -1).replace("?<host>", "?:")).join("|");
const joiner = "(?:,or |, ?| and/or | or )(?:from )?";

export const playSourcePatterns = {
  any: `(?:${place})(?:${joiner}(?:${place})){0,2}`,
  listed: new RegExp(`^(?<first>${place})(?:${joiner}(?<second>${place}))?(?:${joiner}(?<third>${place}))?$`),
} as const;
