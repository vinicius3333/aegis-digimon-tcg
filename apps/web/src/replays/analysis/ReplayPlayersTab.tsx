import { useMemo, useState } from "react";
import type { MatchReplay } from "@aegis/shared/replays";
import type { Seat } from "@aegis/shared/schema/enums";
import { SegmentedControl } from "@/customCards/components/SegmentedControl";
import { cardName } from "@/design/theme";
import { HelpTip } from "@/design/HelpTip";
import { LogCardThumbnail } from "@/game/log/LogCardThumbnail";
import { useTranslation } from "@/i18n/useTranslation";
import type { TranslationKey } from "@/i18n/translationTypes";
import {
  buildReplayPlayerReports,
  type ReplayDrawnCard,
  type ReplayPlayerStats,
} from "@/replays/analysis/buildReplayPlayerReports";

type Props = { replay: MatchReplay; onSeek: (index: number) => void };
type CardListProps = { cards: readonly ReplayDrawnCard[] };

const STAT_ROWS: readonly { key: keyof ReplayPlayerStats; label: TranslationKey; help: TranslationKey }[] = [
  { key: "cardsPlayed", label: "replayAnalysis.stats.cardsPlayed", help: "replayAnalysis.statsHelp.cardsPlayed" },
  { key: "digivolutions", label: "replayAnalysis.stats.digivolutions", help: "replayAnalysis.statsHelp.digivolutions" },
  { key: "memorySpent", label: "replayAnalysis.stats.memorySpent", help: "replayAnalysis.statsHelp.memorySpent" },
  { key: "effects", label: "replayAnalysis.stats.effects", help: "replayAnalysis.statsHelp.effects" },
  { key: "attacks", label: "replayAnalysis.stats.attacks", help: "replayAnalysis.statsHelp.attacks" },
  {
    key: "securityChecks",
    label: "replayAnalysis.stats.securityChecks",
    help: "replayAnalysis.statsHelp.securityChecks",
  },
  { key: "blocks", label: "replayAnalysis.stats.blocks", help: "replayAnalysis.statsHelp.blocks" },
  { key: "lostInBattle", label: "replayAnalysis.stats.lostInBattle", help: "replayAnalysis.statsHelp.lostInBattle" },
  { key: "lostToEffects", label: "replayAnalysis.stats.lostToEffects", help: "replayAnalysis.statsHelp.lostToEffects" },
];
const SEATS = [0, 1] as const satisfies readonly Seat[];

function CardList({ cards }: CardListProps) {
  const { t } = useTranslation();
  return (
    <ul className="replay-analysis__cards">
      {cards.map((card, position) => (
        <li key={position}>
          <LogCardThumbnail cardId={card.cardId} />
          <span className="aegis-sr-only">{cardName(card.cardId)}</span>
          {card.byEffect ? <small>{t("replayAnalysis.players.byEffect")}</small> : null}
        </li>
      ))}
    </ul>
  );
}

export function ReplayPlayersTab({ replay, onSeek }: Props) {
  const { t } = useTranslation();
  const reports = useMemo(() => buildReplayPlayerReports({ replay }), [replay]);
  const [seat, setSeat] = useState<Seat>(0);
  const report = reports[seat];
  const asCards = (cardIds: readonly string[]) => cardIds.map((cardId) => ({ cardId, byEffect: false }));

  function renderStat(key: keyof ReplayPlayerStats, entry: Seat) {
    const value = reports[entry].stats[key];
    return <td data-leads={value > reports[entry === 0 ? 1 : 0].stats[key] || undefined}>{value}</td>;
  }

  return (
    <>
      <section className="replay-analysis__section" aria-labelledby="replay-analysis-stats">
        <h3 id="replay-analysis-stats">{t("replayAnalysis.players.stats")}</h3>
        <table className="replay-analysis__stats">
          <thead>
            <tr>
              <th scope="col">
                <span title={replay.players[0]}>{replay.players[0]}</span>
              </th>
              <th scope="col">
                <span className="aegis-sr-only">{t("replayAnalysis.players.stat")}</span>
              </th>
              <th scope="col">
                <span title={replay.players[1]}>{replay.players[1]}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {STAT_ROWS.map((row) => (
              <tr key={row.key}>
                {renderStat(row.key, 0)}
                <th scope="row">
                  <HelpTip label={t(row.label)} triggerClassName="replay-analysis__term" trigger={t(row.label)}>
                    <strong>{t(row.label)}</strong>
                    <p>{t(row.help)}</p>
                  </HelpTip>
                </th>
                {renderStat(row.key, 1)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="replay-analysis__section" aria-labelledby="replay-analysis-hands">
        <h3 id="replay-analysis-hands">{t("replayAnalysis.players.hands")}</h3>
        <SegmentedControl
          label={t("replayAnalysis.player")}
          options={SEATS.map((entry) => ({ value: String(entry), label: replay.players[entry]! }))}
          value={String(seat)}
          onChange={(value) => setSeat(value === "1" ? 1 : 0)}
        />
        <h4>{t("replayAnalysis.players.openingHand")}</h4>
        <CardList cards={asCards(report.openingHand)} />
        <p className="replay-analysis__hint">
          {t(report.redrew ? "replayAnalysis.players.redrew" : "replayAnalysis.players.kept")}
        </p>
        {report.redrew ? (
          <>
            <h4>{t("replayAnalysis.players.newHand")}</h4>
            <CardList cards={asCards(report.startingHand)} />
          </>
        ) : null}
        <h4>{t("replayAnalysis.players.draws")}</h4>
        {report.draws.length === 0 ? (
          <p className="replay-analysis__hint">{t("replayAnalysis.players.noDraws")}</p>
        ) : null}
        <ol className="replay-analysis__draws">
          {report.draws.map((draw) => (
            <li key={draw.turn}>
              <button
                type="button"
                title={t("replayAnalysis.decisionAt", { action: draw.frameIndex + 1 })}
                onClick={() => onSeek(draw.frameIndex)}
              >
                {t("replayAnalysis.players.turn", { turn: draw.turn })}
              </button>
              <CardList cards={draw.cards} />
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
