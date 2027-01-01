import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import { PRINTED_TIMING_LABELS } from "@aegis/shared/effects/printedClauses";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { repeatTarget } from "#api/customCards/suggestion/printed/repeatTarget";

type Grant = { target: Target; duration: EffectDurationRef };

const color = "(?:red|blue|yellow|green|black|purple|white)";
const ownStack = "in (?:this digimon's|its) digivolution cards";
const grants = [
  `(?:is|are) also treated as (?<colors>${color}(?:(?:,| and |/)${color})*)`,
  "(?:is|are) also treated as a? ?(?<fighter>\\{cards\\})(?<frozen> that can't digivolve)?",
  "gains? the (?<trait>\\[\\*\\]) trait",
  `gains? all (?:of )?(?:the )?(?<label>\\[[a-z' ]+\\] )?effects (?:of|on) (?:all )?(?<cards>\\{cards\\}) ${ownStack}`,
  "gains? all (?:of )?(?:the )?(?<own>\\[[a-z' ]+\\] )?effects (?:of|on) its digivolution (?<stacked>\\{cards\\})",
  `gains? all (?:of )?(?:the )?(?<palette>colors) (?:of|${ownStack}|of its digivolution cards)`,
  "is treated as also having (?:all )?the (?<shades>colors) of its digivolution cards",
].join("|");
const grant = new RegExp(
  `^(?<target>${printedPatterns.target}) (?:${grants})(?: (?<duration>${printedPatterns.duration}))?$`,
);
const triggers = new Map(
  Object.entries(PRINTED_TIMING_LABELS).map(([trigger, label]) => [label.toLowerCase(), trigger]),
);

export function readIdentityGrant({ clause, subject, isContinuous }: PrintedPartParams): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: grant });
  const target = readPrintedTarget({ clause: printed?.target, subject });
  const duration = printed && readPrintedDuration({ clause: printed.duration, isContinuous });
  if (!printed || !target || !duration || (isContinuous && !target.isSelf && target.count !== "all")) {
    return undefined;
  }
  const terms = { target, duration };
  const { colors, fighter, trait, palette, shades } = printed;
  if (colors) {
    const tokens = (colors.text.match(new RegExp(color, "g")) ?? []).map(getColor);
    return [{ kind: "GrantStatic", grant: "color", tokens, target, ...(!isContinuous && { duration }) }];
  }
  if (trait) {
    return [{ kind: "GrantStatic", grant: "trait", tokens: trait.values.map(String), ...terms }];
  }
  if (palette || shades) {
    return target.isSelf
      ? [{ kind: "GrantStatic", grant: "hasAllDigivolutionColors", tokens: [], ...terms }]
      : undefined;
  }
  if (fighter) {
    const treated = treatAsDigimon({ value: fighter, ...terms });
    return treated && printed.frozen
      ? [...treated, { kind: "Restrict", target: repeatTarget(target), restriction: "digivolve", duration }]
      : treated;
  }
  return grantStackEffects({ groups: printed, ...terms });
}

type Groups = NonNullable<ReturnType<typeof matchFoldedClause>>;

function treatAsDigimon({
  value: fighter,
  target,
  duration,
}: Grant & { value: NonNullable<Groups[string]> }): Action[] | undefined {
  const { kind, dp, ...others } = fighter.filters[0] ?? {};
  return kind?.join() === "Digimon" &&
    dp?.op === "eq" &&
    typeof dp.value === "number" &&
    Object.keys(others).length === 0
    ? [
        { kind: "GrantStatic", target, grant: "kinds", tokens: ["Digimon"], duration },
        { kind: "SetBaseDP", target: repeatTarget(target), value: dp.value, duration },
      ]
    : undefined;
}

function grantStackEffects({ groups, target, duration }: Grant & { groups: Groups }): Action[] | undefined {
  const { label, own, cards, stacked } = groups;
  const [filter] = (cards ?? stacked)?.filters ?? [];
  const timing = (label ?? own)?.text.trim().slice(1, -1);
  const trigger = timing && triggers.get(timing);
  return target.isSelf && filter && (!timing || trigger)
    ? [
        {
          kind: "GrantStatic",
          target,
          grant: "effects",
          filter,
          ...(trigger ? { copyTrigger: trigger } : { excludeInherited: true }),
          duration,
        },
      ]
    : undefined;
}
