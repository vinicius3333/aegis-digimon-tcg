import { sentInputKeys } from "@/game/input/sentInputKeys";

type Params = { element: HTMLElement; key: string };

export function sendInputKey({ element, key }: Params): void {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  sentInputKeys.add(event);
  element.dispatchEvent(event);
}
