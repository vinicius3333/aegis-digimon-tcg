import { expect, it } from "vitest";
import { fillMatchingValues } from "#api/customCards/suggestion/fillMatchingValues";
import { getKeywordReminderKey } from "#api/customCards/suggestion/getKeywordReminderKey";

const reminder = "(Draw 1 card from your deck.)";
const reminders = new Set([getKeywordReminderKey({ keyword: "<Draw 1>", reminder })]);

it.each([
  [
    "a name and a number between the same words",
    "You may use 1 [Harbor] trait card from your hand with the cost reduced by 5, then dance.",
    "You may play 1 [Tidal] trait card from your hand with the cost reduced by 2.",
    "You may play 1 [Harbor] trait card from your hand with the cost reduced by 5.",
  ],
  [
    "a whole list of names",
    "Sing to 1 card with the [Harbor] or [Reef] trait.",
    "Delete 1 card with the [Tidal] or [Coral] trait.",
    "Delete 1 card with the [Harbor] or [Reef] trait.",
  ],
  [
    "no name from a longer list",
    "Sing to 1 card with the [Harbor], [Reef] or [Bay] trait.",
    "Delete 1 card with the [Tidal] or [Coral] trait.",
    "Delete 1 card with the [Tidal] or [Coral] trait.",
  ],
  [
    "no card name where the other text has a trait",
    "You may play 1 [Harbormon] from your hand.",
    "You may play 1 [Tidal] trait Digimon card from your hand.",
    "You may play 1 [Tidal] trait Digimon card from your hand.",
  ],
  [
    "no number that counts something else",
    "Trash the top 4 cards of your deck.",
    "Trash 2 digivolution cards of 1 of your Digimon.",
    "Trash 2 digivolution cards of 1 of your Digimon.",
  ],
])("takes %s", (_, text, wording, filled) => {
  expect(fillMatchingValues({ text, wording, reminders: new Set() })).toBe(filled);
});

it("drops a reminder that no longer fits the number", () => {
  expect(
    fillMatchingValues({
      text: "Sing, then ＜Draw 3＞.",
      wording: `[On Play] Dance, then ＜Draw 1＞. ${reminder}`,
      reminders,
    }),
  ).toBe("[On Play] Dance, then ＜Draw 3＞.");
});
