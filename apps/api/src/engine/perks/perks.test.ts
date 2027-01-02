import { requireCardDefinition } from "@aegis/shared/cards/registry";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkDraftReason } from "@aegis/shared/roguelike/PerkDraftReason";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { ActivePerk } from "@aegis/shared/schema/ActivePerk";
import { Phase, type Seat } from "@aegis/shared/schema/enums";
import { afterEach, describe, expect, it } from "vitest";
import { layFixturePerks } from "#api/engine/perks/layFixturePerks";
import { seatPerks } from "#api/engine/perks/seatPerks";
import { SeededRandom } from "#api/engine/random/SeededRandom";
import { restoreGameEngine } from "#api/engine/snapshot/restoreGameEngine";
import { snapshotGameEngine } from "#api/engine/snapshot/snapshotGameEngine";
import { advance } from "#api/engine/testkit/advance";
import { settle, setupEngine, type BoardSpec } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";

const seats: readonly Seat[] = [0, 1];
const deck = Array.from({ length: 20 }, () => "BT1-009");

type ArrangeParams = {
  perks: Partial<Record<Seat, readonly Perk[]>>;
  turnSeat?: Seat;
  turnCount?: number;
  security?: number;
  trash?: readonly string[];
};

let stop: (() => Promise<void>) | undefined;

afterEach(async () => {
  await stop?.();
  stop = undefined;
});

function getRival(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

const trashed = ["BT1-009", "BT1-024", "BT1-085"];

function arrange({ perks, turnSeat = 0, turnCount = 3, security = 5, trash = trashed }: ArrangeParams) {
  const board = (seat: Seat) => ({
    battleArea: [
      { card: "BT1-009", as: `rookie${seat}` },
      { card: "BT1-024", as: `ultimate${seat}`, under: ["BT1-009", "BT1-014"] },
    ],
    hand: [{ card: "BT1-019", as: `champion${seat}` }],
    deck,
    security,
    trash: [...trash],
  });
  const scenario = setupEngine({ 0: board(0), 1: board(1) });
  scenario.state.turnSeat = turnSeat;
  scenario.state.turnCount = turnCount - 1;
  scenario.state.phase = Phase.Active;
  for (const seat of seats) {
    seatPerks({ state: scenario.state, seat, perks: perks[seat] ?? [] });
  }
  return scenario;
}

async function openTurn(scenario: ReturnType<typeof arrange>) {
  const loop = scenario.engine.startTurnLoop();
  stop = async () => {
    scenario.engine.applyIntent(0, { type: "surrender" });
    await loop;
  };
  await settle(() => scenario.state.pendingDecision !== undefined || scenario.state.phase === Phase.Main);
  return scenario;
}

describe.each(seats)("a whole-match perk held by seat %s", (seat) => {
  const rival = getRival(seat);

  it.each([
    [Perk.ASSAULT, "Rush"],
    [Perk.ASSAULT, "Jamming"],
    [Perk.FORTRESS, "Blocker"],
    [Perk.FORTRESS, "Reboot"],
    [Perk.DOUBLE_STRIKE, "SecurityAttack"],
    [Perk.DOUBLE_STRIKE, "Jamming"],
    [Perk.SWARM, "Alliance"],
  ] as const)("%o gives %s to every Digimon of its owner only", async (perk, keyword) => {
    const scenario = arrange({ perks: { [seat]: [perk.value] } });
    await scenario.ready();
    const { continuous } = advance(scenario.engine).ledgers;
    for (const name of ["rookie", "ultimate"]) {
      expect(continuous.hasKeyword(scenario.perm(`${name}${seat}`).permanentId, keyword)).toBe(true);
      expect(continuous.hasKeyword(scenario.perm(`${name}${rival}`).permanentId, keyword)).toBe(false);
    }
  });

  it("Double strike with Assault adds one check, once, however often effects are derived", async () => {
    const perks = { [seat]: [Perk.ASSAULT.value, Perk.DOUBLE_STRIKE.value] };
    const scenario = arrange({ perks });
    await scenario.ready();
    await advance(scenario.engine).recompute();
    const { keywordAmount } = observe(scenario.engine);
    expect(keywordAmount(scenario.perm(`rookie${seat}`), "SecurityAttack")).toBe(Perk.DOUBLE_STRIKE.numbers.checks);
    expect(keywordAmount(scenario.perm(`rookie${rival}`), "SecurityAttack")).toBe(0);
  });

  it("Power raises battle and security Digimon and does not stack with itself", async () => {
    const scenario = arrange({ perks: { [seat]: [Perk.POWER.value] } });
    await scenario.ready();
    await advance(scenario.engine).recompute();
    const { dp } = Perk.POWER.numbers;
    expect(scenario.perm(`rookie${seat}`).currentDP).toBe(3000 + dp);
    expect(scenario.perm(`ultimate${seat}`).currentDP).toBe(10000 + dp);
    expect(scenario.perm(`rookie${rival}`).currentDP).toBe(3000);
    expect(observe(scenario.engine).securityDp(seat)).toBe(dp);
    expect(observe(scenario.engine).securityDp(rival)).toBe(0);
  });

  it("Fast evolution cuts the cost and never goes below zero", async () => {
    const scenario = await openTurn(arrange({ perks: { [seat]: [Perk.FAST_EVOLUTION.value] }, turnSeat: seat }));
    const before = scenario.state.memory;
    const digivolved = scenario.engine.applyIntent(seat, {
      type: "digivolve",
      instanceId: scenario.inst(`champion${seat}`).instanceId,
      permanentId: scenario.perm(`rookie${seat}`).permanentId,
    });
    expect(digivolved).toMatchObject({ ok: true });
    await settle(() => scenario.perm(`rookie${seat}`).topCard.cardId === "BT1-019");
    expect(scenario.state.memory).toBe(before);
  });

  it("Resources draws a card and gains a memory at the start of each own turn", async () => {
    const plain = await openTurn(arrange({ perks: {}, turnSeat: seat }));
    const hand = plain.state.players[seat]!.hand.length;
    const memory = plain.engine.memory.memoryFor(seat);
    await stop?.();
    const scenario = await openTurn(arrange({ perks: { [seat]: [Perk.RESOURCES.value] }, turnSeat: seat }));
    expect(scenario.state.players[seat]!.hand).toHaveLength(hand + Perk.RESOURCES.numbers.cards);
    expect(scenario.engine.memory.memoryFor(seat)).toBe(memory + Perk.RESOURCES.numbers.memory);
    expect(scenario.events).toContainEqual(
      expect.objectContaining({ kind: "perkTriggered", seat, perk: Perk.RESOURCES.value }),
    );
  });

  it("Tactics gives memory at the start of each own turn", async () => {
    const plain = await openTurn(arrange({ perks: {}, turnSeat: seat }));
    const memory = plain.engine.memory.memoryFor(seat);
    await stop?.();
    const scenario = await openTurn(arrange({ perks: { [seat]: [Perk.TACTICS.value] }, turnSeat: seat }));
    expect(scenario.engine.memory.memoryFor(seat)).toBe(memory + Perk.TACTICS.numbers.memory);
  });

  it("Rebirth plays a Digimon of level 4 or lower from the trash for free each own turn", async () => {
    const perks = { [seat]: [Perk.REBIRTH.value] };
    const scenario = await openTurn(arrange({ perks, turnSeat: seat, trash: ["BT1-024", "BT1-085", "BT1-019"] }));
    const { req, seat: asked } = scenario.decisions.at(-1)!;
    const player = scenario.state.players[seat]!;
    const champion = player.trash.find(({ cardId }) => cardId === "BT1-019")!.instanceId;
    expect(asked).toBe(seat);
    expect(req.options).toMatchObject({ candidateInstanceIds: [champion], perk: Perk.REBIRTH.value });
    const memory = scenario.engine.memory.memoryFor(seat);
    scenario.engine.applyIntent(seat, {
      type: "respondDecision",
      decisionId: req.decisionId,
      response: { kind: "selectCards", instanceIds: [champion] },
    });
    await settle(() => scenario.state.phase === Phase.Main);
    expect(player.battleArea.map(({ topCard }) => topCard?.instanceId)).toContain(champion);
    expect(scenario.engine.memory.memoryFor(seat)).toBe(memory);
  });

  it("Rebirth stays quiet with no Digimon to play", async () => {
    const perks = { [seat]: [Perk.REBIRTH.value] };
    const scenario = await openTurn(arrange({ perks, turnSeat: seat, trash: ["BT1-024", "BT1-085"] }));
    expect(scenario.decisions).toHaveLength(0);
    expect(scenario.events.some(({ kind }) => kind === "perkTriggered")).toBe(false);
  });

  it("Resources stays quiet on the rival's turn", async () => {
    const scenario = await openTurn(arrange({ perks: { [seat]: [Perk.RESOURCES.value] }, turnSeat: rival }));
    expect(scenario.events.some(({ kind }) => kind === "perkTriggered")).toBe(false);
  });
});

describe.each(seats)("a comeback pick by seat %s", (seat) => {
  const rival = getRival(seat);

  const firstOffer = [Perk.RECOVERY.value, Perk.DE_DIGIVOLVE.value, Perk.ALL_OUT.value];
  const lastOffer = [Perk.SHOCKWAVE.value, Perk.FULL_HAND.value, Perk.RESCUE.value];

  async function openPick({ perks, ...board }: Omit<ArrangeParams, "perks"> & { perks: readonly Perk[] }) {
    const scenario = arrange({ perks: {}, turnSeat: seat, security: 3, ...board });
    scenario.engine.rngForSeat = () => () => (perks === lastOffer ? 0.99 : 0);
    await openTurn(scenario);
    const { req, seat: asked } = scenario.decisions.at(-1)!;
    expect(asked).toBe(seat);
    return { scenario, req };
  }

  async function pick(perk: Perk, security = 3) {
    const perks = [firstOffer, lastOffer].find((offer) => offer.some((offered) => offered === perk))!;
    const { scenario, req } = await openPick({ perks, security });
    expect(req.options?.perkDraft).toEqual({
      reason: PerkDraftReason.COMEBACK.value,
      perks,
      secondsToChoose: roguelikeRules.draftSeconds,
    });
    const optionIndex = req.options!.perkDraft!.perks.indexOf(perk);
    scenario.engine.applyIntent(seat, {
      type: "respondDecision",
      decisionId: req.decisionId,
      response: { kind: "chooseOption", optionIndex },
    });
    await settle(() => scenario.state.phase === Phase.Main);
    return scenario;
  }

  it("Recovery adds two security cards from the deck", async () => {
    const scenario = await pick(Perk.RECOVERY.value);
    expect(scenario.state.players[seat]!.security).toHaveLength(3 + Perk.RECOVERY.numbers.cards);
  });

  it("De-Digivolve strips two levels from the rival's Digimon and leaves rookies alone", async () => {
    const scenario = await pick(Perk.DE_DIGIVOLVE.value);
    expect(scenario.perm(`ultimate${rival}`).topCard.cardId).toBe("BT1-009");
    expect(scenario.perm(`rookie${rival}`).topCard.cardId).toBe("BT1-009");
    expect(scenario.perm(`ultimate${seat}`).topCard.cardId).toBe("BT1-024");
  });

  it("All out gives memory and DP for this turn only", async () => {
    const scenario = await pick(Perk.ALL_OUT.value);
    const { memory, dp } = Perk.ALL_OUT.numbers;
    expect(scenario.engine.memory.memoryFor(seat)).toBe(memory);
    expect(scenario.perm(`rookie${seat}`).currentDP).toBe(3000 + dp);
    scenario.engine.applyIntent(seat, { type: "endPhase" });
    await settle(() => scenario.state.turnSeat === rival);
    expect(scenario.perm(`rookie${seat}`).currentDP).toBe(3000);
  });

  it("Rescue plays the chosen Digimon of level 5 or lower from the trash for free", async () => {
    const { scenario, req: draft } = await openPick({ perks: lastOffer });
    scenario.engine.applyIntent(seat, {
      type: "respondDecision",
      decisionId: draft.decisionId,
      response: { kind: "chooseOption", optionIndex: lastOffer.indexOf(Perk.RESCUE.value) },
    });
    await settle(() => scenario.decisions.at(-1)?.req.kind === "selectCards");
    const { req } = scenario.decisions.at(-1)!;
    const player = scenario.state.players[seat]!;
    const ids = player.trash.filter(({ cardId }) => cardId !== "BT1-085").map(({ instanceId }) => instanceId);
    expect(req.options).toMatchObject({ candidateInstanceIds: ids, min: 1, max: 1 });
    const chosen = player.trash.find(({ cardId }) => cardId === "BT1-024")!.instanceId;
    const memory = scenario.engine.memory.memoryFor(seat);
    scenario.engine.applyIntent(seat, {
      type: "respondDecision",
      decisionId: req.decisionId,
      response: { kind: "selectCards", instanceIds: [chosen] },
    });
    await settle(() => scenario.state.phase === Phase.Main);
    expect(player.battleArea.map(({ topCard }) => topCard?.instanceId)).toContain(chosen);
    expect(player.trash).toHaveLength(trashed.length - 1);
    expect(scenario.engine.memory.memoryFor(seat)).toBe(memory);
  });

  it("Full hand draws cards and gives memory", async () => {
    const scenario = await pick(Perk.FULL_HAND.value);
    expect(scenario.engine.memory.memoryFor(seat)).toBe(Perk.FULL_HAND.numbers.memory);
    const plain = await pick(Perk.RECOVERY.value);
    expect(scenario.state.players[seat]!.hand.length - plain.state.players[seat]!.hand.length).toBe(
      Perk.FULL_HAND.numbers.cards,
    );
  });

  it("Shockwave returns the rival's Digimon of level 4 or lower and leaves the rest", async () => {
    const scenario = await pick(Perk.SHOCKWAVE.value);
    const { battleArea, hand } = scenario.state.players[rival]!;
    expect(battleArea.map(({ topCard }) => topCard?.cardId)).toEqual(["BT1-024"]);
    expect(hand.map(({ cardId }) => cardId)).toEqual(["BT1-019", "BT1-009"]);
    expect(scenario.state.players[seat]!.battleArea).toHaveLength(2);
  });

  it("offers Rescue only with a Digimon in the trash", async () => {
    const { req } = await openPick({ perks: lastOffer, trash: ["BT1-085"] });
    expect(req.options?.perkDraft?.perks).toEqual([Perk.SHOCKWAVE.value, Perk.FULL_HAND.value, Perk.ALL_OUT.value]);
  });

  it("comes once per limit, one per turn, and never above the limit", async () => {
    const calm = await openTurn(arrange({ perks: {}, turnSeat: seat, security: 4 }));
    expect(calm.decisions).toHaveLength(0);
    await stop?.();
    const scenario = await pick(Perk.ALL_OUT.value, 1);
    expect(scenario.state.perks?.comebackDrafts[seat]).toBe(1);
    expect(scenario.decisions.filter(({ req }) => req.options?.perkDraft)).toHaveLength(1);
  });
});

describe("combat perks", () => {
  async function openBattle(perk: Perk, board: BoardSpec) {
    const scenario = setupEngine(board);
    seatPerks({ state: scenario.state, seat: 0, perks: [perk] });
    await scenario.ready();
    return scenario;
  }

  it("Impact attacks an unsuspended Digimon with more DP and still checks security", async () => {
    const scenario = await openBattle(Perk.IMPACT.value, {
      0: { battleArea: [{ card: "BT1-019", as: "attacker" }], deck, security: 5 },
      1: { battleArea: [{ card: "BT1-019", as: "defender" }], deck, security: 5 },
    });
    expect(scenario.perm("attacker").currentDP).toBe(6000 + Perk.IMPACT.numbers.dp);
    const attack = scenario.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: scenario.perm("attacker").permanentId,
      target: { kind: "permanent", permanentId: scenario.perm("defender").permanentId },
    });
    expect(attack.ok).toBe(true);
    await settle(() => scenario.events.some(({ kind }) => kind === "attackEnded"));
    expect(scenario.state.players[1]!.battleArea).toHaveLength(0);
    expect(scenario.state.players[1]!.security).toHaveLength(4);
  });

  it("Swarm suspends an ally to check one more security card", async () => {
    const scenario = await openBattle(Perk.SWARM.value, {
      0: {
        battleArea: [
          { card: "BT1-024", as: "attacker" },
          { card: "BT1-009", as: "ally" },
        ],
        deck,
        security: 5,
      },
      1: { deck, security: 5 },
    });
    const ally = scenario.perm("ally");
    scenario.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: scenario.perm("attacker").permanentId,
      target: { kind: "player" },
    });
    await settle(() => scenario.events.some(({ kind }) => kind === "alliancePrompt"));
    scenario.engine.applyIntent(0, { type: "respondAlliance", allyPermanentId: ally.permanentId });
    await settle(() => scenario.events.some(({ kind }) => kind === "attackEnded"));
    expect(ally.isSuspended).toBe(true);
    expect(scenario.state.players[1]!.security).toHaveLength(3);
  });
});

describe("cheaper cards", () => {
  async function play({ perks, cardId }: { perks: readonly Perk[]; cardId: string }) {
    const board = { battleArea: ["BT1-009"], deck, security: 5 };
    const scenario = setupEngine({ 0: { ...board, hand: [{ card: cardId, as: "played" }] }, 1: board });
    scenario.state.memory = 5;
    seatPerks({ state: scenario.state, seat: 0, perks });
    await scenario.ready();
    const answer = scenario.engine.applyIntent(0, {
      type: "playCard",
      instanceId: scenario.inst("played").instanceId,
    });
    if (answer.ok) {
      await settle(() => scenario.state.players[0]!.hand.length === 0);
    }
    return { ok: answer.ok, spent: 5 - scenario.state.memory };
  }

  it("Tactics makes Tamers cheaper", async () => {
    expect(await play({ perks: [], cardId: "BT1-085" })).toEqual({ ok: true, spent: 4 });
    expect(await play({ perks: [Perk.TACTICS.value], cardId: "BT1-085" })).toEqual({
      ok: true,
      spent: 4 - Perk.TACTICS.numbers.cost,
    });
  });

  it("Tactics lets Options of any color be used", async () => {
    expect(await play({ perks: [], cardId: "BT1-097" })).toMatchObject({ ok: false });
    expect(await play({ perks: [Perk.TACTICS.value], cardId: "BT1-097" })).toMatchObject({ ok: true, spent: 0 });
  });

  it("Swarm makes Digimon cheaper and Tactics does not", async () => {
    const { cost } = Perk.SWARM.numbers;
    expect(await play({ perks: [Perk.SWARM.value], cardId: "BT1-019" })).toEqual({ ok: true, spent: 6 - cost });
    expect(await play({ perks: [Perk.TACTICS.value], cardId: "BT1-019" })).toEqual({ ok: true, spent: 6 });
  });
});

describe("the levelling pick", () => {
  it.each(seats)("goes to seat %s on turn one when the rival holds more perks", async (seat) => {
    const perks = { [getRival(seat)]: [Perk.POWER.value, Perk.ASSAULT.value], [seat]: [Perk.POWER.value] };
    const scenario = await openTurn(arrange({ perks, turnCount: 1 }));
    const { req, seat: asked } = scenario.decisions[0]!;
    const { reason, perks: offer } = req.options!.perkDraft!;
    expect({ asked, reason }).toEqual({ asked: seat, reason: PerkDraftReason.LEVEL.value });
    expect(new Set(offer).size).toBe(roguelikeRules.offerSize);
    expect(offer).not.toContain(Perk.POWER.value);
    expect(offer).not.toContain(Perk.RECOVERY.value);
  });

  it("does not come when both hold the same number", async () => {
    const perks = { 0: [Perk.POWER.value], 1: [Perk.ASSAULT.value] };
    const scenario = await openTurn(arrange({ perks, turnCount: 1 }));
    expect(scenario.decisions).toHaveLength(0);
  });
});

describe("a Journey fight", () => {
  const rivalPerk = Perk.ASSAULT.value;

  it.each([
    { turnSeat: 0, reasons: [PerkDraftReason.COMEBACK.value] },
    { turnSeat: 1, reasons: [] },
  ] as const)(
    "offers comeback perks on the turn of seat $turnSeat only to the player",
    async ({ turnSeat, reasons }) => {
      const scenario = arrange({ perks: {}, security: 1, turnSeat });
      layFixturePerks({ state: scenario.state, perkSeat: 0, rivalPerk });
      await openTurn(scenario);
      expect(scenario.decisions.map(({ req }) => req.options?.perkDraft?.reason)).toEqual(reasons);
      expect(scenario.state.perks?.active.map(({ seat, perk }) => ({ seat, perk }))).toEqual([
        { seat: 1, perk: rivalPerk },
      ]);
    },
  );

  it("gives the rival no levelling pick when only the player holds a perk", async () => {
    const scenario = arrange({ perks: {}, turnCount: 1, turnSeat: 1 });
    layFixturePerks({ state: scenario.state, perkSeat: 0 });
    scenario.state.perks!.active.push(new ActivePerk().assign({ seat: 0, perk: Perk.POWER.value }));
    await openTurn(scenario);
    expect(scenario.decisions).toHaveLength(0);
  });
});

describe("a draft in trouble", () => {
  it("rejects the rival's answer and takes the first perk for an unknown option", async () => {
    const scenario = await openTurn(arrange({ perks: {}, security: 3 }));
    const { req } = scenario.decisions[0]!;
    const answer = {
      type: "respondDecision",
      decisionId: req.decisionId,
      response: { kind: "chooseOption", optionIndex: 2 },
    } as const;
    expect(scenario.engine.applyIntent(1, answer).ok).toBe(false);
    expect(scenario.state.perks?.active).toHaveLength(0);
    scenario.engine.applyIntent(0, { ...answer, response: { kind: "chooseOption", optionIndex: 9 } });
    await settle(() => scenario.state.perks?.active.length === 1);
    expect(scenario.state.perks?.active[0]?.perk).toBe(req.options?.perkDraft?.perks[0]);
  });

  it("ends cleanly when a player surrenders during the draft", async () => {
    const scenario = await openTurn(arrange({ perks: {}, security: 3 }));
    await stop?.();
    stop = undefined;
    expect(scenario.state.gameOver).toBe(true);
    expect(scenario.state.perks?.active).toHaveLength(0);
  });
});

it("leaves a match without perks alone", async () => {
  const scenario = setupEngine({ 0: { deck, security: 3 }, 1: { deck, security: 3 } });
  scenario.state.turnCount = 3;
  scenario.state.phase = Phase.Active;
  const opened = await openTurn(scenario);
  expect(opened.state.perks).toBeUndefined();
  expect(opened.decisions).toHaveLength(0);
});

it("keeps the perks and their effects after a saved match is restored", async () => {
  const { engine, state, perm } = arrange({ perks: { 0: [Perk.FORTRESS.value, Perk.POWER.value] } });
  engine.randomStreams = [new SeededRandom({ seed: 7 }), new SeededRandom({ seed: 8 })];
  void engine.turnMachine.runTurn();
  await advance(engine).waitForMainPhase(0);
  const snapshot = JSON.parse(JSON.stringify(snapshotGameEngine({ engine })));
  const restored = restoreGameEngine({
    snapshot,
    hooks: { seed: 1, emit: () => {}, requestDecision: () => undefined },
  });
  await restored.ready;
  const { permanentId } = perm("rookie0");
  expect(restored.engine.state.perks?.toJSON()).toEqual(state.perks?.toJSON());
  expect(advance(restored.engine).ledgers.continuous.hasKeyword(permanentId, "Blocker")).toBe(true);
  expect(restored.engine.state.toJSON()).toEqual(state.toJSON());
  expect(restored.engine.applyIntent(0, { type: "surrender" })).toEqual({ ok: true });
  await restored.completion;
  expect(engine.applyIntent(0, { type: "surrender" })).toEqual({ ok: true });
});

it.each(Object.values(Perk).map(({ value, kind }) => ({ perk: value, kind })))(
  "gives the bot search the same match when $perk is in play",
  async ({ perk, kind }) => {
    const { engine, state, perm } = arrange({
      perks: { 0: kind === PerkKind.ANOMALY.value ? [] : [perk] },
      trash: ["BT1-085"],
    });
    if (kind === PerkKind.ANOMALY.value) {
      state.perks!.anomaly = perk;
    }
    const { permanentId: targetId } = perm("ultimate0");
    engine.randomStreams = [new SeededRandom({ seed: 7 }), new SeededRandom({ seed: 8 })];
    engine.rngForSeat = (seat) => () => engine.randomStreams![seat]!.next();
    void engine.turnMachine.runTurn();
    await advance(engine).waitForMainPhase(0);
    const restored = restoreGameEngine({
      snapshot: JSON.parse(JSON.stringify(snapshotGameEngine({ engine }))),
      hooks: { seed: 1, emit: () => {}, requestDecision: () => undefined },
    });
    await restored.ready;
    const readCosts = (match: typeof engine) => {
      const { modifiers } = advance(match).ledgers;
      const target = match.state.players[0]!.battleArea.find(({ permanentId }) => permanentId === targetId)!;
      const played = ["BT1-009", "BT1-024", "BT1-085"].map((cardId) =>
        modifiers.playCostFor({ def: requireCardDefinition(cardId), controllerSeat: 0 }, 20),
      );
      return { played, digivolved: modifiers.evoCostFor(target, requireCardDefinition("BT1-019")) };
    };
    expect(readCosts(restored.engine)).toEqual(readCosts(engine));
    expect(restored.engine.state.toJSON()).toEqual(state.toJSON());
    for (const played of [restored.engine, engine]) {
      expect(played.applyIntent(0, { type: "surrender" })).toEqual({ ok: true });
    }
    await restored.completion;
  },
);
