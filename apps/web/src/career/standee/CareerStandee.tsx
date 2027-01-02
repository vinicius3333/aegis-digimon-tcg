import { Suspense, useMemo } from "react";
import { getCareerCharmPath } from "@/career/standee/getCareerCharmPath";
import { ClientErrorBoundary } from "@/clientErrors/ClientErrorBoundary";
import { isWebGlAvailable } from "@/game/arena3d/isWebGlAvailable";
import { createLazyComponent } from "@/net/createLazyComponent";
import "@/career/standee/standee.css";

const CareerStandeeScene = createLazyComponent({
  load: () => import("@/career/standee/CareerStandeeScene"),
  pick: (module) => module.CareerStandeeScene,
});

type Props = { name: string };

export function CareerStandee({ name }: Props) {
  const canShowScene = useMemo(isWebGlAvailable, []);
  const charm = <img src={getCareerCharmPath(name)} alt="" draggable={false} />;
  return (
    <div className="career-standee" aria-hidden="true">
      {canShowScene ? (
        <ClientErrorBoundary fallback={charm}>
          <Suspense fallback={null}>
            <CareerStandeeScene name={name} />
          </Suspense>
        </ClientErrorBoundary>
      ) : (
        charm
      )}
    </div>
  );
}
