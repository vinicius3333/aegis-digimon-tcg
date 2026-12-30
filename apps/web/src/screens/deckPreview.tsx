import { DeckCardMenuButton } from "@/screens/DeckCardMenuButton";
import { DeckCopyCount } from "@/screens/DeckCopyCount";
import { DeckMissingTag } from "@/screens/DeckMissingTag";
import { getCardDisplayId } from "@/customCards/getCardDisplayId";
import { useCardTranslations } from "@/i18n/useCardTranslations";
import { getTranslatedCardName } from "@/i18n/getTranslatedCardName";
import {
  formatCopyLimit,
  getCardDefinition,
  formatCardViolation,
  formatRestrictionLabel,
  type DeckFormat,
} from "@aegis/shared";
import { CardFull } from "../design/cards";
import { useMediaQuery } from "../design/useMediaQuery";
import { ColorDot } from "../design/primitives";
import { colorKey, kindOf } from "../design/theme";
import { Icons } from "../design/icons";
import { useTranslation } from "../i18n";
import { isBetaCard } from "@/screens/isBetaCard";
import { useCardMenuGesture } from "@/screens/useCardMenuGesture";
import { sortCardIds } from "./cardSorting";
import { countDeckLevels } from "@/screens/countDeckLevels";
import { deckSectionLevel } from "@/screens/deckSectionLevel";
import { countDeckCardTypes } from "@/screens/countDeckCardTypes";
import { DeckCurveChart } from "@/screens/DeckCurveChart";
import { setDeckBuilderPreferences, useDeckBuilderPreferences, type DeckView } from "./deckBuilderPreferences";
import "./deckBuilder.css";

type CountMap = Record<string, number>;

const GRID_CARD_WIDTH = 92;
const LIST_ART_WIDTH = 40;
const COMPACT_CARD_WIDTH = 112;

/** Grid or list, saved as a deck builder preference. */
export function useDeckView() {
  const { deckView: view } = useDeckBuilderPreferences();
  const setView = (deckView: DeckView) => setDeckBuilderPreferences({ deckView });
  return { view, setView };
}

export function DeckViewToggle({ view, onView }: { view: DeckView; onView: (view: DeckView) => void }) {
  const { t } = useTranslation();
  return (
    <div className="deck-segmented" role="group" aria-label={t("deck.viewLabel")}>
      <button
        type="button"
        aria-pressed={view === "grid"}
        aria-label={t("deck.viewGrid")}
        title={t("deck.viewGrid")}
        onClick={() => onView("grid")}
      >
        <Icons.LayoutGrid size={14} />
      </button>
      <button
        type="button"
        aria-pressed={view === "list"}
        aria-label={t("deck.viewList")}
        title={t("deck.viewList")}
        onClick={() => onView("list")}
      >
        <Icons.List size={14} />
      </button>
    </div>
  );
}

type DeckBoundedLimits = { isAtMax: (cardId: string) => boolean; owned: CountMap; disabled: boolean };

interface DeckPreviewSectionsProps {
  view: DeckView;
  isReadOnly?: boolean;
  isCompact?: boolean;
  boundedLimits?: DeckBoundedLimits;
  onMenu?: (cardId: string) => void;
  format?: DeckFormat;
  arts?: Record<string, string[]>;
  sideDeck?: { cards: CountMap; onAdd: (cardId: string) => void; onRemove: (cardId: string) => void };
  main: CountMap;
  egg: CountMap;
  coverCardId?: string;
  pairConflictCardIds?: ReadonlySet<string>;
  onOpen: (cardId: string) => void;
  onAdd: (cardId: string) => void;
  onRemove: (cardId: string) => void;
}

interface DeckSection {
  id: string;
  label: string;
  cards: CountMap;
  cardIds: string[];
  sideDeck?: DeckPreviewSectionsProps["sideDeck"];
}

function countCards(cards: CountMap): number {
  return Object.values(cards).reduce((sum, count) => sum + count, 0);
}

/** Current-deck preview, arranged around how a player builds an evolution line. */
export function DeckPreviewSections({
  view,
  isReadOnly,
  isCompact = false,
  format = "standard",
  main,
  egg,
  sideDeck,
  arts,
  coverCardId,
  pairConflictCardIds = new Set<string>(),
  boundedLimits,
  onMenu,
  onOpen,
  onAdd,
  onRemove,
}: DeckPreviewSectionsProps) {
  const { t } = useTranslation();
  const phone = useMediaQuery("(width < 600px)");
  const smallPhone = useMediaQuery("(width < 360px)");
  const cardWidth = phone ? (smallPhone ? 96 : 112) : GRID_CARD_WIDTH;
  const byLevel = new Map<number, string[]>();
  const tamers: string[] = [];
  const options: string[] = [];
  const other: string[] = [];

  for (const cardId of Object.keys(main)) {
    const definition = getCardDefinition(cardId);
    if (!definition) {
      other.push(cardId);
      continue;
    }
    const kind = kindOf(definition);
    const level = deckSectionLevel(definition);
    if (level != null) {
      const cards = byLevel.get(level) ?? [];
      cards.push(cardId);
      byLevel.set(level, cards);
    } else if (kind === "Tamer") tamers.push(cardId);
    else if (kind === "Option") options.push(cardId);
    else other.push(cardId);
  }

  const sections: DeckSection[] = [
    {
      id: "eggs",
      label: t("deck.eggSection", { count: countCards(egg) }),
      cards: egg,
      cardIds: sortCardIds(Object.keys(egg)),
    },
    ...[...byLevel.entries()]
      .sort(([a], [b]) => a - b)
      .map(([level, cardIds]) => ({
        id: `level-${level}`,
        label: t("deck.levelSection", { level, count: countCardsFromIds(main, cardIds) }),
        cards: main,
        cardIds: sortCardIds(cardIds),
      })),
    {
      id: "tamers",
      label: t("deck.tamerSection", { count: countCardsFromIds(main, tamers) }),
      cards: main,
      cardIds: sortCardIds(tamers),
    },
    {
      id: "options",
      label: t("deck.optionSection", { count: countCardsFromIds(main, options) }),
      cards: main,
      cardIds: sortCardIds(options),
    },
    {
      id: "other",
      label: t("deck.otherSection", { count: countCardsFromIds(main, other) }),
      cards: main,
      cardIds: sortCardIds(other),
    },
  ].filter((section) => section.cardIds.length > 0);

  if (sideDeck && countCards(sideDeck.cards) > 0) {
    sections.push({
      id: "side",
      label: t("deck.side") + " · " + countCards(sideDeck.cards),
      cards: sideDeck.cards,
      sideDeck,
      cardIds: sortCardIds(Object.keys(sideDeck.cards)),
    });
  }

  if (sections.length === 0) {
    return <div className="deck-preview__empty">{t("deck.addFromPool")}</div>;
  }

  const Entry = view === "grid" ? DeckGridCard : DeckListRow;
  return (
    <div className="deck-preview" data-view={view}>
      {sections.map((section) => (
        <section key={section.id} className="deck-preview__section" aria-label={section.label}>
          <div className="deck-preview__label">{section.label}</div>
          <div className="deck-preview__cards">
            {section.cardIds.map((cardId) => (
              <Entry
                key={cardId}
                cardId={cardId}
                cardWidth={isCompact ? COMPACT_CARD_WIDTH : cardWidth}
                isCompact={isCompact}
                boundedLimits={boundedLimits}
                onMenu={onMenu ? () => onMenu(cardId) : undefined}
                isReadOnly={isReadOnly}
                format={format}
                artId={arts?.[cardId]?.[0]}
                count={section.cards[cardId]!}
                isCover={!section.sideDeck && coverCardId === cardId}
                pairConflict={!section.sideDeck && pairConflictCardIds.has(cardId)}
                onOpen={() => onOpen(cardId)}
                onAdd={() => (section.sideDeck?.onAdd ?? onAdd)(cardId)}
                onRemove={() => (section.sideDeck?.onRemove ?? onRemove)(cardId)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function countCardsFromIds(cards: CountMap, cardIds: readonly string[]): number {
  return cardIds.reduce((sum, cardId) => sum + (cards[cardId] ?? 0), 0);
}

function countMissing({ cardId, count, boundedLimits }: Pick<DeckEntryProps, "cardId" | "count" | "boundedLimits">) {
  return boundedLimits ? count - (boundedLimits.owned[cardId] ?? 0) : 0;
}

interface DeckEntryProps {
  isReadOnly?: boolean;
  isCompact?: boolean;
  boundedLimits?: DeckBoundedLimits;
  onMenu?: () => void;
  cardWidth?: number;
  cardId: string;
  format?: DeckFormat;
  artId?: string;
  count: number;
  isCover: boolean;
  pairConflict: boolean;
  onOpen: () => void;
  onAdd: () => void;
  onRemove: () => void;
}

function entryLimits(cardId: string, count: number, pairConflict: boolean, pairLabel: string, format: DeckFormat) {
  const definition = getCardDefinition(cardId)!;
  const cap = Math.min(definition.maxCountInDeck, formatCopyLimit(cardId, format));
  const banned = cap === 0 || !!formatCardViolation(cardId, format) || pairConflict;
  return {
    definition,
    banLabel: pairConflict ? pairLabel : formatRestrictionLabel(cardId, format),
    beta: isBetaCard(cardId, format),
    banned,
    addDisabled: banned || count >= cap,
  };
}

export function DeckStepper({
  name,
  count,
  addDisabled,
  removeDisabled = false,
  onAdd,
  onRemove,
}: {
  name: string;
  count: number;
  addDisabled: boolean;
  removeDisabled?: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="deck-stepper">
      <button type="button" disabled={removeDisabled} onClick={onRemove} aria-label={`${t("common.remove")} ${name}`}>
        –
      </button>
      <span aria-label={t("deck.copiesInDeck", { count })}>{count}</span>
      <button type="button" onClick={onAdd} disabled={addDisabled} aria-label={`${t("common.add")} ${name}`}>
        +
      </button>
    </div>
  );
}

type DeckEntryCopiesProps = Pick<
  DeckEntryProps,
  "cardId" | "count" | "boundedLimits" | "onMenu" | "onAdd" | "onRemove"
> & { name: string; addDisabled: boolean };

function DeckEntryCopies({
  name,
  cardId,
  count,
  addDisabled,
  boundedLimits,
  onMenu,
  onAdd,
  onRemove,
}: DeckEntryCopiesProps) {
  const stepper = (
    <DeckStepper
      name={name}
      count={count}
      addDisabled={boundedLimits ? boundedLimits.isAtMax(cardId) : addDisabled}
      removeDisabled={boundedLimits?.disabled}
      onAdd={onAdd}
      onRemove={onRemove}
    />
  );
  return onMenu ? (
    <div className="deck-card-keys">
      {stepper}
      <DeckCardMenuButton name={name} onMenu={onMenu} />
    </div>
  ) : (
    stepper
  );
}

function DeckGridCard({
  cardId,
  cardWidth = GRID_CARD_WIDTH,
  format = "standard",
  artId,
  count,
  isCover,
  pairConflict,
  boundedLimits,
  onMenu,
  isReadOnly,
  isCompact,
  onOpen,
  onAdd,
  onRemove,
}: DeckEntryProps) {
  const { t } = useTranslation();
  const translations = useCardTranslations();
  const gesture = useCardMenuGesture({ onMenu });
  if (!getCardDefinition(cardId)) return null;
  const { definition, banLabel, beta, banned, addDisabled } = entryLimits(
    cardId,
    count,
    pairConflict,
    t("deck.pairBadge"),
    format,
  );
  const name = getTranslatedCardName({ name: definition.nameEn, translations });
  const missingCount = countMissing({ cardId, count, boundedLimits });
  return (
    <div className="deck-grid-card" data-copies={Math.min(count, 3)}>
      <button
        type="button"
        className="deck-grid-card__open"
        aria-label={t("deck.openCard", { name, count })}
        onClick={onOpen}
        {...gesture}
      >
        <CardFull
          cardId={cardId}
          artId={artId}
          width={cardWidth}
          dim={missingCount === count}
          count={isCompact ? undefined : count}
        />
        {(!boundedLimits && banLabel) || beta ? (
          <span className="deck-grid-card__badges">
            {!boundedLimits && banLabel ? (
              <span className="deck-grid-card__restriction" data-tone={banned ? "danger" : "warning"}>
                {banLabel}
              </span>
            ) : null}
            {beta ? (
              <span className="deck-grid-card__restriction" data-tone="beta" title={t("beta.cardHint")}>
                {t("beta.tag")}
              </span>
            ) : null}
          </span>
        ) : null}
        {isCover ? (
          <span className="deck-grid-card__cover" title={t("deck.coverCard")}>
            <Icons.Star size={11} />
          </span>
        ) : null}
      </button>
      <DeckMissingTag count={missingCount} />
      {isReadOnly ? (
        <DeckCopyCount inDeck={count} />
      ) : (
        <DeckEntryCopies
          name={name}
          addDisabled={addDisabled}
          cardId={cardId}
          count={count}
          boundedLimits={boundedLimits}
          onMenu={onMenu}
          onAdd={onAdd}
          onRemove={onRemove}
        />
      )}
    </div>
  );
}

function DeckListRow({
  cardId,
  format = "standard",
  artId,
  count,
  isCover,
  pairConflict,
  boundedLimits,
  onMenu,
  isReadOnly,
  onOpen,
  onAdd,
  onRemove,
}: DeckEntryProps) {
  const { t } = useTranslation();
  const translations = useCardTranslations();
  const gesture = useCardMenuGesture({ onMenu });
  if (!getCardDefinition(cardId)) return null;
  const { definition, banLabel, beta, banned, addDisabled } = entryLimits(
    cardId,
    count,
    pairConflict,
    t("deck.pairBadge"),
    format,
  );
  const name = getTranslatedCardName({ name: definition.nameEn, translations });
  const missingCount = countMissing({ cardId, count, boundedLimits });
  const level = deckSectionLevel(definition);
  const typeLabel = level != null ? `Lv.${level}` : kindOf(definition);
  return (
    <div className="deck-list-row">
      <button
        type="button"
        className="deck-list-row__open"
        aria-label={t("deck.openCard", { name, count })}
        onClick={onOpen}
        {...gesture}
      >
        <span className="deck-list-row__art" aria-hidden="true">
          <CardFull cardId={cardId} artId={artId} width={LIST_ART_WIDTH} dim={missingCount === count} />
        </span>
        <span className="deck-list-row__details">
          <ColorDot color={colorKey(definition.colors[0])} size={8} />
          <span className="deck-list-row__type">{typeLabel}</span>
          <span className="deck-list-row__name">
            {name}
            {isCover ? <Icons.Star size={11} /> : null}
          </span>
          {(!boundedLimits && banLabel) || beta ? (
            <span className="deck-list-row__tags">
              {!boundedLimits && banLabel ? (
                <span className="deck-tag" data-tone={banned ? "danger" : "warning"}>
                  {banLabel}
                </span>
              ) : null}
              {beta ? (
                <span className="deck-tag" data-tone="beta" title={t("beta.cardHint")}>
                  {t("beta.tag")}
                </span>
              ) : null}
            </span>
          ) : null}
          <DeckMissingTag count={missingCount} />
          <span className="deck-list-row__id">{getCardDisplayId(cardId)}</span>
        </span>
      </button>
      {isReadOnly ? (
        <span className="deck-list-row__count" aria-hidden="true">
          ×{count}
        </span>
      ) : (
        <DeckEntryCopies
          name={name}
          addDisabled={addDisabled}
          cardId={cardId}
          count={count}
          boundedLimits={boundedLimits}
          onMenu={onMenu}
          onAdd={onAdd}
          onRemove={onRemove}
        />
      )}
    </div>
  );
}

/** Main-deck card counts by kind: Digimon, Tamer, Option. */
export function DeckKindCounts({ main }: { main: CountMap }) {
  const { t } = useTranslation();
  const counts = countDeckCardTypes({ main });
  return (
    <div className="deck-kind-counts">
      <span>
        {t("deck.kindDigimon")} <strong>{counts.Digimon}</strong>
      </span>
      <span>
        {t("deck.kindTamer")} <strong>{counts.Tamer}</strong>
      </span>
      <span>
        {t("deck.kindOption")} <strong>{counts.Option}</strong>
      </span>
      {counts.Dual > 0 ? (
        <span>
          {t("deck.kindDual")} <strong>{counts.Dual}</strong>
        </span>
      ) : null}
    </div>
  );
}

/** Evolution curve: only Digimon are represented, never play cost. */
export function DeckLevelCurve({ main, compact = false }: { main: CountMap; compact?: boolean }) {
  const { t } = useTranslation();
  const columns = countDeckLevels({ main }).map(({ level, count }) => ({
    key: String(level),
    unit: "Lv.",
    label: String(level),
    count,
  }));

  return <DeckCurveChart label={t("deck.levelCurve")} columns={columns} compact={compact} />;
}
