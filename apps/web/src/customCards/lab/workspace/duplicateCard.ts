import type { CustomSetCard } from "@aegis/shared/customCards/CustomSetContracts";
import { CustomCardsError } from "@aegis/shared/customCards/CustomCardsError";
import { CustomCardsApiError } from "@/customCards/api/CustomCardsApiError";
import { customCardsApi } from "@/customCards/api/customCardsApi";
import { artCropStorage } from "@/customCards/editor/art/artCropStorage";
import { getDraftCropKey } from "@/customCards/editor/art/getDraftCropKey";
import { getNextCardNumber } from "@/customCards/editor/draft/getNextCardNumber";
import { getPrintedTextKey } from "@/customCards/editor/draft/getPrintedTextKey";
import { scriptDraftStorage } from "@/customCards/editor/draft/scriptDraftStorage";
import { getCopyName } from "@/customCards/lab/workspace/getCopyName";

type Params = { setId: string; card: CustomSetCard };

export async function duplicateCard({ setId, card }: Params): Promise<CustomSetCard> {
  const { facts, artMode, artImageHash, faceImageHash, script } = card;
  const set = await customCardsApi.getMySet({ setId });
  const cardNumber = getNextCardNumber(set);
  if (cardNumber === undefined) {
    throw new CustomCardsApiError({ status: 409, response: { error: CustomCardsError.LIMIT_REACHED.value } });
  }
  const copy = await customCardsApi.putCard({
    setId,
    cardNumber,
    request: {
      expectedUpdatedAt: null,
      facts: facts.isToken ? { ...facts, name: getCopyName({ name: facts.name, cards: set.cards }) } : facts,
      artMode,
      artImageHash,
      faceImageHash: null,
      script,
    },
  });
  const draft = scriptDraftStorage.read({ setId, cardNumber: card.cardNumber, facts });
  if (draft) {
    scriptDraftStorage.write({ setId, cardNumber, draft: { ...draft, textKey: getPrintedTextKey(facts) } });
  }
  if (artImageHash) {
    const source = { setId, cardNumber: card.cardNumber, artImageHash, updatedAt: card.updatedAt };
    const crop = artCropStorage.read(faceImageHash ?? getDraftCropKey(source));
    if (crop) {
      artCropStorage.write({ hash: getDraftCropKey({ ...source, cardNumber, updatedAt: copy.updatedAt }), crop });
    }
  }
  return copy;
}
