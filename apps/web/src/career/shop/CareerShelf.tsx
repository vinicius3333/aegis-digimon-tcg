import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { CareerPackGrid } from "@/career/shop/CareerPackGrid";

type Props = {
  profile: CareerProfile;
  selectedId: string | undefined;
  onSelect: (productId: string) => void;
};

export function CareerShelf({ profile, selectedId, onSelect }: Props) {
  const openProducts = getCareerOpenProducts({ victories: listCareerUnlocks(profile) });
  return (
    <CareerPackGrid
      productIds={[...openProducts].reverse()}
      owned={profile.collection.cards}
      price={careerEconomy.boosterPrice}
      selectedId={selectedId}
      onSelect={onSelect}
    />
  );
}
