// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ArenaPulseKind } from "@/game/arena3d/ArenaPulseKind";
import { createArenaFieldStore } from "@/game/arena3d/field/createArenaFieldStore";
import { useArenaPulses } from "@/game/arena3d/useArenaPulses";
import type { AttackAnnouncement } from "@/game/sidePanels";
import { Side } from "@/game/side";

type PulseParams = Parameters<typeof useArenaPulses>[0];

function buildPulseParams(overrides: Partial<PulseParams>): PulseParams {
  return {
    board: { current: null },
    store: createArenaFieldStore(),
    viewerSeat: 0,
    sideColors: {
      player: "#00ff00",
      playerAccent: "#00ff00",
      opponent: "#ff0000",
      opponentAccent: "#ff0000",
      surface: "#000000",
      isLight: false,
    },
    permanents: { current: {} },
    viewerBattleArea: undefined,
    opponentBattleArea: undefined,
    attackAnnouncement: null,
    fieldClash: null,
    turnTransition: null,
    combatImpactIds: new Set(),
    permanentBursts: new Map(),
    deleteBursts: [],
    securityHitSeat: null,
    finale: null,
    finaleTone: undefined,
    pileCounts: { viewerTrash: 0, opponentTrash: 0 },
    ...overrides,
  };
}

function renderAttackPulse(announcement: AttackAnnouncement) {
  const params = buildPulseParams({ attackAnnouncement: announcement });
  const { result } = renderHook(() => useArenaPulses(params));
  return result.current.find((pulse) => pulse.kind === ArenaPulseKind.ATTACK.value);
}

const playerAttack: AttackAnnouncement = { id: "a", cardId: "BT26-050", side: Side.Viewer, createdAt: 0 };

describe("useArenaPulses attack target", () => {
  it("aims an attack on a Digimon at that Digimon instead of security", () => {
    const pulse = renderAttackPulse({ ...playerAttack, targetPermanentId: "defender" });
    expect(pulse?.target?.permanentId).toBe("defender");
    expect(pulse?.target?.zoneKey).toBeUndefined();
  });

  it("aims an attack on the player at the opposing security", () => {
    const pulse = renderAttackPulse(playerAttack);
    expect(pulse?.target?.zoneKey).toBe("opp:security");
    expect(pulse?.target?.permanentId).toBeUndefined();
  });
});

describe("useArenaPulses trash arrivals", () => {
  function renderTrashPulses() {
    const params = buildPulseParams({});
    const { result, rerender } = renderHook(
      ({ opponentTrash }) => useArenaPulses({ ...params, pileCounts: { viewerTrash: 0, opponentTrash } }),
      { initialProps: { opponentTrash: 4 } },
    );
    return {
      setOpponentTrash: (opponentTrash: number) => rerender({ opponentTrash }),
      waitForFrame: () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))),
      countTrashPulses: () => result.current.filter((pulse) => pulse.kind === ArenaPulseKind.TRASH.value).length,
    };
  }

  it("stays quiet while held cards are only momentarily counted, then pulses once when they arrive", async () => {
    const trash = renderTrashPulses();
    trash.setOpponentTrash(11);
    trash.setOpponentTrash(4);
    await trash.waitForFrame();
    expect(trash.countTrashPulses()).toBe(0);

    trash.setOpponentTrash(11);
    await trash.waitForFrame();
    expect(trash.countTrashPulses()).toBe(1);
  });
});
