import { createContext } from "react";

type AddSlot = (slot: HTMLElement | null) => (() => void) | undefined;

export const CareerNoticeSlots = createContext<AddSlot>(() => undefined);
