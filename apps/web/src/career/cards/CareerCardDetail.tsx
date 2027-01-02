import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { getLabLockText } from "@/career/home/getLabLockText";
import { CareerCardWindow } from "@/career/cards/CareerCardWindow";
import { listCareerCardSources } from "@/career/cards/listCareerCardSources";
import { CareerCreateButton } from "@/career/lab/CareerCreateButton";
import { getCareerCreationCost } from "@/career/lab/getCareerCreationCost";
import { useCareerCrafting } from "@/career/lab/useCareerCrafting";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  cardId: string;
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: (message: string) => void;
  onClose: () => void;
};

export function CareerCardDetail({ cardId, profile, busy, run, onNotice, onClose }: Props) {
  const { t } = useTranslation();
  const { create } = useCareerCrafting({ run, onNotice });
  const copies = profile.collection.cards[cardId] ?? 0;
  const cost = getCareerCreationCost({ cardId, profile });
  const isLabOpen = isCareerServiceOpen({ service: CareerService.LAB.value, victories: listCareerUnlocks(profile) });

  const lockedText = getLabLockText({ profile, t });

  return (
    <CareerCardWindow
      cardId={cardId}
      copies={copies}
      sources={listCareerCardSources({ cardId, t, profile })}
      onClose={onClose}
    >
      {cost !== undefined && isLabOpen ? (
        <CareerCreateButton
          isMain
          cardId={cardId}
          owned={copies}
          cost={cost}
          data={profile.data}
          busy={busy}
          onCreate={(amount) => void create({ cardId, amount, owned: copies })}
        />
      ) : null}
      {cost !== undefined && !isLabOpen ? <p>{lockedText}</p> : null}
    </CareerCardWindow>
  );
}
