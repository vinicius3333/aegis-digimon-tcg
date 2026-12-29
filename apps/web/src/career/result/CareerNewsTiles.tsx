import type { CareerNews } from "@/career/result/CareerNews";
import { HudIcon } from "@/career/shell/HudIcon";
import "@/career/result/newsTiles.css";

type Props = { news: readonly CareerNews[] };

export function CareerNewsTiles({ news }: Props) {
  return (
    <ul className="career-news-tiles">
      {news.map(({ icon, label }) => (
        <li key={label}>
          <HudIcon name={icon} size={44} />
          {label}
        </li>
      ))}
    </ul>
  );
}
