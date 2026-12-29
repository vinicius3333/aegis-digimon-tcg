import {
  INITIALS_AVATAR,
  isDigimonWorldAvatarId,
  type AvatarChoice,
  type AvatarSource,
} from "@aegis/shared/account/avatars";

export type AccountAvatarRow = {
  id: string;
  avatar_url: string | null;
  avatar_id: AvatarChoice;
  avatar_image_version: string | null;
};

export function resolveAccountAvatar(row: AccountAvatarRow) {
  const avatarId = isDigimonWorldAvatarId(row.avatar_id) ? row.avatar_id : null;
  const avatarImageVersion = row.avatar_image_version == null ? null : Number(row.avatar_image_version);
  const uploadedUrl = avatarImageVersion === null ? null : `/account/avatar/${row.id}/image?v=${avatarImageVersion}`;
  const avatarUrl = uploadedUrl ?? (row.avatar_id === INITIALS_AVATAR ? null : row.avatar_url);
  let avatarSource: AvatarSource = "initials";
  if (uploadedUrl) {
    avatarSource = "upload";
  } else if (avatarId) {
    avatarSource = "digimon";
  } else if (avatarUrl) {
    avatarSource = "discord";
  }
  return { avatarId, avatarUrl, avatarImageVersion, avatarSource };
}
