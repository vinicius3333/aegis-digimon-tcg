import type { DeckCards } from "@aegis/shared/decks/legality";
import type { BoundedDeckPool } from "@/screens/BoundedDeckPool";
import { HelpTip } from "@/design/HelpTip";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useCardImageLanguage } from "@/screens/cardLanguage/useCardImageLanguage";
import { findCardArtForLanguage } from "@aegis/shared/cards/findCardArtForLanguage";
/* The builder itself: a filterable pool on the left, the 50-main + 5-egg list on the
   right, and the legality counters that gate a save. */

import { useId, useMemo, useState, useEffect, useRef, type CSSProperties } from "react";
import {
  formatPairViolations,
  formatCardViolation,
  formatCopyLimit,
  deckFormat,
  type DeckFormat,
  getCardArts,
  getCardDefinition,
  resolveCardArt,
  type CardDefinition,
  sharedCardNumberCount,
  sharedCardNumberGroups,
} from "@aegis/shared";
import { Button, Field, type Screen } from "../design/primitives";
import { CoverThumb } from "../design/cards";
import { Icons } from "../design/icons";
import { Panel, SectionHeading } from "../design/surfaces";
import { useMediaQuery } from "../design/useMediaQuery";
import { CardDetailDrawer } from "./CardDetailDrawer";
import { DeckSleevePicker } from "./DeckSleevePicker";
import { DeckFormatSelector } from "./DeckFormatSelector";
import { FilterRail } from "./FilterRail";
import { useCardFilter } from "./cardFilters";
import { sortSearchResults } from "@/screens/sortSearchResults";
import {
  activeCollectionCards,
  displayCoverCard,
  dominantColor,
  parseDeckList,
  randomCoverCard,
  serializeDeckList,
  type DeckListing,
} from "../game/decks";
import {
  DeckKindCounts,
  DeckLevelCurve,
  DeckPreviewSections,
  DeckStepper,
  DeckViewToggle,
  useDeckView,
} from "./deckPreview";
import { DeckSplitHandle, DeckSplitPresets, useDeckShare } from "./DeckSplitHandle";
import { setDeckBuilderPreferences, useDeckBuilderPreferences } from "./deckBuilderPreferences";
import { DeckCoverPicker } from "@/screens/DeckCoverPicker";
import { DeckArtworkPicker } from "./DeckArtworkPicker";
import { DeckArtworkActions } from "@/screens/cardLanguage/DeckArtworkActions";
import { useTranslation } from "../i18n";
import { ColorBalance } from "./ColorBalance";
import { DeckDrawOdds } from "@/screens/deckSimulation/DeckDrawOdds";
import { DeckCostCurve } from "@/screens/DeckCostCurve";
import { DeckTypeBreakdown } from "@/screens/DeckTypeBreakdown";
import { CountChip } from "./CountChip";
import { DeckImportModal } from "./DeckTextModals";
import { DeckExportModal } from "@/screens/DeckExportModal";
import { PoolCard } from "./PoolCard";
import { DeckBoxFace } from "@/screens/DeckBoxFace";
import { DeckPoolTile } from "@/screens/DeckPoolTile";
import { CountMap, EGG_TARGET, MAIN_TARGET, expand, isEggCard, toCountMap, total } from "./deckCounts";
import { DeckSummary } from "@/screens/DeckSummary";
import "./deckBuilder.css";

const PAGE_SIZE = 60;

/* ---------------- editor ---------------- */
/** Each card's per-copy artwork, from a deck's flat copy and art lists. */
function artsByCard(deck: Pick<DeckListing, "mainDeck" | "eggDeck" | "mainDeckArts" | "eggDeckArts">) {
  const result: Record<string, string[]> = {};
  for (const [ids, choices] of [
    [deck.mainDeck, deck.mainDeckArts],
    [deck.eggDeck, deck.eggDeckArts],
  ] as const) {
    ids.forEach((id, index) => (result[id] ??= []).push(resolveCardArt(id, choices?.[index]).artId));
  }
  return result;
}

export function DeckEditor({
  deck,
  folders = [],
  onSave,
  onClose,
  onNav,
  boundedPool,
  isReadOnly = false,
}: {
  boundedPool?: BoundedDeckPool;
  isReadOnly?: boolean;
  deck: DeckListing;
  folders?: readonly string[];
  onSave: (deck: DeckListing, setActive: boolean) => void;
  onClose: () => void;
  onNav: (s: Screen) => void;
}) {
  const getCardName = useTranslatedCardName();
  const { t } = useTranslation();
  const language = useCardImageLanguage();
  const isSealed = boundedPool !== undefined && !boundedPool.constructed;
  const isOwnDeck = !boundedPool && !isReadOnly;
  const constructed = boundedPool?.constructed;
  const [chosenFormat, setFormat] = useState<DeckFormat>(() => deckFormat(deck.format));
  const format = boundedPool?.constructed?.format ?? chosenFormat;
  const ownedCopies = useMemo(
    () => toCountMap(boundedPool?.pulls.map((pull) => pull.cardId) ?? []),
    [boundedPool?.pulls],
  );
  const [main, setMain] = useState<CountMap>(() => toCountMap(deck.mainDeck));
  const [egg, setEgg] = useState<CountMap>(() => toCountMap(deck.eggDeck));
  const deckCardIds = useMemo(() => [...expand(main), ...expand(egg)], [main, egg]);
  const [isDeckView, setIsDeckView] = useState(constructed?.opensOnDeck ?? false);
  const missingCardIds = constructed?.missingCardIds;
  const boundedCardIds = constructed
    ? [...new Set(isDeckView ? deckCardIds : [...Object.keys(ownedCopies), ...constructed.missingCardIds])]
        .sort()
        .join()
    : isSealed
      ? Object.keys(ownedCopies).join()
      : undefined;
  const pool = useMemo<CardDefinition[]>(() => {
    if (isReadOnly) {
      return [];
    }
    if (boundedCardIds !== undefined) {
      return boundedCardIds
        .split(",")
        .map((cardId) => getCardDefinition(cardId))
        .filter((card): card is CardDefinition => Boolean(card && !card.isToken))
        .filter(({ cardId }) => isSealed || isDeckView || !formatCardViolation(cardId, format));
    }
    return activeCollectionCards().filter((card) => !formatCardViolation(card.cardId, format));
  }, [format, isReadOnly, isSealed, isDeckView, boundedCardIds]);
  const narrow = useMediaQuery("(width < 960px)");
  const mainTarget = isSealed ? 40 : MAIN_TARGET;
  const { deckSort } = useDeckBuilderPreferences();
  const filter = useCardFilter(pool, {
    colorFilterMode: "all",
    savedSort: { sort: deckSort, setSort: (sort) => setDeckBuilderPreferences({ deckSort: sort }) },
  });
  const [side, setSide] = useState<CountMap>(() => toCountMap(deck.sideDeck ?? []));
  const [addingToSide, setAddingToSide] = useState(false);
  const [arts, setArts] = useState<Record<string, string[]>>(() => artsByCard(deck));
  const [chosenArt, setChosenArt] = useState<Record<string, string>>({});
  const [artPickerCard, setArtPickerCard] = useState<string | null>(null);
  const [name, setName] = useState(deck.name);
  const [folder, setFolder] = useState(deck.folder ?? "");
  const folderListId = useId();
  const [coverCardId, setCoverCardId] = useState<string | undefined>(() => displayCoverCard(deck));
  const [sleeveId, setSleeveId] = useState<string | undefined>(deck.sleeveId);
  const [eggSleeveId, setEggSleeveId] = useState<string | undefined>(deck.eggSleeveId);
  const [sel, setSel] = useState<string | null>(null);
  const [menuCardId, setMenuCardId] = useState<string>();
  const [firstMissingIds] = useState(() => new Set(missingCardIds));
  const [choosingCover, setChoosingCover] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsId = useId();
  const deckBody = useRef<HTMLDivElement>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deckInfoOpen, setDeckInfoOpen] = useState(false);
  const [deckInfoExpanded, setDeckInfoExpanded] = useState(false);
  const isShort = useMediaQuery("(height <= 640px)");
  const sheet = useRef<HTMLElement>(null);
  const sheetTrigger = useRef<HTMLButtonElement>(null);
  const onSaveRef = useRef(onSave);
  const workspace = useRef<HTMLDivElement>(null);
  const deckShare = useDeckShare();
  const { view, setView } = useDeckView();

  function closeDeckInfo() {
    setDeckInfoOpen(false);
    sheetTrigger.current?.focus();
  }

  useEffect(() => {
    if (deckInfoOpen && narrow) sheet.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [deckInfoOpen, narrow]);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  const mainCount = total(main);
  const eggCount = total(egg);
  const validMain = mainCount === mainTarget;
  const shownName = name.trim() || t("deck.untitled");

  const copyLimit = (id: string): number => {
    if (boundedPool) {
      const owned = ownedCopies[id] ?? 0;
      return isSealed ? owned : Math.min(owned, formatCopyLimit(id, format));
    }
    return formatCopyLimit(id, format);
  };
  function isAtCopyLimit({ cardId, maxCountInDeck }: CardDefinition): boolean {
    const copies = main[cardId] ?? egg[cardId] ?? 0;
    if (boundedPool && copies >= (ownedCopies[cardId] ?? 0)) {
      return true;
    }
    return (
      !isSealed &&
      sharedCardNumberCount(deckCardIds, cardId) >= Math.min(maxCountInDeck, formatCopyLimit(cardId, format))
    );
  }
  const outsideFormat = boundedPool ? [] : [...new Set(deckCardIds)].filter((id) => formatCardViolation(id, format));
  function canAddSide(cardId: string) {
    const def = getCardDefinition(cardId);
    return (
      !boundedPool &&
      !!def &&
      !formatCardViolation(cardId, format) &&
      (side[cardId] ?? 0) < Math.min(def.maxCountInDeck, copyLimit(cardId))
    );
  }

  function addSide(cardId: string) {
    if (canAddSide(cardId)) {
      setSide({ ...side, [cardId]: (side[cardId] ?? 0) + 1 });
    }
  }

  function removeSide(cardId: string) {
    const next = { ...side };
    const count = next[cardId] ?? 0;
    if (count <= 1) {
      delete next[cardId];
    } else {
      next[cardId] = count - 1;
    }
    setSide(next);
  }

  const add = (cardId: string) => {
    const def = getCardDefinition(cardId);
    if (!def || boundedPool?.disabled) {
      return;
    }
    if (!isSealed && (formatCardViolation(cardId, format) || copyLimit(cardId) === 0)) {
      return;
    }
    if (!isSealed && formatPairViolations([...deckCardIds, cardId], format).length > 0) {
      return;
    }
    const eggCard = isEggCard(def);
    const map = eggCard ? egg : main;
    const cur = map[cardId] ?? 0;
    if (isAtCopyLimit(def)) {
      return;
    }
    const availableArts = boundedPool?.pulls
      .filter((pull) => pull.cardId === cardId)
      .map((pull) => pull.artId ?? pull.cardId);
    for (const art of arts[cardId] ?? []) {
      const index = availableArts?.indexOf(art) ?? -1;
      if (index >= 0) {
        availableArts?.splice(index, 1);
      }
    }
    if (eggCard && eggCount >= EGG_TARGET) {
      return;
    }
    if (boundedPool && !eggCard && mainCount >= mainTarget) {
      return;
    }
    setArts((previous) => ({
      ...previous,
      [cardId]: [
        ...(previous[cardId] ?? []),
        availableArts?.[0] ??
          resolveCardArt(cardId, chosenArt[cardId] ?? findCardArtForLanguage({ cardId, language })?.artId).artId,
      ],
    }));
    (eggCard ? setEgg : setMain)({ ...map, [cardId]: cur + 1 });
  };
  const applyArt = (cardId: string, artId: string, copy: number | "all") =>
    setArts((previous) => ({
      ...previous,
      [cardId]: (previous[cardId] ?? Array.from({ length: main[cardId] ?? egg[cardId] ?? 0 }, () => cardId)).map(
        (current, index) => (copy === "all" || index === copy ? artId : current),
      ),
    }));
  const remove = (cardId: string) => {
    const def = getCardDefinition(cardId);
    if (!def || boundedPool?.disabled) {
      return;
    }
    const eggCard = isEggCard(def);
    const map = eggCard ? egg : main;
    const cur = map[cardId] ?? 0;
    if (!cur) return;
    const next = { ...map };
    if (cur === 1) delete next[cardId];
    else next[cardId] = cur - 1;
    setArts((previous) => ({ ...previous, [cardId]: (previous[cardId] ?? []).slice(0, cur - 1) }));
    (eggCard ? setEgg : setMain)(next);
  };

  function replaceDeck({ mainDeck, eggDeck }: DeckCards) {
    setArts(artsByCard({ mainDeck: [...mainDeck], eggDeck: [...eggDeck] }));
    setMain(toCountMap(mainDeck));
    setEgg(toCountMap(eggDeck));
  }

  const banlistViolations = useMemo(() => {
    const violations: { cardId: string; count: number; cap: number }[] = [];
    if (boundedPool) {
      return violations;
    }
    for (const [cardId, count] of Object.entries(main)) {
      const cap = copyLimit(cardId);
      if (count > cap) violations.push({ cardId, count, cap });
    }
    for (const [cardId, count] of Object.entries(egg)) {
      const cap = copyLimit(cardId);
      if (count > cap) violations.push({ cardId, count, cap });
    }
    for (const [, members] of sharedCardNumberGroups(deckCardIds)) {
      if (members.length < 2) continue;
      const count = sharedCardNumberCount(deckCardIds, members[0]!);
      const cap = Math.min(...members.map(copyLimit));
      if (count > cap) violations.push({ cardId: members.join(" + "), count, cap });
    }
    return violations;
  }, [main, egg, deckCardIds, format]);

  const pairViolations = useMemo(
    () => (isSealed ? [] : formatPairViolations([...Object.keys(main), ...Object.keys(egg)], format)),
    [main, egg, format, isSealed],
  );
  const pairedCardIds = useMemo(() => new Set(pairViolations.flat()), [pairViolations]);

  function buildEditedDeck(): DeckListing {
    const mainDeck = expand(main);
    const eggDeck = expand(egg);
    return {
      ...deck,
      name: name.trim() || t("deck.untitled"),
      color: dominantColor(mainDeck, deck.color),
      mainDeck,
      eggDeck,
      sideDeck: expand(side),
      coverCardId,
      sleeveId,
      eggSleeveId,
      folder: folder.trim() || undefined,
      format,
      mainDeckArts: Object.entries(main).flatMap(([id, count]) =>
        Array.from({ length: count }, (_, i) =>
          boundedPool ? (arts[id]?.[i] ?? id) : resolveCardArt(id, arts[id]?.[i]).artId,
        ),
      ),
      eggDeckArts: Object.entries(egg).flatMap(([id, count]) =>
        Array.from({ length: count }, (_, i) =>
          boundedPool ? (arts[id]?.[i] ?? id) : resolveCardArt(id, arts[id]?.[i]).artId,
        ),
      ),
    };
  }

  function persist(setActive: boolean) {
    onSaveRef.current(buildEditedDeck(), setActive);
  }

  useEffect(() => {
    if (isReadOnly) {
      return;
    }
    persist(false);
  }, [main, egg, side, name, folder, coverCardId, sleeveId, eggSleeveId, arts, format]);

  const play = () => {
    persist(true);
    onNav("lobby");
  };

  const handleImport = (text: string) => {
    if (boundedPool) {
      return;
    }
    const result = parseDeckList(text, format);
    setArts(artsByCard(result));
    setMain(toCountMap(result.mainDeck));
    setEgg(toCountMap(result.eggDeck));
    setImporting(false);
  };

  const exportDeck = exporting ? buildEditedDeck() : undefined;

  const selectedCount = sel ? (main[sel] ?? egg[sel] ?? 0) : 0;
  const selectedDefinition = sel ? getCardDefinition(sel) : undefined;
  function isPartFull(card: CardDefinition): boolean {
    return isEggCard(card) ? eggCount >= EGG_TARGET : Boolean(boundedPool) && mainCount >= mainTarget;
  }

  function isAtMax(cardId: string) {
    const definition = getCardDefinition(cardId);
    if (!definition) {
      return true;
    }
    if (isPartFull(definition) || boundedPool?.disabled || isAtCopyLimit(definition)) {
      return true;
    }
    return (
      !isSealed &&
      (formatPairViolations([...deckCardIds, cardId], format).length > 0 ||
        !!formatCardViolation(cardId, format) ||
        pairedCardIds.has(cardId))
    );
  }
  const selectedAtMax = !sel || !selectedDefinition || isAtMax(sel);

  const [page, setPage] = useState(1);

  const sortedPool = useMemo(() => {
    const sorted = sortSearchResults({
      cards: filter.filtered,
      sort: filter.sort,
      query: filter.query,
      textOnly: filter.textOnly,
    });
    if (isDeckView || firstMissingIds.size === 0) {
      return sorted;
    }
    return [
      ...sorted.filter(({ cardId }) => !firstMissingIds.has(cardId)),
      ...sorted.filter(({ cardId }) => firstMissingIds.has(cardId)),
    ];
  }, [filter.filtered, filter.sort, filter.query, filter.textOnly, firstMissingIds, isDeckView]);

  useEffect(() => {
    setPage(1);
  }, [filter.filtered]);

  const shownPool = sortedPool.slice(0, page * PAGE_SIZE);
  const hasMorePool = shownPool.length < sortedPool.length;
  const morePoolRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const marker = morePoolRef.current;
    if (!hasMorePool || !marker) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPage((current) => current + 1);
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [hasMorePool, page]);

  function isBlockedByFullDeck(card: CardDefinition): boolean {
    return isPartFull(card) && !isAtCopyLimit(card);
  }

  function getDeckCount(card: CardDefinition): number {
    return (isEggCard(card) ? egg : main)[card.cardId] ?? 0;
  }

  function addFromPool(cardId: string) {
    const card = getCardDefinition(cardId);
    if (constructed && card && isBlockedByFullDeck(card)) {
      constructed.onFull();
      return;
    }
    add(cardId);
  }

  const Root = isOwnDeck ? "main" : "div";
  const cover = (
    <CoverThumb
      key={coverCardId}
      coverCardId={coverCardId}
      artId={coverCardId ? arts[coverCardId]?.[0] : undefined}
      sigilColor={dominantColor(expand(main))}
      sigilSize={16}
    />
  );
  const counts = (
    <div className="deck-current__counts">
      <CountChip label={t("deck.main")} count={mainCount} target={mainTarget} done={validMain} />
      <CountChip label={t("deck.egg")} count={eggCount} target={EGG_TARGET} done={eggCount === EGG_TARGET} />
    </div>
  );
  const statistics = (
    <>
      <DeckTypeBreakdown main={main} egg={egg} />
      <DeckCostCurve main={main} />
      <ColorBalance main={main} />
    </>
  );
  const filterRail = isReadOnly ? null : (
    <FilterRail filter={filter} showCostFilter showRarityFilter showSort skin={constructed?.filterSkin} />
  );
  const cardPool = isReadOnly ? null : (
    <div className="deck-card-pool">
      {!boundedPool ? <DeckFormatSelector value={format} onChange={setFormat} /> : null}
      {constructed ? null : (
        <SectionHeading
          title={t("redesign.decks.editor.pool")}
          action={
            <span className="deck-card-pool__count">
              {t("common.cards", { count: sortedPool.length.toLocaleString() })}
            </span>
          }
        />
      )}
      {!boundedPool ? (
        <div className="deck-card-pool__destination">
          <div className="deck-segmented" role="group" aria-label={t("deck.destination")}>
            <button type="button" aria-pressed={!addingToSide} onClick={() => setAddingToSide(false)}>
              {t("deck.main")} + {t("deck.egg")}
            </button>
            <button type="button" aria-pressed={addingToSide} onClick={() => setAddingToSide(true)}>
              {t("deck.side")} · {total(side)}
            </button>
          </div>
          <HelpTip label={t("deck.sideHelpTitle")}>
            <strong>{t("deck.sideHelpTitle")}</strong>
            <p>{t("deck.sideHelp")}</p>
          </HelpTip>
        </div>
      ) : null}
      {constructed ? null : (
        <p className="deck-card-pool__hint">{addingToSide ? t("deck.sideHint") : t("deck.builderHint")}</p>
      )}
      <div className="deck-card-grid" data-pad="start">
        {shownPool.map((card) => {
          const inDeck = (addingToSide ? side[card.cardId] : getDeckCount(card)) ?? 0;
          if (constructed) {
            return (
              <DeckPoolTile
                key={card.cardId}
                cardId={card.cardId}
                format={format}
                inDeck={inDeck}
                owned={ownedCopies[card.cardId] ?? 0}
                isMax={inDeck > 0 && isAtCopyLimit(card)}
                isDisabled={boundedPool.disabled}
                hasPairConflict={pairedCardIds.has(card.cardId)}
                onAdd={() => addFromPool(card.cardId)}
                onRemove={() => remove(card.cardId)}
                onMenu={() => setMenuCardId(card.cardId)}
              />
            );
          }
          const cap = Math.min(card.maxCountInDeck, copyLimit(card.cardId));
          return (
            <PoolCard
              key={card.cardId}
              cardId={card.cardId}
              format={format}
              owned={boundedPool ? ownedCopies[card.cardId] : undefined}
              showRestrictions={!isSealed}
              artId={
                isSealed
                  ? (boundedPool.pulls.find((pull) => pull.cardId === card.cardId)?.artId ?? card.cardId)
                  : undefined
              }
              disabled={boundedPool?.disabled}
              inDeck={inDeck}
              atMax={
                boundedPool
                  ? isAtMax(card.cardId)
                  : addingToSide
                    ? !canAddSide(card.cardId)
                    : sharedCardNumberCount(deckCardIds, card.cardId) >= cap
              }
              pairConflict={!addingToSide && pairedCardIds.has(card.cardId)}
              onAdd={() => (addingToSide ? addSide(card.cardId) : add(card.cardId))}
              onRemove={() => (addingToSide ? removeSide(card.cardId) : remove(card.cardId))}
              onOpen={() => {
                setSel(card.cardId);
              }}
              selected={sel === card.cardId || inDeck > 0}
            />
          );
        })}
        {shownPool.length === 0 ? <div className="deck-card-pool__empty">{t("deck.emptyPool")}</div> : null}
      </div>
      {hasMorePool ? (
        <div ref={morePoolRef} className="deck-card-pool__more">
          {t("deck.scrollForMore")}
        </div>
      ) : null}
    </div>
  );
  const detailActions =
    !sel || isReadOnly || (constructed && !ownedCopies[sel] && selectedCount === 0) ? undefined : (
      <div className="deck-drawer-actions">
        {selectedCount > 0 ? (
          <div className="deck-drawer-count">
            <span>{t("deck.inDeck")}</span>
            <DeckStepper
              name={getCardName(sel)}
              count={selectedCount}
              addDisabled={selectedAtMax}
              removeDisabled={boundedPool?.disabled}
              onAdd={() => add(sel)}
              onRemove={() => remove(sel)}
            />
          </div>
        ) : (
          <Button full icon={Icons.Plus} disabled={selectedAtMax} onClick={() => add(sel)}>
            {copyLimit(sel) === 0 ? t("common.banned") : t("deck.addToDeck")}
          </Button>
        )}
        {!boundedPool && selectedCount > 0 ? (
          <Button
            full
            variant="secondary"
            disabled={!canAddSide(sel)}
            onClick={() => {
              addSide(sel);
              remove(sel);
            }}
          >
            {t("deck.moveToSide")}
          </Button>
        ) : null}
        {!boundedPool && side[sel] ? (
          <Button
            full
            variant="secondary"
            disabled={selectedAtMax}
            onClick={() => {
              add(sel);
              removeSide(sel);
            }}
          >
            {t("deck.moveFromSide")}
          </Button>
        ) : null}
        {!boundedPool && selectedCount > 0 && getCardArts(sel).length > 1 ? (
          <Button
            full
            variant="secondary"
            icon={Icons.Palette}
            aria-label={`${getCardName(sel)} · ${t("deck.editArtwork")}`}
            onClick={() => setArtPickerCard(sel)}
          >
            {t("deck.editArtwork")}
          </Button>
        ) : null}
        {!boundedPool ? (
          <Button
            full
            variant={coverCardId === sel ? "secondary" : "ghost"}
            icon={coverCardId === sel ? Icons.Check : Icons.Star}
            onClick={() => setCoverCardId(sel)}
          >
            {coverCardId === sel ? t("deck.coverCard") : t("deck.setAsCover")}
          </Button>
        ) : null}
      </div>
    );

  return (
    <Root
      className="deck-builder-page"
      data-bounded={Boolean(boundedPool)}
      data-constructed={constructed ? true : undefined}
      data-pool={constructed && isDeckView ? "deck" : undefined}
      data-read-only={isReadOnly || undefined}
    >
      {importing && !boundedPool ? (
        <DeckImportModal onImport={handleImport} onClose={() => setImporting(false)} />
      ) : null}
      {exportDeck && !boundedPool ? (
        <DeckExportModal text={serializeDeckList(exportDeck)} deck={exportDeck} onClose={() => setExporting(false)} />
      ) : null}
      {isOwnDeck ? (
        <div className="deck-builder-top">
          <button type="button" className="deck-builder-crumb" onClick={onClose}>
            <Icons.ChevronLeft size={16} />
            {t("deck.title")}
          </button>
        </div>
      ) : null}
      {constructed?.notice}
      <div className="deck-builder-body">
        {constructed && narrow ? null : filterRail}

        <div className="deck-workspace" ref={workspace} style={constructed ? undefined : deckShare.style}>
          {constructed ? (
            <div className="deck-pool-panel">
              <div className="deck-builder-tools">
                <div
                  className="deck-segmented"
                  data-pad="tabs"
                  role="group"
                  aria-label={t("redesign.decks.editor.pool")}
                >
                  <button type="button" aria-pressed={isDeckView} onClick={() => setIsDeckView(true)}>
                    {t("deck.inDeck")}
                  </button>
                  <button type="button" aria-pressed={!isDeckView} onClick={() => setIsDeckView(false)}>
                    {t("lobby.filterAll")}
                  </button>
                </div>
                {narrow ? filterRail : null}
              </div>
              {constructed.renderStrip({ onReplace: replaceDeck, onMenu: setMenuCardId })}
              {cardPool}
            </div>
          ) : (
            cardPool
          )}

          {isReadOnly || constructed ? null : (
            <DeckSplitHandle workspace={workspace} share={deckShare.share} onShare={deckShare.setShare} />
          )}

          {deckInfoOpen ? (
            <button
              type="button"
              className="deck-info-backdrop"
              data-pad="skip"
              aria-label={t("common.close")}
              onClick={closeDeckInfo}
            />
          ) : null}
          <aside
            ref={sheet}
            className={`deck-current${deckInfoOpen ? " deck-current--open" : ""}${deckInfoExpanded ? " deck-current--expanded" : ""}`}
            aria-label={t("deck.detailsTitle")}
            onKeyDown={(event) => {
              if (narrow && event.key === "Escape" && !event.defaultPrevented) {
                event.preventDefault();
                closeDeckInfo();
              }
            }}
          >
            {isReadOnly ? null : (
              <div className="deck-info-sheet-handle">
                {constructed ? null : (
                  <button
                    type="button"
                    aria-label={t(
                      deckInfoExpanded ? "redesign.decks.editor.collapseSheet" : "redesign.decks.editor.expandSheet",
                    )}
                    aria-pressed={deckInfoExpanded}
                    onClick={() => setDeckInfoExpanded((previous) => !previous)}
                  >
                    {deckInfoExpanded ? <Icons.Minimize size={18} /> : <Icons.Maximize size={18} />}
                  </button>
                )}
                <strong>{t("deck.detailsTitle")}</strong>
                <button
                  type="button"
                  data-pad="back"
                  aria-label={t("redesign.decks.editor.closeSheet")}
                  onClick={closeDeckInfo}
                >
                  {constructed?.filterSkin.closeIcon ?? "×"}
                </button>
              </div>
            )}
            {isReadOnly ? (
              <DeckSummary
                statistics={
                  <>
                    <DeckLevelCurve main={main} compact />
                    {statistics}
                  </>
                }
              >
                {counts}
                <DeckKindCounts main={main} />
              </DeckSummary>
            ) : (
              <>
                <Panel as="div" className="deck-current__header">
                  <div className="deck-current__identity">
                    <div className="deck-current__cover-thumb">
                      <CoverThumb
                        key={coverCardId}
                        coverCardId={coverCardId}
                        artId={coverCardId ? arts[coverCardId]?.[0] : undefined}
                        sigilColor={dominantColor(expand(main))}
                        sigilSize={22}
                      />
                    </div>
                    <div className="deck-current__cover-text">
                      <input
                        readOnly={isSealed}
                        maxLength={boundedPool?.constructed?.nameLength}
                        className="deck-current__name"
                        aria-label={t("redesign.decks.editor.name")}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                      {isOwnDeck ? (
                        <div className="deck-current__cover-row">
                          <div className="deck-current__cover-name" data-auto={!coverCardId}>
                            <span className="aegis-hero-panel__eyebrow">{t("deck.cover")}</span>{" "}
                            {coverCardId ? getCardName(coverCardId) : t("deck.coverAuto")}
                          </div>
                          <button
                            type="button"
                            className="deck-current__change-cover"
                            disabled={deckCardIds.length === 0}
                            aria-haspopup="dialog"
                            onClick={() => setChoosingCover(true)}
                          >
                            <Icons.Pencil size={14} />
                            {t("deck.changeCover")}
                          </button>
                        </div>
                      ) : null}
                    </div>
                    {counts}
                    {isOwnDeck ? (
                      <button
                        className="deck-current__random-cover"
                        onClick={() => setCoverCardId(randomCoverCard(expand(main)))}
                        disabled={mainCount === 0}
                        title={t("deck.randomCover")}
                        aria-label={t("deck.randomCover")}
                      >
                        <Icons.Dices size={15} />
                      </button>
                    ) : null}
                  </div>
                </Panel>

                <div className="deck-current__toolbar">
                  {constructed && isShort ? (
                    <details className="deck-level-fold">
                      <summary>{t("deck.levelCurve")}</summary>
                      <DeckKindCounts main={main} />
                      <DeckLevelCurve main={main} compact />
                    </details>
                  ) : (
                    <>
                      <DeckKindCounts main={main} />
                      <DeckLevelCurve main={main} compact />
                    </>
                  )}
                  <div className="deck-current__toolbar-controls">
                    {!boundedPool ? (
                      <div className="deck-segmented">
                        <button
                          type="button"
                          aria-expanded={optionsOpen}
                          aria-controls={optionsId}
                          aria-label={t("deck.options")}
                          title={t("deck.options")}
                          onClick={() => {
                            if (!optionsOpen && deckBody.current) deckBody.current.scrollTop = 0;
                            setOptionsOpen(!optionsOpen);
                          }}
                        >
                          <Icons.Settings size={14} />
                          <span className="deck-current__options-label">{t("deck.options")}</span>
                        </button>
                      </div>
                    ) : null}
                    <DeckViewToggle view={view} onView={setView} />
                    {constructed ? null : <DeckSplitPresets share={deckShare.share} onShare={deckShare.setShare} />}
                  </div>
                </div>
              </>
            )}

            <div className="deck-current__body" ref={deckBody}>
              {!boundedPool && optionsOpen ? (
                <div id={optionsId} className="deck-options" role="group" aria-label={t("deck.options")}>
                  <DeckArtworkActions
                    buildDeck={buildEditedDeck}
                    empty={deckCardIds.length === 0}
                    onChange={(next) => setArts(artsByCard(next))}
                  />
                  <Field
                    className="deck-current__folder"
                    label={t("deck.folder")}
                    hint={t("deck.folderHint")}
                    list={folderListId}
                    maxLength={40}
                    value={folder}
                    onChange={(event) => setFolder(event.target.value)}
                  />
                  <datalist id={folderListId}>
                    {folders.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                </div>
              ) : null}
              <DeckPreviewSections
                view={isReadOnly ? "grid" : view}
                format={format}
                main={main}
                egg={egg}
                sideDeck={{ cards: side, onAdd: addSide, onRemove: removeSide }}
                coverCardId={coverCardId}
                pairConflictCardIds={pairedCardIds}
                boundedLimits={
                  boundedPool ? { isAtMax, owned: ownedCopies, disabled: boundedPool.disabled } : undefined
                }
                onMenu={constructed ? setMenuCardId : undefined}
                isReadOnly={isReadOnly}
                isCompact={Boolean(constructed) || isReadOnly}
                onOpen={setSel}
                onAdd={add}
                onRemove={remove}
                arts={arts}
              />

              {isReadOnly ? null : (
                <div className="deck-current__stats">
                  {statistics}
                  <DeckDrawOdds main={main} />
                </div>
              )}
            </div>

            {isReadOnly ? null : (
              <div className="deck-current__footer">
                {boundedPool ? (
                  boundedPool.footer
                ) : (
                  <>
                    <DeckSleevePicker
                      sleeveIds={{ main: sleeveId, egg: eggSleeveId }}
                      onChange={(part, next) => (part === "main" ? setSleeveId : setEggSleeveId)(next)}
                    />
                    {outsideFormat.length > 0 ? (
                      <div className="deck-current__violations" role="status">
                        {t("deckFormat.violations", { count: outsideFormat.length })}
                        <div>{outsideFormat.join(", ")}</div>
                      </div>
                    ) : null}
                    {banlistViolations.length > 0 ? (
                      <div className="deck-current__violations">
                        <strong>{t("deck.banlistTitle")}</strong>
                        {banlistViolations.map((v) => {
                          return (
                            <div key={v.cardId}>
                              {t("deck.banlistRow", { name: getCardName(v.cardId), count: v.count, cap: v.cap })}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                    <div className="deck-current__row">
                      <Button variant="ghost" size="sm" icon={Icons.Upload} onClick={() => setImporting(true)}>
                        {t("common.import")}
                      </Button>
                      <Button variant="ghost" size="sm" icon={Icons.Download} onClick={() => setExporting(true)}>
                        {t("common.export")}
                      </Button>
                      <span className="deck-current__row-spacer" />
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={Icons.ArrowLeft}
                        onClick={narrow ? closeDeckInfo : onClose}
                      >
                        {t("common.close")}
                      </Button>
                      <Button
                        size="sm"
                        icon={Icons.Swords}
                        disabled={
                          !validMain ||
                          outsideFormat.length > 0 ||
                          banlistViolations.length > 0 ||
                          pairViolations.length > 0
                        }
                        onClick={play}
                      >
                        {t("common.play")}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </aside>
        </div>
        {sel && constructed
          ? constructed.renderDetails({ cardId: sel, actions: detailActions, onClose: () => setSel(null) })
          : null}
        {sel && !constructed ? (
          <CardDetailDrawer
            key={sel}
            cardId={sel}
            format={format}
            artId={
              boundedPool
                ? (chosenArt[sel] ?? arts[sel]?.[0] ?? boundedPool.pulls.find((pull) => pull.cardId === sel)?.artId)
                : (chosenArt[sel] ?? findCardArtForLanguage({ cardId: sel, language })?.artId ?? arts[sel]?.[0])
            }
            ownedLimit={boundedPool ? (ownedCopies[sel] ?? 0) : undefined}
            allowedArtIds={boundedPool?.pulls
              .filter((pull) => pull.cardId === sel)
              .map((pull) => pull.artId ?? pull.cardId)}
            onArtChange={(artId) => {
              setChosenArt((previous) => ({ ...previous, [sel]: artId }));
            }}
            onArtApply={
              isOwnDeck && selectedCount > 0 && getCardArts(sel).length > 1
                ? (artId) => applyArt(sel, artId, "all")
                : undefined
            }
            onClose={() => setSel(null)}
            footer={detailActions}
          />
        ) : null}
      </div>

      {isReadOnly ? null : (
        <button
          type="button"
          className="deck-info-trigger"
          ref={sheetTrigger}
          onClick={() => {
            if (constructed && !narrow) {
              setIsDeckView(false);
              return;
            }
            setDeckInfoExpanded(false);
            setDeckInfoOpen(true);
          }}
          aria-expanded={deckInfoOpen}
          aria-label={[
            t("redesign.decks.editor.openSheet"),
            shownName,
            `${t("deck.main")} ${mainCount}/${mainTarget}`,
            `${t("deck.egg")} ${eggCount}/${EGG_TARGET}`,
          ].join(" · ")}
          title={t("redesign.decks.editor.openSheetHint")}
        >
          {constructed ? (
            <DeckBoxFace cover={cover} mainCount={mainCount} mainTarget={mainTarget} eggCount={eggCount} />
          ) : (
            <>
              <span className="deck-info-trigger__cover" aria-hidden="true">
                {cover}
              </span>
              <span className="deck-info-trigger__text">
                <span className="deck-info-trigger__title">
                  {boundedPool ? t("redesign.decks.editor.openSheet") : shownName}
                </span>
                <span className="deck-info-trigger__counts">
                  <span data-done={validMain}>
                    {t("deck.main")} {mainCount}/{mainTarget}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-done={eggCount === EGG_TARGET}>
                    {t("deck.egg")} {eggCount}/{EGG_TARGET}
                  </span>
                </span>
                <span
                  className="deck-info-trigger__progress"
                  style={{ "--deck-progress": `${Math.min(100, (mainCount / mainTarget) * 100)}%` } as CSSProperties}
                >
                  <span />
                </span>
              </span>
              <span className="deck-info-trigger__action">
                <Icons.ChevronUp size={16} />
                {t("redesign.decks.editor.openSheet")}
              </span>
            </>
          )}
        </button>
      )}

      {boundedPool?.primaryAction ? <div className="deck-bounded-action">{boundedPool.primaryAction}</div> : null}

      {menuCardId && constructed
        ? constructed.renderMenu({
            cardId: menuCardId,
            onOpen: () => {
              setMenuCardId(undefined);
              setSel(menuCardId);
            },
            onClose: () => setMenuCardId(undefined),
          })
        : null}
      {artPickerCard ? (
        <DeckArtworkPicker
          key={`artwork-${artPickerCard}`}
          cardId={artPickerCard}
          arts={arts[artPickerCard] ?? []}
          count={main[artPickerCard] ?? egg[artPickerCard] ?? 0}
          onClose={() => setArtPickerCard(null)}
          onChoose={(artId, copy) => applyArt(artPickerCard, artId, copy)}
        />
      ) : null}
      {choosingCover ? (
        <DeckCoverPicker
          cardIds={deckCardIds}
          coverCardId={coverCardId}
          arts={arts}
          onChoose={(cardId) => {
            setCoverCardId(cardId);
            setChoosingCover(false);
          }}
          onClose={() => setChoosingCover(false)}
        />
      ) : null}
    </Root>
  );
}
