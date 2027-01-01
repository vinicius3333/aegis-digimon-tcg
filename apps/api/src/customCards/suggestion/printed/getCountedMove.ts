import { CountedMove } from "#api/customCards/suggestion/printed/CountedMove";

const { DELETED, PLACED, RETURNED, SUSPENDED, TRASHED } = CountedMove;
const moves: readonly (readonly [string, CountedMove])[] = [
  ["delete", DELETED.value],
  ["place", PLACED.value],
  ["return", RETURNED.value],
  ["suspend", SUSPENDED.value],
  ["trash", TRASHED.value],
];

export function getCountedMove(verb = ""): CountedMove | undefined {
  return moves.find(([start]) => verb.startsWith(start))?.[1];
}
