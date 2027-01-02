import { useTranslation } from "@/i18n/useTranslation";
import { pathForRoute } from "@/routes";

type Props = { reason: string };

export function CareerAddFriend({ reason }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <p className="career-desk__text">{reason}</p>
      <a className="career-button" href={pathForRoute({ screen: "friends" })}>
        {t("careerFriends.addFriend")}
      </a>
    </>
  );
}
