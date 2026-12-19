import { expect, it } from "vitest";
import { getSealedConfiguration } from "#shared/sealed/getSealedConfiguration";
import { isSealedConfiguration } from "#shared/sealed/isSealedConfiguration";
import { isStoredSealedConfiguration } from "#shared/sealed/isStoredSealedConfiguration";

it("keeps a stored configuration readable after its catalog version changes", () => {
  const stored = { ...getSealedConfiguration({ setId: "BT4" }), catalogVersion: "retired-catalog" };
  expect(isSealedConfiguration(stored)).toBe(false);
  expect(isStoredSealedConfiguration(stored)).toBe(true);
  expect(isStoredSealedConfiguration({ ...stored, packs: 7 })).toBe(false);
  expect(isStoredSealedConfiguration({ ...stored, rulesVersion: "future" })).toBe(false);
});
