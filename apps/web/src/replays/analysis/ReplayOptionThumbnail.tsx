import { Egg, SkipForward, type LucideIcon } from "lucide-react";
import type { ReplayDecisionAction } from "@aegis/shared/replays/analysis/ReplayDecisionAction";
import type { ReplayDecisionOption } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { LogCardThumbnail } from "@/game/log/LogCardThumbnail";

type Props = { option: ReplayDecisionOption };

const ACTION_ICONS: Partial<Record<ReplayDecisionAction, LucideIcon>> = { endPhase: SkipForward, hatch: Egg };

export function ReplayOptionThumbnail({ option }: Props) {
  const Icon = ACTION_ICONS[option.action];
  if (option.cardId !== undefined) {
    return <LogCardThumbnail cardId={option.cardId} />;
  }
  if (Icon === undefined) {
    return null;
  }
  return (
    <span className="play-log__card" aria-hidden="true">
      <Icon size={14} />
    </span>
  );
}
