import { describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CardColor, EffectTiming, Phase } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { setupScenario } from "#api/engine/testkit/scenario";
import fixture from "#api/engine/scenarios/assembly-with-different-demon-names.fixture";
import "#api/cards/index";

const card = "EX14-077";
const source = { card, as: "source" };
const decline = { autoDeclineOptional: true, autoSelectCards: true, autoChooseOption: true };
const accept = { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true };
const materials = ["creepymon", "demidevimon", "vilemon", "impmon", "tamer", "option", "lilithmon"];

describe("Ogudomon", () => {
  it("has the seven sins and Avatar, without the Seven Great Demon Lords trait", () => {
    expect(getCardDefinition(card)).toMatchObject({
      nameEn: "Ogudomon",
      level: 7,
      colors: [CardColor.Purple],
      playCost: 16,
      dp: 16000,
      evoCosts: [{ level: 6, color: CardColor.Purple, memoryCost: 5 }],
      types: ["Avatar", "Pride", "Envy", "Wrath", "Sloth", "Greed", "Gluttony", "Lust"],
    });
  });

  it("assembles seven different names including a Tamer and an Option, then uses the red source", async () => {
    const s = setupScenario(fixture, decline);
    await s.ready();
    s.state.phase = Phase.Main;
    const materialInstanceIds = materials.map((alias) => s.inst(alias).instanceId);
    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("ogudomon").instanceId,
        assembly: { materialInstanceIds },
      }),
    ).toEqual({ ok: true });
    await settle();
    const player = s.state.players[0]!;
    expect(s.state.memory).toBe(0);
    expect(player.battleArea[0]!.topCard.cardId).toBe(card);
    expect(player.battleArea[0]!.stack.map(({ instanceId }) => instanceId)).toEqual(materialInstanceIds.toReversed());
    expect(player.trash.map(({ cardId }) => cardId)).toEqual(["EX14-053", "EX6-073", "BT3-091"]);
    expect(s.state.players[1]!.security).toHaveLength(2);
    expect(s.decisions.find(({ req }) => req.kind === "chooseOption")?.req.options?.effectTextEmphasis).toBe(
      "If there's black in your opponent's trash or this Digimon's digivolution cards, ＜De-Digivolve 4＞ 1 of their Digimon.",
    );
    expect(s.decisions.find(({ req }) => req.kind === "optional")?.req.options?.effectTextEmphasis).toBe(
      "If green, this Digimon may battle 1 of their Digimon.",
    );
    expect(s.state.pendingDecision).toBeUndefined();
  });

  it.each(["otherCreepymon", "avatar", undefined])(
    "rejects a duplicate name, wrong trait or missing material (%s)",
    async (last) => {
      const s = setupScenario(fixture, decline);
      await s.ready();
      s.state.phase = Phase.Main;
      const selected = materials.slice(0, 6);
      if (last) {
        selected.push(last);
      }
      expect(
        s.engine.applyIntent(0, {
          type: "playCard",
          instanceId: s.inst("ogudomon").instanceId,
          assembly: { materialInstanceIds: selected.map((alias) => s.inst(alias).instanceId) },
        }),
      ).toEqual({ ok: false, reason: "invalid-material" });
      expect(s.state.memory).toBe(9);
      expect(s.state.players[0]!.trash).toHaveLength(10);
    },
  );

  it.each([
    { base: "BT3-089", alternate: false, legal: true },
    { base: "BT18-082", alternate: true, legal: true },
    { base: "EX6-058", alternate: true, legal: true },
    { base: "EX14-047", alternate: true, legal: false },
    { base: "BT1-080", alternate: false, legal: false },
  ])("checks the five-memory evolution over $base (alternate=$alternate)", async ({ base, alternate, legal }) => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: base, as: "base", under: ["BT2-074"] }], hand: [source], deck: ["BT1-009"] },
        1: { battleArea: [{ card: "BT1-084", as: "target" }], security: 3 },
      },
      decline,
    );
    s.state.memory = 5;
    await s.ready();
    const host = s.perm("base");
    const initialDP = host.currentDP;
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: host.permanentId,
        instanceId: s.inst("source").instanceId,
        useAlternateCost: alternate,
      }).ok,
    ).toBe(legal);
    await settle();
    expect(s.state.memory).toBe(legal ? 0 : 5);
    expect(host.topCard.cardId).toBe(legal ? card : base);
    expect(host.stack.map(({ cardId }) => cardId)).toEqual(legal ? ["BT2-074", base] : ["BT2-074"]);
    expect(host.currentDP).toBe(legal ? 16000 : initialDP);
    expect(observe(s.engine).hasKeyword(host, "Retaliation")).toBe(true);
    expect(s.state.players[0]!.hand.map(({ cardId }) => cardId)).toEqual([legal ? "BT1-009" : card]);
    expect(s.perm("target").currentDP).toBe(base === "BT18-082" ? 3000 : 15000);
    expect(s.state.players[1]!.security).toHaveLength(base === "EX6-058" ? 2 : 3);
  });

  it("de-digivolves four, then checks the newly trashed blue and red cards in order", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ ...source, under: ["EX6-056"] }] },
        1: {
          battleArea: [
            { card: "BT1-084", as: "target", under: ["BT1-001", "BT1-009", "BT1-015", "BT1-038", "BT1-025"] },
          ],
          security: 3,
        },
      },
      decline,
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    expect(s.perm("target").topCard.cardId).toBe("BT1-009");
    expect(s.perm("target").stack).toHaveLength(0);
    expect(s.state.players[1]!.trash).toHaveLength(6);
    expect(s.state.players[1]!.security).toHaveLength(2);
  });

  it("trashes all cards under one opposing Tamer and ignores the controller's trash and face-down colors", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ ...source, under: [{ card: "BT1-009", faceUp: false }] }], trash: ["BT1-045"] },
        1: {
          trash: ["BT1-027"],
          battleArea: [
            { card: "BT1-085", as: "tamer", under: ["BT3-089", "BT2-068"] },
            { card: "BT1-080", as: "other" },
          ],
          security: 3,
        },
      },
      decline,
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    expect(s.perm("tamer").stack).toHaveLength(0);
    expect(s.state.players[1]!.trash.map(({ cardId }) => cardId)).toEqual(
      expect.arrayContaining(["BT3-089", "BT2-068"]),
    );
    expect(s.state.players[1]!.battleArea).toHaveLength(2);
    expect(s.state.players[1]!.security).toHaveLength(3);
  });

  it("highlights only the color clause being resolved when every color is present", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [source] },
        1: {
          trash: ["BT2-055", "BT1-027", "BT1-045", "BT1-009", "BT1-064"],
          battleArea: [
            { card: "BT1-084", under: ["BT1-009", "BT1-015"] },
            { card: "BT1-084", under: ["BT1-009", "BT1-015"] },
            { card: "BT1-085", under: ["BT1-009"] },
          ],
          security: 3,
        },
      },
      decline,
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    const highlighted = s.decisions.map(({ req }) => req.options?.effectTextEmphasis);
    expect([...new Set(highlighted)]).toEqual([
      "If there's black in your opponent's trash or this Digimon's digivolution cards, ＜De-Digivolve 4＞ 1 of their Digimon.",
      "If blue, trash all cards under 1 of their Digimon or Tamers.",
      "If yellow, 1 of their Digimon gets -12000 DP until their turn ends.",
      "If green, this Digimon may battle 1 of their Digimon.",
      "Then, you may delete 1 Digimon.",
    ]);
    expect(s.state.players[1]!.security).toHaveLength(2);
  });

  it("keeps the yellow penalty through the opponent's turn and removes it at turn end", async () => {
    const deck = ["BT1-009", "BT1-009"];
    const s = setupEngine(
      {
        0: { battleArea: [source], deck },
        1: { battleArea: [{ card: "BT1-084", as: "target" }], trash: ["BT1-045"], deck },
      },
      decline,
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("source"));
    expect(s.perm("target").currentDP).toBe(3000);
    await advance(s.engine).runTurn(0);
    expect(s.perm("target").currentDP).toBe(3000);
    s.state.turnSeat = 1;
    s.state.memory = 3;
    await advance(s.engine).runTurn(1);
    expect(s.perm("target").currentDP).toBe(15000);
  });

  it.each([EffectTiming.OnPlay, EffectTiming.WhenDigivolving, EffectTiming.OnUseAttack])(
    "shares one red trash across all timings starting with %s",
    async (timing) => {
      const s = setupEngine({ 0: { battleArea: [source] }, 1: { trash: ["BT1-009"], security: 4 } }, decline);
      await s.ready();
      for (const next of [timing, EffectTiming.OnPlay, EffectTiming.WhenDigivolving, EffectTiming.OnUseAttack]) {
        await advance(s.engine).fire(next, s.perm("source"));
      }
      expect(s.state.players[1]!.security).toHaveLength(3);
      expect(s.state.players[0]!.battleArea).toHaveLength(1);
    },
  );

  it("trashes the top security before the normal attack check, even with red in both zones", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ ...source, under: ["EX6-058"] }] },
        1: { trash: ["BT1-009"], security: ["BT1-085", "BT1-027", "BT1-045"] },
      },
      decline,
    );
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("source").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await advance(s.engine).finishAttack();
    expect(s.state.players[1]!.security.map(({ cardId }) => cardId)).toEqual(["BT1-045"]);
    expect(s.state.players[1]!.trash.map(({ cardId }) => cardId)).toEqual(["BT1-009", "BT1-085", "BT1-027"]);
    expect(s.state.players[1]!.battleArea).toHaveLength(0);
    expect(s.state.pendingDecision).toBeUndefined();
  });

  it.each([true, false])("offers the green battle and a separate deletion (accept=%s)", async (take) => {
    const preferInstanceIds: string[] = [];
    const s = setupEngine(
      {
        0: { battleArea: [source] },
        1: {
          trash: ["BT1-064"],
          battleArea: [
            { card: "BT1-009", as: "first" },
            { card: "BT1-027", as: "second" },
          ],
        },
      },
      take ? { ...accept, preferInstanceIds } : decline,
    );
    preferInstanceIds.push(s.inst("first").instanceId, s.inst("second").instanceId);
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnUseAttack, s.perm("source"));
    expect(s.state.players[1]!.battleArea).toHaveLength(take ? 0 : 2);
    expect(s.state.players[0]!.battleArea).toHaveLength(1);
  });

  it("lets the player back out of the green battle at target selection and still offers the deletion", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [source] },
        1: { trash: ["BT1-064"], battleArea: ["BT1-009", "BT1-027"] },
      },
      { autoAcceptOptional: true, autoSelectCards: false },
    );
    await s.ready();
    const resolution = advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    const pickNothing = async (emphasis: string) => {
      await settle();
      const { req } = s.decisions.at(-1)!;
      expect(req).toMatchObject({ kind: "chooseTargets", options: { min: 0, max: 1, effectTextEmphasis: emphasis } });
      expect(
        s.engine.applyIntent(0, {
          type: "respondDecision",
          decisionId: req.decisionId,
          response: { kind: "chooseTargets", instanceIds: [] },
        }),
      ).toEqual({ ok: true });
    };
    await pickNothing("If green, this Digimon may battle 1 of their Digimon.");
    await pickNothing("Then, you may delete 1 Digimon.");
    await resolution;
    expect(s.state.players[1]!.battleArea).toHaveLength(2);
    expect(s.state.pendingDecision).toBeUndefined();
  });

  it.each([true, false])("offers one trash selection on deletion and ignores the hand (play=%s)", async (play) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [source],
          hand: ["EX6-058"],
          trash: ["EX14-040", { card: "BT3-091", as: "lilithmon" }],
        },
      },
      play ? accept : decline,
    );
    await s.ready();
    const lilithmon = s.inst("lilithmon").instanceId;
    const memory = s.state.memory;
    await advance(s.engine).verb.deletePermanent([s.perm("source").permanentId]);
    await settle();
    expect(s.decisions.map(({ req }) => req.kind)).toEqual(["selectCards"]);
    expect(s.decisions[0]?.req.options).toMatchObject({
      candidateInstanceIds: [lilithmon],
      min: 0,
      max: 1,
      purpose: "optionalTarget",
    });
    const player = s.state.players[0]!;
    expect(player.hand.map(({ cardId }) => cardId)).toEqual(["EX6-058"]);
    expect(player.trash.map(({ cardId }) => cardId)).toEqual(play ? ["EX14-040", card] : ["EX14-040", "BT3-091", card]);
    expect(player.battleArea.map(({ topCard }) => topCard.instanceId)).toEqual(play ? [lilithmon] : []);
    expect(s.state.memory).toBe(memory);
    expect(s.state.pendingDecision).toBeUndefined();
  });

  it("can delete itself without a matching color and play just one Demon Lord from trash for free", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [source], hand: ["EX6-058"], trash: ["EX14-040", "EX6-073", "BT3-091", "BT2-111"] },
      },
      accept,
    );
    await s.ready();
    const memory = s.state.memory;
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    await settle();
    expect(s.state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(["BT3-091"]);
    expect(s.state.players[0]!.hand.map(({ cardId }) => cardId)).toEqual(["EX6-058"]);
    expect(s.state.players[0]!.trash.map(({ cardId }) => cardId)).toEqual(["EX14-040", "EX6-073", "BT2-111", card]);
    expect(s.state.memory).toBe(memory);
  });

  it.each([
    { purple: true, use: true },
    { purple: true, use: false },
    { purple: false, use: true },
  ])("uses a free Option only when its color is available and accepted ($purple, $use)", async ({ purple, use }) => {
    const s = setupEngine(
      {
        0: { battleArea: [source, purple ? "BT3-089" : "BT1-009"], trash: ["BT12-110"] },
        1: { battleArea: ["BT1-009"] },
      },
      use ? accept : decline,
    );
    await s.ready();
    const memory = s.state.memory;
    await advance(s.engine).verb.deletePermanent([s.perm("source").permanentId]);
    await settle();
    expect(s.state.players[1]!.battleArea).toHaveLength(purple && use ? 0 : 1);
    expect(s.state.players[0]!.trash.map(({ cardId }) => cardId)).toEqual(
      purple && use ? [card, "BT12-110"] : ["BT12-110", card],
    );
    expect(s.state.memory).toBe(memory);
  });
});
