import { Icons } from "@/design/icons";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { name: string; onMenu: () => void };

export function DeckCardMenuButton({ name, onMenu }: Props) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="deck-card-menu-button"
      data-pad="details"
      aria-haspopup="dialog"
      aria-label={t("deck.performance.actions", { name })}
      onClick={onMenu}
    >
      <Icons.MoreVertical size={20} />
    </button>
  );
}
