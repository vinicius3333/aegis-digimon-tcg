import { LogCardThumbnail } from "@/game/log/LogCardThumbnail";
import { useTranslation } from "@/i18n/useTranslation";
import type { ReplayDecisionLogEntry } from "@/replays/decisions/ReplayDecisionLogEntry";

type Props = { entry: ReplayDecisionLogEntry };

export function ReplayHistoryDecision({ entry }: Props) {
  const { t } = useTranslation();
  const { playerName, question, choices, kind } = entry;
  return (
    <span className="replay-history__decision" data-kind={kind}>
      <strong className="replay-history__player">{playerName}</strong>
      <span className="replay-history__question" title={question}>
        {question}
      </span>
      <span className="replay-history__chose">{t("replay.decision.chose")}</span>
      <span className="replay-history__choices">
        {choices.items.map(({ cardId, text }, position) => (
          <span key={position} className="replay-history__choice" data-card={cardId ? true : undefined}>
            {choices.ordered && choices.items.length > 1 ? (
              <span className="replay-history__order">{position + 1}</span>
            ) : null}
            {cardId ? <LogCardThumbnail cardId={cardId} /> : null}
            <span className="replay-history__choice-text">
              <strong>{text}</strong>
              {cardId ? <code>{cardId}</code> : null}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
