import { describe, expect, it } from "vitest";
import { createCareerBattleId } from "#shared/career/createCareerBattleId";
import { parseCareerBattleId } from "#shared/career/parseCareerBattleId";
import { Perk } from "#shared/roguelike/Perk";

describe("parseCareerBattleId", () => {
  it.each([{ foeId: "agumon" }, { foeId: "agumon", anomaly: Perk.BRAWL.value }])("reads back %o", (battle) => {
    expect(parseCareerBattleId(createCareerBattleId(battle))).toEqual(battle);
  });

  it.each(["agumon", "career:", "career:unknown", "career:agumon:", "career:agumon:power", "career:agumon:brawl:x", 7])(
    "refuses %s",
    (battleId) => {
      expect(parseCareerBattleId(battleId)).toBeUndefined();
    },
  );
});
