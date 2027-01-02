import { ConnectionQuality } from "@aegis/shared/protocol/ConnectionQuality";
import { getConnectionQualityForLatency } from "@aegis/shared/protocol/getConnectionQualityForLatency";
import { useSyncExternalStore } from "react";
import type { CareerSite } from "@/career/shell/CareerSite";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

const statusKeys: Record<ConnectionQuality, TranslationKey> = {
  [ConnectionQuality.EXCELLENT.value]: "connectionSignal.excellent",
  [ConnectionQuality.GOOD.value]: "connectionSignal.good",
  [ConnectionQuality.FAIR.value]: "connectionSignal.fair",
  [ConnectionQuality.POOR.value]: "connectionSignal.poor",
};

type Props = NonNullable<CareerSite["connection"]>;

export function CareerConnectionLine({ connected, latency }: Props) {
  const { t } = useTranslation();
  const latencyMs = useSyncExternalStore(latency.subscribe, latency.get);
  if (latencyMs === undefined) {
    return null;
  }
  const quality = connected ? getConnectionQualityForLatency(latencyMs) : undefined;
  return (
    <p className="career-pause__line">
      <span>
        {quality
          ? t("connectionSignal.withLatency", { status: t(statusKeys[quality.value]), ms: latencyMs })
          : t("connectionSignal.disconnected")}
      </span>
      <span className="career-level" aria-hidden="true">
        {[1, 2, 3, 4].map((level) => (
          <i key={level} data-lit={(quality && level <= quality.bars) || undefined} />
        ))}
      </span>
    </p>
  );
}
