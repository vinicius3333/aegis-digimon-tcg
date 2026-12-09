import { describe, expect, it } from "vitest";
import { readBotSearchWorkerLimit } from "#api/bot/search/readBotSearchWorkerLimit";

describe("readBotSearchWorkerLimit", () => {
  it("uses a configured positive whole number of workers", () => {
    expect(readBotSearchWorkerLimit("1")).toBe(1);
    expect(readBotSearchWorkerLimit("3")).toBe(3);
  });

  it("falls back to the pool default when the value is missing or invalid", () => {
    for (const configured of [undefined, "", "0", "-1", "1.5", "two"]) {
      expect(readBotSearchWorkerLimit(configured)).toBeUndefined();
    }
  });
});
