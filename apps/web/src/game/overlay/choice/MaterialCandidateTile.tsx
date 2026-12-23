import { CardZoomPreview } from "@/design/CardZoomPreview";
import { CardArt } from "@/game/overlay/CardArt";
import { DecisionCardNumber } from "@/game/overlay/choice/DecisionCardNumber";
import { OpenDecisionCardButton } from "@/game/overlay/choice/OpenDecisionCardButton";
import { useCardHoverPreview } from "@/game/useCardHoverPreview";

type Params = {
  cardId: string;
  artId?: string;
  accessibleName: string;
  caption: string;
  selected: boolean;
  disabled: boolean;
  onToggle: () => void;
};

export function MaterialCandidateTile({
  cardId,
  artId,
  accessibleName,
  caption,
  selected,
  disabled,
  onToggle,
}: Params) {
  const preview = useCardHoverPreview();
  return (
    <div className="material-prompt__tile" data-disabled={disabled || undefined} {...preview.handlers}>
      <button
        type="button"
        className="material-prompt__candidate"
        onClick={onToggle}
        disabled={disabled}
        aria-label={accessibleName}
        aria-pressed={selected}
        title={accessibleName}
        style={{
          padding: 4,
          borderRadius: 10,
          opacity: disabled ? 0.45 : 1,
          filter: disabled ? "grayscale(0.6)" : "none",
          background: selected ? "var(--ds-accent-soft)" : "var(--ds-fill)",
          border: `2px solid ${selected ? "var(--ds-accent)" : "transparent"}`,
          transition: "background 100ms, border-color 100ms",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 3,
        }}
      >
        <CardArt cardId={cardId} artId={artId} width={72} />
        <DecisionCardNumber cardId={cardId} />
        <span
          style={{
            fontSize: 9.5,
            fontWeight: 600,
            color: selected ? "var(--ds-accent)" : "var(--ds-text-3)",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {caption}
        </span>
      </button>
      <OpenDecisionCardButton cardId={cardId} artId={artId} />
      {preview.point ? (
        <CardZoomPreview
          cardId={cardId}
          artId={artId}
          x={preview.point.x}
          y={preview.point.y}
          fallbackIndex={0}
          width={300}
        />
      ) : null}
    </div>
  );
}
