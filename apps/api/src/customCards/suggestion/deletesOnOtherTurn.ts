import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";

type Params = { frame: TimingFrame; actions: readonly Action[] };

const selfDeletion = /"kind":"Delete",[^[]*"at":"endOfTurn"/;
const ownTurnTriggers: ReadonlySet<string> = new Set([
  "Main",
  "OnPlay",
  "StartOfYourMainPhase",
  "StartOfYourTurn",
  "WhenAttacking",
  "WhenDigivolving",
  "YourTurn",
]);

export function deletesOnOtherTurn({ frame, actions }: Params): boolean {
  return (
    selfDeletion.test(JSON.stringify(actions)) && frame.effects.some(({ trigger }) => !ownTurnTriggers.has(trigger))
  );
}
