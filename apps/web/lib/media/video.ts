import { fileUrl } from './files';

/**
 * Addresses for the films.
 *
 * Films in our own storage are prepared when they are uploaded: <id>.web.mp4 for
 * computers and <id>.web-720.mp4 for phones. Older ones are on Cloudinary, which
 * converts as it sends.
 */

/** Cloudinary delivery URLs always carry this segment before the version. */
const UPLOAD_SEGMENT = '/upload/';

function isCloudinaryVideo(url: string): boolean {
  return url.includes('res.cloudinary.com') && url.includes('/video/upload/');
}

/**
 * Insert a transformation into a Cloudinary URL.
 *
 * Returns the URL untouched when it is not Cloudinary — local development
 * uses sample videos from other hosts, and a mangled URL there would break
 * the tour rather than degrade it.
 */
function withTransform(url: string, transform: string): string {
  if (!url || !isCloudinaryVideo(url)) return url;
  // Already transformed — do not stack a second set of parameters.
  const [base, rest] = url.split(UPLOAD_SEGMENT);
  if (!rest || rest.startsWith(transform)) return url;
  return `${base}${UPLOAD_SEGMENT}${transform}/${rest}`;
}

/**
 * For video that plays straight through — a looping hero, a preview card.
 */
const PLAYBACK = 'f_auto,vc_auto,q_auto:eco,w_1280,c_limit';

/** A still frame for `poster`, so the first paint is not a black box. */
const POSTER = 'f_jpg,q_auto:good,so_0';

/**
 * Video URL for a short clip that loops on a page. `f_auto` lets Cloudinary
 * send WebM to browsers that prefer it.
 */
export function playbackVideoUrl(url: string): string {
  return withTransform(fileUrl(url), PLAYBACK);
}

/** Poster frame for a video URL, or undefined when one cannot be derived. */
export function videoPosterUrl(url: string): string | undefined {
  if (!url || !isCloudinaryVideo(url)) return undefined;
  const transformed = withTransform(url, POSTER);
  // Cloudinary serves the frame as an image; swap the extension so the
  // browser is not handed a .mp4 it will try to decode as video.
  return transformed.replace(/\.(mp4|mov|webm|m4v)(\?|$)/i, '.jpg$2');
}

/** A whole film, to be watched. `light` is for phones and slow connections. */
export function filmUrl(url: string, light = false): string {
  if (isCloudinaryVideo(url)) return withTransform(url, light ? 'f_mp4,vc_h264,q_auto:eco,w_1280,c_limit' : 'f_mp4,vc_h264,q_auto:good,w_1920,c_limit');
  return fileUrl(light ? url.replace(/\.web\.mp4$/, '.web-720.mp4') : url);
}

/** The still shown before a film plays. */
export function filmCover(film: { videoUrl: string; thumbnailUrl?: string | null }): string | undefined {
  return film.thumbnailUrl || videoPosterUrl(film.videoUrl);
}
