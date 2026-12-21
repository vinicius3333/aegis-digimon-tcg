import { expect, it } from "vitest";
import { setupEngine } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

it("Garurumon has Jamming and gives other suspended Digimon +2000 DP", async () => {
  const s = setupEngine({
    0: {
      battleArea: [
        { card: "EX14-028", as: "garurumon", suspended: true },
        { card: "BT1-065", as: "suspended", suspended: true },
        { card: "BT1-064", as: "active" },
      ],
    },
  });
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("garurumon"), "Jamming")).toBe(true);
  expect(s.perm("garurumon").currentDP).toBe(4000);
  expect(s.perm("suspended").currentDP).toBe(6000);
  expect(s.perm("active").currentDP).toBe(3000);
});

it("Garurumon's inherited effect gives every suspended Digimon +1000 DP", async () => {
  const s = setupEngine({
    0: {
      battleArea: [
        { card: "BT1-071", as: "host", under: ["EX14-028"], suspended: true },
        { card: "BT1-065", as: "suspended", suspended: true },
      ],
    },
  });
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Jamming")).toBe(false);
  expect(s.perm("host").currentDP).toBe(7000);
  expect(s.perm("suspended").currentDP).toBe(5000);
});
