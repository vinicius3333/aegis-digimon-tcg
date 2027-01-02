import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useState } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerCreate } from "@/career/lab/CareerCreate";
import { CareerDismantle } from "@/career/lab/CareerDismantle";
import { LabDesk } from "@/career/lab/LabDesk";
import { CareerLockedScene } from "@/career/shell/CareerLockedScene";
import { CareerPanelScene } from "@/career/shell/CareerPanelScene";
import { CareerTabs } from "@/career/shell/CareerTabs";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/lab/lab.css";

type Props = {
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: (message: string) => void;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerLab({ onNavigate, ...props }: Props) {
  const { t } = useTranslation();
  const [desk, setDesk] = useState<LabDesk>(LabDesk.CREATE.value);
  const image = getCityStillPath({ name: "lab" });
  const { profile } = props;

  if (!isCareerServiceOpen({ service: CareerService.LAB.value, victories: listCareerUnlocks(profile) })) {
    return <CareerLockedScene image={getCityStillPath({ name: "decks" })} profile={profile} onNavigate={onNavigate} />;
  }
  return (
    <CareerPanelScene floatingNotice image={image} label={t("career.home.lab")}>
      <CareerTabs
        label={t("career.home.lab")}
        tabs={[
          { value: LabDesk.CREATE.value, label: t("career.lab.create") },
          { value: LabDesk.TAKE_APART.value, label: t("career.lab.takeApart") },
        ]}
        value={desk}
        onChange={setDesk}
      />
      {desk === LabDesk.CREATE.value ? <CareerCreate {...props} /> : <CareerDismantle {...props} />}
    </CareerPanelScene>
  );
}
