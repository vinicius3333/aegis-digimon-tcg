import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const shellCss = readFileSync(new URL("./shell.css", import.meta.url), "utf8");

it("keeps the scene column at the screen width however long a strip inside it is", () => {
  const bodyRules = [...shellCss.matchAll(/^\.career-scene__body \{(?<rules>[^}]*)\}/gm)].map(
    ({ groups }) => groups?.rules,
  );
  expect(bodyRules.join("\n")).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\);/);
});
