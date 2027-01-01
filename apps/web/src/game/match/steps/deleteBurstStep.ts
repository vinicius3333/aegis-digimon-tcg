import { waitForStackStrips } from "../stackStripBarrier";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { Seat } from "@aegis/shared";
import { DELETE_BURST_SIZE } from "../constants";
import type { DeleteBurst, MatchCueAnchors } from "../types";
import { burstColorFor } from "../../showcases";
import { TIMINGS } from "../../timings";
import type { AnimationQueue, AnimationStep } from "../../animationQueue";
import {
  CONSEQUENCE_GATE_MAX_MS,
  createPresentationGate,
  waitForGate,
  type DeletionReadyAt,
  type PresentationGate,
} from "../presentationGate";
import { startRemoval, waitForRemovalTurn, type RemovalTurn } from "../removalChain";
import { waitForCombatImpactClock, waitForCombatLanded } from "../present/combatImpactClock";
import { waitForFieldShatterClock } from "../../fieldShatter";

/**
 * The burst left where a deleted permanent stood. The board has already dropped the
 * permanent by the time the deletion is narrated, so the position comes from the last
 * measurement the caller kept, by permanent id or by the id of the card that sat on top;
 * with no measurement there is nowhere to draw it.
 *
 * The caller may be holding the permanent on the board for this step; every exit hands it
 * back, and the live path does so at the instant the shards take over from the card.
 */
export function deleteBurstStep({
  queue,
  anchors,
  key,
  deletionReadyAtRef,
  setDeleteBursts,
  releaseHeldDeletion,
  beginHeldDeletion,
  anchorId,
  delayMs = 0,
  metadataCardId,
  metadataArtId,
  metadataSeat,
  metadataInstanceId,
  effectDeletion = false,
  blowKey,
  securityBlowRef,
  causingEffectGate,
  stateVersion,
  causedByOption = false,
  removal,
  readBeforeBreak = true,
  fieldImpact = false,
  combatLanded,
}: {
  queue: AnimationQueue;
  anchors: MatchCueAnchors;
  key: number;
  deletionReadyAtRef: MutableRefObject<Map<string, DeletionReadyAt>>;
  setDeleteBursts: Dispatch<SetStateAction<readonly DeleteBurst[]>>;
  releaseHeldDeletion: () => void;
  /** Keep an omitted physical face registered until the paced board catches up. */
  beginHeldDeletion?: () => void;
  anchorId: string;
  delayMs?: number;
  metadataCardId?: string;
  metadataArtId?: string;
  metadataSeat?: Seat;
  metadataInstanceId?: string;
  effectDeletion?: boolean;
  /** The security battle this deletion belongs to, if any; its blow gates the shatter. */
  blowKey?: number;
  securityBlowRef: MutableRefObject<{ key: number; landed: boolean; gate: PresentationGate } | null>;
  /** The clause that caused this deletion, which is read out before the card breaks. */
  causingEffectGate: PresentationGate | null;
  stateVersion?: number;
  causedByOption?: boolean;
  /**
   * This card's place in the run of cards one effect takes off the field. One that follows
   * another waits its turn instead of a reading beat of its own: the first already had it.
   * The caller releases the link if the step never runs.
   */
  removal?: RemovalTurn;
  /**
   * Whether the causing clause gets its readable beat before the card breaks. A ＜Delay＞
   * Option's gate opens on its own glow, before any clause is on screen, so it breaks at once.
   */
  readBeforeBreak?: boolean;
  /** Match the painted field impact before replacing its held face with shards. */
  fieldImpact?: boolean;
  /** The battle blow this loser takes; it may still be queued behind an earlier blow. */
  combatLanded?: PresentationGate;
}): AnimationStep | null {
  const center = anchors.permanentCenter?.(anchorId);
  const isArriving = queue.hasPendingStep((step) => step.arrivingPermanentId === anchorId);
  if (!center && !isArriving) return null;
  // The reference client shatters the card's own art rather than swapping it for
  // a generic puff, so the burst carries whichever card was standing there.
  const cardId = metadataCardId ?? anchors.permanentCardId?.(anchorId);
  const shattered = createPresentationGate();
  const started = createPresentationGate();
  if (cardId && metadataSeat !== undefined) {
    const now = Date.now();
    deletionReadyAtRef.current.set(`${metadataSeat}:${cardId}`, {
      readyAt: now + delayMs + TIMINGS.deletionBurst,
      stateVersion,
      causedByOption,
      instanceId: metadataInstanceId,
      started,
      shattered,
    });
  }
  const burst: DeleteBurst = {
    key,
    x: (center?.x ?? 0) - DELETE_BURST_SIZE / 2,
    y: (center?.y ?? 0) - DELETE_BURST_SIZE / 2,
    ...(effectDeletion ? { effectDeletion: true } : {}),
    ...(cardId ? { cardId, color: burstColorFor(cardId) } : {}),
    ...(metadataArtId ? { artId: metadataArtId } : {}),
  };
  const leaveUnshown = () => {
    if (removal) startRemoval(removal);
    releaseHeldDeletion();
    started.release();
    shattered.release();
  };
  return {
    id: `delete-burst-${key}`,
    // Several permanents can be deleted by one resolution, so each burst runs on its
    // own track instead of queueing behind the others.
    track: `deleteBurst-${key}`,
    onDiscard: leaveUnshown,
    async run(context) {
      if (context.mode !== "live") return leaveUnshown();
      // The clause that did the deleting is still being read out, so once it is on screen
      // it gets one readable beat before the card it names breaks. A clause read out long
      // before this step began — the server took its time — has had its beat already.
      const clauseUnread =
        readBeforeBreak &&
        effectDeletion &&
        removal?.previous === undefined &&
        causingEffectGate !== null &&
        !causingEffectGate.open;
      let clauseShownAt = Date.now();
      // A permanent beaten in battle takes the blow before it breaks.
      await Promise.all([
        waitForGate(causingEffectGate, context, CONSEQUENCE_GATE_MAX_MS, "deleteBurst/causingEffect").then(() => {
          clauseShownAt = Date.now();
        }),
        delayMs > 0 ? context.wait(delayMs) : Promise.resolve(),
      ]);
      if (context.cancelled) return leaveUnshown();
      if (clauseUnread) await context.wait(Math.max(0, clauseShownAt + TIMINGS.effectAnnounce - Date.now()));
      if (context.cancelled) return leaveUnshown();
      // A security battle's blow has no duration to wait out: its scene runs as long as
      // the check takes. Wait on its gate instead, under the dock's ceiling, so a close
      // that never comes cannot hold the shatter for good. This runs on the burst's own
      // track, so nothing on centre stage is waiting behind it.
      if (blowKey !== undefined) {
        const blow = securityBlowRef.current;
        if (blow !== null && blow.key === blowKey)
          await waitForGate(blow.gate, context, TIMINGS.securityDockMax, "deleteBurst/securityBlow");
      }
      if (context.cancelled) return leaveUnshown();
      await waitForStackStrips({ queue, context, throughKey: key, permanentId: anchorId });
      if (combatLanded) await waitForCombatLanded(combatLanded, context);
      if (fieldImpact) await waitForCombatImpactClock([anchorId], context);
      if (context.cancelled) return leaveUnshown();
      if (removal) await waitForRemovalTurn(removal, context);
      if (context.cancelled) return leaveUnshown();
      const spot = center ?? anchors.permanentCenter?.(anchorId);
      const face = anchors.permanentFace?.(anchorId) ?? (spot && { ...spot, width: 72, height: 101, angle: 0 });
      if (!face) return leaveUnshown();
      burst.face = face;
      burst.x = face.x - face.width / 2;
      burst.y = face.y - face.height / 2;
      let lightOwnsCleanup = false;
      const cleanup = () => setDeleteBursts((bursts) => bursts.filter((candidate) => candidate.key !== key));
      try {
        // The shards take over from the card in the same commit, so the slot is never empty.
        (beginHeldDeletion ?? releaseHeldDeletion)();
        setDeleteBursts((bursts) => [...bursts, burst]);
        started.release();
        if (removal) startRemoval(removal);
        await context.wait(TIMINGS.deletionBurst);
        await waitForFieldShatterClock(anchors.board.current, key, context);
        shattered.release();
        // The particles outlive the fractured card in their own, non-blocking track.
        if (!context.cancelled && !context.skipping && context.mode === "live") {
          queue.enqueue({
            id: `delete-light-${key}`,
            track: `deleteLight-${key}`,
            holdsBoard: false,
            blocksDecision: false,
            onDiscard: cleanup,
            async run(lightContext) {
              try {
                if (lightContext.mode === "live" && !lightContext.cancelled) {
                  await lightContext.wait(Math.max(0, TIMINGS.cardBurst - TIMINGS.deletionBurst));
                  await waitForFieldShatterClock(anchors.board.current, key, lightContext, true);
                }
              } finally {
                cleanup();
              }
            },
          });
          lightOwnsCleanup = true;
        }
      } finally {
        shattered.release();
        if (!lightOwnsCleanup) cleanup();
      }
    },
  };
}
