import { expect, it } from "vitest";
import { getCareerProductName } from "@/career/getCareerProductName";

it.each([
  ["BT01-03-V1", "BT1-3 v1"],
  ["BT01-03-V1.5", "BT1-3 v1.5"],
  ["BT5", "BT5"],
  ["EX10", "EX10"],
])("names %s as %s", (productId, name) => {
  expect(getCareerProductName(productId)).toBe(name);
});
