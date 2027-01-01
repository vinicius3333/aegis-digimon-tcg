import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { HudIcon } from "@/career/shell/HudIcon";
import { Field } from "@/design/primitives";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { label?: string; value: string; onChange: (value: string) => void; children?: ReactNode };

export function CareerSearchField({ label, value, onChange, children }: Props) {
  const { t } = useTranslation();
  const searchLabel = label ?? t("career.lab.search");
  const fieldId = useId();
  const field = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(value !== "");

  useEffect(() => {
    if (isOpen) {
      field.current?.querySelector("input")?.focus();
    }
  }, [isOpen]);

  function toggle() {
    playSound("nav");
    if (isOpen) {
      onChange("");
    }
    setIsOpen(!isOpen);
  }

  return (
    <search className="career-search-field" data-open={isOpen || undefined}>
      {isOpen ? (
        <div ref={field} id={fieldId}>
          <Field
            type="search"
            label={searchLabel}
            placeholder={searchLabel}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      ) : null}
      <div className="career-search-field__keys">
        {children}
        <button
          type="button"
          className="career-icon-button"
          data-pad={isOpen ? "back" : undefined}
          aria-label={isOpen ? t("common.close") : searchLabel}
          aria-expanded={isOpen}
          aria-controls={isOpen ? fieldId : undefined}
          onClick={toggle}
        >
          <HudIcon name={isOpen ? "close" : "search"} size={isOpen ? 20 : 26} />
        </button>
      </div>
    </search>
  );
}
