import { BadgeCheck } from 'lucide-react';

/**
 * The blue verified badge. Shown only for an approved agent or agency whose
 * badge an admin has not paused (badgeRemovedAt), so it keeps meaning "e-resi
 * has checked who this is".
 */
export function VerifiedBadge({ size = 16, className = '' }: { size?: number; className?: string }) {
  return <BadgeCheck size={size} className={`inline-block shrink-0 fill-[#20a7f4] align-middle text-white ${className}`} aria-label="Verified" />;
}

/** Whether a developer shows the badge: an approved account whose badge is not paused. */
export const developerVerified = (d?: { kybStatus?: string | null; badgeRemovedAt?: string | null } | null) =>
  !!d && d.kybStatus === 'APPROVED' && !d.badgeRemovedAt;

/** Whether an agent shows the badge: approved (when the status is known) and not paused. */
export const agentVerified = (a?: { kybStatus?: string | null; badgeRemovedAt?: string | null } | null) =>
  !!a && (a.kybStatus == null || a.kybStatus === 'APPROVED') && !a.badgeRemovedAt;
