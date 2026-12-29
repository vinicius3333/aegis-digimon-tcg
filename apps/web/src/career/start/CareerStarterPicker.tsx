import { CareerStarter, type CareerStarterEntry } from "@aegis/shared/career/CareerStarter";
import { useId, useRef } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/start/start.css";

const SWIPE_DISTANCE = 40;
const starters: readonly CareerStarterEntry[] = Object.values(CareerStarter);

type Props = { value: CareerStarter; onChange: (starter: CareerStarter) => void };

export function CareerStarterPicker({ value, onChange }: Props) {
  const { t } = useTranslation();
  const name = useId();
  const swipeStart = useRef(0);
  const index = starters.findIndex((starter) => starter.value === value);
  const current = starters[index]!;
  const previous = starters.at(index - 1)!;
  const next = starters[(index + 1) % starters.length]!;

  function choose(starter: CareerStarterEntry) {
    playSound("nav");
    onChange(starter.value);
  }

  function endSwipe(endX: number) {
    const distance = endX - swipeStart.current;
    if (Math.abs(distance) >= SWIPE_DISTANCE) {
      choose(distance < 0 ? next : previous);
    }
  }

  return (
    <fieldset className="career-starters">
      <legend className="aegis-sr-only">{t("career.start.choose")}</legend>
      <div
        className="career-starters__stage"
        aria-hidden="true"
        onPointerDown={(event) => {
          swipeStart.current = event.clientX;
        }}
        onPointerUp={(event) => endSwipe(event.clientX)}
      >
        {starters.map((starter) => (
          <div key={starter.value} className="career-starters__cards" data-current={starter === current || undefined}>
            <CareerCardFace cardId={starter.coverCardId} decorative />
            <CareerCardFace cardId={starter.aceCardId} decorative />
          </div>
        ))}
      </div>
      <span className="career-starters__marks">
        {starters.map((starter) => (
          <input
            key={starter.value}
            type="radio"
            name={name}
            value={starter.value}
            aria-label={starter.digimon}
            checked={starter === current}
            onChange={() => choose(starter)}
          />
        ))}
      </span>
    </fieldset>
  );
}
