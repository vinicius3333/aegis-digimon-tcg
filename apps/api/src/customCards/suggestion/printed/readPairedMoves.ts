import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import type { PrintedGroups } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

type Params = { clause: FoldedClause; read: (clause: FoldedClause) => Action[] | undefined };

const { jointTargets } = printedPatterns;
const moved = [
  new RegExp(`^(?<choice>you may )?(?<verb>(?:un)?suspend )${jointTargets}$`),
  new RegExp(
    `^(?<choice>you may )?(?<verb>return )${jointTargets}(?<rest>(?: from trash)? to (?:hand|the (?:top|bottom) of the deck))$`,
  ),
];
const restored = new RegExp(`^${jointTargets}(?<choice> may)?(?<rest> (?:un)?suspend)$`);
const placed =
  /^(?<choice>you may )?(?<verb>place )(?<first># \{cards\})(?:,(?<second># \{cards\}))?(?:,and | and )(?<last># \{cards\})(?<rest> from (?:hand|trash|hand or trash|trash or hand) .+?)(?: in any order)?$/;
const spared =
  /^choose # of (?:each player's|both players') (?<spared>\{cards\})(?:,? and |\.(?:then,)?)delete all (?<deleted>\{cards\})$/;
const trimmed =
  /^(?:both|all) players trash cards (?:in|from) their hands? (?:so that|until) they have # (?:cards )?left$/;
const sharedHost = "sharedHost";

export function readPairedMoves({ clause, read }: Params): Action[] | undefined {
  const leaveCount = trimmed.test(clause.text) ? getPrintedCount(clause) : undefined;
  if (leaveCount !== undefined) {
    return (["mine", "opponent"] as const).map((controller) => ({
      kind: "Trash",
      target: { filter: { controller, zone: "hand" }, count: "all", untilHandSize: leaveCount },
      ...(controller === "opponent" && { chooser: "opponent" }),
    }));
  }
  const survivors = matchFoldedClause({ clause, pattern: spared });
  if (survivors) {
    return readSparedDeletion(survivors);
  }
  const pattern = [...moved, restored, placed].find((form) => form.test(clause.text));
  const printed = pattern && matchFoldedClause({ clause, pattern });
  if (!printed) {
    return undefined;
  }
  const { choice, verb, first, second, last, rest } = printed;
  const parts = [first, second, last].filter((part) => part !== undefined);
  const actions = parts.map((part) => read(joinClauses([verb, part, rest]))).filter((known) => known !== undefined);
  const joined = pattern === placed ? shareHost(actions.flat()) : actions.flat();
  if (!joined || actions.length < parts.length || joined.some((action) => !("target" in action))) {
    return undefined;
  }
  return choice ? [{ kind: "Modal", choose: 1, optional: true, options: [joined] }] : joined;
}

function joinClauses(parts: readonly (FoldedClause | undefined)[]): FoldedClause {
  const known = parts.filter((part) => part !== undefined);
  return {
    text: known.map(({ text }) => text).join(""),
    values: known.flatMap(({ values }) => values),
    filters: known.flatMap(({ filters }) => filters),
  };
}

function shareHost(actions: readonly Action[]): Action[] | undefined {
  const [first] = actions;
  if (first?.kind !== "PlaceUnder" || !first.underFilter || first.underFilter.zone) {
    return undefined;
  }
  if (first.underFilter.isSelfRef || first.underFilter.isTriggerSource) {
    return [...actions];
  }
  const target = { filter: first.underFilter, count: 1, bindAs: sharedHost };
  return [
    { kind: "SelectBind", target },
    ...actions.map(({ underFilter: _, ...action }: Action & { underFilter?: unknown }) => {
      return { ...action, underSelectionRef: sharedHost } as Action;
    }),
  ];
}

function readSparedDeletion({ all, spared: cards, deleted }: PrintedGroups): Action[] | undefined {
  const { excludeSelf: isOther, kind, ...others } = deleted?.filters[0] ?? {};
  const isSameKind = kind !== undefined && kind.join() === cards?.filters[0]?.kind?.join();
  if (!cards || !isOther || !isSameKind || Object.keys(others).length > 0 || all?.values[0] !== 1) {
    return undefined;
  }
  const chosen = (["your", "their"] as const).map((owner) => ({
    owner,
    target: readPrintedTarget({ clause: { ...cards, text: `# of ${owner} {cards}`, values: [1, ...cards.values] } }),
  }));
  const binds = chosen.flatMap(({ owner, target }): Action[] =>
    target ? [{ kind: "SelectBind", target: { ...target, bindAs: `${owner}Spared` } }] : [],
  );
  const names = chosen.map(({ owner }) => `${owner}Spared`);
  return binds.length === names.length
    ? [
        ...binds,
        { kind: "Delete", target: { filter: { kind, controller: "any", excludeSelectionRef: names }, count: "all" } },
      ]
    : undefined;
}
