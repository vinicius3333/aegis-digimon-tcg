import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

function succeed<T>(result: T) {
  const request: { result: T; onsuccess?: () => void } = { result };
  queueMicrotask(() => request.onsuccess?.());
  return request;
}

function stubDatabases(transactions: Array<() => unknown>) {
  const open = vi.fn(() => {
    const transaction = transactions[open.mock.calls.length - 1];
    return succeed({ transaction });
  });
  vi.stubGlobal("indexedDB", { open });
  return open;
}

function failClosedConnection(): never {
  throw new DOMException("The database connection is closing.", "InvalidStateError");
}

const readStoredReplay = () => ({ objectStore: () => ({ getAll: () => succeed([{ matchId: "match-1" }]) }) });

it("reopens the replay database after the browser closes its connection", async () => {
  const open = stubDatabases([failClosedConnection, readStoredReplay]);
  const { localReplaysByMatch } = await import("@/replays/local");
  expect([...(await localReplaysByMatch()).keys()]).toEqual(["match-1"]);
  expect(open).toHaveBeenCalledTimes(2);
});

it("lists no device replays when the database stays closed", async () => {
  stubDatabases([failClosedConnection, failClosedConnection]);
  const { localReplaysByMatch } = await import("@/replays/local");
  expect((await localReplaysByMatch()).size).toBe(0);
});
