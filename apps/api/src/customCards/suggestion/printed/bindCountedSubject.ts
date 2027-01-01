import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";

type Params = { actions: readonly Action[]; scaling: Scaling; context?: ReadingContext };

const unclearSubject: Target = { filter: {}, count: 1 };

export function bindCountedSubject({ actions, scaling, context }: Params): Scaling | undefined {
  const subject = context?.hasUnclearSubject ? unclearSubject : context?.subject;
  const targets = actions.map((action) => ("target" in action ? action.target : subject));
  if (scaling.filter?.boundRef || (scaling.unit !== "targetColors" && targets.every(isSource))) {
    return scaling;
  }
  const { per, unit } = scaling;
  if (unit === "selfFaceDownDigivolutionCards" && actions.every(({ kind }) => kind === "ModifyDP")) {
    return { per, filter: { faceDown: true }, unit: "targetFaceDownDigivolutionCards" };
  }
  const isColorCount = unit === "targetColors" || unit === "colors";
  return isColorCount && actions.every((action) => action.kind === "TrashDigivolution" && action.amount === 1)
    ? { per, unit: "targetColors" }
    : undefined;
}

function isSource(target: unknown): boolean {
  const { isSelf, filter } = (target ?? { isSelf: true }) as Partial<Target>;
  return isSelf === true || filter?.isSelfRef === true;
}
