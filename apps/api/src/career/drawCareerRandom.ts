import { randomInt } from "node:crypto";

export function drawCareerRandom(): number {
  return randomInt(0x100000000) / 0x100000000;
}
