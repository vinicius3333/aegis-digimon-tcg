import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useCountUp } from "@/career/result/useCountUp";
import { HudAmount } from "@/career/shell/HudAmount";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { profile: CareerProfile; rollDelay: number };

export function CareerWallet({ profile, rollDelay }: Props) {
  const { t, locale } = useTranslation();
  const { bits, data } = profile;
  const shownBits = useCountUp({ target: bits, name: "bits", delay: rollDelay });
  const shownData = useCountUp({ target: data, name: "data", delay: rollDelay });
  return (
    <ul className="career-window career-wallet">
      <li>
        <HudAmount
          icon="bits"
          value={shownBits.toLocaleString(locale)}
          label={t("career.bits", { count: bits.toLocaleString(locale) })}
        />
      </li>
      {data > 0 || isCareerServiceOpen({ service: CareerService.LAB.value, victories: listCareerUnlocks(profile) }) ? (
        <li>
          <HudAmount
            icon="data"
            value={shownData.toLocaleString(locale)}
            label={t("career.data", { count: data.toLocaleString(locale) })}
          />
        </li>
      ) : null}
    </ul>
  );
}
