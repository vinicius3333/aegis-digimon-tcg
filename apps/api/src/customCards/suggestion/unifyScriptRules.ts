import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { canonicalizeScript } from "#api/customCards/suggestion/canonicalizeScript";
import { getCardPredicates } from "#api/customCards/suggestion/getCardPredicates";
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
const fieldActions: ReadonlySet<unknown> = new Set(["Delete", "GainKeyword", "ModifyDP", "Restrict", "Suspend"]);

export function unifyScriptRules(script: unknown): unknown {
  return canonicalizeScript(
    unifyPredicates(canonicalizeScript(unifyLoneCosts(unifyScriptForms(unifyWatchers(unifyEquivalentForms(script)))))),
  );
}

function unifyLoneCosts(script: unknown): unknown {
  return JSON.parse(JSON.stringify(script), (_, value: unknown) => (isFields(value) ? unifyLoneCost(value) : value));
}

function unifyWatchers(script: unknown): unknown {
  return JSON.parse(JSON.stringify(script), (_, value: unknown) =>
    isFields(value)
      ? unifyFieldTarget(unifyImmunity(unifyAura(unifyLinkTiming(unifyEffect(withoutAnyPlayCost(value))))))
      : value,
  );
}

function withoutAnyPlayCost({ playCostLte, ...fields }: Fields): Fields {
  return playCostLte === undefined || playCostLte === anyPlayCost ? fields : { ...fields, playCostLte };
}

function unifyLoneCost(holder: Fields): Fields {
  const [action, ...others] = Array.isArray(holder.actions) ? (holder.actions as unknown[]) : [];
  const runsActions = holder.trigger !== undefined || holder.kind === "SubTrigger";
  if (!runsActions || others.length > 0 || !isFields(action) || action.cost === undefined) {
    return holder;
  }
  const { abortOnDecline: _, ...paid } = action;
  return { ...holder, actions: [paid] };
}

function unifyEffect(fields: Fields): Fields {
  const { condition, optional, ...effect } = fields;
  const [action, ...others] = Array.isArray(effect.actions) ? (effect.actions as unknown[]) : [];
  if (effect.trigger === undefined || others.length > 0 || !isFields(action)) {
    return fields;
  }
  const movesCondition = condition !== undefined && action.condition === undefined;
  const { oncePerTurnKey: _, ...watcher } = action;
  return {
    ...effect,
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

function unifyPredicates(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(unifyPredicates);
  }
  if (!isFields(value)) {
    return value;
  }
  const isRule = "kind" in value && typeof value.kind === "string";
  const { predicates, others } = isRule ? { predicates: "{}", others: value } : getCardPredicates(value as Filter);
  return {
    ...Object.fromEntries(Object.entries(others).map(([key, child]) => [key, unifyPredicates(child)])),
    ...(predicates !== "{}" && { cards: predicates.toLowerCase() }),
  };
}

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
