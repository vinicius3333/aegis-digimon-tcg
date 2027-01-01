import { useMemo, useState } from "react";
import { allCards } from "@aegis/shared/cards/registry";
import type { CardDefinition } from "@aegis/shared/cards/types";
import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { readPrintedTiming } from "@aegis/shared/customCards/readPrintedTiming";
import { getOfficialCustomScript } from "@aegis/shared/customCards/script/getOfficialCustomScript";
import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import type { CardEffect, CompiledCard } from "@aegis/shared/effects/ir/card";
import { CustomCardFace } from "@/customCards/components/CustomCardFace";
import { SheetDialog } from "@/customCards/components/SheetDialog";
import type { CopiedFacts } from "@/customCards/editor/draft/ScriptDraft";
import { getTextSectionKey } from "@/customCards/editor/effects/getTextSectionKey";
import { getEffectSection } from "@/customCards/editor/effects/getEffectSection";
import { groupEffectsBySentence } from "@/customCards/editor/effects/groupEffectsBySentence";
import { listFittingEffects } from "@/customCards/editor/effects/listFittingEffects";
import { SentenceEffects } from "@/customCards/editor/effects/SentenceEffects";
import { splitPrintedLines } from "@/customCards/editor/effects/splitPrintedLines";
import { useReadbackMessages } from "@/customCards/editor/effects/useReadbackMessages";
import { SearchField } from "@/customCards/lab/shared/SearchField";
import { Icons } from "@/design/icons";
import { Alert, Button } from "@/design/primitives";
import { EffectText } from "@/game/EffectText";
import { useTranslation } from "@/i18n/useTranslation";
import "@/customCards/editor/effects/effects.css";

type Props = {
  hasScript: boolean;
  target?: { section: CustomTextSection; sentence: string; isDual: boolean };
  onCopy: (copy: { script: CompiledCard; texts?: CopiedFacts }) => void;
  onClose: () => void;
};

function getPrintedTexts(card: CardDefinition): CopiedFacts {
  const { effectText, inheritedEffectText, securityEffectText, optionEffect, dualEffect } = card;
  return {
    effectText,
    inheritedEffectText,
    securityEffectText,
    linkDp: card.linkDp,
    linkRequirementText: card.linkRequirement,
    linkEffectText: card.linkEffect,
    optionName: card.isDualCard ? dualEffect : undefined,
    optionEffectText: card.isDualCard ? optionEffect : undefined,
    optionColors: card.isDualCard ? (card.optionColorRequirements ?? card.colors) : undefined,
  };
}

const SEARCH_MIN_LENGTH = 2;
const RESULTS_MAX = 30;

export function CopyOfficialDialog({ hasScript, target, onCopy, onClose }: Props) {
  const { t } = useTranslation();
  const messages = useReadbackMessages();
  const [search, setSearch] = useState("");
  const [cardId, setCardId] = useState<string>();
  const [hasTexts, setHasTexts] = useState(false);
  const [pickedIndexes, setPickedIndexes] = useState<readonly number[]>();
  const words = search.trim().toLowerCase();
  const results = useMemo(() => {
    const isNamed = ({ cardId: id, nameEn }: CardDefinition) => `${id} ${nameEn}`.toLowerCase().includes(words);
    return words.length < SEARCH_MIN_LENGTH
      ? []
      : allCards()
          .filter(
            ({ custom, cardId: id, nameEn, dualEffect, ...result }) =>
              custom === undefined &&
              [
                id,
                nameEn,
                dualEffect,
                result.effectText,
                result.inheritedEffectText,
                result.securityEffectText,
                result.optionEffect,
                result.linkEffect,
              ].some((text) => text?.toLowerCase().includes(words)),
          )
          .sort((first, second) => Number(isNamed(second)) - Number(isNamed(first)))
          .slice(0, RESULTS_MAX);
  }, [words]);
  const card = results.find((result) => result.cardId === cardId);
  const printedTexts = card && getPrintedTexts(card);
  const script = useMemo(() => {
    const official = cardId === undefined ? undefined : getOfficialCustomScript(cardId);
    const validation = official && validateCustomScript(official);
    return validation?.isValid ? validation.script : undefined;
  }, [cardId]);

  const fittingEffects: ReadonlyMap<number, CardEffect> =
    target && script ? listFittingEffects({ effects: script.effects, ...target }) : new Map();
  const printedTriggers: readonly string[] = (target && readPrintedTiming(target.sentence)?.triggers) ?? [];
  const sentenceGroups =
    card && script
      ? groupEffectsBySentence({ card, effects: script.effects, effectIndexes: [...fittingEffects.keys()] })
      : [];
  const effectGroups = sentenceGroups.map((group) => {
    const sameTiming = group.effectIndexes.filter((index) =>
      printedTriggers.includes(fittingEffects.get(index)?.trigger ?? ""),
    );
    const hasSameTiming = sameTiming.length > 0;
    return { ...group, effectIndexes: hasSameTiming ? sameTiming : group.effectIndexes, hasSameTiming };
  });
  const startingGroup =
    effectGroups.find(({ hasSameTiming }) => hasSameTiming) ??
    (effectGroups.length === 1 ? effectGroups[0] : undefined);
  const picked = pickedIndexes ?? startingGroup?.effectIndexes ?? [];
  const pickedEffects = [...fittingEffects].flatMap(([index, effect]) => (picked.includes(index) ? [effect] : []));
  const canCopy = target ? pickedEffects.length > 0 : script !== undefined;

  const replaceKey = hasScript ? "customCards.editor.copy.replace" : "customCards.editor.copy.use";
  const actionKey = target ? "customCards.editor.clause.start" : replaceKey;

  function getSectionEffects(section: CustomTextSection): number[] {
    return (script?.effects ?? []).flatMap((effect, index) =>
      getEffectSection({
        effect,
        isDual: card?.isDualCard === true,
        isSecurityInMainText: !printedTexts?.securityEffectText,
      }) === section &&
      (!target || fittingEffects.has(index))
        ? [index]
        : [],
    );
  }

  function pickEffects({ effectIndexes, isPicked }: { effectIndexes: readonly number[]; isPicked: boolean }) {
    const others = picked.filter((index) => !effectIndexes.includes(index));
    setPickedIndexes(isPicked ? [...others, ...effectIndexes] : others);
  }

  function selectCard(selected: string | undefined) {
    setHasTexts(false);
    setPickedIndexes(undefined);
    setCardId(selected);
  }

  function copy() {
    if (!card || !script) {
      return;
    }
    if (target) {
      onCopy({ script: { coverage: "full", effects: pickedEffects, residual: [] } });
      return;
    }
    onCopy({ script, ...(hasTexts && { texts: getPrintedTexts(card) }) });
  }

  return (
    <SheetDialog
      size="large"
      title={t("customCards.editor.copy.title")}
      onClose={onClose}
      footer={
        <>
          {card && script && !target ? (
            <label className="cc-copy-texts">
              <input type="checkbox" checked={hasTexts} onChange={(event) => setHasTexts(event.target.checked)} />
              <span>{t("customCards.editor.copy.texts")}</span>
            </label>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            {t("customCards.action.cancel")}
          </Button>
          <Button icon={Icons.Copy} disabled={!card || !canCopy} onClick={copy}>
            {t(actionKey)}
          </Button>
        </>
      }
    >
      <div className="cc-copy-official">
        <SearchField
          label={t("customCards.editor.copy.search")}
          value={search}
          onChange={(value) => {
            setSearch(value);
            selectCard(undefined);
          }}
        />
        {results.length > 0 ? (
          <ul aria-label={t("customCards.editor.copy.results")}>
            {results.map((result) => (
              <li key={result.cardId}>
                <button
                  type="button"
                  aria-pressed={result.cardId === cardId}
                  onClick={() => {
                    if (result.cardId !== cardId) {
                      selectCard(result.cardId);
                    }
                  }}
                >
                  <b>{result.nameEn}</b>
                  <code>{result.cardId}</code>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status">
            {t(words.length < SEARCH_MIN_LENGTH ? "customCards.editor.copy.start" : "customCards.editor.copy.none")}
          </p>
        )}
        {card ? (
          <section
            className="cc-copy-selected"
            data-picking={target !== undefined || undefined}
            aria-label={card.nameEn}
          >
            <figure className="cc-copy-preview">
              <span role="img" aria-label={`${card.nameEn} ${card.cardId}`}>
                <CustomCardFace cardId={card.cardId} />
              </span>
              <figcaption>
                <b>{card.nameEn}</b>
                <code>{card.cardId}</code>
              </figcaption>
            </figure>
            <div className="cc-copy-details">
              {effectGroups.length > 1 ? <p>{t("customCards.editor.copy.pick")}</p> : null}
              {Object.values(CustomTextSection).map(({ value, textKey }) => {
                const sectionIndexes = getSectionEffects(value);
                return printedTexts?.[textKey] && (!target || sectionIndexes.length > 0) ? (
                  <div key={value}>
                    <h3>{t(getTextSectionKey(value))}</h3>
                    {target
                      ? null
                      : splitPrintedLines(printedTexts[textKey]).map((line, index) => (
                          <p key={index}>
                            <EffectText text={line} />
                          </p>
                        ))}
                    {script && !target ? (
                      <SentenceEffects
                        script={script}
                        section={value}
                        effectIndexes={sectionIndexes}
                        showsCardDetails={value === CustomTextSection.EFFECT.value}
                        messages={messages}
                      />
                    ) : null}
                    {script && target
                      ? effectGroups
                          .filter(({ effectIndexes: [first] }) => first !== undefined && sectionIndexes.includes(first))
                          .map(({ sentence, effectIndexes }) => (
                            <label key={effectIndexes[0]} className="cc-copy-effect">
                              <input
                                type="checkbox"
                                checked={effectIndexes.every((index) => picked.includes(index))}
                                onChange={(event) => pickEffects({ effectIndexes, isPicked: event.target.checked })}
                              />
                              {sentence ? (
                                <EffectText text={sentence} />
                              ) : (
                                <SentenceEffects
                                  script={script}
                                  section={value}
                                  effectIndexes={effectIndexes}
                                  messages={messages}
                                />
                              )}
                            </label>
                          ))
                      : null}
                  </div>
                ) : null;
              })}
              {script && target && fittingEffects.size === 0 ? (
                <Alert tone="warning">{t("customCards.editor.copy.noFit")}</Alert>
              ) : null}
              {script ? null : <Alert tone="warning">{t("customCards.editor.copy.unavailable")}</Alert>}
              {script && hasScript && !target ? (
                <Alert tone="warning">{t("customCards.editor.copy.replaceNote")}</Alert>
              ) : null}
            </div>
          </section>
        ) : null}
      </div>
    </SheetDialog>
  );
}
