import type { ReactNode } from "react";
import "@/career/shell/nameplate.css";

type Props = { title: string; children?: ReactNode };

export function RoguelikePlate({ title, children }: Props) {
  return (
    <div className="career-nameplate arena-plate">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
