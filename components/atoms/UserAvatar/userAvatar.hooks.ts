export function getUserInitials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) return "?";
  return parts.map((part) => part[0]?.toUpperCase()).join("");
}

export function getSafeProfileImage(image?: string | null) {
  if (!image) return null;
  if (image.startsWith("/")) return image;

  try {
    const url = new URL(image);
    return url.protocol === "https:" || url.protocol === "http:" ? image : null;
  } catch {
    return null;
  }
}
