import { CareerButton } from "@/career/shell/CareerButton";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { hasFailed: boolean; onReload: () => void };

export function CareerFriendsLoading({ hasFailed, onReload }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <p className="career-desk__text" role="status">
        {t(hasFailed ? "careerFriends.loadFailed" : "common.loading")}
      </p>
      {hasFailed ? <CareerButton onClick={onReload}>{t("career.retry")}</CareerButton> : null}
    </>
  );
}
