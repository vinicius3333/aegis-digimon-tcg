import { useEffect, useState } from "react";
import type { CareerMatchSummary } from "@/career/result/CareerMatchSummary";
import { playSound } from "@/design/sound";
import { getResultStats } from "@/game/screen/layout/getResultStats";
import { useTranslation } from "@/i18n/useTranslation";
import { downloadReplay, replayBlob, type ReadyReplay } from "@/replays/files";
import { replayPath } from "@/replays/library";
import { findLocalReplay, localReplayFile } from "@/replays/local";
import "@/career/result/matchFacts.css";

type Props = { summary: CareerMatchSummary };

export function CareerMatchFacts({ summary }: Props) {
  const { t } = useTranslation();
  const { ownDeckName, opponentDeckName, replayId } = summary;
  const [replay, setReplay] = useState<ReadyReplay>();

  useEffect(() => {
    if (!replayId) {
      return undefined;
    }
    let isActive = true;
    void findLocalReplay(replayId).then((entry) => {
      if (isActive && entry) {
        setReplay(localReplayFile(entry));
      }
    });
    return () => {
      isActive = false;
    };
  }, [replayId]);

  return (
    <>
      {ownDeckName ? (
        <li>
          {t("profile.filter.deck")}
          <strong>{ownDeckName}</strong>
        </li>
      ) : null}
      {opponentDeckName ? (
        <li>
          {t("overlay.opponentDeck")}
          <strong>{opponentDeckName}</strong>
        </li>
      ) : null}
      <li>
        <dl className="career-match-stats">
          {getResultStats({ ...summary, spectating: false, t }).map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </li>
      {replay ? (
        <li className="career-match-replay">
          {t("profile.column.replay")}
          <a className="career-chip-button" href={replayPath(replay.summary.id)}>
            {t("replay.prompt.watch")}
          </a>
          <button
            type="button"
            className="career-chip-button"
            onClick={() => {
              playSound("nav");
              downloadReplay(replay, replayBlob(replay));
            }}
          >
            {t("replay.prompt.download")}
          </button>
        </li>
      ) : null}
    </>
  );
}
