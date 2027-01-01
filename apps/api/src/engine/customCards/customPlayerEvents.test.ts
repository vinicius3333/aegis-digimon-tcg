import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { describe, expect, it } from "vitest";
import "#api/cards/index";

const draws = { kind: "Draw", amount: 1, controller: "mine" };
const gainsMemory = { kind: "GainMemory", amount: 1 };
const losesMemory = { kind: "GainMemory", amount: -1 };
const adds = { kind: "RevealAdd", revealCount: 1, add: [{ filter: {}, count: 1, to: "hand" }], rest: "deckBottom" };

type WatchParams = {
  event: "whenEffectDraws" | "whenEffectGainsMemory";
  controller?: "mine" | "opponent";
  reaction: object;
  frequency?: "OncePerTurn";
  played: object[];
  memory?: number;
};

async function watchPlay({ event, controller = "mine", reaction, frequency, played, memory = 5 }: WatchParams) {
  const match = setupCustomScriptMatch({
    memory,
    cards: {
      watcher: {
        effects: [
          {
            trigger: "AllTurns",
            ...(frequency && { frequency }),
            actions: [{ kind: "SubTrigger", event, sourceFilter: { controller }, actions: [reaction] }],
          },
        ],
      },
      source: { playCost: 0, effects: [{ trigger: "OnPlay", actions: played }] },
      other: { name: "Quiet Pebble" },
    },
    board: ({ watcher, source, other }) => ({
      0: { battleArea: [watcher], hand: [{ card: source, as: "source" }], deck: Array<string>(8).fill(other) },
      1: { deck: Array<string>(8).fill(other) },
    }),
  });
  await match.play("source");
  return { memory: match.state.memory, hand: match.state.players[0]!.hand.length };
}

describe("reacting to a draw by an effect", () => {
  it.each([
    { rule: "its player's draw", played: [draws], controller: "mine", gained: 1 },
    { rule: "every draw", played: [draws, draws], controller: "mine", gained: 2 },
    { rule: "the opponent's draw", played: [{ ...draws, controller: "opponent" }], controller: "mine", gained: 0 },
    { rule: "a card added without drawing", played: [adds], controller: "mine", gained: 0 },
    {
      rule: "the draw it waits for",
      played: [{ ...draws, controller: "opponent" }],
      controller: "opponent",
      gained: 1,
    },
  ] as const)("gains $gained memory for $rule", async ({ played, controller, gained }) => {
    const { memory } = await watchPlay({
      event: "whenEffectDraws",
      controller,
      reaction: gainsMemory,
      played: [...played],
    });
    expect(memory).toBe(5 + gained);
  });

  it("reacts one time each turn", async () => {
    const { memory } = await watchPlay({
      event: "whenEffectDraws",
      reaction: gainsMemory,
      frequency: "OncePerTurn",
      played: [draws, draws],
    });
    expect(memory).toBe(6);
  });
});

describe("reacting to memory gained by an effect", () => {
  it.each([
    { rule: "a gain", played: [gainsMemory], memory: 5, drawn: 1 },
    { rule: "a loss", played: [losesMemory], memory: 5, drawn: 0 },
    { rule: "a gain at the memory limit", played: [gainsMemory], memory: 10, drawn: 0 },
  ])("draws $drawn cards for $rule", async ({ played, memory, drawn }) => {
    const { hand } = await watchPlay({ event: "whenEffectGainsMemory", reaction: draws, played, memory });
    expect(hand).toBe(drawn);
  });

  it("stops when its own reaction gains memory", async () => {
    const { memory } = await watchPlay({
      event: "whenEffectGainsMemory",
      reaction: gainsMemory,
      frequency: "OncePerTurn",
      played: [gainsMemory],
    });
    expect(memory).toBe(7);
  });
});
