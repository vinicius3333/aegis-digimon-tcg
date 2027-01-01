import { describe, expect, it } from "vitest";
import { EffectTiming, getCardDefinition } from "@aegis/shared";
import type { SubTriggerAction } from "@aegis/shared";
import { compiled } from "./BT26-086.js";
import { evaluateCondition } from "../../engine/effects/interpreter/conditions.js";
import type { EffectContext } from "../../engine/effects/context/effectContext.js";
import { advance } from "../../engine/testkit/advance.js";
import { setupEngine, settle } from "../../engine/testkit/harness.js";
import { observe } from "../../engine/testkit/observe.js";
import "../index.js";

describe("BT26-086 compiled behavior", () => {
  it.each([5, 7])("#4981/#4987 keeps %s link cards and Link +6 across a turn change", async (count) => {
    const cards = ["BT26-010", "BT26-019", "BT26-028", "BT26-037", "BT26-051", "BT26-063", "BT26-084"];
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT26-086", as: "dante", linked: cards.slice(0, count) }],
          deck: ["BT1-009", "BT1-010"],
        },
        1: { deck: ["BT1-009", "BT1-010"] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    const loop = s.engine.startTurnLoop();
    await advance(s.engine).waitForMainPhase(0);
    expect(observe(s.engine).linkMaxDelta(s.perm("dante"))).toBe(6);
    advance(s.engine).endMainPhaseIfOpen(0);
    await advance(s.engine).waitForMainPhase(1);
    expect(observe(s.engine).linkMaxDelta(s.perm("dante"))).toBe(6);
    expect(s.perm("dante").linked).toHaveLength(count);
    expect(s.engine.applyIntent(1, { type: "surrender" })).toEqual({ ok: true });
    await loop;
  });

  it("#5015 keeps Link +6 installed when PAD's forced attack returns to effect resolution", async () => {
    const snapshots: { boundary: string; linkMaxDelta: number }[] = [];
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT26-063", as: "host" }],
          hand: [{ card: "BT26-102", as: "pad" }, "BT26-086"],
          trash: ["BT26-010", "BT26-084", "BT26-037", "BT26-019", "BT26-051", "BT26-028"],
          deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
        },
        1: {
          battleArea: [{ card: "EX5-063", as: "leviamon", suspended: true, under: ["BT16-075"] }],
          security: [{ card: "BT21-072", as: "topSecurity" }, "BT1-090", "P-108", "BT7-107"],
          deck: ["BT1-009", "BT1-009"],
        },
      },
      {
        autoAcceptOptional: true,
        autoSelectCards: true,
        autoChooseOption: true,
        preferTriggerKeys: ["BT26-086"],
        onEvent: (event) => {
          if (
            event.kind === "attackEnded" ||
            (event.kind === "effectResolved" && event.sourceCardId === "BT26-086" && event.timing === "WhenDigivolving")
          ) {
            snapshots.push({ boundary: event.kind, linkMaxDelta: observe(s.engine).linkMaxDelta(s.perm("host")) });
          }
        },
      },
    );
    const loop = s.engine.startTurnLoop();
    await advance(s.engine).waitForMainPhase(0);
    s.state.memory = 3;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("pad").instanceId })).toEqual({ ok: true });
    await advance(s.engine).waitForMainPhase(1);
    expect(s.state.pendingDecision).toBeUndefined();
    expect(snapshots).toEqual([
      { boundary: "attackEnded", linkMaxDelta: 6 },
      { boundary: "effectResolved", linkMaxDelta: 6 },
    ]);
    expect(s.perm("host").topCard.cardId).toBe("BT26-086");
    expect(s.perm("host").linked).toHaveLength(7);
    expect(observe(s.engine).linkMaxDelta(s.perm("host"))).toBe(6);
    expect(s.decisions.some(({ req }) => req.promptText.includes("link cards to trash"))).toBe(false);
    expect(s.state.players[1]!.battleArea).toHaveLength(0);
    expect(s.state.players[1]!.deck.at(-1)?.instanceId).toBe(s.inst("topSecurity").instanceId);
    expect(s.state.players[1]!.security.map(({ cardId }) => cardId)).toEqual(["P-108", "BT7-107"]);
    expect(s.engine.applyIntent(1, { type: "surrender" })).toEqual({ ok: true });
    await loop;
  });

  it("rejects the VPS duplicate-name link response without consuming the decision", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            {
              card: "BT26-086",
              as: "dantemon",
              under: [
                { card: "BT26-028", as: "medic1" },
                { card: "BT26-028", as: "medic2" },
                { card: "BT26-037", as: "weather1" },
                { card: "BT26-037", as: "weather2" },
                "BT26-019",
                "BT26-084",
              ],
            },
          ],
        },
      },
      { autoAcceptOptional: true },
    );
    await s.ready();
    const resolution = advance(s.engine).fireForPermanent(EffectTiming.WhenDigivolving, s.perm("dantemon"));
    await settle(() => s.state.pendingDecision?.kind === "selectCards");
    const decisionId = s.state.pendingDecision!.decisionId;
    expect(s.decisions.at(-1)?.req.options?.distinctNames).toBe(true);
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId,
        response: {
          kind: "selectCards",
          instanceIds: ["medic1", "medic2", "weather1", "weather2"].map((alias) => s.inst(alias).instanceId),
        },
      }),
    ).toMatchObject({ ok: false });
    expect(s.state.pendingDecision?.decisionId).toBe(decisionId);
    expect(s.perm("dantemon").linked).toHaveLength(0);
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId,
        response: {
          kind: "selectCards",
          instanceIds: [s.inst("medic1").instanceId, s.inst("weather1").instanceId],
        },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.perm("dantemon").linked.length === 2);
    expect(s.perm("dantemon").stack.map((c) => c.instanceId)).toEqual(
      expect.arrayContaining([s.inst("medic2").instanceId, s.inst("weather2").instanceId]),
    );
    s.engine.applyIntent(0, { type: "surrender" });
    await resolution;
  });

  it("proves Assembly, Link +6, intrinsic keywords, and the link-then-attack windows", () => {
    expect(getCardDefinition("BT26-086")).toMatchObject({
      nameEn: "Dantemon",
      colors: ["White"],
      kinds: ["Digimon"],
      level: 7,
      playCost: 14,
      dp: 14000,
      forms: ["Unknown", "Appmon"],
      attributes: ["Unknown"],
      types: ["Open"],
    });
    expect(compiled.coverage).toBe("full");
    expect(compiled.residual).toEqual([]);
    expect(compiled.assemblyRequirement).toEqual([
      { reduceCost: 7, materials: [{ kinds: ["Digimon"], traits: ["Seven Code"], count: 7, differentNames: true }] },
    ]);
    expect(compiled.effects.find((effect) => effect.trigger === "Static")?.keywords).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ keyword: "Rush" }),
        expect.objectContaining({ keyword: "Reboot" }),
        expect.objectContaining({ keyword: "Blocker" }),
        expect.objectContaining({ keyword: "Link", amount: 6 }),
      ]),
    );
    for (const trigger of ["OnPlay", "WhenDigivolving"]) {
      expect(compiled.effects.find((effect) => effect.trigger === trigger)?.actions).toEqual([
        expect.objectContaining({
          kind: "Link",
          from: ["digivolutionCards"],
          payCost: false,
          optional: true,
          target: expect.objectContaining({
            count: 7,
            upTo: true,
            distinctNames: true,
            filter: expect.objectContaining({
              hasLinkRequirement: true,
              hostFilter: { isSelfRef: true },
              nameOrTrait: [{ tokens: ["Appmon"], match: "trait" }],
            }),
          }),
        }),
        expect.objectContaining({ kind: "Attack", withoutSuspending: true, optional: true }),
      ]);
    }
  });

  it("assembles from the seven differently named Seven Code Digimon for 7", async () => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "BT26-086", as: "dantemon" }],
          trash: [
            { card: "BT26-010", as: "first" },
            { card: "BT26-019", as: "second" },
            { card: "BT26-028", as: "third" },
            { card: "BT26-037", as: "fourth" },
            { card: "BT26-051", as: "fifth" },
            { card: "BT26-063", as: "sixth" },
            { card: "BT26-084", as: "seventh" },
          ],
        },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    s.state.memory = 7;
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("dantemon").instanceId,
        assembly: {
          materialInstanceIds: ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"].map(
            (alias) => s.inst(alias).instanceId,
          ),
        },
      } as never),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.some(({ topCard }) => topCard.cardId === "BT26-086"));

    expect(s.state.memory).toBe(0);
    expect(s.perm("dantemon").stack.map(({ cardId }) => cardId)).toEqual(
      expect.arrayContaining(["BT26-010", "BT26-019", "BT26-028", "BT26-037", "BT26-051", "BT26-063", "BT26-084"]),
    );
  });

  it("rejects Seven Code PAD as an Assembly material because the header requires Digimon cards", () => {
    const s = setupEngine({
      0: {
        hand: [{ card: "BT26-086", as: "dantemon" }],
        trash: [
          { card: "BT26-010", as: "first" },
          { card: "BT26-019", as: "second" },
          { card: "BT26-028", as: "third" },
          { card: "BT26-037", as: "fourth" },
          { card: "BT26-051", as: "fifth" },
          { card: "BT26-063", as: "sixth" },
          { card: "BT26-102", as: "option" },
        ],
        deck: ["BT1-011", "BT1-012"],
      },
      1: { deck: ["BT1-011", "BT1-012"] },
    });
    s.state.memory = 20;

    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("dantemon").instanceId,
        assembly: {
          materialInstanceIds: ["first", "second", "third", "fourth", "fifth", "sixth", "option"].map(
            (alias) => s.inst(alias).instanceId,
          ),
        },
      } as never),
    ).toEqual({ ok: false, reason: "invalid-material" });
  });

  it("rejects Assembly when two Seven Code materials have the same name", async () => {
    const s = setupEngine({
      0: {
        hand: [{ card: "BT26-086", as: "dantemon" }],
        trash: [
          { card: "BT26-010", as: "first" },
          { card: "BT26-019", as: "second" },
          { card: "BT26-028", as: "third" },
          { card: "BT26-037", as: "fourth" },
          { card: "BT26-051", as: "fifth" },
          { card: "BT26-063", as: "sixth" },
          { card: "BT26-063", as: "duplicate" },
        ],
      },
    });
    s.state.memory = 7;
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("dantemon").instanceId,
        assembly: {
          materialInstanceIds: ["first", "second", "third", "fourth", "fifth", "sixth", "duplicate"].map(
            (alias) => s.inst(alias).instanceId,
          ),
        },
      } as never),
    ).toEqual(expect.objectContaining({ ok: false }));
    expect(s.state.memory).toBe(7);
  });

  it("keeps the different-name and seven-link conditional seams explicit", () => {
    expect(compiled.effects.find((effect) => effect.trigger === "OnPlay")?.actions[0]).toMatchObject({
      differentNames: true,
    });
    expect(compiled.effects.find((effect) => effect.trigger === "AllTurns")).toMatchObject({
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenLinked",
          sourceFilter: { isSelfRef: true },
          actions: [
            { kind: "Delete", optional: true },
            {
              kind: "Return",
              to: "deckBottom",
              condition: {
                kind: "allOf",
                conditions: [
                  { kind: "selfLinkCountAtLeast", value: 7 },
                  { kind: "not", condition: { kind: "selfLinkCountAtLeast", value: 8 } },
                ],
              },
              target: { filter: { controller: "opponent", zone: "security", position: "top" }, count: 1 },
            },
          ],
        },
      ],
    });
  });

  it("links only Appmon cards from this Digimon's own digivolution cards", async () => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "BT26-086", as: "dantemon" }],
          trash: [
            { card: "BT26-010", as: "ownSource" },
            { card: "BT26-019", as: "ownMail" },
            { card: "BT26-028", as: "ownMedic" },
            { card: "BT26-037", as: "ownWeather" },
            { card: "BT26-051", as: "ownGomi" },
            { card: "BT26-063", as: "ownTeller" },
            { card: "BT26-084", as: "ownCopipe" },
          ],
          battleArea: [{ card: "BT1-084", as: "neighbor", under: [{ card: "BT26-019", as: "otherSource" }] }],
        },
        1: { security: ["BT1-009", "BT1-010", "BT1-011"], deck: ["BT1-012", "BT1-013"] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    const loop = s.engine.startTurnLoop();
    await advance(s.engine).waitForMainPhase(0);
    s.state.memory = 7;
    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("dantemon").instanceId,
        assembly: {
          materialInstanceIds: [
            "ownSource",
            "ownMail",
            "ownMedic",
            "ownWeather",
            "ownGomi",
            "ownTeller",
            "ownCopipe",
          ].map((alias) => s.inst(alias).instanceId),
        },
      } as never),
    ).toEqual({ ok: true });
    await settle(() => s.perm("dantemon").linked.length === 7);

    expect(s.perm("dantemon").linked.map(({ cardId }) => cardId)).toEqual(
      expect.arrayContaining(["BT26-010", "BT26-019", "BT26-028", "BT26-037", "BT26-051", "BT26-063", "BT26-084"]),
    );
    expect(s.perm("dantemon").linked).toHaveLength(7);
    expect(s.perm("neighbor").stack.map(({ cardId }) => cardId)).toEqual(["BT26-019"]);
    expect(s.perm("dantemon").isSuspended).toBe(false);
    expect(s.state.players[1]!.security).toHaveLength(1);
    expect(s.engine.applyIntent(0, { type: "surrender" })).toEqual({ ok: true });
    await loop;
  });

  it("publishes Rush, Reboot, Blocker, and enough Link capacity for seven cards", async () => {
    const s = setupEngine({
      0: {
        battleArea: [
          {
            card: "BT26-086",
            as: "dantemon",
            suspended: true,
            linked: [
              { card: "BT26-010" },
              { card: "BT26-019" },
              { card: "BT26-028" },
              { card: "BT26-037" },
              { card: "BT26-051" },
              { card: "BT26-063" },
              { card: "BT26-084" },
            ],
          },
        ],
        deck: ["BT1-011", "BT1-012"],
      },
      1: { deck: ["BT1-011", "BT1-012"] },
    });
    const loop = s.engine.startTurnLoop();
    await advance(s.engine).waitForMainPhase(0);
    advance(s.engine).endMainPhaseIfOpen(0);
    await advance(s.engine).waitForMainPhase(1);

    expect(observe(s.engine).hasKeyword(s.perm("dantemon"), "Rush")).toBe(true);
    expect(observe(s.engine).hasKeyword(s.perm("dantemon"), "Reboot")).toBe(true);
    expect(observe(s.engine).hasKeyword(s.perm("dantemon"), "Blocker")).toBe(true);
    expect(observe(s.engine).linkMaxDelta(s.perm("dantemon"))).toBe(6);
    expect(s.perm("dantemon").linked).toHaveLength(7);
    expect(s.engine.applyIntent(1, { type: "surrender" })).toEqual({ ok: true });
    await loop;
  });

  it("uses Blocker to protect its controller from an opponent's attack", async () => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: "BT26-086", as: "dantemon" }],
        security: ["BT1-012"],
      },
      1: { battleArea: [{ card: "BT1-009", as: "attacker" }], deck: ["BT1-011", "BT1-012"] },
    });
    const loop = s.engine.startTurnLoop();
    await advance(s.engine).waitForMainPhase(0);
    advance(s.engine).endMainPhaseIfOpen(0);
    await advance(s.engine).waitForMainPhase(1);

    expect(
      s.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: s.perm("attacker").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.events.some(({ kind }) => kind === "blockWindowOpened"));
    expect(
      s.engine.applyIntent(0, {
        type: "declareBlock",
        blockerPermanentId: s.perm("dantemon").permanentId,
      }),
    ).toEqual({ ok: true });
    await settle(() => s.events.some(({ kind }) => kind === "combatResolved"));
    expect(s.state.players[0]!.security).toHaveLength(1);
    expect(s.engine.applyIntent(1, { type: "surrender" })).toEqual({ ok: true });
    await loop;
  });

  it.each([true, false])(
    "returns security with seven links whether deletion is accepted or passed (accept: %s)",
    async (accept) => {
      const s = setupEngine(
        {
          0: {
            battleArea: [
              {
                card: "BT26-086",
                as: "dantemon",
                linked: [
                  { card: "BT26-010" },
                  { card: "BT26-010" },
                  { card: "BT26-010" },
                  { card: "BT26-010" },
                  { card: "BT26-010" },
                  { card: "BT26-010" },
                ],
              },
            ],
            hand: [{ card: "BT26-010", as: "linkCard" }],
          },
          1: {
            battleArea: [{ card: "BT1-010", as: "victim" }],
            security: ["BT1-009", "BT1-010"],
          },
        },
        accept ? { autoAcceptOptional: true, autoSelectCards: true } : { autoDeclineOptional: true },
      );
      const loop = s.engine.startTurnLoop();
      await advance(s.engine).waitForMainPhase(0);
      s.state.memory = 3;
      expect(
        s.engine.applyIntent(0, {
          type: "linkCard",
          instanceId: s.inst("linkCard").instanceId,
          targetPermanentId: s.perm("dantemon").permanentId,
        }),
      ).toEqual({ ok: true });
      await settle(() => s.perm("dantemon").linked.length === 7);

      expect(s.decisions.map(({ req }) => req.kind)).toEqual(["chooseTargets"]);
      expect(s.decisions[0]?.req.options).toMatchObject({ min: 0, max: 1, purpose: "optionalTarget" });
      expect(s.state.players[1]!.battleArea).toHaveLength(accept ? 0 : 1);
      expect(s.state.players[1]!.security.map((card) => card.cardId)).toEqual(["BT1-010"]);
      expect(s.state.players[1]!.deck.map((card) => card.cardId)).toEqual(["BT1-009"]);
      expect(s.engine.applyIntent(0, { type: "surrender" })).toEqual({ ok: true });
      await loop;
    },
  );

  it.each([
    [6, false],
    [7, true],
    [8, false],
  ])("with %s link cards, returns the opponent's security card: %s", (count, isMet) => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: "BT26-086", as: "dantemon", linked: Array.from({ length: count }, () => "BT26-010") }],
      },
    });
    const source = { ownerSeat: 0, permanent: () => s.perm("dantemon") };
    const ctx = { source, game: {} } as unknown as EffectContext;
    const linked = compiled.effects.find((effect) => effect.trigger === "AllTurns")!.actions[0] as SubTriggerAction;

    expect(evaluateCondition(ctx, linked.actions[1]!.condition!)).toBe(isMet);
  });

  it("uses the linked reaction only once per turn and needs seven links to return security to deck", async () => {
    const once = setupEngine(
      {
        0: {
          battleArea: [
            {
              card: "BT26-086",
              as: "dantemon",
              linked: [
                { card: "BT26-010" },
                { card: "BT26-010" },
                { card: "BT26-010" },
                { card: "BT26-010" },
                { card: "BT26-010" },
              ],
            },
          ],
          hand: [
            { card: "BT26-010", as: "firstLink" },
            { card: "BT26-010", as: "secondLink" },
          ],
        },
        1: {
          battleArea: [
            { card: "BT1-009", as: "first" },
            { card: "BT1-010", as: "second" },
          ],
          security: ["BT1-009", "BT1-010"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    const onceLoop = once.engine.startTurnLoop();
    await advance(once.engine).waitForMainPhase(0);
    once.state.memory = 6;
    for (const alias of ["firstLink", "secondLink"]) {
      expect(
        once.engine.applyIntent(0, {
          type: "linkCard",
          instanceId: once.inst(alias).instanceId,
          targetPermanentId: once.perm("dantemon").permanentId,
        }),
      ).toEqual({ ok: true });
      await settle();
    }

    expect(once.state.players[1]!.battleArea).toHaveLength(1);
    expect(once.state.players[1]!.security.map(({ cardId }) => cardId)).toEqual(["BT1-009", "BT1-010"]);
    expect(once.state.players[1]!.deck).toHaveLength(0);
    expect(once.engine.applyIntent(0, { type: "surrender" })).toEqual({ ok: true });
    await onceLoop;

    const belowSeven = setupEngine(
      {
        0: {
          battleArea: [
            {
              card: "BT26-086",
              as: "dantemon",
              linked: [
                { card: "BT26-010" },
                { card: "BT26-010" },
                { card: "BT26-010" },
                { card: "BT26-010" },
                { card: "BT26-010" },
              ],
            },
          ],
          hand: [{ card: "BT26-010", as: "linkCard" }],
        },
        1: {
          battleArea: [{ card: "BT1-009", as: "victim" }],
          security: ["BT1-009", "BT1-010"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    const belowSevenLoop = belowSeven.engine.startTurnLoop();
    await advance(belowSeven.engine).waitForMainPhase(0);
    belowSeven.state.memory = 3;
    expect(
      belowSeven.engine.applyIntent(0, {
        type: "linkCard",
        instanceId: belowSeven.inst("linkCard").instanceId,
        targetPermanentId: belowSeven.perm("dantemon").permanentId,
      }),
    ).toEqual({ ok: true });
    await settle();

    expect(belowSeven.state.players[1]!.battleArea).toHaveLength(0);
    expect(belowSeven.state.players[1]!.security.map(({ cardId }) => cardId)).toEqual(["BT1-009", "BT1-010"]);
    expect(belowSeven.engine.applyIntent(0, { type: "surrender" })).toEqual({ ok: true });
    await belowSevenLoop;
  });
});

const octoberSevenCode = ["BT26-010", "BT26-019", "BT26-028", "BT26-037", "BT26-051", "BT26-063", "BT26-084"];

describe("Discord October 5 report regressions", () => {
  it("1556716432111304824: Dantemon retains octoberSevenCode links across security battles and the opponent turn", async () => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: "BT26-086", as: "dantemon", linked: octoberSevenCode }],
        deck: ["BT1-009"],
        hand: ["BT1-009"],
      },
      1: { security: ["BT1-009", "BT1-009"], deck: ["BT1-009"], hand: ["BT1-009"] },
    });
    await s.ready();
    expect(s.perm("dantemon").linked).toHaveLength(7);
    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("dantemon").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await advance(s.engine).finishAttack();
    expect(s.perm("dantemon").linked).toHaveLength(7);
    const loop = s.engine.startTurnLoop();
    await advance(s.engine).waitForMainPhase(0);
    advance(s.engine).endMainPhaseIfOpen(0);
    await settle(() => s.state.turnSeat === 1);
    expect(s.perm("dantemon").linked).toHaveLength(7);
    s.engine.applyIntent(1, { type: "surrender" });
    await loop;
  });

  it.each([0, 1] as const)(
    "1556716432111304824: Dantemon retains links after seat %s Assembly On Play attack",
    async (seat) => {
      const s = setupEngine(
        {
          [seat]: { hand: [{ card: "BT26-086", as: "dante" }], trash: octoberSevenCode, deck: ["BT1-009"] },
          [seat === 0 ? 1 : 0]: {
            security: ["BT1-009", "BT1-009", "BT1-009"],
            battleArea: [{ card: "BT1-009", as: "enemy" }],
          },
        },
        { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true },
      );
      s.state.turnSeat = seat;
      s.state.memory = 7;
      await s.ready();
      const loop = s.engine.startTurnLoop();
      await advance(s.engine).waitForMainPhase(seat);
      expect(
        s.engine.applyIntent(seat, {
          type: "playCard",
          instanceId: s.inst("dante").instanceId,
          assembly: { materialInstanceIds: s.state.players[seat]!.trash.map((c) => c.instanceId) },
        }),
      ).toEqual({ ok: true });
      await settle(() => s.engine.combat.isAttacking);
      await advance(s.engine).finishAttack();
      await settle(() => s.state.pendingDecision === undefined && !s.engine.combat.isAttacking);
      expect(s.perm("dante").linked).toHaveLength(7);
      advance(s.engine).endMainPhaseIfOpen(seat);
      await settle(() => s.state.turnSeat !== seat);
      expect(s.perm("dante").linked).toHaveLength(7);
      s.engine.applyIntent(s.state.turnSeat, { type: "surrender" });
      await loop;
    },
  );
});
