import { isFields } from "#api/customCards/suggestion/isFields";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { canonicalizeScript } from "#api/customCards/suggestion/canonicalizeScript";
import { getCardPredicates } from "#api/customCards/suggestion/getCardPredicates";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { unifyEquivalentForms } from "#api/customCards/suggestion/unifyEquivalentForms";
import { unifyScriptForms } from "#api/customCards/suggestion/unifyScriptForms";

type Fields = Record<string, unknown>;

const anyPlayCost = 99;
const immunitySources = new Map<unknown, readonly string[] | undefined>([
  ["opponentEffects", undefined],
  ["immuneToOpponentEffects", undefined],
  ["opponentDigimonEffects", ["Digimon"]],
  ["immuneToOpponentDigimonEffects", ["Digimon"]],
  ["immuneToOpponentOptionEffects", ["Option"]],
]);
const actionKeywords: ReadonlySet<unknown> = new Set(["Mind Link", "Recovery", "Save"]);
const fieldActions: ReadonlySet<unknown> = new Set(["Delete", "GainKeyword", "ModifyDP", "Restrict", "Suspend"]);

export function unifyScriptRules(script: unknown): unknown {
  return canonicalizeScript(
    unifyPredicates(canonicalizeScript(unifyLoneCosts(unifyScriptForms(unifyWatchers(unifyEquivalentForms(script)))))),
  );
}

function unifyLoneCosts(script: unknown): unknown {
  return JSON.parse(JSON.stringify(script), (key: string, value: unknown) => {
    if (key === "allowCostWithoutTarget") {
      return undefined;
    }
    return isFields(value) ? unifyLastCost(value) : value;
  });
}

function unifyWatchers(script: unknown): unknown {
  return JSON.parse(JSON.stringify(script), (_, value: unknown) =>
    isFields(value)
      ? unifyFieldTarget(
          unifyImmunity(unifyAura(unifyLinkTiming(unifyEffect(withoutImpliedTiming(withoutAnyPlayCost(value)))))),
        )
      : value,
  );
}

function withoutAnyPlayCost({ playCostLte, ...fields }: Fields): Fields {
  return playCostLte === undefined || playCostLte === anyPlayCost ? fields : { ...fields, playCostLte };
}

function withoutImpliedTiming({ isSecurity, timing, ...fields }: Fields): Fields {
  return {
    ...fields,
    ...(isSecurity !== undefined && fields.trigger !== "Security" && { isSecurity }),
    ...(timing !== undefined && timing !== "endOfBattle" && { timing }),
  };
}

function unifyLastCost(holder: Fields): Fields {
  const actions = Array.isArray(holder.actions) ? (holder.actions as unknown[]) : [];
  const last = actions.at(-1);
  if (!isFields(last)) {
    return holder;
  }
  const { abortOnDecline: _, ...paid } = last;
  return { ...holder, actions: [...actions.slice(0, -1), paid] };
}

function unifyEffect(fields: Fields): Fields {
  const { condition, optional, ...effect } = fields;
  const [action, ...others] = Array.isArray(effect.actions) ? (effect.actions as unknown[]) : [];
  if (effect.trigger === undefined || others.length > 0 || !isFields(action)) {
    return fields;
  }
  const movesCondition = condition !== undefined && action.condition === undefined;
  const { oncePerTurnKey: _, ...watcher } = action;
  const labels = Array.isArray(effect.keywords) ? effect.keywords.filter(isRuleKeyword) : [];
  return {
    ...effect,
    keywords: labels,
    ...(!movesCondition && condition !== undefined && { condition }),
    actions: [
      {
        ...(effect.frequency === "OncePerTurn" ? watcher : action),
        ...(movesCondition && { condition }),
        ...(optional === true && { optional }),
      },
    ],
  };
}

function isRuleKeyword(label: unknown): boolean {
  return !isFields(label) || !actionKeywords.has(label.keyword);
}

function unifyImmunity(action: Fields): Fields {
  const { immuneFrom, grant, ...protection } = action;
  const source = action.kind === "GrantImmunity" ? immuneFrom : action.kind === "GrantStatic" ? grant : undefined;
  if (!immunitySources.has(source) || action.duration === undefined || action.duration === "permanent") {
    return action;
  }
  const fromSourceKind = immunitySources.get(source);
  return {
    ...protection,
    kind: "Restrict",
    restriction: "beAffected",
    byOpponentEffectsOnly: true,
    ...(fromSourceKind && { fromSourceKind }),
  };
}

function unifyFieldTarget(action: Fields): Fields {
  const { target } = action;
  if (!fieldActions.has(action.kind) || !isFields(target) || !isFields(target.filter)) {
    return action;
  }
  const { zone, ...filter } = target.filter;
  return zone === "battleArea" ? { ...action, target: { ...target, filter } } : action;
}

function unifyLinkTiming(effect: Fields): Fields {
  const [watcher, ...others] = Array.isArray(effect.actions) ? (effect.actions as unknown[]) : [];
  const isOwnLink =
    effect.isLinked === true &&
    others.length === 0 &&
    isFields(watcher) &&
    watcher.event === "whenLinked" &&
    isFields(watcher.sourceFilter) &&
    watcher.sourceFilter.isSelfRef === true;
  return isOwnLink ? { ...effect, trigger: "WhenLinking", actions: watcher.actions } : effect;
}

function unifyAura(action: Fields): Fields {
  const { effect, while: condition, ...aura } = action;
  if (action.kind !== "Aura" || !isFields(effect)) {
    return action;
  }
  const lasting = { ...aura, ...(condition !== undefined && { condition }), duration: "permanent" };
  if (effect.kind === "keyword") {
    return { ...lasting, kind: "GainKeyword", keyword: effect.keyword };
  }
  return effect.kind === "modifyDP" ? { ...lasting, kind: "ModifyDP", amount: effect.amount } : action;
}

function withoutNamedKind({ kind, ...filter }: Filter): Filter {
  const isNamed = isNameOnlyFilter({ nameOrTrait: filter.nameOrTrait });
  return {
    ...filter,
    ...(kind && !isNamed && { kind }),
    ...(filter.or && { or: filter.or.map(withoutNamedKind) }),
  };
}

function unifyPredicates(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(unifyPredicates);
  }
  if (!isFields(value)) {
    return value;
  }
  const isRule = "kind" in value && typeof value.kind === "string";
  const { controller, ...cards } = value;
  const { predicates, others } = isRule
    ? { predicates: "{}", others: value }
    : getCardPredicates(withoutNamedKind(controller === "any" ? cards : value));
  return {
    ...Object.fromEntries(Object.entries(others).map(([key, child]) => [key, unifyPredicates(child)])),
    ...(predicates !== "{}" && { cards: predicates.toLowerCase() }),
  };
}
