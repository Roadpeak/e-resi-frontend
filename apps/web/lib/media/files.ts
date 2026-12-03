/** A file in our storage, as asked for through the site. See app/files/[...path]/route.ts. */
const STORED = /^https:\/\/[^/]+\.digitaloceanspaces\.com\/(e-resi\/(?:tours|properties|rentals)\/[a-f0-9]{16,40}(?:(?:\.s)?\.web(?:-scroll)?(?:-720)?)?\.(?:glb|mp4|m4v|mov|webm|jpg|jpeg|png|webp))$/;

/**
 * The address to load a stored file from. Anything not in our storage, such as
 * a Cloudinary picture, is already served from close by and comes back as it was.
 */
export function fileUrl(url: string): string {
  const key = STORED.exec(url)?.[1];
  return key ? `/files/${key}${key.endsWith('.glb') ? '.bin' : ''}` : url;
}
