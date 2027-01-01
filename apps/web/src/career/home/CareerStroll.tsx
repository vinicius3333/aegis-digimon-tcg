import { useEffect, useRef } from "react";
import { cityResidentSpots } from "@/career/city/residents/cityResidentSpots";
import { CareerCityBackdrop } from "@/career/city/scene/CareerCityBackdrop";
import type { CityInset } from "@/career/city/scene/CityInset";
import { PadRole } from "@/career/gamepad/PadRole";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

const openView: CityInset = { top: 56, right: 0, bottom: 56, left: 0 };

type Props = { victories: readonly string[]; onClose: () => void };

export function CareerStroll({ victories, onClose }: Props) {
  const { t } = useTranslation();
  const back = useRef<HTMLButtonElement>(null);

  useEffect(() => back.current?.focus(), []);

  return (
    <div
      className="career-home"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      <CareerCityBackdrop victories={victories} inset={openView} residentLimit={cityResidentSpots.length} />
      <button
        ref={back}
        type="button"
        className="career-window career-mission-strip career-stroll__back"
        data-pad={PadRole.BACK.value}
        onClick={() => {
          playSound("nav");
          onClose();
        }}
      >
        <HudIcon name="back" />
        <span>{t("mobile.back")}</span>
      </button>
    </div>
  );
}
