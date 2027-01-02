import { useEffect, useRef, useState } from "react";
import { vibrateCareerPad } from "@/career/gamepad/vibrateCareerPad";
import type { ResultCue } from "@/career/result/ResultCue";
import { resultTimeline } from "@/career/result/resultTimeline";
import { motionPreference } from "@/design/motion/motionPreference";
import { playSound } from "@/design/sound";

const skipEvents = ["pointerdown", "keydown", "click"] as const;

type Params = { cues: readonly ResultCue[] };

function playCue({ kind, details, pulse }: ResultCue) {
  playSound(kind, details);
  if (pulse) {
    vibrateCareerPad(pulse);
  }
}

export function useStagedResult({ cues }: Params): boolean {
  const isReduced = motionPreference.useReduced();
  const [isSettled, setIsSettled] = useState(false);
  const planned = useRef(cues);

  useEffect(() => {
    if (isSettled) {
      return undefined;
    }
    const settle = () => setIsSettled(true);
    if (isReduced) {
      const [opening] = planned.current;
      if (opening) {
        playCue(opening);
      }
      settle();
      return undefined;
    }
    const timers = planned.current.map((cue) => window.setTimeout(() => playCue(cue), cue.at));
    timers.push(window.setTimeout(settle, resultTimeline.end));
    for (const name of skipEvents) {
      window.addEventListener(name, settle, true);
    }
    return () => {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
      for (const name of skipEvents) {
        window.removeEventListener(name, settle, true);
      }
    };
  }, [isReduced, isSettled]);

  return isReduced || isSettled;
}
