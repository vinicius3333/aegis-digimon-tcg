import { CustomCardArtMode } from "@aegis/shared/customCards/CustomCardArtMode";
import type { OwnCustomSet } from "@aegis/shared/customCards/CustomSetContracts";
import { listSortedCustomCardMoves } from "@aegis/shared/customCards/listSortedCustomCardMoves";
import { SheetDialog } from "@/customCards/components/SheetDialog";
import { ActionError } from "@/customCards/lab/shared/ActionError";
import { useAction } from "@/customCards/lab/shared/useAction";
import { readCardCrop } from "@/customCards/lab/workspace/readCardCrop";
import { sortSetCards } from "@/customCards/lab/workspace/sortSetCards";
import { Alert, Button } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { set: OwnCustomSet; onSorted: (set: OwnCustomSet) => void; onClose: () => void };

export function SortCardsDialog({ set, onSorted, onClose }: Props) {
  const { t } = useTranslation();
  const { isPending, error, run } = useAction();
  const { setId, cards } = set;
  const movedNumbers = new Set(listSortedCustomCardMoves(cards).map(({ from }) => from));
  const unframedCount = cards.filter(
    (card) =>
      movedNumbers.has(card.cardNumber) &&
      card.artMode !== CustomCardArtMode.NONE.value &&
      !readCardCrop({ setId, card }),
  ).length;
  return (
    <SheetDialog
      size="small"
      title={t("cardLab.sortCards.title")}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("customCards.action.cancel")}
          </Button>
          <Button disabled={isPending} onClick={() => void run(async () => onSorted(await sortSetCards(set)))}>
            {t("cardLab.sortCards.action")}
          </Button>
        </>
      }
    >
      <p>{t("cardLab.sortCards.body")}</p>
      {unframedCount === 0 ? null : (
        <Alert tone="warning">{t("cardLab.sortCards.unframed", { count: unframedCount })}</Alert>
      )}
      <ActionError error={error} />
    </SheetDialog>
  );
}
