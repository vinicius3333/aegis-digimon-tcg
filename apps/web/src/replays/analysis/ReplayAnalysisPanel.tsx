import { useEffect, useMemo, useRef, useState } from "react";
import { Cpu, Hand, Layers, LayoutGrid, Shield, Trash2, Zap, type LucideIcon } from "lucide-react";
import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { ReplayDecisionQuality } from "@aegis/shared/replays/analysis/ReplayDecisionQuality";
import { ReplayAnalysisStatus } from "@aegis/shared/replays/analysis/ReplayAnalysisStatus";
import type { Seat } from "@aegis/shared/schema/enums";
import { Icons } from "@/design/icons";
import { Button } from "@/design/primitives";
import { isGameOverReason, type GameOverReason } from "@/game/gameOverSplash";
import { useTranslation } from "@/i18n/useTranslation";
import type { TranslationKey } from "@/i18n/translationTypes";
import {
  buildReplayAnalysis,
  type ReplaySeatStats,
  type ReplayTurnStats,
} from "@/replays/analysis/buildReplayAnalysis";
import { ReplayAnalysisTab } from "@/replays/analysis/ReplayAnalysisTab";
import { ReplayDecisionList } from "@/replays/analysis/ReplayDecisionList";
import { ReplayAdvantageGraph } from "@/replays/analysis/ReplayAdvantageGraph";
import { ReplayAdvantageSource } from "@/replays/analysis/ReplayAdvantageSource";
import { ReplayDecisionQualityTip } from "@/replays/analysis/ReplayDecisionQualityTip";
import { applyReplayAnalysis } from "@/replays/analysis/applyReplayAnalysis";
import { ReplayAnalysisRequest } from "@/replays/analysis/ReplayAnalysisRequest";
import { useReplayAnalysis } from "@/replays/analysis/useReplayAnalysis";
import { HelpTip } from "@/design/HelpTip";
import { ReplayPlayersTab } from "@/replays/analysis/ReplayPlayersTab";
import { ReplayChoiceReview } from "@/replays/analysis/ReplayChoiceReview";
import { findReplayMomentCard } from "@/replays/analysis/findReplayMomentCard";
import { ReplayScoreboard } from "@/replays/analysis/ReplayScoreboard";
import { LogCardThumbnail } from "@/game/log/LogCardThumbnail";
import { getReplayTurnChanges } from "@/replays/analysis/getReplayTurnChanges";
import "@/replays/analysis/replayAnalysis.css";

type Props = {
  replay: MatchReplay;
  index: number;
  onJump: (index: number) => void;
  onSeek: (index: number) => void;
  onClose: () => void;
  onShowLine: (decision: ReplayDecisionPoint) => Promise<void>;
};

type StatColumn = { key: keyof ReplaySeatStats; label: TranslationKey; help: TranslationKey; icon: LucideIcon };

const STAT_COLUMNS: readonly StatColumn[] = [
  { key: "memory", label: "replayAnalysis.stat.memory", help: "replayAnalysis.statHelp.memory", icon: Cpu },
  { key: "security", label: "replayAnalysis.stat.security", help: "replayAnalysis.statHelp.security", icon: Shield },
  { key: "board", label: "replayAnalysis.stat.board", help: "replayAnalysis.statHelp.board", icon: LayoutGrid },
  { key: "hand", label: "replayAnalysis.stat.hand", help: "replayAnalysis.statHelp.hand", icon: Hand },
  { key: "trash", label: "replayAnalysis.stat.trash", help: "replayAnalysis.statHelp.trash", icon: Trash2 },
  { key: "deck", label: "replayAnalysis.stat.deck", help: "replayAnalysis.statHelp.deck", icon: Layers },
];
const SEATS = [0, 1] as const satisfies readonly Seat[];
const REASON_KEYS = {
  security: "replayAnalysis.reason.security",
  deckOut: "replayAnalysis.reason.deckOut",
  surrender: "replayAnalysis.reason.surrender",
  effect: "replayAnalysis.reason.effect",
  timeout: "replayAnalysis.reason.timeout",
} as const satisfies Record<GameOverReason, TranslationKey>;

function getFavoredSeat(swing: number): Seat {
  return swing >= 0 ? 0 : 1;
}

const QUALITY_ORDER: readonly ReplayDecisionQuality[] = Object.values(ReplayDecisionQuality).map(
  (entry) => entry.value,
);

function findWorstQualities(replay: MatchReplay): Map<string, ReplayDecisionQuality> {
  const worst = new Map<string, ReplayDecisionQuality>();
  for (const decision of replay.decisions ?? []) {
    if (decision.quality === undefined) {
      continue;
    }
    const key = `${decision.turn}:${decision.seat}`;
    const current = worst.get(key);
    if (current === undefined || QUALITY_ORDER.indexOf(decision.quality) > QUALITY_ORDER.indexOf(current)) {
      worst.set(key, decision.quality);
    }
  }
  return worst;
}

function getEndReason(replay: MatchReplay): GameOverReason | undefined {
  const event = replay.frames
    .at(-1)
    ?.events.filter((entry) => entry.kind === "gameOver")
    .at(-1);
  if (event?.kind !== "gameOver" || !isGameOverReason(event.reason)) {
    return undefined;
  }
  return event.reason;
}

export function ReplayAnalysisPanel({ replay: recorded, index, onJump, onSeek, onClose, onShowLine }: Props) {
  const { t } = useTranslation();
  const request = useReplayAnalysis({ matchId: recorded.id, enabled: recorded.decisions === undefined });
  const result = request.report?.result;
  const replay = useMemo(
    () => (result === undefined ? recorded : applyReplayAnalysis({ replay: recorded, result })),
    [recorded, result],
  );
  const isWaitingForRatings =
    replay.decisions === undefined &&
    request.report !== undefined &&
    request.report.status !== ReplayAnalysisStatus.UNAVAILABLE.value;
  const [tab, setTab] = useState<ReplayAnalysisTab>(ReplayAnalysisTab.SUMMARY.value);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (panel.current) {
      panel.current.scrollTop = 0;
    }
  }, [tab]);
  useEffect(() => {
    panel.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest" });
  }, [index, tab]);
  const analysis = useMemo(() => buildReplayAnalysis({ replay }), [replay]);
  const worstQualities = useMemo(() => findWorstQualities(replay), [replay]);
  const formatSwing = (swing: number) =>
    analysis.source === ReplayAdvantageSource.BOT.value ? `${Math.abs(swing)}%` : String(Math.abs(swing));
  const currentTurn = analysis.turns.filter((turn) => turn.startIndex <= index).at(-1);
  const lastTurn = replay.frames.at(-1)!.state.turnCount;
  const reason = getEndReason(replay);
  const loser = replay.winnerSeat === 0 || replay.winnerSeat === 1 ? replay.players[1 - replay.winnerSeat]! : "";

  function renderSummary() {
    const winner = replay.players[replay.winnerSeat] ?? "";
    const outcome =
      replay.winnerSeat < 0
        ? t("replayAnalysis.draw", { turn: lastTurn })
        : t("replayAnalysis.result", { name: winner, turn: lastTurn });
    const result = reason === undefined ? outcome : `${outcome} ${t(REASON_KEYS[reason], { name: loser })}`;
    return (
      <>
        <ReplayScoreboard replay={replay} result={result} advantage={analysis.series[index] ?? 0.5}>
          <ReplayAdvantageGraph replay={replay} analysis={analysis} index={index} onSeek={onSeek} onJump={onJump} />
        </ReplayScoreboard>
        <ReplayChoiceReview
          replay={replay}
          onReview={(decision) => {
            onSeek(decision.frameIndex);
            setTab(ReplayAnalysisTab.DECISIONS.value);
          }}
        />
        <section className="replay-analysis__section" aria-labelledby="replay-analysis-moments">
          <h3 id="replay-analysis-moments">{t("replayAnalysis.keyMoments")}</h3>
          {analysis.keyMoments.length === 0 ? (
            <p className="replay-analysis__hint">{t("replayAnalysis.noKeyMoments")}</p>
          ) : (
            <ol className="replay-analysis__moments">{analysis.keyMoments.map(renderMoment)}</ol>
          )}
        </section>
      </>
    );
  }

  function renderMoment(moment: ReplayTurnStats) {
    const favored = getFavoredSeat(moment.swing);
    const cardId = findReplayMomentCard({ replay, moment });
    return (
      <li key={moment.turn} aria-current={currentTurn === moment ? "step" : undefined}>
        <button type="button" onClick={() => onJump(moment.peakIndex)}>
          {cardId === undefined ? <span className="play-log__card" /> : <LogCardThumbnail cardId={cardId} />}
          <span className="replay-analysis__row-text">
            <strong>{t("replayAnalysis.moment", { turn: moment.turn, name: replay.players[moment.seat]! })}</strong>
            <small className="replay-analysis__changes">
              {getReplayTurnChanges({ turn: moment, t }).map(({ seat, text }) => (
                <span key={seat} data-seat={seat} title={replay.players[seat]}>
                  <span className="aegis-sr-only">{replay.players[seat]}: </span>
                  {text}
                </span>
              ))}
            </small>
          </span>
          <span className="replay-analysis__swing" data-seat={favored}>
            <span aria-hidden="true">+{formatSwing(moment.swing)}</span>
            <span className="aegis-sr-only">
              {t("replayAnalysis.swingFor", { amount: formatSwing(moment.swing), name: replay.players[favored]! })}
            </span>
          </span>
        </button>
      </li>
    );
  }

  function renderTimeline() {
    return (
      <section className="replay-analysis__section" aria-labelledby="replay-analysis-timeline">
        <h3 id="replay-analysis-timeline" className="aegis-sr-only">
          {t("replayAnalysis.tab.timeline")}
        </h3>
        <div className="replay-analysis__players" aria-hidden="true">
          {SEATS.map((seat) => (
            <span key={seat} data-seat={seat}>
              {replay.players[seat]}
            </span>
          ))}
        </div>
        <table className="replay-analysis__table">
          <thead>
            <tr>
              <th scope="col">
                <HelpTip
                  label={t("replayAnalysis.turn")}
                  triggerClassName="replay-analysis__term"
                  trigger={t("replayAnalysis.turn")}
                >
                  <strong>{t("replayAnalysis.turn")}</strong>
                  <p>{t("replayAnalysis.timelineHelp")}</p>
                </HelpTip>
              </th>
              <th scope="col">
                <span className="aegis-sr-only">{t("replayAnalysis.player")}</span>
              </th>
              {STAT_COLUMNS.map((column) => (
                <th key={column.key} scope="col">
                  <HelpTip
                    label={t(column.label)}
                    triggerClassName="replay-analysis__column"
                    trigger={<column.icon size={16} aria-hidden="true" />}
                  >
                    <strong>{t(column.label)}</strong>
                    <p>{t(column.help)}</p>
                  </HelpTip>
                </th>
              ))}
            </tr>
          </thead>
          {analysis.turns.map((turn) => (
            <tbody
              key={turn.turn}
              data-turning-point={turn.turningPoint || undefined}
              aria-current={currentTurn === turn ? "step" : undefined}
            >
              {SEATS.map((seat) => (
                <tr key={seat} data-seat={seat}>
                  {seat === 0 ? (
                    <th scope="rowgroup" rowSpan={2}>
                      <button
                        type="button"
                        title={t("replayAnalysis.moment", { turn: turn.turn, name: replay.players[turn.seat]! })}
                        onClick={() => onSeek(turn.startIndex)}
                      >
                        {turn.turn}
                      </button>
                    </th>
                  ) : null}
                  <th scope="row" className="replay-analysis__player" data-active={turn.seat === seat || undefined}>
                    <span className="replay-analysis__seat-dot" aria-hidden="true" />
                    <span className="aegis-sr-only">{replay.players[seat]}</span>
                    {getFavoredSeat(turn.swing) === seat ? (
                      <span className="replay-analysis__turn-swing">
                        {turn.turningPoint ? (
                          <Zap size={11} role="img" aria-label={t("replayAnalysis.turningPoint")} />
                        ) : null}
                        +{formatSwing(turn.swing)}
                      </span>
                    ) : null}
                    {worstQualities.has(`${turn.turn}:${seat}`) ? (
                      <ReplayDecisionQualityTip quality={worstQualities.get(`${turn.turn}:${seat}`)!} />
                    ) : null}
                  </th>
                  {STAT_COLUMNS.map((column) => (
                    <td key={column.key} data-changed={turn.changes[seat][column.key] !== 0 || undefined}>
                      {turn.players[seat][column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </section>
    );
  }

  return (
    <aside ref={panel} id="replay-analysis" className="replay-analysis" aria-label={t("replayAnalysis.title")}>
      <header>
        <h2 className="aegis-sr-only">{t("replayAnalysis.title")}</h2>
        <div className="replay-analysis__tabs" role="tablist" aria-label={t("replayAnalysis.tabs")}>
          {Object.values(ReplayAnalysisTab).map((entry) => (
            <button
              key={entry.value}
              type="button"
              role="tab"
              id={`replay-analysis-tab-${entry.value}`}
              aria-selected={tab === entry.value}
              aria-controls="replay-analysis-tabpanel"
              onClick={() => setTab(entry.value)}
            >
              {t(entry.label)}
            </button>
          ))}
        </div>
        <Button size="sm" variant="ghost" icon={Icons.X} aria-label={t("replayAnalysis.close")} onClick={onClose} />
      </header>
      <ReplayAnalysisRequest analysis={request} />
      <div id="replay-analysis-tabpanel" role="tabpanel" aria-labelledby={`replay-analysis-tab-${tab}`}>
        {tab === ReplayAnalysisTab.SUMMARY.value ? renderSummary() : null}
        {tab === ReplayAnalysisTab.TIMELINE.value ? renderTimeline() : null}
        {tab === ReplayAnalysisTab.DECISIONS.value && !isWaitingForRatings ? (
          <ReplayDecisionList replay={replay} index={index} onSeek={onSeek} onShowLine={onShowLine} />
        ) : null}
        {tab === ReplayAnalysisTab.PLAYERS.value ? <ReplayPlayersTab replay={replay} onSeek={onSeek} /> : null}
      </div>
    </aside>
  );
}
