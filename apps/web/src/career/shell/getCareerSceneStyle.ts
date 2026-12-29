import type { CSSProperties } from "react";
import { getTallStillPath } from "@/career/getTallStillPath";
import { getThemedStillPath } from "@/career/getThemedStillPath";

type Params = { image: string; isDark: boolean };
type SceneStyle = CSSProperties & { "--career-still": string; "--career-tall-still"?: string };

export function getCareerSceneStyle({ image, isDark }: Params): SceneStyle {
  const tallPath = getTallStillPath({ path: image });
  return {
    "--career-still": `url(${getThemedStillPath({ path: image, isDark })})`,
    "--career-tall-still": tallPath && `url(${getThemedStillPath({ path: tallPath, isDark })})`,
  };
}
