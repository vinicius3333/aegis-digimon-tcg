import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { useState, type RefObject } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { resultTimeline } from "@/career/result/resultTimeline";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { CareerPauseMenu } from "@/career/shell/CareerPauseMenu";
import type { CareerPlace } from "@/career/shell/CareerPlace";
import { CareerPlayerPanel } from "@/career/shell/CareerPlayerPanel";
import type { CareerSite } from "@/career/shell/CareerSite";
import { CareerWallet } from "@/career/shell/CareerWallet";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

const home: CareerRoute = { section: CareerSection.CITY.value };

type Props = {
  ref: RefObject<HTMLElement | null>;
  route: CareerRoute;
  place: CareerPlace;
  profile: CareerProfile | null | undefined;
  site: CareerSite;
  onExit: () => void;
  onNavigate: (route: CareerRoute) => void;
  onOpenGuide?: () => void;
};

export function CareerHud({ ref, route, place, profile, site, onExit, onNavigate, onOpenGuide }: Props) {
  const { t } = useTranslation();
  const [isPaused, setIsPaused] = useState(false);
  const { title, back } = place;
  const player = profile && route.section === CareerSection.CITY.value ? site.player : undefined;
  const isDeep = back !== undefined && back.section !== CareerSection.CITY.value;
  const unread = site.inbox?.unread ?? 0;

  function go(next: CareerRoute) {
    playSound("nav");
    onNavigate(next);
  }

  return (
    <header ref={ref} className="career-hud" data-section={route.section} data-deep={isDeep || undefined}>
      <div className="career-bar">
        {player && profile ? (
          <CareerPlayerPanel player={player} victories={profile.victories} />
        ) : (
          <div className="career-window career-bar__place">
            {back ? (
              <button
                type="button"
                className="career-bar__back"
                data-pad="back"
                aria-label={isDeep ? t("mobile.back") : t("career.tab.city")}
                onClick={() => go(back)}
              >
                <HudIcon name="back" size={38} />
              </button>
            ) : null}
            <h1 className="career-bar__title">{title}</h1>
          </div>
        )}
        {player ? <h1 className="aegis-sr-only">{title}</h1> : null}
        {profile ? (
          <CareerWallet
            profile={profile}
            rollDelay={route.section === CareerSection.RESULT.value ? resultTimeline.wallet : 0}
          />
        ) : null}
        {isDeep ? (
          <button
            type="button"
            className="career-window career-bar__key"
            aria-label={t("career.tab.city")}
            onClick={() => go(home)}
          >
            <HudIcon name="home" size={28} />
          </button>
        ) : null}
        <button
          type="button"
          className="career-window career-bar__key"
          data-pad="menu"
          aria-haspopup="dialog"
          aria-label={
            unread > 0
              ? `${t("career.menu.pause")}. ${t("notifications.openUnread", { count: unread })}`
              : t("career.menu.pause")
          }
          data-unread={unread > 0 || undefined}
          onClick={() => {
            playSound("nav");
            setIsPaused(true);
          }}
        >
          <HudIcon name="menu" size={28} />
        </button>
      </div>
      <CareerNoticeSlot />
      {isPaused ? (
        <CareerPauseMenu
          site={site}
          onClose={() => setIsPaused(false)}
          onExit={onExit}
          onOpenGuide={profile ? onOpenGuide : undefined}
        />
      ) : null}
    </header>
  );
}
