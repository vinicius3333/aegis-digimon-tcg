import { useId, useRef, useState } from "react";
import "./CustomMusicPicker.css";
import { useTranslation } from "../i18n";
import { Icons } from "./icons";
import { clearCustomMusic, setCustomMusicFile, unlockAudio, useCustomMusicName } from "./sound";

export function CustomMusicPicker() {
  const { t } = useTranslation();
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const name = useCustomMusicName();
  const [error, setError] = useState(false);
  return (
    <div className="custom-music-picker">
      <div className="custom-music-picker__copy">
        <span id={`${id}-label`} className="custom-music-picker__label">
          {t("settings.customMusic")}
        </span>
        <small id={`${id}-help`}>{t("settings.customMusicDesc")}</small>
      </div>
      <button
        type="button"
        className="custom-music-picker__choose"
        aria-describedby={`${id}-label ${id}-help`}
        onClick={() => fileRef.current?.click()}
      >
        <Icons.Upload size={16} aria-hidden="true" />
        {t("settings.customMusicChoose")}
      </button>
      <input
        ref={fileRef}
        id={id}
        type="file"
        hidden
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
        aria-labelledby={`${id}-label`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            unlockAudio();
            setError(!setCustomMusicFile(file));
          }
          event.target.value = "";
        }}
      />
      {name ? (
        <div className="custom-music-picker__active">
          <output className="custom-music-picker__name">{name}</output>
          <button className="custom-music-picker__reset" type="button" onClick={clearCustomMusic}>
            {t("settings.customMusicClear")}
          </button>
        </div>
      ) : null}
      {error ? <p role="alert">{t("settings.customMusicError")}</p> : null}
    </div>
  );
}
