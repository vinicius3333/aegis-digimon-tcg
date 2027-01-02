import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import { getCareerRegionTilePath } from "@/career/getCareerRegionTilePath";
import { getThemedStillPath } from "@/career/getThemedStillPath";
import { getCareerRegionStatusText } from "@/career/journey/getCareerRegionStatusText";
import { journeyAreas } from "@/career/journey/journeyAreas";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { HudIcon } from "@/career/shell/HudIcon";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useDarkMode } from "@/design/darkMode";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/journey/regionSheet.css";

type Props = {
  current: CareerRegion;
  victories: readonly string[];
  onSelect: (region: CareerRegion) => void;
  onClose: () => void;
};

export function CareerRegionSheet({ current, victories, onSelect, onClose }: Props) {
  const { t, locale } = useTranslation();
  const isDark = useDarkMode();
  return (
    <CareerDialog className="career-region-sheet" title={t("career.trail.regions")} onClose={onClose}>
      <div className="career-dialog__scroll" onKeyDown={moveMenuFocus}>
        {journeyAreas.map((region, index) => {
          const isOpen = isCareerRegionOpen({ region, victories });
          const beaten = region.foes.filter(({ id }) => victories.includes(id)).length;
          return (
            <button
              key={region.id}
              type="button"
              className="career-region-card"
              data-locked={isOpen ? undefined : true}
              aria-current={region === current || undefined}
              aria-label={`${region.name}. ${getCareerRegionStatusText({ region, victories, locale, t })}`}
              onClick={() => {
                playSound("nav");
                onSelect(region);
              }}
            >
              <img
                src={getThemedStillPath({ path: getCareerRegionTilePath({ region }), isDark })}
                alt=""
                draggable={false}
              />
              <strong>
                <b>{index + 1}</b>
                {region.name}
              </strong>
              {isOpen ? (
                <span>
                  {beaten === region.foes.length ? <HudIcon name="check" size={18} /> : null}
                  {beaten}/{region.foes.length}
                </span>
              ) : (
                <HudIcon name="lock" size={22} />
              )}
            </button>
          );
        })}
      </div>
    </CareerDialog>
  );
}
