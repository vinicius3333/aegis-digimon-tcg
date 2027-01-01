import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { openingPreference } from "@/career/boosters/openingPreference";
import { careerPadDevice } from "@/career/gamepad/careerPadDevice";
import { padVibrationPreference } from "@/career/gamepad/padVibrationPreference";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { CareerConnectionLine } from "@/career/shell/CareerConnectionLine";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { CareerNotifications } from "@/career/shell/CareerNotifications";
import type { CareerSite } from "@/career/shell/CareerSite";
import { CareerTrackList } from "@/career/shell/CareerTrackList";
import { HudIcon } from "@/career/shell/HudIcon";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { PauseView } from "@/career/shell/PauseView";
import { setDarkMode, useDarkMode } from "@/design/darkMode";
import { InterfaceThemePicker } from "@/design/InterfaceThemePicker";
import { MusicCredits } from "@/design/MusicCredits";
import { MUSIC_CHOICE_LABEL_KEYS } from "@/design/musicTracks";
import {
  getSoundVolume,
  playSound,
  setMusicEnabled,
  setSoundVolume,
  useCustomMusicName,
  useMusicEnabled,
  useMusicPick,
} from "@/design/sound";
import { ArenaInputDevice } from "@/game/input/ArenaInputDevice";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

const VOLUME_STEPS = 5;

const themes = [
  { icon: "sun", labelKey: "career.menu.day", isNight: false },
  { icon: "moon", labelKey: "career.menu.night", isNight: true },
] as const;

const titleKeys: Record<PauseView, TranslationKey> = {
  [PauseView.MENU.value]: "career.menu.pause",
  [PauseView.MUSIC.value]: "settings.musicTrack",
  [PauseView.COLORS.value]: "redesign.shell.theme.title",
  [PauseView.NOTIFICATIONS.value]: "notifications.title",
};

type Props = { site: CareerSite; onClose: () => void; onExit: () => void; onOpenGuide?: () => void };

export function CareerPauseMenu({ site, onClose, onExit, onOpenGuide }: Props) {
  const { t } = useTranslation();
  const soundId = useId();
  const themeId = useId();
  const [loudness, setLoudness] = useState(() => Math.round(getSoundVolume() * VOLUME_STEPS));
  const [view, setView] = useState<PauseView>(PauseView.MENU.value);
  const menu = useRef<HTMLDivElement>(null);
  const shownView = useRef(view);
  const pick = useMusicPick();
  const customTrack = useCustomMusicName();
  const isMusicOn = useMusicEnabled();
  const isDark = useDarkMode();
  const { skipAnimations, foil } = openingPreference.useOptions();
  const { device } = careerPadDevice.useActive();
  const hasVibration = padVibrationPreference.useEnabled();
  const { connection, inbox, onOpenFeedback } = site;

  useEffect(() => {
    if (shownView.current !== view) {
      shownView.current = view;
      const dialog = menu.current?.closest("[role=dialog]");
      const first = menu.current?.querySelector<HTMLElement>("button:not(:disabled)");
      (first ?? dialog?.querySelector<HTMLElement>("button"))?.focus();
    }
  }, [view]);

  function changeLoudness(next: number) {
    setLoudness(next);
    setSoundVolume(next / VOLUME_STEPS);
    playSound("nav");
  }

  function renderView(): ReactNode {
    if (view === PauseView.MUSIC.value) {
      return (
        <>
          <CareerTrackList />
          <p className="music-credits">{t("settings.musicTrackCareerNote")}</p>
          <MusicCredits />
        </>
      );
    }
    if (view === PauseView.COLORS.value) {
      return <InterfaceThemePicker dark={isDark} onToggleDark={setDarkMode} />;
    }
    return inbox ? <CareerNotifications inbox={inbox} onOpenFeedback={onOpenFeedback} /> : null;
  }

  if (view !== PauseView.MENU.value) {
    return (
      <CareerDialog
        className="career-pause"
        title={t(titleKeys[view])}
        onBack={() => setView(PauseView.MENU.value)}
        onClose={onClose}
      >
        <div ref={menu} className="career-pause__view" onKeyDown={moveMenuFocus}>
          {renderView()}
        </div>
      </CareerDialog>
    );
  }

  return (
    <CareerDialog className="career-pause" title={t(titleKeys[view])} onClose={onClose}>
      <div ref={menu} className="career-pause__menu" onKeyDown={moveMenuFocus}>
        <CareerButton isMain onClick={onClose}>
          {t("career.result.continue")}
        </CareerButton>
        {onOpenGuide ? (
          <div className="career-pause__group">
            <CareerCommand
              opensView
              onClick={() => {
                onClose();
                onOpenGuide();
              }}
            >
              {t("career.guide.title")}
            </CareerCommand>
          </div>
        ) : null}
        <div className="career-pause__group">
          <div className="career-pause__line" role="group" aria-labelledby={soundId}>
            <span id={soundId}>{t("career.menu.sound")}</span>
            <button
              type="button"
              className="career-step"
              aria-label={t("career.menu.quieter")}
              disabled={loudness <= 0}
              onClick={() => changeLoudness(loudness - 1)}
            >
              −
            </button>
            <span className="career-level" role="img" aria-label={`${loudness} / ${VOLUME_STEPS}`}>
              {Array.from({ length: VOLUME_STEPS }, (_, index) => (
                <i key={index} data-lit={index < loudness || undefined} />
              ))}
            </span>
            <button
              type="button"
              className="career-step"
              aria-label={t("career.menu.louder")}
              disabled={loudness >= VOLUME_STEPS}
              onClick={() => changeLoudness(loudness + 1)}
            >
              +
            </button>
          </div>
          <CareerCommand isOn={isMusicOn} onClick={() => setMusicEnabled(!isMusicOn)}>
            {t("career.menu.music")}
          </CareerCommand>
          <CareerCommand
            opensView
            value={customTrack ?? t(pick ? MUSIC_CHOICE_LABEL_KEYS[pick] : "career.mode.name")}
            onClick={() => setView(PauseView.MUSIC.value)}
          >
            {t(titleKeys[PauseView.MUSIC.value])}
          </CareerCommand>
        </div>
        <div className="career-pause__group">
          <div className="career-pause__line" role="group" aria-labelledby={themeId}>
            <span id={themeId}>{t("career.menu.theme")}</span>
            <span className="career-daylight">
              {themes.map(({ icon, labelKey, isNight }) => (
                <button
                  key={icon}
                  type="button"
                  aria-label={t(labelKey)}
                  title={t(labelKey)}
                  aria-pressed={isDark === isNight}
                  onClick={() => {
                    playSound("nav");
                    setDarkMode(isNight);
                  }}
                >
                  <HudIcon name={icon} size={28} />
                </button>
              ))}
            </span>
          </div>
          <CareerCommand opensView onClick={() => setView(PauseView.COLORS.value)}>
            {t(titleKeys[PauseView.COLORS.value])}
          </CareerCommand>
        </div>
        <div className="career-pause__group">
          <CareerCommand isOn={skipAnimations} onClick={() => openingPreference.toggle("skipAnimations")}>
            {t("packOpening.skipAnimations")}
          </CareerCommand>
          <CareerCommand isOn={foil} onClick={() => openingPreference.toggle("foil")}>
            {t("packOpening.foil")}
          </CareerCommand>
          {device === ArenaInputDevice.GAMEPAD.value ? (
            <CareerCommand isOn={hasVibration} onClick={padVibrationPreference.toggle}>
              {t("career.pad.vibration")}
            </CareerCommand>
          ) : null}
        </div>
        {inbox || connection ? (
          <div className="career-pause__group">
            {inbox ? (
              <CareerCommand
                opensView
                value={inbox.unread > 0 ? t("career.menu.unread", { count: inbox.unread }) : undefined}
                onClick={() => setView(PauseView.NOTIFICATIONS.value)}
              >
                {t("notifications.title")}
              </CareerCommand>
            ) : null}
            {connection ? <CareerConnectionLine {...connection} /> : null}
          </div>
        ) : null}
        <div className="career-pause__leave">
          <CareerButton
            onClick={() => {
              onClose();
              onExit();
            }}
          >
            {t("career.mode.exit")}
          </CareerButton>
        </div>
      </div>
    </CareerDialog>
  );
}
