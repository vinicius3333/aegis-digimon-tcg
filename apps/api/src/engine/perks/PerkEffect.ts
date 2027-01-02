import type { Permanent } from "@aegis/shared/schema/Permanent";
import type { PerkContext } from "#api/engine/perks/PerkContext";

type Run = (context: PerkContext) => void | Promise<void>;

export type PerkEffect = {
  applyAura?: (context: PerkContext) => void;
  startTurn?: Run;
  play?: (context: PerkContext & { permanent: Permanent }) => Promise<void>;
  take?: Run;
  hasTarget?: (context: PerkContext) => boolean;
};
