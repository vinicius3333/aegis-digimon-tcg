import { getCareerCharmPath } from "@/career/standee/getCareerCharmPath";
import "@/career/portrait/charm.css";

type Props = { name: string };

export function CareerCharm({ name }: Props) {
  return <img className="career-charm" src={getCareerCharmPath(name)} alt="" draggable={false} />;
}
