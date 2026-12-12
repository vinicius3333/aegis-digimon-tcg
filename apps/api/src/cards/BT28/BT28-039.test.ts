import { describe, expect, it } from "vitest";
import { digivolutionRequirementsFor, getCardDefinition } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { settle, setupEngine, type EngineSetup } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { compiled } from "./BT28-039.js";
import "../index.js";

const cardId = "BT28-039";
const magnamon = "BT8-038";
const lowDpArmorForm = "BT16-009";
const xAntibody = "BT9-109";
const yellowLevel5 = "BT1-059";
const blueLevel5 = "BT1-038";
const redLevel5 = "BT1-020";
const opponentLevel5 = "BT1-038";
const opponentLevel6 = "EX6-058";
const filler = "BT1-013";

function digivolve(s: EngineSetup, alternateRequirementIndex?: number) {
  return s.engine.applyIntent(0, {
    type: "digivolve",
    permanentId: s.perm("base").permanentId,
    instanceId: s.inst("magnamon").instanceId,
    ...(alternateRequirementIndex === undefined ? {} : { alternateRequirementIndex }),
  });
}

function setupDigivolve(base: string, options: { under?: string[]; opponent?: string[]; accept?: boolean } = {}) {
  return setupEngine(
    {
      0: {
        battleArea: [{ card: base, as: "base", under: options.under ?? [] }],
        hand: [{ card: cardId, as: "magnamon" }],
        deck: [filler, filler],
      },
      1: { battleArea: (options.opponent ?? []).map((card) => ({ card })) },
    },
    options.accept === false
      ? { autoDeclineOptional: true, autoSelectCards: true }
      : { autoAcceptOptional: true, autoSelectCards: true },
  );
}

describe("BT28-039 Magnamon (X Antibody)", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "BT28",
      nameEn: "Magnamon (X Antibody)",
      colors: ["Yellow", "Blue"],
      kinds: ["Digimon", "Option"],
      level: 6,
      playCost: 5,
      dp: 12000,
      evoCosts: [
        { color: "Yellow", level: 5, memoryCost: 4 },
        { color: "Blue", level: 5, memoryCost: 4 },
      ],
      forms: ["Mega"],
      attributes: ["Vaccine"],
      types: ["Holy Warrior", "X Antibody", "Royal Knight"],
      isDualCard: true,
      dualEffect: "Shining Gold Solar Storm",
      optionColorRequirements: ["Yellow"],
      rarity: "SR",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
    expect(digivolutionRequirementsFor(cardId)).toEqual(compiled.digivolutionRequirement);
  });

  it.each([
    ["yellow", yellowLevel5],
    ["blue", blueLevel5],
  ])("digivolves from a %s level 5 Digimon for 4", async (_color, base) => {
    const s = setupDigivolve(base, { accept: false });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s)).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(0);
  });

  it("can't digivolve from a level 5 Digimon that is neither yellow nor blue", async () => {
    const s = setupDigivolve(redLevel5);
    s.state.memory = 10;
    await s.ready();
    expect(digivolve(s)).toMatchObject({ ok: false });
  });

  it("digivolves from a Digimon with [Magnamon] in its name for 4", async () => {
    const s = setupDigivolve(magnamon, { accept: false });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s, 0)).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(0);
  });

  it("digivolves from an [Armor Form] Digimon only while it has 10000 DP or more", async () => {
    const low = setupDigivolve(lowDpArmorForm, { accept: false });
    low.state.memory = 4;
    await low.ready();
    expect(digivolve(low, 1)).toMatchObject({ ok: false });

    const boosted = setupDigivolve(lowDpArmorForm, { accept: false });
    boosted.state.memory = 4;
    await boosted.ready();
    boosted.perm("base").currentDP = 10000;
    expect(digivolve(boosted, 1)).toEqual({ ok: true });
    await settle(() => boosted.perm("base").topCard.cardId === cardId && boosted.state.pendingDecision === undefined);
    expect(boosted.state.memory).toBe(0);
  });

  it("has ＜Security A. +1＞, ＜Blocker＞, ＜Armor Purge＞ and the [Armor Form] and [Free] traits", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: cardId, as: "magnamon" }] } });
    await s.ready();
    const view = observe(s.engine);
    expect(view.hasKeyword(s.perm("magnamon"), "Blocker")).toBe(true);
    expect(view.hasKeyword(s.perm("magnamon"), "Armor Purge")).toBe(true);
    expect(view.hasKeyword(s.perm("magnamon"), "SecurityAttack")).toBe(true);
    expect(view.hasEffectiveTrait(s.perm("magnamon"), "Armor Form")).toBe(true);
    expect(view.hasEffectiveTrait(s.perm("magnamon"), "Free")).toBe(true);
  });

  it("trashes a [Magnamon] from its stack to activate its Option side once for each opposing Digimon", async () => {
    const s = setupDigivolve(yellowLevel5, { under: [magnamon], opponent: [opponentLevel5, opponentLevel6] });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s)).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.trash.length === 1 && s.state.pendingDecision === undefined);

    expect(s.perm("base").stack.map((card) => card.cardId)).toEqual([yellowLevel5]);
    expect(s.state.players[0]!.trash.map((card) => card.cardId)).toEqual([magnamon]);
    expect(s.perm("base").currentDP).toBe(18000);
    expect(s.state.players[1]!.trash.map((card) => card.cardId)).toEqual([opponentLevel5]);
    expect(s.state.players[1]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual([opponentLevel6]);
  });

  it("can't trash [X Antibody], which effects can't trash from digivolution cards", async () => {
    const s = setupDigivolve(yellowLevel5, { under: [xAntibody], opponent: [opponentLevel5] });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s)).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);

    expect(s.state.players[0]!.trash).toHaveLength(0);
    expect(s.perm("base").currentDP).toBe(12000);
  });

  it("keeps its stack and skips the Option side when the controller declines", async () => {
    const s = setupDigivolve(yellowLevel5, { under: [magnamon], opponent: [opponentLevel5], accept: false });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s)).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);

    expect([...s.perm("base").stack.map((card) => card.cardId)].sort()).toEqual([magnamon, yellowLevel5].sort());
    expect(s.perm("base").currentDP).toBe(12000);
    expect(s.state.players[1]!.battleArea).toHaveLength(1);
  });

  it("uses its Option side with an [Armor Form] Digimon on the field", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: lowDpArmorForm, as: "mine" }], hand: [{ card: cardId, as: "option" }] },
        1: { battleArea: [{ card: opponentLevel5, as: "opponent" }] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    s.state.memory = 10;
    await s.ready();
    expect(
      s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId, useAs: "option" }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 0 && s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(5);
    expect(s.perm("mine").currentDP).toBe(8000);
  });

  it("needs a yellow card or an [Armor Form] Digimon to use its Option side", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: redLevel5 }], hand: [{ card: cardId, as: "option" }] } });
    s.state.memory = 10;
    await s.ready();
    expect(
      s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId, useAs: "option" }),
    ).toEqual({ ok: false, reason: "color-requirement-unmet" });
  });
});
