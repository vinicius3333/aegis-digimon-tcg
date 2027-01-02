import type { CareerSummary } from "@aegis/shared/career/CareerContracts";
import type { ReactNode } from "react";
import { getCareerMissionText } from "@/career/getCareerMissionText";
import { HudIcon } from "@/career/shell/HudIcon";
import type { HudIconName } from "@/career/shell/HudIconName";
import { getNearestCareerMission } from "@/home/getNearestCareerMission";
import { HomeCareerItem } from "@/home/HomeCareerItem";
import { useTranslation } from "@/i18n/useTranslation";

const ICON_SIZE = 22;

type Props = { summary: CareerSummary; items: readonly HomeCareerItem[]; onOpenBoosters: () => void };

type FactProps = { icon: HudIconName; value: string; unit: string };

function Fact({ icon, value, unit }: FactProps) {
  return (
    <span className="home-career-fact" aria-hidden="true">
      <HudIcon name={icon} size={ICON_SIZE} />
      <span>
        <b>{value}</b>
        <small>{unit}</small>
      </span>
    </span>
  );
}

export function HomeCareerItems({ summary, items, onOpenBoosters }: Props) {
  const { t, locale } = useTranslation();
  const { packCount, missions, bits, data } = summary;

  function renderBoosters(): ReactNode {
    const count = packCount.toLocaleString(locale);
    return packCount > 0 ? (
      <button type="button" aria-label={`${t("career.result.packs")}: ${count}`} onClick={onOpenBoosters}>
        <Fact icon="booster" value={count} unit={t("home.booster.open")} />
      </button>
    ) : null;
  }

  function renderMission(): ReactNode {
    const nearest = getNearestCareerMission({ missions });
    if (!nearest) {
      return null;
    }
    const { mission, progress } = nearest;
    const status = t("career.mission.progress", { progress, target: mission.target });
    const reward = t("career.mission.paid", { bits: mission.bits });
    return (
      <>
        <span className="aegis-sr-only">{`${getCareerMissionText({ mission: mission.value, t })}: ${status}, ${reward}`}</span>
        <Fact icon="missions" value={status} unit={reward} />
      </>
    );
  }

  function renderBalance(): ReactNode {
    const bitsText = bits.toLocaleString(locale);
    const dataText = data.toLocaleString(locale);
    return (
      <>
        <span className="aegis-sr-only">
          {`${t("career.bits", { count: bitsText })}, ${t("career.data", { count: dataText })}`}
        </span>
        <span className="home-career-fact" aria-hidden="true">
          <HudIcon name="bits" size={ICON_SIZE} />
          <b>{bitsText}</b>
          <HudIcon name="data" size={ICON_SIZE} />
          <b>{dataText}</b>
        </span>
      </>
    );
  }

  const renderers: Record<HomeCareerItem, () => ReactNode> = {
    [HomeCareerItem.BOOSTERS.value]: renderBoosters,
    [HomeCareerItem.MISSION.value]: renderMission,
    [HomeCareerItem.BALANCE.value]: renderBalance,
  };
  const shown = items.map((item) => ({ item, content: renderers[item]() })).filter(({ content }) => content);

  return shown.length > 0 ? (
    <ul className="home-career-card__items">
      {shown.map(({ item, content }) => (
        <li key={item} data-item={item}>
          {content}
        </li>
      ))}
    </ul>
  ) : null;
}
