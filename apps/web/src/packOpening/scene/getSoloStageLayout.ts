import { CARD_DIMENSIONS } from "@/design/webglCard/cardDimensions";
import { getStageLayout, type StageLayout } from "@/packOpening/scene/getStageLayout";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";
import { soloPackShare } from "@/packOpening/scene/soloPackShare";

type Params = { aspect: number; cardCount: number };

const HALF_VIEW_TANGENT = Math.tan((20 * Math.PI) / 180);
const PACK_DEPTH = 2.2;
const PACK_PULL_BACK = 0.87;
const STACK_DROP = 1.3;
const FOCUS_DEPTH = 3.4;
const FOCUS_SHARE = 0.92;
const FAN_CARD_SHARE = 0.6;

export function getSoloStageLayout({ aspect, cardCount }: Params): StageLayout {
  const layout = getStageLayout({ aspect, cardCount });
  const [, cameraHeight, cameraDepth] = layout.cameraPosition;
  const [, targetHeight] = layout.cameraTarget;

  function getHeightAt(depth: number): number {
    return 2 * HALF_VIEW_TANGENT * (cameraDepth - depth);
  }

  function getCenterAt(depth: number): number {
    return targetHeight + ((cameraHeight - targetHeight) * depth) / cameraDepth;
  }

  const packRoom = getHeightAt(PACK_DEPTH);
  const focusRoom = getHeightAt(FOCUS_DEPTH);
  const restScale = Math.min(
    (soloPackShare.height * packRoom) / PACK_SHAPE.height,
    (soloPackShare.width * packRoom * aspect) / PACK_SHAPE.width,
  );
  const packCenter: [number, number, number] = [0, getCenterAt(PACK_DEPTH), PACK_DEPTH];
  const passedCard: [number, number, number] = [-packRoom * (aspect + 1), getCenterAt(FOCUS_DEPTH), PACK_DEPTH];
  return {
    ...layout,
    carousel: { center: packCenter, radiusX: 0, radiusZ: 0 },
    packScale: restScale * PACK_PULL_BACK,
    restScale,
    fanReach: Math.min(1.25, 0.18 * packRoom * aspect),
    chargePosition: packCenter,
    cardSlots: Array.from({ length: cardCount }, () => passedCard),
    cardScale: restScale * FAN_CARD_SHARE,
    focusPosition: [0, getCenterAt(FOCUS_DEPTH), FOCUS_DEPTH],
    focusScale:
      FOCUS_SHARE * Math.min(focusRoom / CARD_DIMENSIONS.height, (focusRoom * aspect) / CARD_DIMENSIONS.width),
    stackPosition: [0, getCenterAt(PACK_DEPTH) - packRoom * STACK_DROP, PACK_DEPTH],
  };
}
