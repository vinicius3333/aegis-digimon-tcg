import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CareerPadBar } from "@/career/gamepad/CareerPadBar";
import { CareerPadCursor } from "@/career/gamepad/CareerPadCursor";
import { useCareerPad } from "@/career/gamepad/useCareerPad";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { ArenaInputDevice } from "@/game/input/ArenaInputDevice";
import { ArenaInputPrompts } from "@/game/input/ArenaInputPrompts";
import type { TranslationKey } from "@/i18n/translationTypes";
import "@/career/gamepad/careerPad.css";

const NOTICE_MILLISECONDS = 3000;

const connectionNotices = {
  connected: "career.pad.connected",
  disconnected: "career.pad.disconnected",
} as const satisfies Record<string, TranslationKey>;

type Props = { root: RefObject<HTMLElement | null>; place: string };

export function CareerPad({ root, place }: Props) {
  const [notice, setNotice] = useState<TranslationKey>();
  const { device, layout, actions, getCurrent } = useCareerPad({
    root,
    place,
    onConnect: (isConnected) => setNotice(isConnected ? connectionNotices.connected : connectionNotices.disconnected),
  });
  const shownActions = useRef(actions);
  shownActions.current = actions;
  const isGamepad = device === ArenaInputDevice.GAMEPAD.value;
  const hasBar = isGamepad || notice === connectionNotices.disconnected;

  useEffect(() => {
    const timer = setTimeout(() => setNotice(undefined), NOTICE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-career-pad-bar", hasBar);
    return () => document.documentElement.removeAttribute("data-career-pad-bar");
  }, [hasBar]);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (!device) {
      return undefined;
    }
    dataset.careerPad = device;
    return () => {
      delete dataset.careerPad;
    };
  }, [device]);

  const getPrompts = useCallback(() => {
    const { main, previous, next } = shownActions.current;
    return [
      { element: main, command: ArenaInputCommand.TURN.value },
      { element: previous, command: ArenaInputCommand.PREVIOUS_REGION.value },
      { element: next, command: ArenaInputCommand.NEXT_REGION.value },
    ].flatMap(({ element, command }) => (element ? [{ element, command }] : []));
  }, []);

  const [previousGlyph, nextGlyph] = layout.labels.regions.split(" ");
  return (
    <>
      {device ? <CareerPadCursor getTarget={getCurrent} /> : null}
      {isGamepad ? (
        <ArenaInputPrompts
          face
          getPrompts={getPrompts}
          layout={layout.value}
          glyphs={{
            [ArenaInputCommand.TURN.value]: layout.labels.turn,
            [ArenaInputCommand.PREVIOUS_REGION.value]: previousGlyph,
            [ArenaInputCommand.NEXT_REGION.value]: nextGlyph,
          }}
        />
      ) : null}
      {hasBar ? <CareerPadBar layout={layout} actions={isGamepad ? actions : {}} notice={notice} /> : null}
    </>
  );
}
