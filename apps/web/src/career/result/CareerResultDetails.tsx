import { useId, useState, type ReactNode } from "react";
import { CareerMatchFacts } from "@/career/result/CareerMatchFacts";
import { careerMatchSummaryStore } from "@/career/result/careerMatchSummaryStore";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { matchId: string; line?: string; children?: ReactNode };

export function CareerResultDetails({ matchId, line, children }: Props) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [summary] = useState(() => careerMatchSummaryStore.read(matchId));
  const listId = useId();
  const hasDetails = Boolean(children) || summary !== undefined;
  return (
    <>
      <header className="career-result__line">
        {line ? <p>{line}</p> : null}
        {hasDetails ? (
          <button
            type="button"
            className="career-chip-button"
            aria-expanded={isOpen}
            aria-controls={listId}
            onClick={() => {
              playSound("nav");
              setIsOpen(!isOpen);
            }}
          >
            {t("sealed.product.availability")}
          </button>
        ) : null}
      </header>
      {hasDetails ? (
        <ul id={listId} className="career-result__details" hidden={!isOpen}>
          {children}
          {summary ? <CareerMatchFacts summary={summary} /> : null}
        </ul>
      ) : null}
    </>
  );
}
