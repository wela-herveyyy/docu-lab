import { getSafeProfileImage, getUserInitials } from "./userAvatar.hooks";

type UserAvatarProps = {
  name: string;
  image?: string | null;
};

export function UserAvatar({ name, image }: UserAvatarProps) {
  const profileImage = getSafeProfileImage(image);

  return (
    <span
      aria-label={`${name} profile`}
      role={profileImage ? "img" : undefined}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-variant bg-cover bg-center text-xs font-semibold text-primary"
      style={
        profileImage
          ? { backgroundImage: `url(${JSON.stringify(profileImage)})` }
          : undefined
      }
      title={name}
    >
      {profileImage ? null : getUserInitials(name)}
    </span>
  );
}
