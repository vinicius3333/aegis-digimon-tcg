import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const careerFolder = join(process.cwd(), "src/career");
const cardRatio = 63 / 88;

type StyleRule = { file: string; selector: string; body: string };

function listCardRules(): StyleRule[] {
  return readdirSync(careerFolder, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".css"))
    .flatMap((file) =>
      [...readFileSync(join(careerFolder, file), "utf8").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
        ([, selector = "", body = ""]) => ({ file, selector: selector.trim(), body }),
      ),
    )
    .filter(({ selector }) => selector.split(",").some((part) => /\.career-card-face$/.test(part.trim())));
}

describe("the shape of a Career card", () => {
  it("is defined once, within one percent of a real 63:88 card", () => {
    const [width, height] =
      listCardRules()
        .find(({ selector }) => selector === ".career-card-face")
        ?.body.match(/aspect-ratio: (\d+) \/ (\d+)/)
        ?.slice(1)
        .map(Number) ?? [];
    expect(width! / height! / cardRatio).toBeCloseTo(1, 2);
  });

  it("is never changed by a page", () => {
    const changed = listCardRules()
      .filter(({ selector }) => selector !== ".career-card-face")
      .filter(({ body }) => /(?:^|[\s;])(?:(?:min-|max-)?height|aspect-ratio|object-fit)\s*:/.test(body));
    expect(changed).toEqual([]);
  });
});
