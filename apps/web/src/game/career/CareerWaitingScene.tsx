import type { CareerMatch } from "@/career/CareerMatch";
import { getCareerSceneStyle } from "@/career/shell/getCareerSceneStyle";
import { useHudScaleProperty } from "@/career/shell/useHudScaleProperty";
import { useDarkMode } from "@/design/darkMode";
import { getCareerMatchScene } from "@/game/career/getCareerMatchScene";
import "@/career/shell/hud.css";
import "@/career/shell/shell.css";
import "@/career/shell/skin.css";
import "@/game/career/careerWaiting.css";

type Props = { match: CareerMatch };

export function CareerWaitingScene({ match }: Props) {
  const isDark = useDarkMode();
  useHudScaleProperty();
  return (
    <div
      className="career-waiting-scene"
      data-friends={match.isFriendGame || undefined}
      style={getCareerSceneStyle({ image: getCareerMatchScene({ match }), isDark })}
      aria-hidden="true"
    />
  );
}
