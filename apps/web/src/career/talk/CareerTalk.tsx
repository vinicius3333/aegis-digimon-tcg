import type { ReactNode } from "react";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useTypedText } from "@/career/talk/useTypedText";
import "@/career/talk/talk.css";

type Props = { name: string; line: string; children: ReactNode };

export function CareerTalk({ name, line, children }: Props) {
  const { shown, finish } = useTypedText({ text: line });
  return (
    <section className="career-talk" aria-label={name} onClick={finish}>
      <div className="career-window career-talk__text">
        <CareerCharm name={name} />
        <div>
          <p className="career-tag">{name}</p>
          <p className="aegis-sr-only" aria-live="polite">
            {line}
          </p>
          <p className="career-talk__line" aria-hidden="true">
            {shown}
            <span>{line.slice(shown.length)}</span>
          </p>
        </div>
      </div>
      <div className="career-talk__commands" onKeyDown={moveMenuFocus}>
        {children}
      </div>
    </section>
  );
}
