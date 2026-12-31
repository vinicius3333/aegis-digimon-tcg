import { useId, useState } from "react";
import { customCardLimits } from "@aegis/shared/customCards/customCardLimits";
import type { CustomKeyword } from "@aegis/shared/customCards/CustomKeywordContracts";
import type { OwnCustomSet } from "@aegis/shared/customCards/CustomSetContracts";
import type { CustomScriptSuggestion } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { isCustomKeywordName } from "@aegis/shared/customCards/isCustomKeywordName";
import { normalizeCustomKeywordName } from "@aegis/shared/customCards/normalizeCustomKeywordName";
import type { CustomScriptRules } from "@aegis/shared/customCards/script/CustomScriptRules";
import { formatCustomScript } from "@aegis/shared/customCards/script/formatCustomScript";
import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import { validateCustomScriptText } from "@aegis/shared/customCards/script/validateCustomScriptText";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { customCardsApi } from "@/customCards/api/customCardsApi";
import type { CustomCardsScreenProps } from "@/customCards/CustomCardsScreenProps";
import { ScriptJsonEditor } from "@/customCards/editor/effects/ScriptJsonEditor";
import { ScriptJsonGuide } from "@/customCards/editor/effects/ScriptJsonGuide";
import { SentenceEffects } from "@/customCards/editor/effects/SentenceEffects";
import { SuggestionStatus } from "@/customCards/editor/effects/SuggestionStatus";
import { useReadbackMessages } from "@/customCards/editor/effects/useReadbackMessages";
import { useScriptSuggestion } from "@/customCards/editor/effects/useScriptSuggestion";
import { LeaveDialog } from "@/customCards/editor/leave/LeaveDialog";
import { useLeaveGuard } from "@/customCards/editor/leave/useLeaveGuard";
import { ActionError } from "@/customCards/lab/shared/ActionError";
import { useAction } from "@/customCards/lab/shared/useAction";
import { keywordExample } from "@/customCards/lab/workspace/keywordExample";
import { KeywordReading } from "@/customCards/lab/workspace/KeywordReading";
import { Button, Field } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";
import "@/customCards/lab/workspace/workspace.css";

type Props = Pick<CustomCardsScreenProps, "navigate"> & {
  set: OwnCustomSet;
  keyword: CustomKeyword;
  onSaved: (set: OwnCustomSet) => void;
  onClose: () => void;
  onShow: () => void;
};

const EMPTY_SCRIPT: CompiledCard = { coverage: "full", effects: [], residual: [] };
const KEYWORD_RULES: CustomScriptRules = { isKeywordBody: true };

function readKeywordScript(text: string | null): CompiledCard {
  const validation = text === null ? undefined : validateCustomScriptText(text, KEYWORD_RULES);
  return validation?.isValid ? validation.script : EMPTY_SCRIPT;
}

function formatKeywordJson(script: CompiledCard): string {
  return script.effects.length > 0 ? formatCustomScript(script) : "";
}

export function KeywordEditor({ set, keyword, navigate, onSaved, onClose, onShow }: Props) {
  const { t } = useTranslation();
  const messages = useReadbackMessages();
  const formId = useId();
  const reminderId = useId();
  const [name, setName] = useState(keyword.name);
  const [reminder, setReminder] = useState(keyword.reminder);
  const [initialScript] = useState(() => readKeywordScript(keyword.script));
  const [script, setScript] = useState(initialScript);
  const [json, setJson] = useState<string>();
  const jsonValidation = json?.trim() ? validateCustomScriptText(json, KEYWORD_RULES) : undefined;
  const jsonProblems = jsonValidation?.isValid === false ? jsonValidation.problems : [];
  const isJsonInvalid = jsonProblems.length > 0;
  const [isAutomatic, setIsAutomatic] = useState(initialScript.effects.length === 0);
  const [hasTriedSave, setHasTriedSave] = useState(false);
  const { isPending, error, run } = useAction();
  const { setId } = set;
  const usedSuggestion = useScriptSuggestion({
    setId,
    facts: { effectText: reminder, isKeywordBody: true },
    isEnabled: reminder.trim() !== "",
    onSuggestion: ({ suggestion }) => {
      if (isJsonInvalid) {
        return;
      }
      if (isAutomatic || (script.effects.length === 0 && !json?.trim())) {
        adoptReading(suggestion);
      } else if (matchesReading(suggestion)) {
        setIsAutomatic(true);
      }
    },
  });
  const isReading =
    isAutomatic &&
    (usedSuggestion.status === SuggestionStatus.LOADING.value ||
      usedSuggestion.status === SuggestionStatus.LIMITED.value);
  const trimmedName = name.trim();
  const isNameTaken = set.keywords.some(
    (other) =>
      other.keywordId !== keyword.keywordId &&
      normalizeCustomKeywordName(other.name) === normalizeCustomKeywordName(trimmedName),
  );
  const isNameRefused = !isCustomKeywordName(trimmedName) || isNameTaken;
  const isDirty = name !== keyword.name || reminder !== keyword.reminder || script !== initialScript || isJsonInvalid;
  const { isAsking, leave, stay } = useLeaveGuard({ isDirty, navigate });

  function matchesReading({ script: read }: CustomScriptSuggestion): boolean {
    return formatCustomScript(readKeywordScript(read)) === formatCustomScript(script);
  }

  function adoptReading(suggestion: CustomScriptSuggestion): void {
    showScript(readKeywordScript(suggestion.script));
    setIsAutomatic(true);
  }

  function showScript(shown: CompiledCard): void {
    setScript(shown);
    setJson((current) => (current === undefined ? undefined : formatKeywordJson(shown)));
  }

  function editScript(edited: CompiledCard): void {
    showScript(edited);
    setIsAutomatic(false);
  }

  function changeJson(text: string): void {
    const validation = text.trim() === "" ? undefined : validateCustomScriptText(text, KEYWORD_RULES);
    setJson(text);
    setIsAutomatic(false);
    if (validation === undefined) {
      setScript(EMPTY_SCRIPT);
    } else if (validation.isValid) {
      setScript(validation.script);
    }
  }

  function addExample({ effects = [] }: Partial<CompiledCard>): boolean {
    const extended = validateCustomScript({ ...script, effects: [...script.effects, ...effects] }, KEYWORD_RULES);
    if (extended.isValid) {
      changeJson(formatCustomScript(extended.script));
    }
    return extended.isValid;
  }

  function changeReminder(value: string): void {
    setReminder(value);
    if (value.trim() === "" && isAutomatic) {
      showScript(EMPTY_SCRIPT);
    }
  }

  async function save(onDone?: () => void): Promise<void> {
    setHasTriedSave(true);
    if (isNameRefused || isReading || isJsonInvalid) {
      return;
    }
    await run(async () => {
      const saved = await customCardsApi.putKeyword({
        setId,
        keywordId: keyword.keywordId,
        request: {
          name: trimmedName,
          reminder: reminder.trim(),
          script: formatKeywordJson(script) || null,
        },
      });
      onSaved(saved);
      onDone?.();
    });
  }

  return (
    <div className="cc-keyword-editor">
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Field
          label={t("cardLab.keywords.name")}
          value={name}
          maxLength={customCardLimits.keywordNameMaxLength}
          autoComplete="off"
          autoFocus
          hint={t("cardLab.keywords.nameHint", { keyword: `＜${trimmedName || "Berserk"}＞` })}
          error={isNameRefused && (hasTriedSave || trimmedName !== "") ? t("cardLab.keywords.nameInvalid") : undefined}
          onChange={(event) => setName(event.target.value)}
        />
        <div className="aegis-field">
          <label className="aegis-field__label" htmlFor={reminderId}>
            {t("cardLab.keywords.reminder")}
          </label>
          <textarea
            id={reminderId}
            className="aegis-field__control"
            rows={3}
            maxLength={customCardLimits.keywordReminderMaxLength}
            aria-describedby={`${reminderId}-hint`}
            value={reminder}
            placeholder={keywordExample}
            onChange={(event) => changeReminder(event.target.value)}
          />
          <span id={`${reminderId}-hint`} className="aegis-field__message">
            {t("cardLab.keywords.reminderHint")}
          </span>
        </div>
      </form>
      <section aria-labelledby={`${reminderId}-effects`}>
        <header className="cc-effects-header">
          <h2 id={`${reminderId}-effects`} className="cc-step-title">
            {t("cardLab.keywords.effects")}
          </h2>
          {json === undefined ? (
            <Button variant="ghost" size="sm" onClick={() => setJson(formatKeywordJson(script))}>
              {t("customCards.editor.json.advanced")}
            </Button>
          ) : null}
        </header>
        <KeywordReading
          {...usedSuggestion}
          isAutomatic={isAutomatic}
          isDifferent={usedSuggestion.suggestion !== undefined && !matchesReading(usedSuggestion.suggestion)}
          onUse={adoptReading}
        />
        <SentenceEffects
          script={script}
          rules={KEYWORD_RULES}
          section={CustomTextSection.EFFECT.value}
          effectIndexes={script.effects.map((_effect, index) => index)}
          messages={messages}
          onEdited={isJsonInvalid ? undefined : editScript}
        />
        {json === undefined ? null : (
          <ScriptJsonEditor
            text={json}
            problems={jsonProblems}
            hasLastValidScript={script.effects.length > 0}
            guide={
              <ScriptJsonGuide
                rules={KEYWORD_RULES}
                messages={messages}
                onAdd={isJsonInvalid ? undefined : addExample}
              />
            }
            onClose={isJsonInvalid ? undefined : () => setJson(undefined)}
            onChange={({ text }) => changeJson(text)}
          />
        )}
      </section>
      <ActionError error={error} />
      <footer>
        <Button type="submit" form={formId} disabled={isPending || isReading || isJsonInvalid}>
          {t(isPending ? "customCards.status.saving" : "customCards.action.save")}
        </Button>
        <Button variant="ghost" disabled={isPending} onClick={onClose}>
          {t("customCards.action.cancel")}
        </Button>
      </footer>
      {isAsking ? (
        <LeaveDialog
          isSaving={isPending}
          onStay={stay}
          onLeave={leave}
          onSave={() => {
            onShow();
            void save(leave).then(stay);
          }}
        />
      ) : null}
    </div>
  );
}
