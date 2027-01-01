import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Params = { clause: ClauseTemplate; cardPlace: CardPlace | undefined };

const battleEnd = /^at the end of (?:the|this) battle, ?/;

export function splitBattleEnd({ clause, cardPlace }: Params): ClauseTemplate | undefined {
  const [lead] = battleEnd.exec(clause.template) ?? [];
  if (!lead || cardPlace !== CardPlace.RESOLVING.value) {
    return undefined;
  }
  const rest = sliceClauseTemplate({ clause, start: lead.length });
  return { ...rest, template: rest.template.replace(/\bplay this digimon\b/g, "play this card") };
}
