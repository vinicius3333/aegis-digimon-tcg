import { describe, expect, it } from "vitest";
import { validReplayEvent } from "@/replays/eventValidation";

describe("replay digivolution outcome validation", () => {
  it.each([
    { outcome: undefined, accepted: true },
    { outcome: false, accepted: true },
    { outcome: true, accepted: true },
    { outcome: "false", accepted: false },
    { outcome: null, accepted: false },
  ])("accepts outcome $outcome: $accepted", ({ outcome, accepted }) => {
    expect(
      validReplayEvent({
        kind: "effectResolved",
        seat: 0,
        sourceCardId: "LM-057",
        effectKey: "delay",
        description: "Digivolve with the cost reduced by 2.",
        digivolutionPerformed: outcome,
        seq: 1,
        batch: "effect",
        stateVersion: 1,
      }),
    ).toBe(accepted);
  });
});

it("accepts optional movement origins and rejects malformed owners and hosts", () => {
  const event = {
    kind: "cardsMoved",
    seq: 1,
    batch: "effect",
    stateVersion: 1,
    instanceIds: ["source"],
    from: "digivolutionCards",
    to: "trash",
  };
  expect(validReplayEvent(event)).toBe(true);
  expect(validReplayEvent({ ...event, fromSeat: 1, fromHost: { permanentId: "host", hostCardId: "ST1-07" } })).toBe(
    true,
  );
  expect(validReplayEvent({ ...event, fromSeat: 2 })).toBe(false);
  expect(validReplayEvent({ ...event, fromHost: { permanentId: "host" } })).toBe(false);
  expect(validReplayEvent({ ...event, fromHost: null })).toBe(false);
});

it("accepts the flipped card and the bonus of an anomaly and rejects broken ones", () => {
  const event = { kind: "perkTriggered", seat: 0, seq: 1, batch: "turn", stateVersion: 1 };
  const box = { ...event, perk: "surprise-box" };
  const roulette = { ...event, perk: "roulette" };
  expect(validReplayEvent({ ...box, card: { cardId: "BT1-009", artId: "BT1-009_P1", to: "field" } })).toBe(true);
  expect(validReplayEvent({ ...box, card: { cardId: "BT1-009", to: "trash" } })).toBe(false);
  expect(validReplayEvent({ ...box, card: "BT1-009" })).toBe(false);
  expect(validReplayEvent({ ...roulette, bonus: "memory" })).toBe(true);
  expect(validReplayEvent({ ...roulette, bonus: "turn" })).toBe(false);
});
