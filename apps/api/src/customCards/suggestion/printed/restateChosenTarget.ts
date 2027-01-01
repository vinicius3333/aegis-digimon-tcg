import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

const chosen =
  /^((?:(?:by|if) [^.]+,)?)choose (# of (?:your opponent's|their|your) [^.,:"]+)\.(?:then,)?(?:it|they|that digimon|those digimon|the chosen digimon) (?=(?:can't|gets?|gains?|isn't|aren't)\b)/;
const suspended =
  /^((?:by [^.]+,)?suspend (?:up to )?# [^.]+\.)(?:then,)?(?:your opponent's cards|(?:the )?digimon) suspended (?:by|with) this effect (?:can't|don't) unsuspend /;

export function restateChosenTarget({ template, values }: ClauseTemplate): ClauseTemplate | undefined {
  const [, effect] = suspended.exec(template) ?? [];
  if (effect) {
    const slotsBefore = effect.slice(0, effect.lastIndexOf("suspend ")).match(/#|\[\*\]/g) ?? [];
    const pronoun = values[slotsBefore.length] === 1 ? "it" : "they";
    return { template: template.replace(suspended, `$1${pronoun} can't unsuspend `), values };
  }
  const restated = template.replace(chosen, "$1$2 ");
  return restated === template ? undefined : { template: restated, values };
}
