import type { ComponentProps, RefObject } from "react";
import type { CityGreeting } from "@/career/city/residents/CityGreeting";
import type { CityResident } from "@/career/city/residents/CityResident";
import { CityResidentRig } from "@/career/city/residents/CityResidentRig";
import { cityResidentSpots } from "@/career/city/residents/cityResidentSpots";
import { CityResidentStandee } from "@/career/city/residents/CityResidentStandee";
import { CareerCityScene } from "@/career/city/scene/CareerCityScene";
import { cityMoods } from "@/career/city/scene/cityMoods";

const PHASE_STEP = 0.37;

type Props = Omit<ComponentProps<typeof CareerCityScene>, "children"> & {
  residents: readonly CityResident[];
  greeting: CityGreeting | undefined;
  elements: RefObject<Map<string, HTMLElement>>;
};

export function CityResidentScene({ residents, greeting, elements, ...city }: Props) {
  const { theme, reducedMotion } = city;
  return (
    <CareerCityScene {...city}>
      <CityResidentRig residents={residents} elements={elements} />
      {residents.map((resident, index) => (
        <CityResidentStandee
          key={resident.id}
          resident={resident}
          spot={cityResidentSpots[index]!}
          phase={index * PHASE_STEP}
          cheers={greeting?.residentId === resident.id ? greeting.count : 0}
          light={theme.cardLight}
          night={cityMoods[theme.value].night}
          reducedMotion={reducedMotion}
        />
      ))}
    </CareerCityScene>
  );
}
