import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PrivateSealed } from "@/sealed/PrivateSealed";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getSealedConfiguration } from "@aegis/shared/sealed/getSealedConfiguration";
import { PrivateSealedStatus as Status } from "@aegis/shared/sealed/private/PrivateSealedStatus";
import type { PrivateSealedView } from "@aegis/shared/sealed/private/PrivateSealedContracts";

vi.mock("@/game/GameScreen", () => ({ GameScreen: () => null }));
vi.mock("@/packOpening/scene/PackOpeningScene", () => ({ PackOpeningScene: () => null }));

const code = "0123456789ABCDEF01";
const nextCode = "ABCDEF0123456789AB";

function createView(overrides: Partial<PrivateSealedView> = {}): PrivateSealedView {
  return {
    code,
    seat: 0,
    players: ["Host", "Guest"],
    status: Status.BUILDING.value,
    score: [0, 0],
    winner: null,
    reason: null,
    gameNumber: 1,
    pool: {
      configuration: getSealedConfiguration({ setId: "BT4" }),
      packs: [Array.from({ length: 40 }, () => ({ cardId: "BT4-009" }))],
      revision: 1,
      window: "game:1",
      deck: { mainDeck: Array<string>(40).fill("BT4-009"), eggDeck: [], revision: 0 },
      ready: true,
      editable: false,
      deadlineAt: Date.now() + 600000,
    },
    serverNow: Date.now(),
    ...overrides,
  };
}

function respond(view: PrivateSealedView): Response {
  return new Response(JSON.stringify(view));
}

function renderRoom() {
  sessionStorage.setItem("aegis:private-sealed-code", code);
  return render(
    <I18nProvider>
      <PrivateSealed displayName="Host" onClose={() => undefined} />
    </I18nProvider>,
  );
}

function deferResponse() {
  let release: (response: Response) => void = () => {
    throw new Error("Deferred response was not initialized");
  };
  const promise = new Promise<Response>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/play");
});

it("uses only the parent normal cadence with the real pool builder", async () => {
  vi.useFakeTimers();
  const view = createView();
  const fetch = vi.fn<typeof globalThis.fetch>(async () => respond(view));
  vi.stubGlobal("fetch", fetch);
  renderRoom();
  await act(async () => vi.advanceTimersByTimeAsync(0));
  expect(screen.getByRole("button", { name: "Edit deck" })).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTimeAsync(6000));
  expect(fetch).toHaveBeenCalledTimes(4);
  expect(fetch.mock.calls.every(([, init]) => init?.method === "GET")).toBe(true);
});

it.each([
  { status: Status.BUILDING.value, gameNumber: 1, closedGameNumber: 0 },
  { status: Status.SIDEBOARDING.value, gameNumber: 2, closedGameNumber: 1 },
])(
  "accepts $status cancellation at game $closedGameNumber and ignores delayed preparation",
  async ({ status, gameNumber, closedGameNumber }) => {
    vi.useFakeTimers();
    const initial = createView();
    const view = createView({
      status,
      gameNumber,
      pool: { ...initial.pool, revision: gameNumber, window: `game:${gameNumber}` },
    });
    const closed = createView({
      status: Status.CANCELLED.value,
      reason: "player_cancelled",
      gameNumber: closedGameNumber,
      pool: { ...view.pool, window: null, ready: false, editable: false, deadlineAt: null },
    });
    const pending = deferResponse();
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(respond(view))
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(respond(closed));
    vi.stubGlobal("fetch", fetch);
    renderRoom();
    await act(async () => vi.advanceTimersByTimeAsync(0));
    await act(async () => vi.advanceTimersByTimeAsync(2000));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Cancel/ })));
    expect(screen.queryByRole("heading", { name: "Your pool & deck" })).toBeNull();
    await act(async () => pending.release(respond(view)));
    expect(screen.queryByRole("heading", { name: "Your pool & deck" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit deck" })).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(3);
  },
);

it("accepts building timeout at game zero without restoring preparation polling", async () => {
  vi.useFakeTimers();
  const initial = createView();
  const view = createView({
    pool: { ...initial.pool, revision: 0, deck: null, ready: false, editable: true, deadlineAt: Date.now() + 1000 },
  });
  const closed = createView({
    status: Status.CANCELLED.value,
    reason: "build_timeout",
    gameNumber: 0,
    pool: { ...view.pool, window: null, ready: false, editable: false, deadlineAt: null },
  });
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(respond(view))
    .mockResolvedValue(respond(closed));
  vi.stubGlobal("fetch", fetch);
  renderRoom();
  await act(async () => vi.advanceTimersByTimeAsync(0));
  await act(async () => vi.advanceTimersByTimeAsync(2000));
  expect(screen.queryByRole("heading", { name: "Your pool & deck" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Start next game" })).toBeNull();
  await act(async () => vi.advanceTimersByTimeAsync(6000));
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("keeps a newer game window when an older unready response arrives after the parent poll", async () => {
  vi.useFakeTimers();
  const view = createView();
  const next = createView({
    gameNumber: 2,
    status: Status.SIDEBOARDING.value,
    pool: { ...view.pool, revision: 3, window: "game:2", ready: false, editable: true },
  });
  const pending = deferResponse();
  const recovery = deferResponse();
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(respond(view))
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(respond(next))
    .mockReturnValue(recovery.promise);
  vi.stubGlobal("fetch", fetch);
  renderRoom();
  await act(async () => vi.advanceTimersByTimeAsync(0));
  fireEvent.click(screen.getByRole("button", { name: "Edit deck" }));
  expect(fetch.mock.calls[1]?.[1]?.method).toBe("POST");
  await act(async () => vi.advanceTimersByTimeAsync(2000));
  expect(screen.getByText(/Game 2/)).toBeTruthy();
  await act(async () =>
    pending.release(respond({ ...view, pool: { ...view.pool, revision: 2, ready: false, editable: true } })),
  );
  expect(screen.getByText(/Game 2/)).toBeTruthy();
  expect(screen.queryByText(/Game 1/)).toBeNull();
  expect(screen.queryByRole("status", { name: "Ready · deck locked" })).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(3);
});

it("does not replace a successful unready with a lower-revision parent observation", async () => {
  vi.useFakeTimers();
  const view = createView();
  const updated = { ...view, pool: { ...view.pool, revision: 2, ready: false, editable: true } };
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(respond(view))
    .mockResolvedValueOnce(respond(updated))
    .mockImplementation(async () => respond(view));
  vi.stubGlobal("fetch", fetch);
  renderRoom();
  await act(async () => vi.advanceTimersByTimeAsync(0));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Edit deck" })));
  await act(async () => vi.advanceTimersByTimeAsync(6000));
  expect(screen.queryByRole("status", { name: "Ready · deck locked" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit deck" })).toBeNull();
});

it("leaves room B and its pending GET untouched when room A unready resumes after Forget", async () => {
  vi.useFakeTimers();
  const view = createView();
  const next = createView({ code: nextCode, players: ["New host", "New guest"] });
  const oldMutation = deferResponse();
  const nextLookup = deferResponse();
  let nextSignal: AbortSignal | null | undefined;
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(respond(view))
    .mockReturnValueOnce(oldMutation.promise)
    .mockResolvedValueOnce(new Response(JSON.stringify({ error: "seat_required" }), { status: 403 }))
    .mockResolvedValueOnce(respond(next))
    .mockImplementationOnce((_input, init) => {
      nextSignal = init?.signal;
      return nextLookup.promise;
    });
  vi.stubGlobal("fetch", fetch);
  renderRoom();
  await act(async () => vi.advanceTimersByTimeAsync(0));
  fireEvent.click(screen.getByRole("button", { name: "Edit deck" }));
  await act(async () => vi.advanceTimersByTimeAsync(2000));
  fireEvent.click(screen.getByRole("button", { name: "Forget saved room" }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Create" })));
  expect(screen.getByText(/New host/)).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(5);
  expect(nextSignal?.aborted).toBe(false);
  await act(async () => oldMutation.release(respond(view)));
  expect(nextSignal?.aborted).toBe(false);
  expect(fetch).toHaveBeenCalledTimes(5);
  await act(async () => nextLookup.release(respond(next)));
  expect(screen.getByText(/New host/)).toBeTruthy();
  expect(sessionStorage.getItem("aegis:private-sealed-code")).toBe(nextCode);
  expect(screen.queryByRole("alert")).toBeNull();
});
