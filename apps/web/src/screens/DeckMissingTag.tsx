import { useTranslation } from "@/i18n/useTranslation";

type Props = { count: number };

export function DeckMissingTag({ count }: Props) {
  const { t } = useTranslation();
  return count > 0 ? (
    <em className="deck-missing-tag">
      {t("career.cards.showMissing")} <b>{count}</b>
    </em>
  ) : null;
}
