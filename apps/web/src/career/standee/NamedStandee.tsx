import type { ComponentProps } from "react";
import { findStandeeShape } from "@/career/standee/findStandeeShape";
import { Standee } from "@/career/standee/Standee";
import { useStandeeTexture } from "@/career/standee/useStandeeTexture";

type Props = Omit<ComponentProps<typeof Standee>, "shape" | "texture"> & { name: string };

export function NamedStandee({ name, ...standee }: Props) {
  const shape = findStandeeShape(name);
  const texture = useStandeeTexture(name);
  return shape && texture ? <Standee {...standee} shape={shape} texture={texture} /> : null;
}
