import { useEffect } from "react";
import { CareerMusicTheme } from "@/design/CareerMusicTheme";
import { startMusic, stopMusic } from "@/design/sound";

export function useCareerMusic(): void {
  useEffect(() => {
    startMusic({ theme: CareerMusicTheme.SCREENS.value });
    return stopMusic;
  }, []);
}
