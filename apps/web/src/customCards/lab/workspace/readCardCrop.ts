import type { CustomSetCard } from "@aegis/shared/customCards/CustomSetContracts";
import { artCropStorage } from "@/customCards/editor/art/artCropStorage";
import { getDraftCropKey } from "@/customCards/editor/art/getDraftCropKey";
import type { CustomCardArtCrop } from "@/customCards/face/CustomCardArtCrop";

type Params = { setId: string; card: CustomSetCard };

export function readCardCrop({
  setId,
  card: { artImageHash, faceImageHash, cardNumber, updatedAt },
}: Params): CustomCardArtCrop | undefined {
  return artImageHash
    ? artCropStorage.read(faceImageHash ?? getDraftCropKey({ setId, cardNumber, artImageHash, updatedAt }))
    : undefined;
}
