import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { useMemo, useRef, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import type { CityStarter } from "@/career/city/scene/starters/CityStarter";
import { CityStarterGroup } from "@/career/city/scene/starters/CityStarterGroup";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerStarterDeckView } from "@/career/deckView/CareerStarterDeckView";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudAmount } from "@/career/shell/HudAmount";
import { HudIcon } from "@/career/shell/HudIcon";
import { useHudScale } from "@/career/shell/useHudScale";
import type { HudIconName } from "@/career/shell/HudIconName";
import { CareerColorPips } from "@/career/portrait/CareerColorPips";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";
import { careerStarterKeyCards } from "@/career/start/careerStarterKeyCards";
import { CareerStarterPicker } from "@/career/start/CareerStarterPicker";
import { getCareerStarterInset } from "@/career/start/getCareerStarterInset";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/start/start.css";

const entries = Object.values(CareerStarter);
const cityStarters: readonly CityStarter[] = entries.map(({ value, digimon }) => ({
  id: value,
  name: digimon,
}));

const packCount = careerEconomy.startingPacks.length;

type Props = { busy: boolean; onStart: (starter: CareerStarter) => void };

export function CareerStart({ busy, onStart }: Props) {
  const { t } = useTranslation();
  const [focused, setFocused] = useState<CareerStarter>(CareerStarter.AGUMON.value);
  const [isDeckOpen, setIsDeckOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const screen = useTrailStageSize(root);
  const panelSize = useTrailStageSize(panel);
  const inset = useMemo(() => getCareerStarterInset({ screen, panel: panelSize }), [screen, panelSize]);
  const scale = useHudScale();
  const sceneInset = useMemo(
    () =>
      inset && {
        top: inset.top * scale,
        right: inset.right * scale,
        bottom: inset.bottom * scale,
        left: inset.left * scale,
      },
    [inset, scale],
  );
  const index = entries.findIndex(({ value }) => value === focused);
  const starter = entries[index]!;
  const previous = entries.at(index - 1)!;
  const next = entries[(index + 1) % entries.length]!;

  function focusStarter(id: string) {
    const chosen = entries.find(({ value }) => value === id);
    if (chosen) {
      playSound("nav");
      setFocused(chosen.value);
    }
  }

  const confirm = (
    <CareerButton
      isMain
      disabled={busy}
      value={
        <HudAmount
          icon="booster"
          packIds={careerEconomy.startingPacks}
          value={`+${packCount}`}
          label={t("career.start.packs", { count: packCount })}
        />
      }
      onClick={() => onStart(focused)}
    >
      {t("career.start.submit", { name: starter.digimon })}
    </CareerButton>
  );
  return (
    <div ref={root} className="career-start">
      <CityStarterGroup
        starters={cityStarters}
        focused={focused}
        onFocus={focusStarter}
        legend={t("career.start.choose")}
        inset={sceneInset}
        fallback={
          <CareerScene className="career-start__fallback" image={getCityStillPath({ name: "stage-new" })}>
            <CareerStarterPicker value={focused} onChange={setFocused} />
          </CareerScene>
        }
      />
      <h2 className="career-start__title">{t("career.start.choose")}</h2>
      <div ref={panel} className="career-start__panel">
        <section className="career-window career-start__deck" aria-label={starter.digimon}>
          <header>
            <TurnButton icon="previous" name={previous.digimon} onClick={() => focusStarter(previous.value)} />
            <h2>
              <CareerColorPips colors={[starter.color]} />
              {starter.digimon}
              <small>{starter.deckName}</small>
            </h2>
            <TurnButton icon="next" name={next.digimon} onClick={() => focusStarter(next.value)} />
          </header>
          <p>{t(`career.start.${starter.value}`)}</p>
          <div className="career-start__cards" aria-hidden="true">
            {careerStarterKeyCards[focused].map((cardId) => (
              <CareerCardFace key={cardId} cardId={cardId} decorative />
            ))}
          </div>
          <button
            type="button"
            className="career-chip-button"
            aria-haspopup="dialog"
            onClick={() => {
              playSound("nav");
              setIsDeckOpen(true);
            }}
          >
            <HudIcon name="decks" size={20} />
            {t("deck.exportTabText")}
          </button>
        </section>
        {confirm}
      </div>
      {isDeckOpen ? (
        <CareerStarterDeckView starter={starter} onClose={() => setIsDeckOpen(false)}>
          {confirm}
        </CareerStarterDeckView>
      ) : null}
    </div>
  );
}

type TurnButtonProps = { icon: Extract<HudIconName, "previous" | "next">; name: string; onClick: () => void };

function TurnButton({ icon, name, onClick }: TurnButtonProps) {
  return (
    <button type="button" className="career-icon-button" aria-label={name} onClick={onClick}>
      <HudIcon name={icon} />
    </button>
  );
}
