import { useEffect, useState, type RefObject } from "react";
import type { CityGreeting } from "@/career/city/residents/CityGreeting";
import type { CityResident } from "@/career/city/residents/CityResident";
import { cityResidentSpots } from "@/career/city/residents/cityResidentSpots";
import { getResidentLineKey } from "@/career/city/residents/getResidentLineKey";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/city/residents/residents.css";

const SHOWN_MILLISECONDS = 3200;

type Props = {
  residents: readonly CityResident[];
  greeting: CityGreeting | undefined;
  elements: RefObject<Map<string, HTMLElement>>;
  onGreet: (greeting: CityGreeting | undefined) => void;
};

export function CityResidentButtons({ residents, greeting, elements, onGreet }: Props) {
  const { t } = useTranslation();
  const [taps, setTaps] = useState<Readonly<Record<string, number>>>({});

  useEffect(() => {
    if (!greeting) {
      return undefined;
    }
    const timer = setTimeout(() => onGreet(undefined), SHOWN_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [greeting, onGreet]);

  return (
    <ul className="city-residents" aria-label={t("career.resident.list")}>
      {residents.map(({ id, name }, index) => {
        const isTalking = greeting?.residentId === id;
        return (
          <li
            key={id}
            data-side={cityResidentSpots[index]![0] < 0 ? "left" : "right"}
            ref={(element) => {
              if (element) {
                elements.current.set(id, element);
              } else {
                elements.current.delete(id);
              }
            }}
          >
            <button
              type="button"
              aria-label={name}
              onClick={() => {
                playSound("group");
                const greets = Object.values(taps).reduce((sum, count) => sum + count, 0);
                const own = taps[id] ?? 0;
                setTaps({ ...taps, [id]: own + 1 });
                onGreet({
                  residentId: id,
                  count: greets + 1,
                  lineKey: getResidentLineKey({ residentId: id, taps: own, greets }),
                });
              }}
            />
            {isTalking ? (
              <p key={greeting.count} role="status">
                <strong>{name}</strong>
                {t(greeting.lineKey)}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
