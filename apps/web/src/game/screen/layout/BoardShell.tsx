import type { ReactNode, RefObject } from "react";
import { useBattlefieldStyle } from "../../../design/battlefield";

type Props = { children: ReactNode; ref?: RefObject<HTMLDivElement | null> };

/** The frame the board renders into while waiting/connecting (so overlays have a stage). */
export function BoardShell({ children, ref }: Props) {
  const surface = useBattlefieldStyle();
  return (
    <div ref={ref} style={{ height: "100%", position: "relative", ...surface }}>
      {children}
    </div>
  );
}
