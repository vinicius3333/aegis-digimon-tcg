import type { OwnCustomSet } from "@aegis/shared/customCards/CustomSetContracts";
import { customCardsApi } from "@/customCards/api/customCardsApi";
import { artCropStorage } from "@/customCards/editor/art/artCropStorage";
import { getDraftCropKey } from "@/customCards/editor/art/getDraftCropKey";
import { getPrintedTextKey } from "@/customCards/editor/draft/getPrintedTextKey";
import { scriptDraftStorage } from "@/customCards/editor/draft/scriptDraftStorage";
import { readCardCrop } from "@/customCards/lab/workspace/readCardCrop";

export async function sortSetCards({ setId, updatedAt, cards }: OwnCustomSet): Promise<OwnCustomSet> {
  const { set, moves } = await customCardsApi.sortCards({ setId, request: { expectedUpdatedAt: updatedAt } });
  const targets = new Map(moves.map(({ from, to }) => [from, to]));
  const moved = cards.flatMap((card) => {
    const cardNumber = targets.get(card.cardNumber);
    return cardNumber === undefined
      ? []
      : [
          {
            card,
            cardNumber,
            crop: readCardCrop({ setId, card }),
            draft: scriptDraftStorage.read({ setId, cardNumber: card.cardNumber, facts: card.facts }),
          },
        ];
  });
  for (const { card } of moved) {
    scriptDraftStorage.write({ setId, cardNumber: card.cardNumber });
  }
  for (const { card, cardNumber, crop, draft } of moved) {
    if (draft) {
      scriptDraftStorage.write({ setId, cardNumber, draft: { ...draft, textKey: getPrintedTextKey(card.facts) } });
    }
    const saved = set.cards.find((candidate) => candidate.cardNumber === cardNumber);
    if (crop && saved?.artImageHash) {
      const { artImageHash, updatedAt: savedAt } = saved;
      artCropStorage.write({ hash: getDraftCropKey({ setId, cardNumber, artImageHash, updatedAt: savedAt }), crop });
    }
  }
  return set;
}
