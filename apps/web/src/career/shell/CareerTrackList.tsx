import { CareerCommand } from "@/career/shell/CareerCommand";
import { MUSIC_CHOICE_LABEL_KEYS, MUSIC_CHOICES } from "@/design/musicTracks";
import { setMusicChoice, unlockAudio, useCustomMusicName, useMusicChoice } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

export function CareerTrackList() {
  const { t } = useTranslation();
  const track = useMusicChoice();
  const customName = useCustomMusicName();
  return (
    <>
      {MUSIC_CHOICES.map((option) => (
        <CareerCommand
          key={option}
          isCurrent={!customName && option === track}
          onClick={() => {
            unlockAudio();
            setMusicChoice(option);
          }}
        >
          {t(MUSIC_CHOICE_LABEL_KEYS[option])}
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
