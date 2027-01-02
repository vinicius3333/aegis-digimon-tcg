import { useTranslation } from "../i18n";
import { MUSIC_TRACK_CREDITS } from "./musicTracks";
import { useCustomMusicName, useMusicTrack } from "./sound";
import "./MusicCredits.css";

export function MusicCredits() {
  const { t } = useTranslation();
  const track = useMusicTrack();
  const customName = useCustomMusicName();
  if (customName) return null;
  const credit = MUSIC_TRACK_CREDITS[track];
  return (
    <p className="music-credits">
      <a href={credit.sourceUrl} target="_blank" rel="noreferrer">
        {credit.title} — {credit.artist}
      </a>
      {" · "}
      <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
        {credit.license}
      </a>
      {"samples" in credit ? (
        <>
          {" · "}
          <a href={credit.samples.sourceUrl} target="_blank" rel="noreferrer">
            {credit.samples.title} — {credit.samples.artist}
          </a>
          {" · "}
          <a href={credit.samples.licenseUrl} target="_blank" rel="noreferrer">
            {credit.samples.license}
          </a>
        </>
      ) : null}
      {"excerpt" in credit && ` · ${t("settings.musicTrackExcerpt")}`}
      {"gainDb" in credit && ` · ${t("settings.musicTrackEdits")}`}
    </p>
  );
}
