import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";

type Params = { frame: TimingFrame; actions: readonly Action[] };

const entries = [
  {
    condition: /"kind":"(?:digivolvedFrom\w+|isDnaDigivolving)"/,
    trigger: "WhenDigivolving",
    event: /"event":"when\w*Digivolves"/,
  },
  { condition: /"kind":"lastTargetDpGreaterThanSelf"/, trigger: "WhenAttacking", event: /"event":"whenAttacking"/ },
  { condition: /"kind":"triggerSecurityRemovedByEffect"/, trigger: undefined, event: /"event":"whenSecurityRemoved"/ },
  { condition: /"kind":"(?:playedFromZone|digiXrosCount)"/, trigger: "OnPlay", event: /"event":"whenPlayed"/ },
];

export function asksAboutOtherEvent({ frame, actions }: Params): boolean {
  const script = JSON.stringify(actions);
  return entries.some(
    ({ condition, trigger, event }) =>
      condition.test(script) && !event.test(script) && frame.effects.every((effect) => effect.trigger !== trigger),
  );
}
