import { useEffect, useMemo, useState } from "react";
import { loadSplatCloud } from "@/career/journey/trail/splat/loadSplatCloud";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";

export type SplatClouds = Readonly<Record<string, SplatCloud>>;

export function useSplatClouds(names: readonly string[]): SplatClouds {
  const [clouds, setClouds] = useState<SplatClouds>({});
  const [error, setError] = useState<unknown>();
  const key = names.join();
  const wanted = useMemo(() => key.split(","), [key]);
  const missing = wanted.find((name) => !clouds[name]);

  useEffect(() => {
    if (!missing) {
      return undefined;
    }
    const loading = new AbortController();
    const { signal } = loading;
    setClouds((current) => Object.fromEntries(Object.entries(current).filter(([name]) => wanted.includes(name))));
    loadSplatCloud({ name: missing, signal }).then(
      (cloud) => {
        if (!signal.aborted) {
          setClouds((current) => ({ ...current, [missing]: cloud }));
        }
      },
      (reason: unknown) => {
        if (!signal.aborted) {
          setError(reason);
        }
      },
    );
    return () => loading.abort();
  }, [missing, wanted]);

  if (error) {
    throw error;
  }
  return clouds;
}
