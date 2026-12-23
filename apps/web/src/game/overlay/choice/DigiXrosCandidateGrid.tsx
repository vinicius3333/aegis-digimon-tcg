import { getCardDefinition } from "@aegis/shared";
import type { Translate } from "../../../i18n";
import { MaterialCandidateTile } from "@/game/overlay/choice/MaterialCandidateTile";
import type { DigiXrosCandidate } from "../types";

/** Stable grid of DigiXros materials; candidates that cannot extend the current pick stay visible but disabled. */
export function DigiXrosCandidateGrid({
  items,
  emptyText,
  eligibleCandidateIds,
  picks,
  pickedTrash,
  pickedUnderTamer,
  trashMax,
  underTamerMax,
  onToggle,
  t,
}: {
  items: DigiXrosCandidate[];
  emptyText: string;
  eligibleCandidateIds: Set<string>;
  picks: string[];
  pickedTrash: number;
  pickedUnderTamer: number;
  trashMax: number;
  underTamerMax: number;
  onToggle: (candidate: DigiXrosCandidate) => void;
  t: Translate;
}) {
  const zoneLabel = (zone: DigiXrosCandidate["zone"]): string => t(`overlay.zone.${zone}` as const);
  return items.length === 0 ? (
    <div style={{ padding: "14px 0", textAlign: "center", fontSize: 13, color: "var(--ds-text-off)" }}>{emptyText}</div>
  ) : (
    <div className="material-prompt__grid">
      {items.map((c) => {
        const selected = picks.includes(c.instanceId);
        const def = getCardDefinition(c.cardId);
        const accessibleName = t("overlay.xrosMaterialLabel", {
          name: def?.nameEn ?? c.cardId,
          zone: zoneLabel(c.zone),
        });
        const zoneCount = c.zone === "trash" ? pickedTrash : c.zone === "underTamer" ? pickedUnderTamer : 0;
        const zoneMax = c.zone === "trash" ? trashMax : c.zone === "underTamer" ? underTamerMax : Infinity;
        const disabled = !selected && (!eligibleCandidateIds.has(c.instanceId) || zoneCount >= zoneMax);
        return (
          <MaterialCandidateTile
            key={c.instanceId}
            cardId={c.cardId}
            artId={c.artId}
            accessibleName={accessibleName}
            caption={zoneLabel(c.zone)}
            selected={selected}
            disabled={disabled}
            onToggle={() => onToggle(c)}
          />
        );
      })}
    </div>
  );
}
