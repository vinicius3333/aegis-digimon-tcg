import type { BufferGeometry } from "three";
import { PackPiece } from "@/packOpening/scene/PackPiece";
import { buildPackSheetGeometry } from "@/packOpening/scene/buildPackSheetGeometry";

export interface PackSheets {
  stripFront: BufferGeometry;
  stripBack: BufferGeometry;
  bodyFront: BufferGeometry;
  bodyBack: BufferGeometry;
}

export function buildPackSheets(): PackSheets {
  return {
    stripFront: buildPackSheetGeometry({ piece: PackPiece.STRIP.value, facing: 1 }),
    stripBack: buildPackSheetGeometry({ piece: PackPiece.STRIP.value, facing: -1 }),
    bodyFront: buildPackSheetGeometry({ piece: PackPiece.BODY.value, facing: 1 }),
    bodyBack: buildPackSheetGeometry({ piece: PackPiece.BODY.value, facing: -1 }),
  };
}
