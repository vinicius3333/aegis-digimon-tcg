import { describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

const cardId = "EX14-062";
const chaosMode = "EX14-051";
const larva = "BT18-086";
const lucemon = "EX14-020";
const costThirteenLucemon = "BT4-115";
const lucemonTextTamer = "EX11-067";
const purpleLevelSix = "EX14-059";
const yellowLevelSix = "BT1-063";
const blueLevelSix = "BT1-044";
const purpleLevelFive = "EX14-052";
const filler = "BT1-009";

type Setup = ReturnType<typeof setupEngine>;

const opponentCardIds = (s: Setup) => s.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId);

async function digivolveIntoSatanMode(s: Setup) {
  s.state.memory = 8;
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("base").permanentId,
      instanceId: s.inst("satan").instanceId,
      useAlternateCost: true,
    }),
  ).toEqual({ ok: true });
}

async function selectCards(s: Setup, seat: 0 | 1, names: string[]) {
  await settle(() => s.state.pendingDecision?.kind === "selectCards");
  const decision = s.decisions.at(-1)!;
  expect(decision.seat).toBe(seat);
  expect(
    s.engine.applyIntent(seat, {
      type: "respondDecision",
      decisionId: decision.req.decisionId,
      response: { kind: "selectCards", instanceIds: names.map((name) => s.inst(name).instanceId) },
    }),
  ).toEqual({ ok: true });
  return decision.req;
}

describe("EX14-062 Lucemon: Satan Mode", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      nameEn: "Lucemon: Satan Mode",
      nameJp: "ルーチェモン：サタンモード",
      colors: ["Purple"],
      level: 7,
      playCost: 16,
      dp: 16000,
      evoCosts: [
        { color: "Purple", level: 6, memoryCost: 6 },
        { color: "Yellow", level: 6, memoryCost: 6 },
      ],
      forms: ["Mega"],
      attributes: ["Virus"],
      types: ["Demon God", "Pride"],
      rarity: "UR",
    });
  });

  it.each([
    { base: chaosMode, alternate: true, ok: true },
    { base: larva, alternate: true, ok: true },
    { base: purpleLevelFive, alternate: true, ok: false },
    { base: purpleLevelSix, alternate: false, ok: true },
    { base: yellowLevelSix, alternate: false, ok: true },
    { base: blueLevelSix, alternate: false, ok: false },
  ])("digivolves for 6 from $base (alternate: $alternate): $ok", async ({ base, alternate, ok }) => {
    const s = setupEngine({
      0: { breeding: { card: base, as: "base" }, hand: [{ card: cardId, as: "satan" }], deck: [filler] },
    });
    s.state.memory = 8;
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("satan").instanceId,
        ...(alternate ? { useAlternateCost: true } : {}),
      }).ok,
    ).toBe(ok);
    await settle();
    expect(s.perm("base").topCard.cardId).toBe(ok ? cardId : base);
    expect(s.state.memory).toBe(ok ? 2 : 8);
  });

  it.each([
    { played: "stacked", area: "battle" },
    { played: "trashed", area: "battle" },
    { played: "stacked", area: "breeding" },
    { played: "trashed", area: "breeding" },
  ])("when digivolving, plays the $played [Lucemon] to the $area area and deletes 1 Digimon", async (testCase) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: chaosMode, as: "base", under: [{ card: lucemon, as: "stacked" }] },
            { card: purpleLevelFive, under: [lucemon] },
          ],
          hand: [{ card: cardId, as: "satan" }, lucemon],
          trash: [{ card: lucemon, as: "trashed" }, costThirteenLucemon, chaosMode, lucemonTextTamer, filler],
          deck: [filler, filler],
        },
        1: { battleArea: [filler] },
      },
      {
        autoAcceptOptional: true,
        autoChooseOption: true,
        preferOptionIndex: testCase.area === "battle" ? 0 : 1,
      },
    );
    await digivolveIntoSatanMode(s);
    const request = await selectCards(s, 0, [testCase.played]);
    expect([...request.options!.candidateInstanceIds!].sort()).toEqual(
      [s.inst("stacked").instanceId, s.inst("trashed").instanceId].sort(),
    );
    await settle(() => s.state.pendingDecision?.kind === "chooseTargets");
    const target = s.decisions.at(-1)!.req;
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: target.decisionId,
        response: { kind: "chooseTargets", instanceIds: [s.state.players[1]!.battleArea[0]!.permanentId] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 0 && s.state.pendingDecision === undefined);
    const player = s.state.players[0]!;
    const playedCard = testCase.area === "battle" ? player.battleArea.at(-1)!.topCard : player.breeding!.topCard;
    expect(playedCard.instanceId).toBe(s.inst(testCase.played).instanceId);
    expect(s.state.memory).toBe(2);
    expect(opponentCardIds(s)).toEqual([]);
  });

  it("on play, plays [Lucemon] to the battle area while the breeding area is occupied", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: cardId, as: "satan" }],
          breeding: { card: filler, as: "occupied" },
          trash: [{ card: lucemon, as: "played" }],
        },
        1: { battleArea: [filler] },
      },
      { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true, preferOptionIndex: 1 },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("satan"));
    await settle(() => s.state.players[1]!.battleArea.length === 0 && s.state.pendingDecision === undefined);
    expect(s.perm("occupied").topCard.cardId).toBe(filler);
    expect(s.state.players[0]!.battleArea.at(-1)!.topCard.instanceId).toBe(s.inst("played").instanceId);
  });

  it("keeps the played [Lucemon] when you decline to delete", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: cardId, as: "satan" }], trash: [{ card: lucemon, as: "played" }] },
        1: { battleArea: [filler] },
      },
      { autoAcceptOptional: true, autoChooseOption: true },
    );
    await s.ready();
    const resolution = advance(s.engine).fire(EffectTiming.OnPlay, s.perm("satan"));
    await settle(() => s.state.pendingDecision?.kind === "chooseTargets");
    const { req } = s.decisions.at(-1)!;
    expect(req.options).toMatchObject({ min: 0, max: 1 });
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: req.decisionId,
        response: { kind: "chooseTargets", instanceIds: [] },
      }),
    ).toEqual({ ok: true });
    await resolution;
    expect(s.state.players[0]!.battleArea.at(-1)!.topCard.instanceId).toBe(s.inst("played").instanceId);
    expect(opponentCardIds(s)).toEqual([filler]);
  });

  it.each([
    { reason: "you decline to play", trash: [lucemon] },
    { reason: "no [Lucemon] costs 10 or less", trash: [costThirteenLucemon, lucemonTextTamer] },
  ])("deletes nothing when $reason", async ({ trash }) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: chaosMode, as: "base" }],
          hand: [{ card: cardId, as: "satan" }],
          trash,
          deck: [filler],
        },
        1: { battleArea: [filler] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    await digivolveIntoSatanMode(s);
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.players[0]!.trash).toHaveLength(trash.length);
    expect(s.state.players[0]!.battleArea).toHaveLength(1);
    expect(opponentCardIds(s)).toEqual([filler]);
  });
});

describe("EX14-062 Lucemon: Satan Mode end of all turns", () => {
  function endOfTurnSetup(opponent: { hand: number; security: number }) {
    const cards = (count: number, name: string) =>
      Array.from({ length: count }, (_, index) => ({ card: filler, as: `${name}${index}` }));
    return setupEngine(
      {
        0: { battleArea: [{ card: cardId, as: "satan" }], deck: [filler, filler], security: [filler] },
        1: {
          battleArea: [filler, filler, filler],
          hand: cards(opponent.hand, "hand"),
          security: cards(opponent.security, "security"),
          deck: [filler, filler],
        },
      },
      { autoAcceptOptional: true },
    );
  }

  async function deleteTargets(s: Setup, count: number) {
    await settle(() => s.state.pendingDecision?.kind === "chooseTargets");
    const { seat, req } = s.decisions.at(-1)!;
    expect(seat).toBe(0);
    expect(req.options).toMatchObject({ min: count, max: count });
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: req.decisionId,
        response: {
          kind: "chooseTargets",
          instanceIds: s.state.players[1]!.battleArea.slice(0, count).map(({ permanentId }) => permanentId),
        },
      }),
    ).toEqual({ ok: true });
  }

  it.each([
    { trashed: ["hand0", "hand1"], deleted: 2 },
    { trashed: ["hand0", "security0"], deleted: 1 },
    { trashed: ["security0", "security1"], deleted: 0 },
  ])("lets the opponent trash $trashed, then deletes $deleted", async ({ trashed, deleted }) => {
    const s = endOfTurnSetup({ hand: 3, security: 3 });
    await s.ready();
    const resolution = advance(s.engine).fire(EffectTiming.OnEndTurn, s.perm("satan"));
    const request = await selectCards(s, 1, trashed);
    expect(request.options).toMatchObject({ min: 2, max: 2 });
    expect(request.options!.candidateInstanceIds).toHaveLength(6);
    if (deleted > 0) await deleteTargets(s, deleted);
    await resolution;
    await settle(() => s.state.pendingDecision === undefined);
    const opponent = s.state.players[1]!;
    expect(opponent.trash.map(({ instanceId }) => instanceId)).toEqual(
      expect.arrayContaining(trashed.map((name) => s.inst(name).instanceId)),
    );
    expect(opponent.hand.length + opponent.security.length).toBe(4);
    expect(opponent.battleArea).toHaveLength(3 - deleted);
  });

  it.each([
    { hand: 0, security: 1, deleted: 1 },
    { hand: 1, security: 0, deleted: 2 },
    { hand: 0, security: 0, deleted: 2 },
  ])("with $hand hand and $security security cards, trashes all of them and deletes $deleted", async (testCase) => {
    const s = endOfTurnSetup(testCase);
    await s.ready();
    const resolution = advance(s.engine).fire(EffectTiming.OnEndTurn, s.perm("satan"));
    await deleteTargets(s, testCase.deleted);
    await resolution;
    const opponent = s.state.players[1]!;
    expect(opponent.hand.length + opponent.security.length).toBe(0);
    expect(opponent.battleArea).toHaveLength(3 - testCase.deleted);
  });

  it.each([0, 1] as const)("resolves once at the end of seat %i's turn", async (turnSeat) => {
    const s = endOfTurnSetup({ hand: 2, security: 3 });
    s.state.turnSeat = turnSeat;
    await s.ready();
    const turn = s.engine.runOneTurn();
    await advance(s.engine).waitForMainPhase(turnSeat);
    await advance(s.engine).endMainPhaseIfOpen(turnSeat);
    await selectCards(s, 1, ["hand0", "hand1"]);
    await deleteTargets(s, 2);
    await turn;
    expect(s.state.players[1]!.battleArea).toHaveLength(1);
    expect(s.state.players[1]!.security).toHaveLength(3);
    expect(s.decisions.filter(({ seat }) => seat === 1)).toHaveLength(1);
  });
});
