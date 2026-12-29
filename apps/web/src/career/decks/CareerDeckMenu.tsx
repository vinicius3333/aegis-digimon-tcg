import { CareerCardFace } from "@/career/CareerCardFace";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/decks/deckControl.css";

type Entry = { id: string; name: string; mainDeck?: readonly string[]; artId?: string; ownedLabel?: string };

type Props = {
  groups: readonly { title: string; entries: readonly Entry[] }[];
  value: string;
  onChoose: (deckId: string) => void;
  onEdit?: () => void;
  onManage?: () => void;
  onClose: () => void;
};

export function CareerDeckMenu({ groups, value, onChoose, onEdit, onManage, onClose }: Props) {
  const { t } = useTranslation();
  return (
    <CareerDialog className="career-deck-menu" title={t("career.fight.change")} onClose={onClose}>
      <div onKeyDown={moveMenuFocus}>
        {groups
          .filter(({ entries }) => entries.length > 0)
          .map(({ title, entries }) => (
            <section key={title} aria-label={title}>
              <h3>{title}</h3>
              {entries.map(({ id, name, mainDeck = [], artId, ownedLabel }) => {
                const cardId = getCareerAceCardId({ cardIds: mainDeck });
                return (
                  <CareerCommand
                    key={id}
                    value={ownedLabel}
                    opensView={ownedLabel !== undefined}
                    isCurrent={id === value}
                    onClick={() => onChoose(id)}
                  >
                    {cardId ? <CareerCardFace cardId={cardId} artId={artId} decorative /> : null}
                    {name}
                  </CareerCommand>
                );
              })}
            </section>
          ))}
      </div>
      <footer>
        {onEdit ? <CareerButton onClick={onEdit}>{t("career.deck.edit")}</CareerButton> : null}
        {onManage ? <CareerButton onClick={onManage}>{t("career.decks.title")}</CareerButton> : null}
      </footer>
    </CareerDialog>
  );
}
