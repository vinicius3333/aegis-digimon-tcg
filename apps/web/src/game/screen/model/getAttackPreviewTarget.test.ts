import { Permanent } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import { getAttackPreviewTarget } from "./getAttackPreviewTarget";

function buildAttacker({ security, targets }: { security: boolean; targets: string[] }): Permanent {
  const attacker = new Permanent();
  attacker.canAttackPlayer = security;
  attacker.attackablePermanentIds.push(...targets);
  return attacker;
}

describe("getAttackPreviewTarget", () => {
  it.each([
    { security: true, targets: [], expected: { security: true } },
    { security: false, targets: ["only"], expected: { security: false, permanentId: "only" } },
    { security: true, targets: ["digimon"], expected: { security: false } },
    { security: false, targets: ["first", "second"], expected: { security: false } },
    { security: false, targets: [], expected: { security: false } },
  ])("security $security with targets $targets", ({ security, targets, expected }) => {
    expect(getAttackPreviewTarget({ attacker: buildAttacker({ security, targets }), vortex: false })).toEqual(expected);
  });

  it("reads the Vortex targets in Vortex mode", () => {
    const attacker = buildAttacker({ security: true, targets: [] });
    attacker.vortexAttackablePermanentIds.push("vortex-target");
    expect(getAttackPreviewTarget({ attacker, vortex: true })).toEqual({
      security: false,
      permanentId: "vortex-target",
    });
  });
});
