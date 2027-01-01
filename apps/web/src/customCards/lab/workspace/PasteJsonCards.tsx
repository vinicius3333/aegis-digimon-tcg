import { useId, useRef } from "react";
import { customCardFactFields } from "@aegis/shared/customCards/customCardFactFields";
import { PastedLines } from "@/customCards/lab/workspace/PastedLines";
import { pasteJsonExample } from "@/customCards/lab/workspace/pasteJsonExample";
import { Icons } from "@/design/icons";
import { Button } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";
import "@/customCards/lab/workspace/pasteCardsDialog.css";

type Props = { canUseExample: boolean; onUse: (text: string) => void };

const CARD_FIELDS = [...customCardFactFields, "script"];

export function PasteJsonCards({ canUseExample, onUse }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <section aria-labelledby={id}>
      <h3 id={id}>{t("cardLab.pasteCards.jsonTitle")}</h3>
      <p>{t("cardLab.pasteCards.jsonHelp")}</p>
      <div className="cc-paste-json__actions">
        <Button variant="secondary" icon={Icons.Upload} onClick={() => fileRef.current?.click()}>
          {t("cardLab.pasteCards.jsonFile")}
        </Button>
        <input
          ref={fileRef}
          hidden
          type="file"
          accept=".json,application/json"
          aria-label={t("cardLab.pasteCards.jsonFile")}
          onChange={(event) => {
            void event.target.files?.[0]?.text().then(onUse);
            event.target.value = "";
          }}
        />
        {canUseExample ? (
          <Button variant="secondary" onClick={() => onUse(pasteJsonExample)}>
            {t("cardLab.pasteCards.jsonExample")}
          </Button>
        ) : null}
      </div>
      <PastedLines title={t("cardLab.pasteCards.jsonFields")} lines={CARD_FIELDS} />
    </section>
  );
}
