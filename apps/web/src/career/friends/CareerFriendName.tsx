import type { Friend } from "@aegis/shared/friends/Friend";
import type { ReactNode } from "react";
import { CareerAvatar } from "@/career/CareerAvatar";

type Props = { friend: Friend; children?: ReactNode };

export function CareerFriendName({ friend, children }: Props) {
  const { displayName, avatarId, avatarUrl } = friend;
  return (
    <span className="career-friend">
      <CareerAvatar name={displayName} avatarId={avatarId} avatarUrl={avatarUrl ?? undefined} size={36} />
      <span>
        <strong>{displayName}</strong>
        {children}
      </span>
    </span>
  );
}
