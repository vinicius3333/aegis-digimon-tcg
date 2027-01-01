import { Check, Star } from "lucide-react";
import { ReplayDecisionQuality } from "@aegis/shared/replays/analysis/ReplayDecisionQuality";

type Props = { quality: ReplayDecisionQuality };

function renderMark(quality: ReplayDecisionQuality) {
  if (quality === ReplayDecisionQuality.BEST.value) {
    return <Star size={12} fill="currentColor" />;
  }
  if (quality === ReplayDecisionQuality.GOOD.value) {
    return <Check size={13} strokeWidth={3} />;
  }
  return Object.values(ReplayDecisionQuality).find((entry) => entry.value === quality)!.glyph;
}

export function ReplayDecisionQualityGlyph({ quality }: Props) {
  return (
    <span className="replay-analysis__quality" data-quality={quality} aria-hidden="true">
      {renderMark(quality)}
    </span>
  );
}
