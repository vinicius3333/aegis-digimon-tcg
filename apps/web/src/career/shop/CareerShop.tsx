import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { useState } from "react";
import { careerApi } from "@/career/careerApi";
import type { CareerRoute } from "@/career/CareerRoute";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { prepareFlight } from "@/career/result/prepareFlight";
import { CareerPanelScene } from "@/career/shell/CareerPanelScene";
import { CareerTabs } from "@/career/shell/CareerTabs";
import { CareerBuySheet } from "@/career/shop/CareerBuySheet";
import { CareerNextUnlock } from "@/career/shop/CareerNextUnlock";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { CareerShelf } from "@/career/shop/CareerShelf";
import { CareerStarterShelf } from "@/career/shop/CareerStarterShelf";
import { ShopShelf } from "@/career/shop/ShopShelf";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  initialShelf?: ShopShelf;
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: (message: string) => void;
  onStarter: (starter: CareerShopStarter, isReplay?: boolean) => void;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerShop({ initialShelf, profile, busy, run, onNotice, onNavigate, onStarter }: Props) {
  const { t } = useTranslation();
  const [shelf, setShelf] = useState<ShopShelf>(initialShelf ?? ShopShelf.BOOSTERS.value);
  const [productId, setProductId] = useState<string>();
  const product = productId ? findBoosterProduct(productId) : undefined;

  async function buyPacks({ productId: boughtId, amount }: CareerPackOrder) {
    const fly = prepareFlight({ from: ".career-buy__pack", to: ".career-bar__place img", amount });
    if (await run(() => careerApi.buyPacks({ productId: boughtId, amount }))) {
      fly();
      onNotice(amount === 1 ? t("career.shop.boughtOne") : t("career.shop.boughtMany", { count: amount }));
    }
  }

  async function buyStarter(starter: CareerShopStarter) {
    if (await run(() => careerApi.buyStarter(starter))) {
      onStarter(starter);
    }
  }

  return (
    <CareerPanelScene
      floatingNotice
      image={getCityStillPath({ name: "shop" })}
      label={t("career.tab.shop")}
      detail={
        product ? (
          <CareerBuySheet
            key={product.value}
            product={product}
            profile={profile}
            busy={busy}
            onBuy={(order) => void buyPacks(order)}
            onClose={() => setProductId(undefined)}
          />
        ) : null
      }
    >
      <CareerTabs
        label={t("career.tab.shop")}
        tabs={[
          { value: ShopShelf.BOOSTERS.value, label: t("career.home.boosters") },
          { value: ShopShelf.STARTERS.value, label: t("career.service.starters") },
        ]}
        value={shelf}
        onChange={(next) => {
          setProductId(undefined);
          setShelf(next);
        }}
      />
      {shelf === ShopShelf.BOOSTERS.value ? (
        <CareerShelf profile={profile} selectedId={productId} onSelect={setProductId} />
      ) : (
        <CareerStarterShelf
          key={profile.starters.length}
          profile={profile}
          busy={busy}
          onBuy={(starter) => void buyStarter(starter)}
          onReplay={(starter) => onStarter(starter, true)}
        />
      )}
      <CareerNextUnlock
        showStarters={shelf === ShopShelf.STARTERS.value}
        victories={profile.victories}
        onNavigate={onNavigate}
      />
    </CareerPanelScene>
  );
}
