import { expect, it } from "vitest";
import { ConnectionErrorCode } from "@aegis/shared/protocol/ConnectionErrorCode";
import { getJoinFailureCode } from "@/diagnostics/getJoinFailureCode";

it("prefers the named refusal over the numeric code", () => {
  const error = Object.assign(new Error(ConnectionErrorCode.NAME_TAKEN.value), { code: 525 });
  expect(getJoinFailureCode({ error })).toBe(ConnectionErrorCode.NAME_TAKEN.value);
});

it("keeps only the numeric code when the message is free text", () => {
  const error = Object.assign(new Error("illegal deck: BT1-001"), { code: 525 });
  expect(getJoinFailureCode({ error })).toBe("525");
});

it("never returns free text", () => {
  expect(getJoinFailureCode({ error: new Error("illegal deck: BT1-001") })).toBe("unknown");
  expect(getJoinFailureCode({ error: { code: "BT1-001" } })).toBe("unknown");
});
