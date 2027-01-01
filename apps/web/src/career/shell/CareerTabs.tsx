import { useLayoutEffect, useRef } from "react";
import { toLocalPixels } from "@/career/shell/toLocalPixels";
import { motionPreference } from "@/design/motion/motionPreference";
import { playSound } from "@/design/sound";

type Tab<Value extends string> = { value: Value; label: string };

type Props<Value extends string> = {
  label: string;
  tabs: readonly Tab<Value>[];
  value: Value;
  onChange: (value: Value) => void;
};

export function CareerTabs<Value extends string>({ label, tabs, value, onChange }: Props<Value>) {
  const bar = useRef<HTMLElement>(null);
  const lastBox = useRef<{ left: number; width: number }>(undefined);
  const lastTop = useRef<number>(undefined);
  const isReduced = motionPreference.useReduced();

  function getPanel() {
    return bar.current?.closest(".career-window");
  }

  useLayoutEffect(() => {
    const face = bar.current?.querySelector<HTMLElement>("[aria-current] > .career-tab__face");
    const tab = face?.parentElement;
    if (!face || !tab) {
      return;
    }
    const from = lastBox.current;
    const box = { left: tab.offsetLeft, width: tab.offsetWidth };
    lastBox.current = box;
    if (from && from.left !== box.left && !isReduced) {
      const slide = `translateX(${from.left - box.left}px) scaleX(${from.width / box.width})`;
      face.animate?.([{ transform: slide }, { transform: "none" }], { duration: 200, easing: "ease-out" });
    }
    const panel = getPanel();
    if (panel && lastTop.current !== undefined && !isReduced) {
      const rise = toLocalPixels({ host: panel, pixels: lastTop.current - panel.getBoundingClientRect().top });
      panel.animate?.([{ transform: `translateY(${rise}px)` }, { transform: "none" }], {
        duration: 200,
        easing: "ease-out",
      });
    }
    lastTop.current = undefined;
  }, [value, isReduced]);

  return (
    <nav ref={bar} className="career-tabs" data-pad="tabs" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          className="career-tab"
          aria-current={tab.value === value ? "page" : undefined}
          onClick={() => {
            if (tab.value !== value) {
              playSound("nav");
              lastTop.current = getPanel()?.getBoundingClientRect().top;
              onChange(tab.value);
            }
          }}
        >
          {tab.value === value ? <i className="career-tab__face" /> : null}
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
