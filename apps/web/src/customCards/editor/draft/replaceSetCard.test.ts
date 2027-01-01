import { expect, it } from "vitest";
import { replaceSetCard } from "@/customCards/editor/draft/replaceSetCard";
import { createOwnSet } from "@/customCards/lab/testkit/createOwnSet";

const published = createOwnSet({ retiredCardNumbers: [9] });
const [firstCard] = published.cards;

it.each([
  { set: published, to: 27, retired: [9, 1] },
  { set: published, to: 9, retired: [1] },
  { set: published, to: 1, retired: [9] },
  { set: { ...published, latestBuild: null }, to: 27, retired: [9] },
])("keeps $retired out of automatic numbering when card 1 goes to $to", ({ set, to, retired }) => {
  const moved = replaceSetCard({ set, card: { ...firstCard!, cardNumber: to }, previousCardNumber: 1 });
  expect(moved.retiredCardNumbers).toEqual(retired);
  expect(moved.cards).toHaveLength(set.cards.length);
});
