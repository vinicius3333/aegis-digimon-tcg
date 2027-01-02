import { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import { drawPerkOffer } from "@aegis/shared/roguelike/drawPerkOffer";
import { findPerk } from "@aegis/shared/roguelike/findPerk";
import { Phase, type Seat } from "@aegis/shared/schema/enums";
import { afterEach, describe, expect, it } from "vitest";
import { seatPerks } from "#api/engine/perks/seatPerks";
import { advance } from "#api/engine/testkit/advance";
import { settle, setupEngine, type EngineSetup } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";

const seats: readonly Seat[] = [0, 1];
const deck = Array.from({ length: 20 }, () => "BT1-009");

let stop: (() => Promise<void>) | undefined;

afterEach(async () => {
  await stop?.();
  stop = undefined;
});

function arrange(perks: Partial<Record<Seat, readonly Perk[]>>, turnSeat: Seat = 0): EngineSetup {
  const board = (seat: Seat) => ({
    battleArea: [
      { card: "BT1-019", as: `champion${seat}` },
      { card: "BT1-024", as: `ultimate${seat}` },
      { card: "ST1-10", as: `mega${seat}` },
    ],
    hand: [{ card: "ST1-10", as: `evolution${seat}` }],
    deck,
    security: 5,
  });
  const scenario = setupEngine({ 0: board(0), 1: board(1) });
  scenario.state.turnSeat = turnSeat;
  for (const seat of seats) {
    seatPerks({ state: scenario.state, seat, perks: perks[seat] ?? [] });
  }
  return scenario;
}

async function openTurn({ scenario, turnCount = 2 }: { scenario: EngineSetup; turnCount?: number }) {
  scenario.state.turnCount = turnCount;
  scenario.state.phase = Phase.Active;
  const loop = scenario.engine.startTurnLoop();
  stop = async () => {
    scenario.engine.applyIntent(0, { type: "surrender" });
    await loop;
  };
  await settle(() => scenario.state.pendingDecision !== undefined || scenario.state.phase === Phase.Main);
  return scenario;
}

describe.each(seats)("a Legendary perk held by seat %s", (seat) => {
  const rival = seat === 0 ? 1 : 0;

  it("Full charge lifts a low memory and never takes memory away", async () => {
    const { memory } = Perk.FULL_CHARGE.numbers;
    const scenario = arrange({ [seat]: [Perk.FULL_CHARGE.value] }, seat);
    scenario.state.memory = 1;
    await openTurn({ scenario });
    expect(scenario.engine.memory.memoryFor(seat)).toBe(memory);
    await stop?.();
    const rich = arrange({ [seat]: [Perk.FULL_CHARGE.value] }, seat);
    rich.state.memory = 9;
    await openTurn({ scenario: rich });
    expect(rich.engine.memory.memoryFor(seat)).toBe(9);
  });

  it("Little giants helps level 4 or lower and nobody else", async () => {
    const scenario = arrange({ [seat]: [Perk.LITTLE_GIANTS.value] });
    await scenario.ready();
    await advance(scenario.engine).recompute();
    const { continuous } = advance(scenario.engine).ledgers;
    const { dp, checks } = Perk.LITTLE_GIANTS.numbers;
    const champion = scenario.perm(`champion${seat}`);
    expect(champion.currentDP).toBe(6000 + dp);
    for (const keyword of ["Rush", "Jamming"]) {
      expect(continuous.hasKeyword(champion.permanentId, keyword)).toBe(true);
    }
    expect(observe(scenario.engine).keywordAmount(champion, "SecurityAttack")).toBe(checks);
    for (const other of [scenario.perm(`ultimate${seat}`), scenario.perm(`champion${rival}`)]) {
      expect(other.currentDP).toBe(other.baseDP);
      expect(continuous.hasKeyword(other.permanentId, "Rush")).toBe(false);
    }
  });

  it("Final form protects level 6 or higher in battle and from blockers", async () => {
    const scenario = arrange({ [seat]: [Perk.FINAL_FORM.value] });
    await scenario.ready();
    const { continuous } = advance(scenario.engine).ledgers;
    for (const restriction of ["cantBeBlocked", "beDeletedInBattle"] as const) {
      expect(continuous.hasRestriction(scenario.perm(`mega${seat}`).permanentId, restriction)).toBe(true);
      expect(continuous.hasRestriction(scenario.perm(`ultimate${seat}`).permanentId, restriction)).toBe(false);
      expect(continuous.hasRestriction(scenario.perm(`mega${rival}`).permanentId, restriction)).toBe(false);
    }
    const { keywordAmount } = observe(scenario.engine);
    expect(keywordAmount(scenario.perm(`mega${seat}`), "SecurityAttack")).toBe(Perk.FINAL_FORM.numbers.checks);
    expect(keywordAmount(scenario.perm(`ultimate${seat}`), "SecurityAttack")).toBe(0);
  });

  it.each([[[Perk.FINAL_FORM.value]], [[Perk.FINAL_FORM.value, Perk.FAST_EVOLUTION.value]]])(
    "%o lets a cheap level 6 out for free and never pays memory back",
    async (perks) => {
      const scenario = await openTurn({ scenario: arrange({ [seat]: perks }, seat) });
      const memory = scenario.engine.memory.memoryFor(seat);
      const answer = scenario.engine.applyIntent(seat, {
        type: "digivolve",
        instanceId: scenario.inst(`evolution${seat}`).instanceId,
        permanentId: scenario.perm(`ultimate${seat}`).permanentId,
      });
      expect(answer).toMatchObject({ ok: true });
      await settle(() => scenario.perm(`ultimate${seat}`).topCard.cardId === "ST1-10");
      expect(scenario.engine.memory.memoryFor(seat)).toBe(memory);
    },
  );
});

it("puts one Legendary perk last in an offer that allows it", () => {
  const kinds = drawPerkOffer({ hasLegendary: true, excluded: [], random: () => 0 }).map(
    (perk) => findPerk(perk)?.kind,
  );
  expect(kinds).toEqual([PerkKind.MAIN.value, PerkKind.MAIN.value, PerkKind.LEGENDARY.value]);
});

describe("the levelling pick against a Legendary perk", () => {
  async function readKinds(perks: Record<Seat, readonly Perk[]>) {
    const scenario = await openTurn({ scenario: arrange(perks), turnCount: 0 });
    const { req, seat } = scenario.decisions[0]!;
    return { seat, kinds: req.options!.perkDraft!.perks.map((perk) => findPerk(perk)?.kind) };
  }

  it("offers one when only the rival holds one", async () => {
    const perks = { 0: [Perk.POWER.value], 1: [Perk.ASSAULT.value, Perk.FULL_CHARGE.value] };
    expect(await readKinds(perks)).toEqual({
      seat: 0,
      kinds: [PerkKind.MAIN.value, PerkKind.MAIN.value, PerkKind.LEGENDARY.value],
    });
  });

  it("offers none when both hold one", async () => {
    const perks = { 0: [Perk.FINAL_FORM.value], 1: [Perk.ASSAULT.value, Perk.FULL_CHARGE.value] };
    expect((await readKinds(perks)).kinds).not.toContain(PerkKind.LEGENDARY.value);
  });
});
