import type { CareerLeague, CareerLeagueEntry, CareerState } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { useState } from "react";
import type { CareerOpeningOrder } from "@/career/boosters/CareerOpeningOrder";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerLeagueClaim } from "@/career/league/CareerLeagueClaim";
import { CareerLeagueDaysLeft } from "@/career/league/CareerLeagueDaysLeft";
import { LeagueShelf } from "@/career/league/LeagueShelf";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerTabs } from "@/career/shell/CareerTabs";
import { HudIcon } from "@/career/shell/HudIcon";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { CareerPackGrid } from "@/career/shop/CareerPackGrid";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  league: CareerLeague;
  entry: CareerLeagueEntry;
  victories: readonly string[];
  busy: boolean;
  onClaim: (order: CareerPackOrder) => Promise<CareerState | undefined>;
  onOpenPacks: (order: CareerOpeningOrder) => void;
  onBack: () => void;
};

export function CareerLeagueBoosters({ league, entry, victories, busy, onClaim, onOpenPacks, onBack }: Props) {
  const { t } = useTranslation();
  const { packs } = entry.collection;
  const held = Object.keys(packs).filter((id) => packs[id]! > 0);
  const sealed = held.reduce((sum, id) => sum + packs[id]!, 0);
  const [shelf, setShelf] = useState<LeagueShelf>(sealed ? LeagueShelf.SEALED.value : LeagueShelf.WEEKLY.value);
  const [selectedId, setSelectedId] = useState<string>();
  const productId = selectedId && held.includes(selectedId) ? selectedId : held[0];
  const maximum = productId ? Math.min(packs[productId]!, careerEconomy.boosterMaximum) : 0;
  const isClaiming = entry.packsLeft > 0 && (!sealed || shelf === LeagueShelf.WEEKLY.value);
  const sealedTab = { value: LeagueShelf.SEALED.value, label: `${t("career.league.toOpen")} · ${sealed}` };
  const weeklyTab = { value: LeagueShelf.WEEKLY.value, label: `${t("career.league.toClaim")} · ${entry.packsLeft}` };
  const activeTab = isClaiming ? weeklyTab : sealedTab;
  const hasBoth = sealed > 0 && entry.packsLeft > 0;
  const hasNextWeek = league.week < careerLeagueCalendar.weeks;

  async function claim(order: CareerPackOrder) {
    const result = await onClaim(order);
    if (result?.league.entry) {
      setSelectedId(order.productId);
      if (!result.league.entry.packsLeft) {
        setShelf(LeagueShelf.SEALED.value);
      }
    }
  }

  return (
    <section
      className="career-window career-league-packs"
      aria-label={t("career.league.boosters")}
      onKeyDown={moveMenuFocus}
    >
      <header>
        <CareerLeagueDaysLeft season={league.season} endsAt={league.endsAt} />
        <span>{t("career.league.week", { week: league.week })}</span>
      </header>
      {hasBoth ? (
        <div className="career-league-packs__tabs">
          <CareerTabs
            label={t("career.league.boosters")}
            tabs={[sealedTab, weeklyTab]}
            value={shelf}
            onChange={setShelf}
          />
        </div>
      ) : null}
      {!hasBoth && (isClaiming || productId) ? <h2>{activeTab.label}</h2> : null}
      {isClaiming ? (
        <CareerLeagueClaim league={league} entry={entry} victories={victories} busy={busy} onClaim={claim} />
      ) : null}
      {!isClaiming && productId ? (
        <>
          <div className="career-league-packs__sealed">
            <CareerPackGrid productIds={held} selectedId={productId} onSelect={setSelectedId} quantities={packs} />
          </div>
          <div className="career-desk__actions">
            {[...new Set([1, maximum])].map((amount) => (
              <CareerButton
                key={amount}
                isMain={amount === maximum}
                disabled={busy}
                label={`${t("career.shop.openMany", { count: amount })}: ${getCareerProductName(productId)}`}
                onClick={() =>
                  onOpenPacks({ productId, amount, season: league.season, scope: CareerScope.LEAGUE.value })
                }
              >
                {t("career.shop.openMany", { count: amount })}
              </CareerButton>
            ))}
          </div>
        </>
      ) : null}
      {!productId && !isClaiming ? (
        <div className="career-league-packs__empty">
          <HudIcon name="check" size={50} />
          <h2>{t("career.league.noPacks")}</h2>
          {hasNextWeek ? (
            <p>{t("career.league.nextPacks", { week: league.week + 1, count: careerEconomy.leagueWeeklyPacks })}</p>
          ) : null}
          <CareerButton isMain onClick={onBack}>
            {t("career.tab.league")}
          </CareerButton>
        </div>
      ) : null}
    </section>
  );
}
