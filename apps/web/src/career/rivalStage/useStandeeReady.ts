import { useEffect, useState } from "react";
import { getCareerStandeePath } from "@/career/standee/getCareerStandeePath";
import { isWebGlAvailable } from "@/game/arena3d/isWebGlAvailable";

const WAIT_LIMIT_MS = 1200;

export function useStandeeReady(name: string): boolean {
  const [readyName, setReadyName] = useState<string>();

  useEffect(() => {
    let isCancelled = false;
    const showStandee = () => {
      if (!isCancelled) {
        setReadyName(name);
      }
    };
    const picture = new Image();
    const pictureLoaded = new Promise((resolve) => {
      picture.onload = resolve;
      picture.onerror = resolve;
    });
    picture.src = getCareerStandeePath(name);
    const sceneLoaded = isWebGlAvailable() ? import("@/career/standee/CareerStandeeScene") : undefined;
    void Promise.allSettled([pictureLoaded, sceneLoaded]).then(showStandee);
    const timer = window.setTimeout(showStandee, WAIT_LIMIT_MS);
    return () => {
      isCancelled = true;
      window.clearTimeout(timer);
    };
  }, [name]);

  return readyName === name;
}
