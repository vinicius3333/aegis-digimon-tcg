import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";
import type { SubTriggerAction } from "@aegis/shared/effects/ir/actions/subTrigger";

export type Watcher = SubTriggerAction | ReplacementAction;
