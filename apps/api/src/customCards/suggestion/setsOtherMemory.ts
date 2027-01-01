import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";

type Params = { frame: TimingFrame; actions: readonly Action[] };

const opponentTurnTriggers: ReadonlySet<string> = new Set([
  "AllTurns",
  "Counter",
  "EndOfAllTurns",
  "EndOfOpponentsTurn",
  "OnDeletion",
  "OpponentsTurn",
  "Security",
  "StartOfOpponentsMainPhase",
  "StartOfOpponentsTurn",
]);
const turnPlayerMemory = /"kind":"SetMemory"(?![^{}]*"controller":)/;

export function setsOtherMemory({ frame, actions }: Params): boolean {
  return (
    turnPlayerMemory.test(JSON.stringify(actions)) &&
    frame.effects.some(({ trigger }) => opponentTurnTriggers.has(trigger))
  );
}
