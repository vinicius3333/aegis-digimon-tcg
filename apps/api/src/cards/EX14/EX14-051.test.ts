import { describe, expect, it } from "vitest";
import { digivolutionRequirementsFor, getCardDefinition } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { settle, setupEngine } from "#api/engine/testkit/harness";
import { compiled } from "./EX14-051.js";
import "../index.js";

const cardId = "EX14-051";
const lucemon = "BT4-115";
const highDpLucemon = "EX10-052";
const purpleLevel4 = "BT4-082";
const level3 = "BT1-009";
const level4 = "BT1-014";
const level5 = "BT1-038";
const filler = "BT1-013";

const fieldCardIds = (players: { battleArea: { topCard: { cardId: string } }[] }[], seat: 0 | 1) =>
  players[seat]!.battleArea.map((permanent) => permanent.topCard.cardId);

describe("EX14-051 Lucemon: Chaos Mode", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "EX14",
      nameEn: "Lucemon: Chaos Mode",
      colors: ["Purple", "Yellow"],
      kinds: ["Digimon"],
      level: 5,
      playCost: 13,
      dp: 13000,
      evoCosts: [
        { color: "Purple", level: 4, memoryCost: 7 },
        { color: "Yellow", level: 4, memoryCost: 7 },
      ],
      forms: ["Ultimate"],
      attributes: ["Virus"],
      types: ["Demon Lord", "Pride", "Seven Great Demon Lords"],
      rarity: "SR",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
    expect(digivolutionRequirementsFor(cardId)).toEqual(compiled.digivolutionRequirement);
  });

  it("plays by Assembly with a 10000 DP or lower [Lucemon] from the trash for 5 less", async () => {
    const s = setupEngine({
      0: { hand: [{ card: cardId, as: "chaos" }], trash: [{ card: lucemon, as: "material" }] },
    });
    s.state.memory = 8;
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("chaos").instanceId,
        assembly: { materialInstanceIds: [s.inst("material").instanceId] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.length === 1);

    const played = s.state.players[0]!.battleArea[0]!;
    expect(s.state.memory).toBe(0);
    expect(played.topCard.cardId).toBe(cardId);
    expect(played.stack.map((card) => card.cardId)).toEqual([lucemon]);
  });

  it("refuses a [Lucemon] Assembly material above 10000 DP", async () => {
    const s = setupEngine({
      0: { hand: [{ card: cardId, as: "chaos" }], trash: [{ card: highDpLucemon, as: "material" }] },
    });
    s.state.memory = 8;
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("chaos").instanceId,
        assembly: { materialInstanceIds: [s.inst("material").instanceId] },
      }),
    ).toMatchObject({ ok: false });
  });

  it("trashes their top security card and recovers when the opponent deletes nothing", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: lucemon, as: "base" }],
          hand: [
            { card: cardId, as: "chaos" },
            { card: filler, as: "cost" },
          ],
          deck: [filler, { card: filler, as: "recovery" }],
        },
        1: { security: [{ card: filler, as: "theirTop" }, filler] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    s.state.memory = 5;

    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("chaos").instanceId,
        alternateRequirementIndex: 0,
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.security.length === 1 && s.state.pendingDecision === undefined);

    expect(s.state.memory).toBe(0);
    expect(s.state.players[0]!.trash.map((card) => card.instanceId)).toEqual([s.inst("cost").instanceId]);
    expect(s.state.players[1]!.security).toHaveLength(1);
    expect(s.state.players[1]!.trash.map((card) => card.instanceId)).toEqual([s.inst("theirTop").instanceId]);
    expect(s.state.players[0]!.security.map((card) => card.instanceId)).toEqual([s.inst("recovery").instanceId]);
  });

  it("leaves security alone when the opponent deletes one of their Digimon", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: lucemon, as: "base" }],
          hand: [{ card: cardId, as: "chaos" }, filler],
          deck: [filler, filler],
        },
        1: { battleArea: [{ card: level5, as: "theirs" }], security: [filler, filler] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    s.state.memory = 5;

    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("chaos").instanceId,
        alternateRequirementIndex: 0,
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 0 && s.state.pendingDecision === undefined);

    expect(s.state.players[1]!.security).toHaveLength(2);
    expect(s.state.players[0]!.security).toHaveLength(0);
  });

  it("may delete the opponent's lowest level Digimon when a security stack is removed from", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: cardId, as: "chaos" }] },
        1: { battleArea: [{ card: level3 }, { card: level5 }], security: [filler, filler] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("chaos").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 1 && s.state.pendingDecision === undefined);

    expect(fieldCardIds(s.state.players, 1)).toEqual([level5]);
  });

  it("as an inherited effect deletes the opponent's lowest level Digimon when their security is removed from", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: purpleLevel4, as: "attacker", under: [cardId] }] },
        1: { battleArea: [{ card: level3 }, { card: level4 }], security: [filler, filler] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("attacker").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 1 && s.state.pendingDecision === undefined);

    expect(fieldCardIds(s.state.players, 1)).toEqual([level4]);
  });
});
