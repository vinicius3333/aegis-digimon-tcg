import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

const counted = String.raw`\bfor ((?:each|every)\b[^.,・]*?)`;
const moved = "(deleted|placed|returned|suspended|trashed)";
const addedCards = /\bfor ((?:each|every)\b[^.,・]*?) added to (?:your|the) hand by this effect\b/g;
const statedVerb = "(delete|place|return|suspend|trash)(?:e?d)?";
const statedMove = new RegExp(`\\bif you ${statedVerb} (#[^.,・]*?) (?:by|using|with) this effect(?=,)`, "g");
const effectMove = new RegExp(`\\bif this effect ${moved} (#[^.,・]*)(?=,)`, "g");
const passiveCount = new RegExp(`\\bif (#[^.,・]*? (?:was|were) ${moved}) (?:by|using|with) this effect(?=,)`, "g");
const actedMove = new RegExp(`${counted} this (?:card's )?effect ${moved}\\b`, "g");
const passiveMove = new RegExp(`${counted} ${moved} (?:by|with) this (?:card's )?effect\\b`, "g");

export function restateCountedMove(clause: ClauseTemplate): ClauseTemplate {
  const template = clause.template
    .replace(actedMove, "for $1 $2 this way")
    .replace(addedCards, "for $1 added to your hand this way")
    .replace(passiveMove, "for $1 $2 this way")
    .replace(statedMove, (_text, verb: string, cards: string) => `if you ${toPast(verb)} ${cards} this way`)
    .replace(effectMove, "if you $1 $2 this way")
    .replace(passiveCount, "if $1 this way");
  return { ...clause, template };
}

function toPast(verb: string): string {
  return verb.endsWith("e") ? `${verb}d` : `${verb}ed`;
}
