import { ArenaInputDevice } from "@/game/input/ArenaInputDevice";
import type { RefObject } from "react";
import { useTranslation } from "@/i18n/useTranslation";
import { useArenaInput } from "@/game/input/useArenaInput";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { ArenaInputHint } from "@/game/input/ArenaInputHint";
import { ArenaInputPrompts } from "@/game/input/ArenaInputPrompts";

type Props = {
  root: RefObject<HTMLElement | null>;
  cancelable: boolean;
  onCancel: () => void;
  onGamepadInput: () => void;
};

const keyboardLabels = {
  confirm: "Enter",
  cancel: "Esc",
  inspect: "I",
  turn: "T",
  regions: "Q E",
  navigate: "↑↓←→",
  scroll: "PgUp PgDn",
  menu: undefined,
};

export function ArenaInput({ root, cancelable, onCancel, onGamepadInput }: Props) {
  const { t } = useTranslation();
  const { device, layout, getPrompts, inSurface, canCancel, canInspect, reordering } = useArenaInput({
    root,
    onCancel,
    onGamepadInput,
  });
  if (!device) {
    return null;
  }
  const gamepad = device === ArenaInputDevice.GAMEPAD.value ? layout : undefined;
  const face = gamepad ? "face" : undefined;
  const labels = gamepad ? { ...gamepad.labels, navigate: "✥", scroll: "RS" } : keyboardLabels;
  return (
    <>
      <ArenaInputPrompts
        getPrompts={getPrompts}
        face={!!gamepad}
        layout={gamepad?.value}
        glyphs={{
          [ArenaInputCommand.CONFIRM.value]: labels.confirm,
          [ArenaInputCommand.CANCEL.value]: labels.cancel,
          [ArenaInputCommand.TURN.value]: labels.turn,
          [ArenaInputCommand.INSPECT.value]: labels.inspect,
          [ArenaInputCommand.MENU.value]: labels.menu,
        }}
      />
      {reordering ? (
        <aside className="arena-input-hints" aria-label={t("game.input.controls")} data-arena-input-device={device}>
          <span className="arena-input-hint">{t("game.input.reorder")}</span>
        </aside>
      ) : inSurface ? null : (
        <aside
          className="arena-input-hints"
          aria-label={t("game.input.controls")}
          data-arena-input-device={device}
          data-arena-input-layout={gamepad?.value}
        >
          <ArenaInputHint glyph={labels.confirm} shape={face} button="confirm">
            {t("game.input.select")}
          </ArenaInputHint>
          {canCancel || cancelable ? (
            <ArenaInputHint glyph={labels.cancel} shape={face} button="cancel">
              {t("common.cancel")}
            </ArenaInputHint>
          ) : null}
          {canInspect ? (
            <ArenaInputHint glyph={labels.inspect} shape={face} button="inspect">
              {t("game.input.inspect")}
            </ArenaInputHint>
          ) : null}
          <ArenaInputHint glyph={labels.regions} secondary>
            {t("game.input.region")}
          </ArenaInputHint>
          <ArenaInputHint glyph={labels.scroll} shape={gamepad ? "pad" : undefined} secondary>
            {t("game.input.scroll")}
          </ArenaInputHint>
          <ArenaInputHint glyph={labels.navigate} shape={gamepad ? "pad" : undefined} secondary>
            {t("game.input.navigate")}
          </ArenaInputHint>
        </aside>
      )}
    </>
  );
}
