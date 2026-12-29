import { CareerDeckSource } from "@/career/decks/CareerDeckSource";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { onEmpty?: () => void; onChoose: (source: CareerDeckSource) => void; onClose: () => void };

export function CareerDeckStartMenu({ onEmpty, onChoose, onClose }: Props) {
  const { t } = useTranslation();
  return (
    <CareerDialog title={t("career.decks.new")} onClose={onClose}>
      <div onKeyDown={moveMenuFocus}>
        {onEmpty ? <CareerCommand onClick={onEmpty}>{t("career.decks.empty")}</CareerCommand> : null}
        {Object.values(CareerDeckSource).map(({ value, titleKey }) => (
          <CareerCommand key={value} opensView onClick={() => onChoose(value)}>
            {t(titleKey)}
          </CareerCommand>
        ))}
      </div>
    </CareerDialog>
  );
}
