import { CareerCommand } from "@/career/shell/CareerCommand";
import { MUSIC_CHOICE_LABEL_KEYS, MUSIC_CHOICES } from "@/design/musicTracks";
import { setMusicChoice, unlockAudio, useCustomMusicName, useMusicPick } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

export function CareerTrackList() {
  const { t } = useTranslation();
  const pick = useMusicPick();
  const customName = useCustomMusicName();
  return (
    <>
      {[undefined, ...MUSIC_CHOICES].map((option) => (
        <CareerCommand
          key={option ?? "career"}
          isCurrent={!customName && option === pick}
          onClick={() => {
            unlockAudio();
            setMusicChoice(option);
          }}
        >
          {t(option ? MUSIC_CHOICE_LABEL_KEYS[option] : "career.mode.name")}
        </CareerCommand>
      ))}
      {customName ? (
        <CareerCommand isCurrent onClick={unlockAudio}>
          {customName}
        </CareerCommand>
      ) : null}
    </>
  );
}
