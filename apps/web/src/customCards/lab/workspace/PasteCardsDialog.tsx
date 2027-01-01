import { useId, useMemo, useRef, useState } from "react";
import { countFreeCustomCardSlots } from "@aegis/shared/customCards/countFreeCustomCardSlots";
import type { OwnCustomSet } from "@aegis/shared/customCards/CustomSetContracts";
import { hasCustomCardEffectText } from "@aegis/shared/customCards/hasCustomCardEffectText";
import { CustomCardsApiError } from "@/customCards/api/CustomCardsApiError";
import { customCardsApi } from "@/customCards/api/customCardsApi";
import { SheetDialog } from "@/customCards/components/SheetDialog";
import { PasteCardExample } from "@/customCards/editor/details/PasteCardExample";
import { getScriptProblemMessage } from "@/customCards/editor/effects/getScriptProblemMessage";
import { getCardEditorErrorKey } from "@/customCards/editor/getCardEditorErrorKey";
import { useAction } from "@/customCards/lab/shared/useAction";
import { joinRemainingTexts } from "@/customCards/lab/workspace/joinRemainingTexts";
import { PastedCardRow } from "@/customCards/lab/workspace/PastedCardRow";
import type { PasteCardsDraft } from "@/customCards/lab/workspace/PasteCardsDraft";
import { PastedLines } from "@/customCards/lab/workspace/PastedLines";
import { PasteJsonCards } from "@/customCards/lab/workspace/PasteJsonCards";
import { readPastedCards } from "@/customCards/lab/workspace/readPastedCards";
import { readPastedJson } from "@/customCards/lab/workspace/readPastedJson";
import { Alert, Button } from "@/design/primitives";
import type { Translate } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";
import "@/customCards/editor/details/pasteCardDialog.css";
import "@/customCards/lab/workspace/pasteCardsDialog.css";

type Props = {
  set: OwnCustomSet;
  initialDraft: PasteCardsDraft;
  onAdded: (added: { set: OwnCustomSet; count: number; remainingText: string }) => void;
  onClose: (draft: PasteCardsDraft) => void;
};
type ErrorParams = { error: unknown; sentNames: readonly string[]; t: Translate };

const JSON_START = /^\s*(?:\{|\[\s*[[{\]])/;

function getErrorText({ error, sentNames, t }: ErrorParams): string {
  if (error instanceof CustomCardsApiError) {
    const refusedName = sentNames[Number(error.problems[0]?.path[1])];
    if (refusedName !== undefined) {
      return t("cardLab.pasteCards.refused", { name: refusedName });
    }
    if (error.freeCardSlots !== undefined) {
      return t("cardLab.pasteCards.noRoom", { count: error.freeCardSlots });
    }
  }
  return t(getCardEditorErrorKey(error));
}

export function PasteCardsDialog({ set, initialDraft, onAdded, onClose }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(initialDraft.text);
  const [leftOutKeys, setLeftOutKeys] = useState(initialDraft.leftOutKeys);
  const [sentNames, setSentNames] = useState<string[]>([]);
  const { isPending, error, run } = useAction();
  const pasted = useMemo(
    () => (JSON_START.test(text) ? readPastedJson({ text, set }) : readPastedCards(text)),
    [text, set],
  );
  const jsonProblem = pasted?.jsonProblem;
  const cards = pasted?.cards ?? [];
  const problemCount = cards.filter(({ completeFacts }) => !completeFacts).length;
  const chosenCards = cards.flatMap(({ key, completeFacts, script }) =>
    completeFacts && !leftOutKeys.has(key) ? [{ ...completeFacts, script }] : [],
  );
  const freeCount =
    (error instanceof CustomCardsApiError ? error.freeCardSlots : undefined) ??
    countFreeCustomCardSlots({
      cardCount: set.cards.length,
      retiredCardNumbers: set.retiredCardNumbers,
    });
  const excessCount = chosenCards.length - freeCount;
  const isAddBlocked = isPending || chosenCards.length === 0 || excessCount > 0;

  function close() {
    if (!isPending) {
      onClose({ text, leftOutKeys });
    }
  }

  function changeText(nextText: string) {
    setText(nextText);
    if (nextText.trim() === "") {
      setLeftOutKeys(new Set());
    }
  }

  function fillWithExample(example: string) {
    changeText(example);
    textareaRef.current?.focus();
  }

  function toggleCard(key: string) {
    setLeftOutKeys((current) => {
      const next = new Set(current);
      if (!next.delete(key)) {
        next.add(key);
      }
      return next;
    });
  }

  const addCards = () =>
    void run(async () => {
      setSentNames(chosenCards.map(({ name }) => name));
      const changedSet = await customCardsApi.createCards({ setId: set.setId, request: { cards: chosenCards } });
      onAdded({
        set: changedSet,
        count: chosenCards.length,
        remainingText: joinRemainingTexts({ text, remainingTexts: pasted?.remainingTexts ?? [] }),
      });
    });

  return (
    <SheetDialog
      size="large"
      eyebrow={set.name}
      title={t("cardLab.pasteCards.title")}
      closeOnBackdrop={text === "" && !isPending}
      onClose={close}
      footer={
        <>
          {cards.length > 0 ? (
            <div className="cc-paste-cards-status">
              <p role="status">{t("cardLab.pasteCards.count", { count: chosenCards.length, free: freeCount })}</p>
              {excessCount > 0 ? (
                <Alert tone="warning">{t("cardLab.pasteCards.tooMany", { count: excessCount })}</Alert>
              ) : null}
              {error === undefined ? null : <Alert tone="danger">{getErrorText({ error, sentNames, t })}</Alert>}
            </div>
          ) : null}
          <Button variant="ghost" aria-disabled={isPending} onClick={close}>
            {t("customCards.action.cancel")}
          </Button>
          <Button aria-disabled={isAddBlocked} onClick={isAddBlocked ? undefined : addCards}>
            {t(isPending ? "cardLab.pasteCards.adding" : "cardLab.pasteCards.add")}
          </Button>
        </>
      }
    >
      <div className="cc-paste-card" data-has-cards={cards.length > 0 || undefined}>
        <div className="aegis-field">
          <label className="aegis-field__label" htmlFor={id}>
            {t("cardLab.pasteCards.label")}
          </label>
          <textarea
            ref={textareaRef}
            id={id}
            className="aegis-field__control"
            rows={4}
            aria-describedby={`${id}-hint`}
            value={text}
            readOnly={isPending}
            onChange={(event) => changeText(event.target.value)}
          />
          <p id={`${id}-hint`}>{t("cardLab.pasteCards.hint")}</p>
        </div>
        {pasted ? null : <Alert tone="warning">{t("cardLab.pasteCards.tooLong")}</Alert>}
        {jsonProblem ? (
          <Alert tone="warning">
            {t("cardLab.pasteCards.jsonProblem", {
              line: jsonProblem.line ?? 1,
              column: jsonProblem.column ?? 1,
              message: getScriptProblemMessage({ problem: jsonProblem, t }),
            })}
          </Alert>
        ) : null}
        {pasted && !jsonProblem && text.trim() !== "" && cards.length === 0 ? (
          <Alert tone="warning">{t("customCards.editor.paste.unknown")}</Alert>
        ) : null}
        {cards.length > 0 ? null : (
          <>
            <PasteJsonCards canUseExample={text.trim() === ""} onUse={fillWithExample} />
            <PasteCardExample onUse={text.trim() === "" ? fillWithExample : undefined} />
          </>
        )}
        {cards.length > 0 ? (
          <section aria-labelledby={`${id}-cards`}>
            <div className="cc-paste-card__read">
              <h3 id={`${id}-cards`}>{t("cardLab.pasteCards.read", { count: cards.length })}</h3>
              {problemCount > 0 ? (
                <p className="cc-paste-card__problems">{t("cardLab.pasteCards.problems", { count: problemCount })}</p>
              ) : null}
            </div>
            <PastedLines
              title={t("cardLab.pasteCards.unread", { count: pasted?.unreadLines.length ?? 0 })}
              lines={pasted?.unreadLines ?? []}
            />
            <ul className="cc-pasted-cards">
              {cards.map((card) => (
                <PastedCardRow
                  key={card.key}
                  card={card}
                  isIncluded={card.completeFacts !== undefined && !leftOutKeys.has(card.key)}
                  onToggle={() => toggleCard(card.key)}
                />
              ))}
            </ul>
          </section>
        ) : null}
        {chosenCards.length > 0 ? (
          <Alert>
            {chosenCards.some((card) => !card.script && hasCustomCardEffectText(card)) ? (
              <p>{t("cardLab.pasteCards.manualNote")}</p>
            ) : null}
            {chosenCards.some((card) => card.script && hasCustomCardEffectText(card)) ? (
              <p>{t("cardLab.pasteCards.scriptNote")}</p>
            ) : null}
            <p>{t("cardLab.pasteCards.imageNote")}</p>
          </Alert>
        ) : null}
      </div>
    </SheetDialog>
  );
}
