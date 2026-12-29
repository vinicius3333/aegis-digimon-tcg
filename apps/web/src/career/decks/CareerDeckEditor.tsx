import { getCareerDeckCards } from "@/career/getCareerDeckCards";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import { getCareerDeckCraftLimit } from "@/career/decks/getCareerDeckCraftLimit";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import type {
  CareerCollection,
  CareerDeck,
  CareerDeckSnapshot,
  CareerProfile,
} from "@aegis/shared/career/CareerContracts";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerService } from "@aegis/shared/career/CareerService";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import { useEffect, useMemo, useState, type RefObject } from "react";
import { careerApi } from "@/career/careerApi";
import { CareerCardWindow } from "@/career/cards/CareerCardWindow";
import { CareerConfirmDialog } from "@/career/CareerConfirmDialog";
import { CareerCardMenu } from "@/career/decks/CareerCardMenu";
import type { CareerDeckSource } from "@/career/decks/CareerDeckSource";
import { CareerDeckStartMenu } from "@/career/decks/CareerDeckStartMenu";
import { CareerFormatField } from "@/career/decks/CareerFormatField";
import { CareerMissingCards } from "@/career/decks/CareerMissingCards";
import { isSameCareerDeck } from "@aegis/shared/career/isSameCareerDeck";
import { splitCareerMissingCards } from "@/career/decks/splitCareerMissingCards";
import { trimCareerDeck } from "@/career/decks/trimCareerDeck";
import { getCareerDeckProblemText } from "@/career/getCareerDeckProblemText";
import { useCareerCrafting } from "@/career/lab/useCareerCrafting";
import { CareerCommand } from "@/career/shell/CareerCommand";
import type { CareerLeaveGuard } from "@/career/shell/CareerLeaveGuard";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { CareerScene } from "@/career/shell/CareerScene";
import { CareerSelect } from "@/career/shell/CareerSelect";
import { HudIcon } from "@/career/shell/HudIcon";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import type { RunCareerAction } from "@/career/useCareer";
import { Button } from "@/design/primitives";
import { dominantColor, type DeckListing } from "@/game/decks";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import { expand, toCountMap, total } from "@/screens/deckCounts";
import { DeckEditor } from "@/screens/DeckEditor";
import "@/career/decks/deckEditor.css";
import "@/career/decks/deckLook.css";
import "@/sealed/sealed.css";

type Props = {
  image: string;
  scope: CareerScope;
  season?: number;
  profile?: CareerProfile;
  collection: CareerCollection;
  deck: CareerDeck | undefined;
  imported?: DeckListing;
  formats: readonly DeckFormat[];
  initialFormat: DeckFormat;
  busy: boolean;
  run: RunCareerAction;
  leaveGuard: RefObject<CareerLeaveGuard | undefined>;
  onNotice: ShowCareerNotice;
  onBack: () => void;
  onCreated: (deckId: string) => void;
  onChooseSource: (source: CareerDeckSource) => void;
};

export function CareerDeckEditor({
  image,
  scope,
  season,
  profile,
  collection,
  deck,
  imported,
  formats,
  initialFormat,
  busy,
  run,
  leaveGuard,
  onNotice,
  onBack,
  onCreated,
  onChooseSource,
}: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [savedId, setSavedId] = useState(deck?.id);
  const [saved, setSaved] = useState<CareerDeckSnapshot>(() => ({
    name: deck?.name ?? t("career.decks.defaultName", { number: collection.decks.length + 1 }),
    mainDeck: deck?.mainDeck ?? [],
    eggDeck: deck?.eggDeck ?? [],
  }));
  const [draft, setDraft] = useState<CareerDeckSnapshot>(() =>
    imported
      ? {
          name: imported.name.slice(0, careerDeckLimits.nameLength),
          ...trimCareerDeck(getCareerDeckCards(imported)),
        }
      : saved,
  );
  const [format, setFormat] = useState(initialFormat);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isChoosingSource, setIsChoosingSource] = useState(false);
  const [leave, setLeave] = useState<() => void>();
  const [listing] = useState<DeckListing>(() => ({
    id: deck?.id ?? "career-deck",
    blurb: "",
    color: dominantColor(draft.mainDeck),
    ...draft,
  }));
  const pulls = useMemo(
    () =>
      Object.entries(collection.cards).flatMap(([cardId, count]) => Array.from({ length: count }, () => ({ cardId }))),
    [collection.cards],
  );
  const requiresDeckSlot = savedId === undefined;
  const isAtDeckLimit = requiresDeckSlot && collection.decks.length >= careerDeckLimits.decksPerCollection;
  const craftable = useMemo(
    () =>
      !isAtDeckLimit &&
      scope === CareerScope.JOURNEY.value &&
      profile &&
      isCareerServiceOpen({ service: CareerService.LAB.value, victories: profile.victories })
        ? getCareerCraftableCards(profile)
        : new Set<string>(),
    [isAtDeckLimit, profile, scope],
  );
  const missingCardIds = useMemo(
    () => [...craftable].filter((cardId) => !collection.cards[cardId]),
    [craftable, collection.cards],
  );
  const { createAll } = useCareerCrafting({ run, onNotice, requiresDeckSlot });
  const isImport = imported !== undefined && savedId === undefined;
  const missing = useMemo(
    () => splitCareerMissingCards({ cardIds: getCareerDeckCards(draft), owned: collection.cards, craftable, format }),
    [draft, collection.cards, craftable, format],
  );
  const missingCount = total(missing.craftable) + total(missing.unavailable);
  const isEmpty = draft.mainDeck.length === 0 && draft.eggDeck.length === 0;
  const isChanged = !isSameCareerDeck({ first: draft, second: saved });
  const problem = getCareerDeckProblemText({ deck: draft, owned: collection.cards, format, t, getCardName });
  const ready =
    format === CareerLeagueBand.STANDARD.value ? t("career.decks.legalNow") : t("career.decks.legal", { set: format });

  useEffect(() => {
    leaveGuard.current = isChanged ? (next) => setLeave(() => next) : undefined;
    return () => {
      leaveGuard.current = undefined;
    };
  }, [leaveGuard, isChanged]);

  async function save() {
    const next = await run(() =>
      careerApi.saveDeck({ scope, season, id: savedId, expectedDeck: savedId ? saved : undefined, ...draft }),
    );
    if (next) {
      const confirmed = { ...draft, name: draft.name.trim() };
      setSaved(confirmed);
      setDraft((current) => (current === draft ? confirmed : current));
      if (!savedId && next.savedDeckId) {
        setSavedId(next.savedDeckId);
        if (scope === CareerScope.LEAGUE.value) {
          careerDeckPreference.save({ scope, deckId: next.savedDeckId });
        }
      }
      onNotice(t("career.decks.saved"));
    }
    return next;
  }

  async function saveAndStay() {
    const next = await save();
    if (!savedId && next?.savedDeckId) {
      onCreated(next.savedDeckId);
    }
  }

  async function saveAndLeave() {
    if (await save()) {
      leave?.();
    }
  }

  async function remove() {
    if (!savedId || (await run(() => careerApi.deleteDeck({ scope, season, id: savedId, expectedDeck: saved })))) {
      onBack();
    }
  }

  function getBlockedText() {
    if (isAtDeckLimit) {
      return t("career.error.deckLimit", { count: careerDeckLimits.decksPerCollection });
    }
    if (missingCount > 0) {
      return t("career.decks.missing", { count: missingCount });
    }
    if (isImport && missing.hasRestrictions) {
      return t("career.decks.invalidFormat");
    }
    return undefined;
  }

  function keepOwnedCopies() {
    const counts = toCountMap(getCareerDeckCards(draft));
    for (const id of Object.keys(counts)) {
      counts[id] = Math.min(counts[id]!, collection.cards[id] ?? 0);
    }
    return trimCareerDeck(expand(counts));
  }

  const blockedText = getBlockedText();
  const canSave = !busy && isChanged && draft.mainDeck.length > 0 && !blockedText;
  const saveButton = (
    <Button
      full
      icon={blockedText ? undefined : CheckIcon}
      disabled={!canSave}
      aria-label={blockedText && `${t("career.decks.save")} · ${blockedText}`}
      onClick={() => void saveAndStay()}
    >
      {blockedText ?? t("career.decks.save")}
    </Button>
  );
  const footer = (
    <div className="career-editor__footer">
      <p className="career-status" data-tone={problem ? "warning" : "success"} role="status">
        {problem ? <HudIcon name="alert" size={22} /> : <CheckIcon />}
        <span>{problem ?? ready}</span>
      </p>
      {isChanged ? <p>{t("career.decks.unsaved")}</p> : null}
      <CareerNoticeSlot />
      {saveButton}
      <Button full variant="ghost" icon={TrashIcon} disabled={busy} onClick={() => setIsDeleting(true)}>
        {t("career.decks.delete")}
      </Button>
    </div>
  );

  return (
    <CareerScene className="career-binder" image={image}>
      <section className="career-editor career-skin" aria-label={saved.name}>
        <DeckEditor
          deck={listing}
          boundedPool={{
            pulls,
            disabled: busy,
            footer,
            primaryAction: saveButton,
            constructed: {
              format,
              nameLength: careerDeckLimits.nameLength,
              filterSkin: {
                closeIcon: <HudIcon name="close" size={20} />,
                searchHint: t("career.lab.search"),
                textOnlyIcon: <TextIcon />,
                format: <CareerFormatField formats={formats} value={format} onChange={setFormat} />,
                Select: CareerSelect,
              },
              notice: <CareerNoticeSlot />,
              opensOnDeck: isImport,
              renderStrip: ({ onReplace, onMenu }) => {
                if (missingCount > 0) {
                  return (
                    <CareerMissingCards
                      missing={missing}
                      data={profile?.data ?? 0}
                      busy={busy}
                      onCreateAll={() => createAll({ cards: missing.craftable, owned: collection.cards })}
                      onRemove={() => onReplace(keepOwnedCopies())}
                      onMenu={onMenu}
                    />
                  );
                }
                return isEmpty && !savedId ? (
                  <CareerCommand opensView onClick={() => setIsChoosingSource(true)}>
                    {t("career.decks.useList")}
                  </CareerCommand>
                ) : null;
              },
              onFull: () => onNotice(t("career.decks.full"), true),
              missingCardIds,
              renderDetails: ({ cardId, actions, onClose }) => (
                <CareerCardWindow key={cardId} cardId={cardId} copies={collection.cards[cardId] ?? 0} onClose={onClose}>
                  {actions}
                </CareerCardWindow>
              ),
              renderMenu: ({ cardId, onOpen, onClose }) => (
                <CareerCardMenu
                  key={cardId}
                  cardId={cardId}
                  owned={collection.cards[cardId] ?? 0}
                  requiresDeckSlot={requiresDeckSlot}
                  copyLimit={
                    isAtDeckLimit
                      ? 0
                      : getCareerDeckCraftLimit({
                          cardId,
                          deck: draft,
                          owned: collection.cards[cardId] ?? 0,
                          format,
                          missing,
                        })
                  }
                  profile={scope === CareerScope.JOURNEY.value ? profile : undefined}
                  decks={[...collection.decks, { ...draft, id: listing.id, updatedAt: 0 }]}
                  busy={busy}
                  run={run}
                  onNotice={onNotice}
                  onOpen={onOpen}
                  onClose={onClose}
                />
              ),
            },
          }}
          onSave={({ name, mainDeck, eggDeck }) => setDraft({ name, mainDeck, eggDeck })}
          onClose={onBack}
          onNav={() => undefined}
        />
      </section>
      {isChoosingSource ? (
        <CareerDeckStartMenu onChoose={onChooseSource} onClose={() => setIsChoosingSource(false)} />
      ) : null}
      {isDeleting ? (
        <CareerConfirmDialog
          title={t("career.decks.deleteTitle", { name: saved.name })}
          body={t("career.decks.deleteBody")}
          confirmLabel={t("career.decks.delete")}
          busy={busy}
          onConfirm={() => void remove()}
          onClose={() => setIsDeleting(false)}
        />
      ) : null}
      {leave ? (
        <CareerConfirmDialog
          title={t("career.decks.unsaved")}
          body={blockedText}
          confirmLabel={t("career.decks.save")}
          isConfirmBlocked={!canSave}
          discardLabel={t("feedback.triage.discard")}
          busy={busy}
          onConfirm={() => void saveAndLeave()}
          onDiscard={leave}
          onClose={() => setLeave(undefined)}
        />
      ) : null}
    </CareerScene>
  );
}

function CheckIcon() {
  return <HudIcon name="check" size={20} />;
}

function TextIcon() {
  return <HudIcon name="list" size={26} />;
}

function TrashIcon() {
  return <HudIcon name="trash" size={26} />;
}
