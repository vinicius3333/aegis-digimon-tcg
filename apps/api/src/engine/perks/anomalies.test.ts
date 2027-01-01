import { countTurnsToGiantWave } from "@aegis/shared/roguelike/countTurnsToGiantWave";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import { listPerks } from "@aegis/shared/roguelike/listPerks";
import { RouletteBonus } from "@aegis/shared/roguelike/RouletteBonus";
import { Phase, type Seat } from "@aegis/shared/schema/enums";
import { afterEach, describe, expect, it } from "vitest";
import { drawAnomaly } from "#api/engine/perks/drawAnomaly";
import { layFixturePerks } from "#api/engine/perks/layFixturePerks";
import { seatPerks } from "#api/engine/perks/seatPerks";
import { SeededRandom } from "#api/engine/random/SeededRandom";
import { restoreGameEngine } from "#api/engine/snapshot/restoreGameEngine";
import { snapshotGameEngine } from "#api/engine/snapshot/snapshotGameEngine";
import { advance } from "#api/engine/testkit/advance";
import { settle, setupEngine, type BoardSpec, type EngineSetup } from "#api/engine/testkit/harness";
import { seatClients } from "#api/engine/testkit/seatClients";
import "#api/cards/index";

const seats: readonly Seat[] = [0, 1];
const deck = Array.from({ length: 20 }, () => "BT1-009");

type ArrangeParams = { anomaly: Perk; board: BoardSpec; perks?: Partial<Record<Seat, readonly Perk[]>> };

let stop: (() => Promise<void>) | undefined;

afterEach(async () => {
  await stop?.();
  stop = undefined;
});

function arrange({ anomaly, board, perks }: ArrangeParams): EngineSetup {
  const scenario = setupEngine({ 0: { deck, security: 5, ...board[0] }, 1: { deck, security: 5, ...board[1] } });
  for (const seat of seats) {
    seatPerks({ state: scenario.state, seat, perks: perks?.[seat] ?? [] });
  }
  scenario.state.perks!.anomaly = anomaly;
  return scenario;
}

async function openTurn(scenario: EngineSetup, turnCount = 2) {
  scenario.state.turnCount = turnCount;
  scenario.state.isFirstPlayersFirstTurn = turnCount === 0;
  scenario.state.phase = Phase.Active;
  const loop = scenario.engine.startTurnLoop();
  stop = async () => {
    scenario.engine.applyIntent(0, { type: "surrender" });
    await loop;
  };
  await advance(scenario.engine).waitForMainPhase(scenario.state.turnSeat);
  return scenario;
}

function attack({ scenario, attacker, target }: { scenario: EngineSetup; attacker: string; target?: string }) {
  return scenario.engine.applyIntent(0, {
    type: "attack",
    attackerPermanentId: scenario.perm(attacker).permanentId,
    target: target ? { kind: "permanent", permanentId: scenario.perm(target).permanentId } : { kind: "player" },
  });
}

async function finishAttack(scenario: EngineSetup) {
  await settle(() => scenario.events.some(({ kind }) => kind === "attackEnded"));
}

function readAfterTrigger<Value>(scenario: EngineSetup, read: () => Value): Value[] {
  const values: Value[] = [];
  const { emit } = scenario.engine.hooks;
  scenario.engine.hooks.emit = (event) => {
    emit(event);
    if (event.kind === "perkTriggered") {
      queueMicrotask(() => values.push(read()));
    }
  };
  return values;
}

it("keeps a fixed anomaly free of the perk drafts of the Arena", async () => {
  const scenario = setupEngine({ 0: { deck, security: 1 }, 1: { deck, security: 5 } });
  layFixturePerks({ state: scenario.state, anomaly: Perk.ROULETTE.value });
  await openTurn(scenario, 1);
  const kinds = scenario.events.map(({ kind }) => kind);
  expect(kinds).toContain("perkTriggered");
  expect(kinds).not.toContain("perkDraftStarted");
});

it("draws one anomaly for a match with perks and none for any other match", () => {
  const scenario = arrange({ anomaly: Perk.BRAWL.value, board: {} });
  const drawn = [0, 0.99].map((roll) => {
    scenario.engine.rngForSeat = () => () => roll;
    drawAnomaly(scenario.engine);
    return scenario.state.perks?.anomaly;
  });
  const anomalies = listPerks(PerkKind.ANOMALY.value);
  expect(drawn).toEqual([anomalies[0], anomalies.at(-1)]);
  const plain = setupEngine({});
  drawAnomaly(plain.engine);
  expect(plain.state.perks).toBeUndefined();
});

describe("Long turn", () => {
  const board: BoardSpec = {
    0: { hand: ["BT1-009", "BT1-009", "BT1-009"], battleArea: ["BT1-009"] },
    1: { hand: ["BT1-009"], battleArea: ["BT1-009"] },
  };

  async function spend(scenario: EngineSetup) {
    const { hand } = scenario.state.players[0]!;
    const { memory } = scenario.state;
    expect(scenario.engine.applyIntent(0, { type: "playCard", instanceId: hand[0]!.instanceId }).ok).toBe(true);
    await settle(() => scenario.state.memory !== memory);
  }

  it("goes on at 1 and 2 memory for the rival and ends at 3", async () => {
    const scenario = await openTurn(arrange({ anomaly: Perk.LONG_TURN.value, board }));
    scenario.state.memory = 0;
    await spend(scenario);
    expect(scenario.state).toMatchObject({ turnSeat: 0, memory: -2, phase: Phase.Main });
    await spend(scenario);
    await settle(() => scenario.state.turnSeat === 1);
    expect(scenario.state.memory).toBe(4);
  });

  it.each(seats)("changes turn once and starts seat %s at Full charge", async (seat) => {
    const perks = { 0: [Perk.FULL_CHARGE.value], 1: [Perk.FULL_CHARGE.value] };
    const scenario = arrange({ anomaly: Perk.LONG_TURN.value, board, perks });
    scenario.state.turnSeat = seat;
    await openTurn(scenario);
    const { memory } = Perk.FULL_CHARGE.numbers;
    expect(scenario.engine.memory.memoryFor(seat)).toBe(memory);
    const turnCount = scenario.state.turnCount;
    scenario.engine.applyIntent(seat, { type: "endPhase" });
    const rival = seat === 0 ? 1 : 0;
    await settle(() => scenario.state.turnSeat === rival);
    await advance(scenario.engine).waitForMainPhase(rival);
    expect(scenario.state.turnCount).toBe(turnCount + 1);
    expect(scenario.engine.memory.memoryFor(rival)).toBe(memory);
    expect(scenario.engine.memory.memoryFor(seat)).toBe(-memory);
  });
});

function listTriggers(scenario: EngineSetup) {
  return scenario.events.filter(({ kind }) => kind === "perkTriggered");
}

describe.each(seats)("Surprise box on the turn of seat %s", (seat) => {
  const rival = seat === 0 ? 1 : 0;

  async function open(deckCards: string[]) {
    const own = { deck: deckCards };
    const scenario = arrange({ anomaly: Perk.SURPRISE_BOX.value, board: { [seat]: own } });
    scenario.state.turnSeat = seat;
    const clients = seatClients(scenario.engine, scenario.state);
    try {
      await openTurn(scenario);
      clients.patch();
      return { scenario, rivalSees: clients.stateFor(rival).players[seat]!, errors: clients.decoderErrors };
    } finally {
      clients.restore();
    }
  }

  it("plays a small Digimon for free with its On Play effect", async () => {
    const { scenario } = await open(["BT6-084", "BT1-010", "BT1-011"]);
    const player = scenario.state.players[seat]!;
    expect(player.battleArea.map(({ topCard }) => topCard!.cardId)).toEqual(["BT6-084"]);
    expect(player.hand.map(({ cardId }) => cardId)).toEqual(["BT1-010"]);
    expect(scenario.engine.memory.memoryFor(seat)).toBe(1);
    expect(scenario.state.players[rival]!.battleArea).toHaveLength(0);
    expect(listTriggers(scenario)).toMatchObject([
      { seat, perk: Perk.SURPRISE_BOX.value, card: { cardId: "BT6-084", to: "field" } },
    ]);
  });

  it.each(["BT1-024", "BT1-085", "BT1-097"])("puts %s in the hand", async (cardId) => {
    const { scenario, rivalSees, errors } = await open([cardId, "BT1-010", "BT1-011"]);
    const player = scenario.state.players[seat]!;
    expect(player.battleArea).toHaveLength(0);
    expect(player.hand.map((card) => card.cardId)).toEqual([cardId, "BT1-010"]);
    expect(listTriggers(scenario)).toMatchObject([{ seat, card: { cardId, to: "hand" } }]);
    expect([...rivalSees.hand, ...rivalSees.deck].some((card) => card?.cardId)).toBe(false);
    expect(errors).toEqual([]);
  });

  it("leaves the last card for the draw", async () => {
    const { scenario } = await open(["BT1-010"]);
    expect(scenario.state.gameOver).toBe(false);
    expect(scenario.state.players[seat]!.hand).toHaveLength(1);
    expect(listTriggers(scenario)).toEqual([]);
  });
});

describe("Roulette", () => {
  const rolls = [0, 0.4, 0.99];

  async function spin({ roll, cards }: { roll: number; cards: number }) {
    const scenario = arrange({ anomaly: Perk.ROULETTE.value, board: { 0: { deck: deck.slice(0, cards) } } });
    scenario.engine.rngForSeat = () => () => roll;
    await openTurn(scenario);
    const { hand, security } = scenario.state.players[0]!;
    const [event] = listTriggers(scenario);
    await stop?.();
    return {
      bonus: event?.kind === "perkTriggered" ? event.bonus : undefined,
      hand: hand.length,
      memory: scenario.engine.memory.memoryFor(0),
      security: security.length,
    };
  }

  it("gives one of three bonuses on top of the normal draw", async () => {
    const { cards, memory, security } = Perk.ROULETTE.numbers;
    expect(await spin({ roll: rolls[0]!, cards: 20 })).toEqual({
      bonus: RouletteBonus.CARDS.value,
      hand: 1 + cards,
      memory: 0,
      security: 5,
    });
    expect(await spin({ roll: rolls[1]!, cards: 20 })).toEqual({
      bonus: RouletteBonus.MEMORY.value,
      hand: 1,
      memory,
      security: 5,
    });
    expect(await spin({ roll: rolls[2]!, cards: 20 })).toEqual({
      bonus: RouletteBonus.SECURITY.value,
      hand: 1,
      memory: 0,
      security: 5 + security,
    });
  });

  it.each(rolls)("announces the bonus before the board changes, roll %s", async (roll) => {
    const scenario = arrange({ anomaly: Perk.ROULETTE.value, board: {} });
    scenario.engine.rngForSeat = () => () => roll;
    const read = () => {
      const { hand, security } = scenario.state.players[0]!;
      return [hand.length, security.length, scenario.engine.memory.memoryFor(0)];
    };
    const announced = readAfterTrigger(scenario, read);
    await openTurn(scenario);
    expect(announced).toEqual([[0, 5, 0]]);
    expect(read()).not.toEqual([1, 5, 0]);
  });

  it("gives memory instead of cards when the deck is almost over", async () => {
    const { MEMORY, SECURITY } = RouletteBonus;
    const bonuses = [];
    for (const cards of [1, 10, 11]) {
      for (const roll of rolls) {
        bonuses.push((await spin({ roll, cards })).bonus);
      }
    }
    expect(bonuses).toEqual([
      ...[...rolls, ...rolls].map(() => MEMORY.value),
      MEMORY.value,
      MEMORY.value,
      SECURITY.value,
    ]);
  });

  it("gives the same bonus after a saved match is restored", async () => {
    const { engine, state } = arrange({ anomaly: Perk.ROULETTE.value, board: {} });
    const streams: [SeededRandom, SeededRandom] = [new SeededRandom({ seed: 7 }), new SeededRandom({ seed: 8 })];
    engine.randomStreams = streams;
    engine.rngForSeat = (seat) => () => streams[seat].next();
    const loop = engine.startTurnLoop();
    await advance(engine).waitForMainPhase(0);
    const snapshot = JSON.parse(JSON.stringify(snapshotGameEngine({ engine })));
    const restored = restoreGameEngine({
      snapshot,
      hooks: { seed: 1, emit: () => {}, requestDecision: () => undefined },
    });
    await restored.ready;
    expect(restored.engine.state.perks?.anomaly).toBe(Perk.ROULETTE.value);
    for (const played of [engine, restored.engine]) {
      for (const seat of [0, 1, 0, 1] as const) {
        expect(played.applyIntent(seat, { type: "endPhase" })).toEqual({ ok: true });
        await advance(played).waitForMainPhase(seat === 0 ? 1 : 0);
      }
    }
    expect(restored.engine.state.toJSON()).toEqual(state.toJSON());
    engine.applyIntent(0, { type: "surrender" });
    restored.engine.applyIntent(0, { type: "surrender" });
    await Promise.all([loop, restored.completion]);
  });
});

describe("Giant wave", () => {
  const cards = ["BT1-009", "BT1-019", "BT1-024"];
  const board: BoardSpec = { 0: { battleArea: cards }, 1: { battleArea: cards } };

  async function listStanding({ seat, turn }: { seat: Seat; turn: number }) {
    const scenario = arrange({ anomaly: Perk.GIANT_WAVE.value, board });
    scenario.state.turnSeat = seat;
    await openTurn(scenario, turn - 1);
    const standing = scenario.state.players.map((player) =>
      player!.battleArea.map(({ topCard }) => topCard!.cardId).join(),
    );
    const hands = scenario.state.players.map(
      (player) => player!.hand.filter(({ cardId }) => cardId === "BT1-019").length,
    );
    await stop?.();
    return { standing, hands, events: listTriggers(scenario).length };
  }

  it.each(seats)("returns the small Digimon of both players on every third turn, seat %s", async (seat) => {
    for (const turn of [3, 6]) {
      expect(await listStanding({ seat, turn })).toEqual({
        standing: ["BT1-024", "BT1-024"],
        hands: [1, 1],
        events: 1,
      });
    }
    for (const turn of [2, 4, 5]) {
      const all = cards.join();
      expect(await listStanding({ seat, turn })).toEqual({ standing: [all, all], hands: [0, 0], events: 0 });
    }
  });

  it("announces the wave before the Digimon leave", async () => {
    const scenario = arrange({ anomaly: Perk.GIANT_WAVE.value, board });
    const announced = readAfterTrigger(scenario, () =>
      scenario.state.players.map((player) => player!.battleArea.length),
    );
    await openTurn(scenario);
    expect(announced).toEqual([[3, 3]]);
    expect(scenario.state.players.map((player) => player!.battleArea.length)).toEqual([1, 1]);
  });

  it("counts down to the turn of the wave", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(countTurnsToGiantWave)).toEqual([3, 2, 1, 0, 2, 1, 0]);
  });
});

describe("Giants' hour", () => {
  const { cost } = Perk.GIANTS_HOUR.numbers;

  async function playGiant({ memory, cardId = "ST1-10" }: { memory: number; cardId?: string }) {
    const board: BoardSpec = { 0: { hand: [{ card: cardId, as: "giant" }] }, 1: { hand: ["BT1-009"] } };
    const scenario = await openTurn(arrange({ anomaly: Perk.GIANTS_HOUR.value, board }));
    scenario.state.memory = memory;
    const { instanceId } = scenario.inst("giant");
    expect(scenario.engine.applyIntent(0, { type: "playCard", instanceId }).ok).toBe(true);
    await settle(
      () =>
        scenario.state.pendingDecision !== undefined ||
        scenario.state.turnSeat === 1 ||
        (scenario.state.players[0]!.battleArea.length === 1 && scenario.state.phase === Phase.Main),
    );
    return scenario;
  }

  function answer({ scenario, accept }: { scenario: EngineSetup; accept: boolean }) {
    const { decisionId, payloadJson } = scenario.state.pendingDecision!;
    expect(JSON.parse(payloadJson)).toMatchObject({ promptKey: "activateBlitz" });
    const response = { kind: "optional", accept } as const;
    expect(scenario.engine.applyIntent(0, { type: "respondDecision", decisionId, response }).ok).toBe(true);
  }

  it("costs less and attacks at once when the cost ends the turn", async () => {
    const scenario = await playGiant({ memory: 0 });
    await settle(() => scenario.state.pendingDecision !== undefined);
    expect(scenario.state).toMatchObject({ turnSeat: 0, memory: cost - 10 });
    expect(listTriggers(scenario)).toMatchObject([{ seat: 0, perk: Perk.GIANTS_HOUR.value }]);
    answer({ scenario, accept: true });
    const { permanentId } = scenario.state.players[0]!.battleArea[0]!;
    await settle(() => scenario.engine.hasAcceptedBlitzAttack(permanentId));
    const target = { kind: "player" } as const;
    expect(scenario.engine.applyIntent(0, { type: "attack", attackerPermanentId: permanentId, target }).ok).toBe(true);
    await settle(() => scenario.state.turnSeat === 1);
    expect(scenario.state.players[1]!.security).toHaveLength(4);
  });

  it("ends the turn when the player does not attack", async () => {
    const scenario = await playGiant({ memory: 0 });
    await settle(() => scenario.state.pendingDecision !== undefined);
    answer({ scenario, accept: false });
    await settle(() => scenario.state.turnSeat === 1);
    expect(scenario.state.players[1]!.security).toHaveLength(5);
  });

  it("lets it attack in the same turn when memory is left", async () => {
    const scenario = await playGiant({ memory: 10 });
    await settle(() => scenario.state.players[0]!.battleArea.length === 1);
    await scenario.engine.recomputeContinuousEffects();
    expect(scenario.state.memory).toBe(cost);
    expect(scenario.decisions).toHaveLength(0);
    const { permanentId: attackerPermanentId } = scenario.state.players[0]!.battleArea[0]!;
    const target = { kind: "player" } as const;
    expect(scenario.engine.applyIntent(0, { type: "attack", attackerPermanentId, target }).ok).toBe(true);
    await finishAttack(scenario);
    expect(scenario.state.players[1]!.security).toHaveLength(4);
  });

  it("gives nothing to a smaller Digimon", async () => {
    const scenario = await playGiant({ memory: 0, cardId: "BT1-024" });
    await settle(() => scenario.state.turnSeat === 1);
    expect(scenario.decisions).toHaveLength(0);
    expect(scenario.state.memory).toBe(7);
  });
});

it("Brawl lets every Digimon attack one that is not suspended", async () => {
  const board: BoardSpec = {
    0: { battleArea: [{ card: "BT1-024", as: "attacker" }] },
    1: { battleArea: [{ card: "BT1-009", as: "defender" }] },
  };
  const plain = arrange({ anomaly: Perk.LONG_TURN.value, board });
  await plain.ready();
  expect(attack({ scenario: plain, attacker: "attacker", target: "defender" }).ok).toBe(false);
  const scenario = arrange({ anomaly: Perk.BRAWL.value, board });
  await scenario.ready();
  expect(attack({ scenario, attacker: "attacker", target: "defender" }).ok).toBe(true);
  await finishAttack(scenario);
  expect(scenario.state.players[1]!.battleArea).toHaveLength(0);
});
