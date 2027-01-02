import { createPortal } from "react-dom";
import type { useCareerPad } from "@/career/gamepad/useCareerPad";
import { ArenaInputHint } from "@/game/input/ArenaInputHint";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

type Props = Pick<ReturnType<typeof useCareerPad>, "layout" | "actions"> & { notice: TranslationKey | undefined };

export function CareerPadBar({ layout, actions, notice }: Props) {
  const { t } = useTranslation();
  const { labels, value } = layout;
  const { confirm, back, details, previous, next, menu } = actions;
  return createPortal(
    <aside className="career-pad-bar" aria-label={t("game.input.controls")} data-arena-input-layout={value}>
      <span className="career-pad-bar__menu">
        {menu ? (
          <ArenaInputHint glyph={labels.menu} shape="pad">
            {t("career.menu.pause")}
          </ArenaInputHint>
        ) : null}
      </span>
      {notice ? (
        <strong className="career-pad-bar__notice" role="status">
          {t(notice)}
        </strong>
      ) : null}
      {previous || next ? (
        <ArenaInputHint glyph={labels.regions} shape="pad">
          {t("career.pad.tabs")}
        </ArenaInputHint>
      ) : null}
      {details ? (
        <ArenaInputHint glyph={labels.inspect} shape="face" button="inspect">
          {t("game.input.inspect")}
        </ArenaInputHint>
      ) : null}
      {back ? (
        <ArenaInputHint glyph={labels.cancel} shape="face" button="cancel">
          {t("mobile.back")}
        </ArenaInputHint>
      ) : null}
      {confirm ? (
        <ArenaInputHint glyph={labels.confirm} shape="face" button="confirm">
          {t("game.input.select")}
        </ArenaInputHint>
      ) : null}
    </aside>,
    document.body,
  );
}
