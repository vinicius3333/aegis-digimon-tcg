import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReplayAnalysisReport } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { AccountApiError } from "@/account/client";
import { I18nProvider } from "@/i18n";
import { replayAnalysisApi } from "@/replays/analysis/replayAnalysisApi";
import { ReplayAnalysisRequest } from "@/replays/analysis/ReplayAnalysisRequest";
import { useReplayAnalysis } from "@/replays/analysis/useReplayAnalysis";

const createReport = (changes: Partial<ReplayAnalysisReport>): ReplayAnalysisReport => ({
  status: "available",
  ratedDecisions: 0,
  totalDecisions: 0,
  ...changes,
});

const get = vi.spyOn(replayAnalysisApi, "get");
const start = vi.spyOn(replayAnalysisApi, "start");
const flush = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

function Harness({ enabled = true }: { enabled?: boolean }) {
  const analysis = useReplayAnalysis({ matchId: "match", enabled });
  return (
    <I18nProvider>
      <ReplayAnalysisRequest analysis={analysis} />
      <span>{analysis.report?.status ?? "none"}</span>
    </I18nProvider>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  get.mockReset();
  start.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("starts only on request, shows progress and stops asking once the ratings arrive", async () => {
  get.mockResolvedValueOnce(createReport({}));
  start.mockResolvedValueOnce(createReport({ status: "queued" }));
  render(<Harness />);
  await flush();
  expect(start).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Analyze my choices" }));
  await flush();
  expect(screen.getByRole("status").textContent).toContain("Waiting for a free server");

  get.mockResolvedValueOnce(createReport({ status: "running", ratedDecisions: 3, totalDecisions: 8 }));
  await flush(3000);
  expect(screen.getByRole("status").textContent).toBe("Rating your choices: 3 of 8");
  expect(screen.queryByRole("button")).toBeNull();

  get.mockResolvedValue(createReport({ status: "completed", result: { decisions: [], advantage: [] } }));
  await flush(3000);
  expect(screen.getByText("completed")).toBeTruthy();
  const calls = get.mock.calls.length;
  await flush(12_000);
  expect(get.mock.calls.length).toBe(calls);
});

it("offers a retry only when trying again can help", async () => {
  get.mockResolvedValueOnce(createReport({ status: "failed", failure: "interrupted" }));
  const { unmount } = render(<Harness />);
  await flush();
  expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  unmount();

  get.mockResolvedValueOnce(createReport({ status: "failed", failure: "rulesChanged" }));
  render(<Harness />);
  await flush();
  expect(screen.getByRole("status").textContent).toContain("The game was updated after this match");
  expect(screen.queryByRole("button")).toBeNull();
});

it("explains a refused request and stays silent for guests and replays with ratings", async () => {
  get.mockResolvedValueOnce(createReport({}));
  start.mockRejectedValueOnce(new AccountApiError(429, "daily_limit"));
  const { unmount } = render(<Harness />);
  await flush();
  fireEvent.click(screen.getByRole("button", { name: "Analyze my choices" }));
  await flush();
  expect(screen.getByRole("alert").textContent).toContain("daily analysis limit");
  unmount();

  get.mockRejectedValueOnce(new AccountApiError(401));
  const guest = render(<Harness />);
  await flush();
  expect(screen.getByText("none")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
  guest.unmount();

  get.mockClear();
  render(<Harness enabled={false} />);
  await flush();
  expect(get).not.toHaveBeenCalled();
});
