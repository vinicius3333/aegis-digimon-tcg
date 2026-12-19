import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/i18n/I18nProvider";
import { SealedPoolBuilder } from "@/sealed/SealedPoolBuilder";
import { getSealedConfiguration } from "@aegis/shared/sealed/getSealedConfiguration";
import type { SealedOwnPool } from "@aegis/shared/sealed/SealedContracts";
import type { PrivateSealedReady } from "@aegis/shared/sealed/private/PrivateSealedContracts";
import type { ApiResult } from "@/tournaments/client";

vi.mock("@/packOpening/scene/PackOpeningScene", () => ({
  PackOpeningScene: () => null,
}));

function createPool(overrides: Partial<SealedOwnPool> = {}): SealedOwnPool {
  return {
    configuration: getSealedConfiguration({ setId: "BT4" }),
    packs: [Array.from({ length: 40 }, () => ({ cardId: "BT4-009" }))],
    revision: 0,
    window: "game:1",
    deck: null,
    ready: false,
    editable: true,
    deadlineAt: Date.now() + 600000,
    ...overrides,
  };
}

function getPoolCard(): HTMLElement {
  const card = document.querySelector<HTMLElement>('[data-pool-card="BT4-009"]');
  if (!card) {
    throw new Error("Expected the finalized pool card");
  }
  return card;
}

async function completePacks() {
  fireEvent.click(screen.getByRole("button", { name: "Open packs" }));
  await act(async () => vi.advanceTimersByTimeAsync(0));
  fireEvent.click(screen.getByRole("checkbox", { name: "Skip animations" }));
  fireEvent.click(screen.getByRole("button", { name: /^Open all/ }));
  fireEvent.click(screen.getByRole("button", { name: "Back to deck building" }));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  sessionStorage.clear();
});

it.each(["success", "error"])(
  "retires a pending standalone %s on parent takeover and resumes standalone polling",
  async (outcome) => {
    vi.useFakeTimers();
    const stale = createPool({ window: "game:1", revision: 8 });
    const observed = createPool({ window: "game:2", revision: 2, ready: true });
    const resumed = { ...observed, revision: 3, ready: false };
    let release: (result: ApiResult<SealedOwnPool>) => void = () => {
      throw new Error("Standalone request did not start");
    };
    let signal: AbortSignal | undefined;
    const pending = new Promise<ApiResult<SealedOwnPool>>((resolve) => {
      release = resolve;
    });
    const loadPool = vi
      .fn<(signal: AbortSignal) => Promise<ApiResult<SealedOwnPool>>>()
      .mockImplementationOnce((nextSignal) => {
        signal = nextSignal;
        return pending;
      })
      .mockResolvedValue({ ok: true, value: resumed });
    const readyDeck = vi.fn<(input: PrivateSealedReady) => Promise<ApiResult<SealedOwnPool>>>();
    function getBuilder(pool?: SealedOwnPool) {
      return (
        <I18nProvider>
          <SealedPoolBuilder observedPool={pool} loadPool={loadPool} readyDeck={readyDeck} onReady={() => undefined} />
        </I18nProvider>
      );
    }
    const mounted = render(getBuilder());
    expect(loadPool).toHaveBeenCalledTimes(1);
    mounted.rerender(getBuilder(observed));
    await act(async () => {
      release(
        outcome === "success" ? { ok: true, value: stale } : { ok: false, error: { status: 500, code: "old_failure" } },
      );
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(screen.getByRole("status", { name: "Ready · deck locked" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(signal?.aborted).toBe(true);
    expect(loadPool).toHaveBeenCalledTimes(1);
    mounted.rerender(getBuilder());
    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(loadPool).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("status", { name: "Ready · deck locked" })).toBeNull();
    await act(async () => vi.advanceTimersByTimeAsync(3000));
    expect(loadPool).toHaveBeenCalledTimes(3);
  },
);

it("retains finalized opening progress and a local edit across same-window parent observations", async () => {
  vi.useFakeTimers();
  const pool = createPool();
  const loadPool = vi.fn<(signal: AbortSignal) => Promise<ApiResult<SealedOwnPool>>>();
  const readyDeck = vi.fn<(input: PrivateSealedReady) => Promise<ApiResult<SealedOwnPool>>>();
  function getBuilder(observed: SealedOwnPool) {
    return (
      <I18nProvider>
        <SealedPoolBuilder
          observedPool={observed}
          loadPool={loadPool}
          readyDeck={readyDeck}
          onReady={() => undefined}
        />
      </I18nProvider>
    );
  }
  const mounted = render(getBuilder(pool));
  await completePacks();
  fireEvent.click(within(getPoolCard()).getByRole("button", { name: "Add" }));
  expect(screen.getByRole("button", { name: /^View deck/ }).textContent).toContain("Main 1/40");
  mounted.rerender(getBuilder({ ...pool, packs: pool.packs.map((pack) => [...pack]) }));
  await act(async () => vi.advanceTimersByTimeAsync(6000));
  expect(screen.getByRole("button", { name: /^View deck/ }).textContent).toContain("Main 1/40");
  expect(getPoolCard()).toBeTruthy();
  expect(loadPool).not.toHaveBeenCalled();
  mounted.rerender(getBuilder({ ...pool, packs: [[{ cardId: "BT4-010" }]] }));
  expect(document.querySelectorAll("[data-pool-card]")).toHaveLength(0);
  expect(screen.queryByRole("button", { name: /^View deck/ })).toBeNull();
});

it.each(["success", "error"])(
  "keeps controlled Ready and unready monotonic while explicit refresh returns %s",
  async (outcome) => {
    vi.useFakeTimers();
    const pool = createPool({ deck: { mainDeck: Array<string>(40).fill("BT4-009"), eggDeck: [], revision: 0 } });
    const locked = { ...pool, revision: 1, ready: true };
    const unlocked = { ...pool, revision: 2, ready: false };
    let refreshed = locked;
    const loadPool = vi.fn<(signal: AbortSignal) => Promise<ApiResult<SealedOwnPool>>>(async () =>
      outcome === "success"
        ? { ok: true, value: refreshed }
        : { ok: false, error: { status: 500, code: "refresh_failure" } },
    );
    const readyDeck = vi
      .fn<(input: PrivateSealedReady) => Promise<ApiResult<SealedOwnPool>>>()
      .mockResolvedValue({ ok: true, value: locked });
    const unreadyDeck = vi
      .fn<(input: Pick<PrivateSealedReady, "window" | "revision">) => Promise<ApiResult<SealedOwnPool>>>()
      .mockResolvedValue({ ok: true, value: unlocked });
    const onReady = vi.fn();
    function getBuilder(observed: SealedOwnPool) {
      return (
        <I18nProvider>
          <SealedPoolBuilder
            observedPool={observed}
            loadPool={loadPool}
            readyDeck={readyDeck}
            unreadyDeck={unreadyDeck}
            onReady={onReady}
          />
        </I18nProvider>
      );
    }
    const mounted = render(getBuilder(pool));
    await completePacks();
    await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Ready" })[0]!));
    expect(readyDeck).toHaveBeenCalledWith({
      mainDeck: Array<string>(40).fill("BT4-009"),
      eggDeck: [],
      revision: 0,
      window: "game:1",
    });
    expect(loadPool).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status", { name: "Ready · deck locked" })).toBeTruthy();
    if (outcome === "error") {
      expect(screen.getByRole("alert")).toBeTruthy();
    }
    mounted.rerender(getBuilder({ ...pool }));
    expect(screen.getByRole("status", { name: "Ready · deck locked" })).toBeTruthy();
    refreshed = unlocked;
    await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Edit deck" })[0]!));
    expect(unreadyDeck).toHaveBeenCalledWith({ revision: 1, window: "game:1" });
    expect(loadPool).toHaveBeenCalledTimes(2);
    mounted.rerender(getBuilder({ ...locked }));
    expect(screen.queryByRole("status", { name: "Ready · deck locked" })).toBeNull();
    expect(within(getPoolCard()).getByRole("button", { name: "Remove" })).toHaveProperty("disabled", false);
    expect(onReady).toHaveBeenCalledTimes(2);
    await act(async () => vi.advanceTimersByTimeAsync(6000));
    expect(loadPool).toHaveBeenCalledTimes(2);
  },
);
