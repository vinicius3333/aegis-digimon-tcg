import { useLayoutEffect, useState } from "react";
import type { HeldPerk } from "@/game/perks/HeldPerk";

type Params = { closesOn: readonly unknown[] };

export function useOpenPerk({ closesOn }: Params) {
  const [openPerk, setOpenPerk] = useState<HeldPerk>();

  useLayoutEffect(() => setOpenPerk(undefined), closesOn);

  return { openPerk, setOpenPerk };
}
