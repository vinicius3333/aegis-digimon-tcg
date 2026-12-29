import { useState } from "react";
import { careerApi } from "@/career/careerApi";
import { Icons } from "@/design/icons";
import { Alert, Button, Dialog, IconButton, Switch } from "@/design/primitives";
import { HomeCareerCardImage } from "@/home/HomeCareerCardImage";
import type { HomeCareerCardChoices } from "@/home/homeCareerCardPreference";
import { HomeCareerItem } from "@/home/HomeCareerItem";
import { useTranslation } from "@/i18n/useTranslation";
import { DeckCoverPicker } from "@/screens/DeckCoverPicker";

const NO_ARTS = {};

type Props = {
  choices: HomeCareerCardChoices;
  partnerCardId: string | undefined;
  onChange: (choices: HomeCareerCardChoices) => void;
  onHide: () => void;
  onClose: () => void;
};

export function HomeCareerCustomize({ choices, partnerCardId, onChange, onHide, onClose }: Props) {
  const { t } = useTranslation();
  const [ownedIds, setOwnedIds] = useState<string[]>();
  const [isLoading, setIsLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const { items, cardId = partnerCardId } = choices;

  async function openPicker() {
    setIsLoading(true);
    setHasFailed(false);
    try {
      const { profile } = await careerApi.load();
      const owned = Object.entries(profile?.collection.cards ?? {}).flatMap(([id, count]) => (count > 0 ? [id] : []));
      owned.sort();
      setOwnedIds(partnerCardId ? [partnerCardId, ...owned] : owned);
    } catch {
      setHasFailed(true);
    } finally {
      setIsLoading(false);
    }
  }

  function chooseCard(chosenId: string) {
    onChange({ items, cardId: chosenId === partnerCardId ? undefined : chosenId });
    setOwnedIds(undefined);
  }

  return (
    <>
      <Dialog className="home-career-customize" labelledBy="home-career-customize-title" onClose={onClose}>
        <header>
          <h2 id="home-career-customize-title">{t("career.home.customize")}</h2>
          <IconButton variant="ghost" size="sm" label={t("common.close")} onClick={onClose}>
            <Icons.X size={18} />
          </IconButton>
        </header>
        <div className="home-career-customize__art">
          {cardId ? <HomeCareerCardImage key={cardId} className="home-career-card__art" cardId={cardId} /> : null}
          <Button
            variant="secondary"
            size="sm"
            aria-haspopup="dialog"
            disabled={isLoading}
            onClick={() => void openPicker()}
          >
            {t("career.choice.title")}
          </Button>
        </div>
        {hasFailed ? <Alert tone="danger">{t("career.error.generic")}</Alert> : null}
        {Object.values(HomeCareerItem).map(({ value, labelKey }) => (
          <Switch
            key={value}
            label={t(labelKey)}
            checked={items.includes(value)}
            onChange={(isOn) =>
              onChange({ ...choices, items: isOn ? [...items, value] : items.filter((item) => item !== value) })
            }
          />
        ))}
        <Button variant="ghost" size="sm" icon={Icons.X} onClick={onHide}>
          {t("career.home.hide")}
        </Button>
      </Dialog>
      {ownedIds ? (
        <DeckCoverPicker
          title={t("career.choice.title")}
          cardIds={ownedIds}
          coverCardId={cardId}
          arts={NO_ARTS}
          onChoose={chooseCard}
          onClose={() => setOwnedIds(undefined)}
        />
      ) : null}
    </>
  );
}
