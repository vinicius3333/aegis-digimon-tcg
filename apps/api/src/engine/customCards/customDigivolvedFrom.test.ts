import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { describe, expect, it } from "vitest";
import "#api/cards/index";

const levelFive = { kind: "digivolvedFromMatchesFilter", filter: { kind: ["Digimon"], levels: [5] } };
const gain = { kind: "GainMemory", amount: 1, condition: levelFive };
const intoEvolved = {
  kind: "Digivolve",
  target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
  into: { nameOrTrait: [{ match: "nameExact", tokens: ["High Tide"] }] },
  from: ["hand"],
  payCost: false,
  ignoreRequirements: true,
};

function setupDigivolution(levels: number[]) {
  const [first = 5, second = first] = levels;
  return setupCustomScriptMatch({
    cards: {
      first: { level: first },
      second: { level: second },
      source: { kind: CardKind.Tamer, playCost: 0, effects: [{ trigger: "OnPlay", actions: [intoEvolved] }] },
      evolved: {
        name: "High Tide",
        level: 6,
        evoCosts: [4, 5].map((level) => ({ color: CardColor.Red, level, memoryCost: 0 })),
        effects: [{ trigger: "WhenDigivolving", actions: [gain] }],
        dnaDigivolveRequirement: [{ cost: 0, materials: [{ level: first }, { level: second }] }],
      },
      relic: { level: 5 },
    },
    board: (ids) => ({
      0: {
        battleArea: levels.map((_, position) => ({
          card: position === 0 ? ids.first : ids.second,
          as: `base${position}`,
          under: [ids.relic],
        })),
        hand: [
          { card: ids.evolved, as: "evolved" },
          { card: ids.source, as: "source" },
        ],
      },
    }),
  });
}

describe("an effect that asks what its Digimon digivolved from", () => {
  it.each([
    { level: 5, gained: 1 },
    { level: 4, gained: 0 },
  ])("gains $gained memory from a level $level Digimon over a level 5 card", async ({ level, gained }) => {
    const match = setupDigivolution([level]);
    await match.ready();
    const { permanentId } = match.perm("base0");
    const { instanceId } = match.inst("evolved");
    expect(match.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId })).toEqual({ ok: true });
    await match.resolve();
    expect(match.state.memory).toBe(5 + gained);
  });

  it.each([
    { level: 5, gained: 1 },
    { level: 4, gained: 0 },
  ])("gains $gained memory when an effect digivolves a level $level Digimon", async ({ level, gained }) => {
    const match = setupDigivolution([level]);
    await match.play("source");
    expect(match.perm("base0").topCard.cardId).toBe(match.cardIds.evolved);
    expect(match.state.memory).toBe(5 + gained);
  });

  it.each([
    { levels: [4, 5], gained: 1 },
    { levels: [4, 4], gained: 0 },
  ])("gains $gained memory after a DNA digivolution of levels $levels", async ({ levels, gained }) => {
    const match = setupDigivolution(levels);
    await match.ready();
    const materialPermanentIds = ["base0", "base1"].map((alias) => match.perm(alias).permanentId);
    const { instanceId } = match.inst("evolved");
    expect(match.engine.applyIntent(0, { type: "dnaDigivolve", materialPermanentIds, instanceId })).toEqual({
      ok: true,
    });
    await match.resolve();
    expect(match.state.memory).toBe(5 + gained);
  });
});
