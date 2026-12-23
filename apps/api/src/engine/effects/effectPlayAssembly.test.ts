import type { CompiledCard } from "@aegis/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import printedKunemon from "../../cards/BT1/BT1-012.js";
import printedMuchomon from "../../cards/BT1/BT1-013.js";
import printedKokatorimon from "../../cards/BT1/BT1-014.js";
import printedYokomon from "../../cards/BT1/BT1-015.js";
import printedTyrannomon from "../../cards/BT1/BT1-016.js";
import { registerIrCard } from "./interpreter.js";
import { settle, setupEngine } from "../testkit/harness.js";

const SOURCE = "BT1-013";
const SEARCH_SOURCE = "BT1-014";
const PAID_SOURCE = "BT1-015";
const BATCH_SOURCE = "BT1-016";
const ALTERNATIVE_RECIPE_SOURCE = "BT1-012";

const masterBlimpmonFromTrash: CompiledCard = {
  effects: [
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "PlayFromZone",
          target: {
            filter: {
              controller: "mine",
              kind: ["Digimon"],
              nameOrTrait: [{ tokens: ["MasterBlimpmon"], match: "nameExact" }],
            },
            count: 1,
          },
          from: ["trash"],
          payCost: false,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

const playFromZoneSource: CompiledCard = {
  effects: [
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "PlayFromZone",
          target: {
            filter: {
              controller: "mine",
              kind: ["Digimon"],
              nameOrTrait: [{ tokens: ["Aegiochusmon: Dark"], match: "nameExact" }],
            },
            count: 1,
          },
          from: ["trash"],
          payCost: false,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

const searchSource: CompiledCard = {
  effects: [
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "Search",
          controller: "mine",
          searchZone: "security",
          filter: {
            zone: "security",
            controller: "mine",
            kind: ["Digimon"],
            nameOrTrait: [{ tokens: ["Aegiochusmon: Dark"], match: "nameExact" }],
          },
          count: 1,
          then: { kind: "PlayWithoutCost", target: { filter: {}, count: 1 }, payCost: false },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

const paidPlaySource: CompiledCard = {
  effects: [
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "PlayWithoutCost",
          from: ["trash"],
          target: {
            filter: {
              controller: "mine",
              kind: ["Digimon"],
              nameOrTrait: [{ tokens: ["Aegiochusmon: Dark"], match: "nameExact" }],
            },
            count: 1,
          },
          payCost: true,
          costReduction: 1,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

const batchPlaySource: CompiledCard = {
  effects: [
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "PlayMultiple",
          filter: {
            controller: "mine",
            kind: ["Digimon"],
            nameOrTrait: [{ tokens: ["Aegiochusmon: Dark"], match: "nameExact" }],
          },
          from: ["trash"],
          payCost: false,
          totalCost: 16,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

beforeAll(() => {
  registerIrCard(SOURCE, playFromZoneSource);
  registerIrCard(SEARCH_SOURCE, searchSource);
  registerIrCard(PAID_SOURCE, paidPlaySource);
  registerIrCard(BATCH_SOURCE, batchPlaySource);
  registerIrCard(ALTERNATIVE_RECIPE_SOURCE, masterBlimpmonFromTrash);
});
afterAll(() => {
  registerIrCard(SOURCE, printedMuchomon);
  registerIrCard(SEARCH_SOURCE, printedKokatorimon);
  registerIrCard(PAID_SOURCE, printedYokomon);
  registerIrCard(BATCH_SOURCE, printedTyrannomon);
  registerIrCard(ALTERNATIVE_RECIPE_SOURCE, printedKunemon);
});

describe("effect-played Assembly", () => {
  it("#4946 puts effect-played Assembly sources in printed order after reverse selection", async () => {
    registerIrCard(SOURCE, {
      effects: [
        {
          trigger: "OnPlay",
          actions: [
            {
              kind: "PlayFromZone",
              from: ["trash"],
              payCost: false,
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  nameOrTrait: [{ tokens: ["Slayerdramon"], match: "nameExact" }],
                },
                count: 1,
              },
            },
          ],
        },
      ],
      coverage: "full",
      residual: [],
    });
    try {
      const s = setupEngine(
        {
          0: {
            hand: [{ card: SOURCE, as: "source" }],
            trash: [
              { card: "EX13-024", as: "slayer" },
              { card: "EX13-008", as: "draco" },
              { card: "EX13-018", as: "core" },
              { card: "EX13-021", as: "wing" },
            ],
          },
        },
        { autoSelectCards: true, autoAcceptOptional: false, autoDeclineOptional: true },
      );
      await s.ready();
      s.state.memory = 10;
      expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("source").instanceId })).toEqual({
        ok: true,
      });
      await settle(
        () =>
          s.state.players[0]!.battleArea.some((p) => p.topCard.cardId === "EX13-024") &&
          s.state.pendingDecision === undefined,
      );
      const slayer = s.state.players[0]!.battleArea.find((p) => p.topCard.cardId === "EX13-024")!;
      expect(slayer.stack.map((c) => c.cardId)).toEqual(["EX13-008", "EX13-018", "EX13-021"]);
    } finally {
      registerIrCard(SOURCE, playFromZoneSource);
    }
  });

  it("offers Assembly when PlayFromZone plays a Digimon from trash", async () => {
    const s = setupEngine({
      0: {
        hand: [{ card: SOURCE, as: "source" }],
        trash: [
          { card: "BT26-073", as: "dark" },
          { card: "BT26-069", as: "assemblyMaterial" },
        ],
      },
    });
    await s.ready();

    s.state.memory = 20;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("source").instanceId })).toEqual({
      ok: true,
    });
    await settle(
      () =>
        s.state.pendingDecision?.kind === "selectCards" &&
        JSON.parse(s.state.pendingDecision.payloadJson).assemblyCardId === "BT26-073",
    );
    expect(JSON.parse(s.state.pendingDecision!.payloadJson).assemblyCardId).toBe("BT26-073");
    expect(JSON.parse(s.state.pendingDecision!.payloadJson)).toMatchObject({
      candidateInstanceIds: [s.inst("assemblyMaterial").instanceId],
      min: 0,
      max: 1,
    });
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: { kind: "selectCards", instanceIds: [s.inst("assemblyMaterial").instanceId] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.some(({ topCard }) => topCard.cardId === "BT26-073"));

    const dark = s.state.players[0]!.battleArea.find(({ topCard }) => topCard.cardId === "BT26-073");
    expect(dark?.stack.map(({ instanceId }) => instanceId)).toEqual([s.inst("assemblyMaterial").instanceId]);
  });

  it("offers Assembly when Search plays a selected Digimon from security", async () => {
    const s = setupEngine({
      0: {
        hand: [{ card: SEARCH_SOURCE, as: "source" }],
        security: [{ card: "BT26-073", as: "dark" }],
        trash: [{ card: "BT26-069", as: "assemblyMaterial" }],
      },
    });
    await s.ready();

    s.state.memory = 20;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("source").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.state.pendingDecision?.kind === "selectCards");
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: { kind: "selectCards", instanceIds: [s.inst("dark").instanceId] },
      }),
    ).toEqual({ ok: true });
    await settle();
    expect(s.state.pendingDecision).toMatchObject({ kind: "selectCards" });
    expect(JSON.parse(s.state.pendingDecision!.payloadJson).assemblyCardId).toBe("BT26-073");
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: { kind: "selectCards", instanceIds: [s.inst("assemblyMaterial").instanceId] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.some(({ topCard }) => topCard.cardId === "BT26-073"));

    const dark = s.state.players[0]!.battleArea.find(({ topCard }) => topCard.cardId === "BT26-073");
    expect(dark?.stack.map(({ instanceId }) => instanceId)).toEqual([s.inst("assemblyMaterial").instanceId]);
  });

  it("includes Assembly reduction when checking whether a paid effect-play is affordable", async () => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: PAID_SOURCE, as: "source" }],
          trash: [
            { card: "BT26-073", as: "dark" },
            { card: "BT26-069", as: "assemblyMaterial" },
          ],
        },
      },
      { autoAcceptOptional: true },
    );
    await s.ready();

    // Greymon costs 4. Five memory remains: Dark is affordable only after -1 from
    // the effect and -2 from its printed Assembly declaration (8 - 1 - 2 = 5).
    s.state.memory = 9;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("source").instanceId })).toEqual({
      ok: true,
    });
    await settle(
      () =>
        s.state.pendingDecision?.kind === "selectCards" &&
        JSON.parse(s.state.pendingDecision.payloadJson).assemblyCardId === "BT26-073",
    );
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: { kind: "selectCards", instanceIds: [s.inst("assemblyMaterial").instanceId] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.some(({ topCard }) => topCard.cardId === "BT26-073"));

    expect(s.state.memory).toBe(0);
  });

  it("reserves distinct Assembly materials across a multi-play batch", async () => {
    const s = setupEngine({
      0: {
        hand: [{ card: BATCH_SOURCE, as: "source" }],
        trash: [
          { card: "BT26-073", as: "dark1" },
          { card: "BT26-073", as: "dark2" },
          { card: "BT26-069", as: "material1" },
          { card: "BT26-069", as: "material2" },
        ],
      },
    });
    await s.ready();
    s.state.memory = 20;

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("source").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.state.pendingDecision?.kind === "selectCards");
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: {
          kind: "selectCards",
          instanceIds: [s.inst("dark1").instanceId, s.inst("dark2").instanceId],
        },
      }),
    ).toEqual({ ok: true });
    await settle(
      () =>
        s.state.pendingDecision?.kind === "selectCards" &&
        JSON.parse(s.state.pendingDecision.payloadJson).assemblyCardId === "BT26-073",
    );
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: { kind: "selectCards", instanceIds: [s.inst("material1").instanceId] },
      }),
    ).toEqual({ ok: true });
    await settle(
      () =>
        s.state.pendingDecision?.kind === "selectCards" &&
        JSON.parse(s.state.pendingDecision.payloadJson).assemblyCardId === "BT26-073",
    );
    expect(JSON.parse(s.state.pendingDecision!.payloadJson).candidateInstanceIds).toEqual([
      s.inst("material2").instanceId,
    ]);
  });

  it("offers every alternative recipe and accepts BT24-062's [TS] Tamer option", async () => {
    const s = setupEngine({
      0: {
        hand: [{ card: ALTERNATIVE_RECIPE_SOURCE, as: "source" }],
        trash: [
          { card: "BT24-062", as: "masterBlimpmon" },
          { card: "BT20-049", as: "blimpmon" },
          { card: "BT24-083", as: "tsTamer" },
          { card: "BT24-009", as: "tsDigimon" },
        ],
      },
    });
    await s.ready();
    s.state.memory = 20;

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("source").instanceId })).toEqual({
      ok: true,
    });
    await settle(
      () =>
        s.state.pendingDecision?.kind === "selectCards" &&
        JSON.parse(s.state.pendingDecision.payloadJson).assemblyCardId === "BT24-062",
    );
    expect(JSON.parse(s.state.pendingDecision!.payloadJson)).toMatchObject({ min: 0, max: 1 });
    expect([...JSON.parse(s.state.pendingDecision!.payloadJson).candidateInstanceIds].sort()).toEqual(
      [s.inst("blimpmon").instanceId, s.inst("tsTamer").instanceId].sort(),
    );
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: { kind: "selectCards", instanceIds: [s.inst("tsTamer").instanceId] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.some(({ topCard }) => topCard.cardId === "BT24-062"));

    const masterBlimpmon = s.state.players[0]!.battleArea.find(({ topCard }) => topCard.cardId === "BT24-062");
    expect(masterBlimpmon?.stack.map(({ instanceId }) => instanceId)).toEqual([s.inst("tsTamer").instanceId]);
  });

  it.each([
    { last: "EX14-053", offers: 0 },
    { last: "BT3-091", offers: 1 },
  ])("offers a different-names recipe only with enough distinct names ($last)", async ({ last, offers }) => {
    registerIrCard(SOURCE, {
      effects: [
        {
          trigger: "OnPlay",
          actions: [
            {
              kind: "PlayFromZone",
              from: ["hand"],
              payCost: false,
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  nameOrTrait: [{ tokens: ["Ogudomon"], match: "nameExact" }],
                },
                count: 1,
              },
            },
          ],
        },
      ],
      coverage: "full",
      residual: [],
    });
    try {
      const s = setupEngine(
        {
          0: {
            hand: [{ card: SOURCE, as: "source" }, "EX14-077"],
            trash: ["EX6-058", "EX14-040", "EX14-042", "EX14-037", "EX14-070", "BT12-110", last],
          },
        },
        { autoSelectCards: true, autoDeclineOptional: true, autoChooseOption: true },
      );
      await s.ready();
      s.state.memory = 20;
      s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("source").instanceId });
      await settle(() => s.state.players[0]!.battleArea.some(({ topCard }) => topCard.cardId === "EX14-077"));
      expect(s.state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId)).toContain("EX14-077");
      expect(s.decisions.filter(({ req }) => req.options?.assemblyCardId === "EX14-077")).toHaveLength(offers);
    } finally {
      registerIrCard(SOURCE, playFromZoneSource);
    }
  });
});
