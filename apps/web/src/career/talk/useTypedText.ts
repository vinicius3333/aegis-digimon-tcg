import { useCallback, useEffect, useState } from "react";
import { motionPreference } from "@/design/motion/motionPreference";

const STEP_MS = 24;

type Params = { text: string };

export function useTypedText({ text }: Params): { shown: string; finish: () => void } {
  const reducedMotion = motionPreference.useReduced();
  const [typed, setTyped] = useState({ text, length: 0 });
  const length = typed.text === text ? typed.length : 0;
  const isDone = reducedMotion || length >= text.length;

  useEffect(() => {
    if (isDone) {
      return;
    }
    const timer = setTimeout(() => setTyped({ text, length: length + 1 }), STEP_MS);
    return () => clearTimeout(timer);
  }, [isDone, length, text]);

  const finish = useCallback(() => setTyped({ text, length: text.length }), [text]);
  return { shown: isDone ? text : text.slice(0, length), finish };
}
