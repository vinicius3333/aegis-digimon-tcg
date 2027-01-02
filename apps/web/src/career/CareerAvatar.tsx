import { accountApi } from "@/account/client";
import { getCareerAvatarColor } from "@/career/getCareerAvatarColor";
import { Avatar, type PlayerIdentity } from "@/design/primitives";
import "@/career/avatar.css";

type Props = Pick<PlayerIdentity, "name" | "avatarId" | "avatarUrl"> & { size: number };

export function CareerAvatar({ name, avatarId, avatarUrl, size }: Props) {
  const source = avatarUrl?.startsWith("/account/avatar/") ? `${accountApi.base}${avatarUrl}` : avatarUrl;
  const letterSize = name.trim().includes(" ") ? 0.4 : 0.56;
  return (
    <div className="career-avatar" aria-hidden="true">
      <Avatar
        name={name}
        color={getCareerAvatarColor({ accountKey: name })}
        avatarId={avatarId}
        avatarUrl={source}
        size={size}
        style={{ borderRadius: 0, fontSize: size * letterSize, lineHeight: 1 }}
      />
    </div>
  );
}
