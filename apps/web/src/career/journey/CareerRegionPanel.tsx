import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerFoeAccess } from "@aegis/shared/career/getCareerFoeAccess";
import { useState } from "react";
import { getCareerFightLockText } from "@/career/fight/getCareerFightLockText";
import { CareerRegionSheet } from "@/career/journey/CareerRegionSheet";
import { findJourneyArea } from "@/career/journey/findJourneyArea";
import { journeyAreas } from "@/career/journey/journeyAreas";
import { CareerRivalRail } from "@/career/journey/CareerRivalRail";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import type { HudIconName } from "@/career/shell/HudIconName";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/journey/regionPanel.css";

type StepParams = { target: CareerRegion | undefined; icon: HudIconName };

type Props = {
  region: CareerRegion;
  victories: readonly string[];
  goals: readonly string[];
  currentFoeId: string | undefined;
  selectedFoeId: string;
  onSelectRegion: (region: CareerRegion) => void;
  onSelectFoe: (foeId: string) => void;
  onOpenFoe: (foeId: string) => void;
};

export function CareerRegionPanel({
  region,
  victories,
  goals,
  currentFoeId,
  selectedFoeId,
  onSelectRegion,
  onSelectFoe,
  onOpenFoe,
}: Props) {
  const { t } = useTranslation();
  const [isJumping, setIsJumping] = useState(false);
  const index = journeyAreas.indexOf(region);
  const won = region.foes.filter((foe) => victories.includes(foe.id)).length;
  const isClear = won === region.foes.length;
  const foe = region.foes.find(({ id }) => id === selectedFoeId) ?? region.foes[0]!;
  const stage = findCareerFoe(foe.id)?.region ?? region;
  const lockText = getCareerFightLockText({
    access: getCareerFoeAccess({ foeId: foe.id, victories }),
    region: stage,
    victories,
    t,
  });

  function showNextRival() {
    const next = findCareerFoe(currentFoeId ?? "");
    if (next) {
      onSelectRegion(findJourneyArea(next.region.id)!);
      onSelectFoe(next.foe.id);
    }
  }

  function renderStep({ target, icon }: StepParams) {
    return (
      <button
        type="button"
        className="career-icon-button"
        data-pad={icon}
        aria-label={target?.name ?? region.name}
        disabled={!target}
        onClick={() => {
          if (target) {
            playSound("nav");
            onSelectRegion(target);
          }
        }}
      >
        <HudIcon name={icon} />
      </button>
    );
  }

  return (
    <section className="career-window career-region-panel" aria-label={t("career.trail.regions")}>
      <header>
        {renderStep({ target: journeyAreas[index - 1], icon: "previous" })}
        <h2>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              playSound("nav");
              setIsJumping(true);
            }}
          >
            <HudIcon name="map" size={26} />
            {region.name}
            <small aria-hidden="true" data-clear={isClear || undefined}>
              {isClear ? <HudIcon name="check" size={16} /> : null}
              {won}/{region.foes.length}
            </small>
            <span className="career-region-panel__dots" aria-hidden="true">
              {journeyAreas.map((area) => (
                <i
                  key={area.id}
                  data-lit={area.id === region.id || undefined}
                  data-clear={area.foes.every(({ id }) => victories.includes(id)) || undefined}
                />
              ))}
            </span>
          </button>
        </h2>
        {renderStep({ target: journeyAreas[index + 1], icon: "next" })}
      </header>
      {region.isPostgame ? <p>{t("career.region.backDimension")}</p> : null}
      <CareerRivalRail
        key={region.id}
        foes={region.foes}
        victories={victories}
        goals={goals}
        currentFoeId={currentFoeId}
        selectedId={foe.id}
        onSelect={onSelectFoe}
      />
      {lockText ? (
        <CareerButton icon="lock" onClick={showNextRival}>
          {lockText}
        </CareerButton>
      ) : (
        <CareerButton isMain onClick={() => onOpenFoe(foe.id)}>
          {t("career.fight.against", { name: foe.name })}
        </CareerButton>
      )}
      {isJumping ? (
        <CareerRegionSheet
          current={region}
          victories={victories}
          onSelect={(target) => {
            setIsJumping(false);
            onSelectRegion(target);
          }}
          onClose={() => setIsJumping(false)}
        />
      ) : null}
    </section>
  );
}
