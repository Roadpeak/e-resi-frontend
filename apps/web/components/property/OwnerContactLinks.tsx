'use client';

import { track } from '../../lib/analytics/track';
import type { Property } from '../../lib/types';

/**
 * Call and WhatsApp for a development e-resi lists on a developer's behalf.
 * The API only sends the numbers when the team chose to show them. Renders
 * nothing for listings run from an account.
 */
export function OwnerContactLinks({ property, onDark = false, className = '' }: { property: Property; onDark?: boolean; className?: string }) {
  const d = property.developer;
  if (!d || d.id || property.listedByAgent || (!d.phone && !d.whatsapp)) return null;
  const color = onDark ? '#fff' : '#18191a';
  const tap = (channel: string) => track({ type: 'CONTACT_CLICK', propertyId: property.id, metadata: { channel } });
  const wa = d.whatsapp?.replace(/\D/g, '').replace(/^0/, '254');
  return (
    <div className={`flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-medium ${className}`}>
      {d.phone && <a href={`tel:${d.phone.replace(/[^\d+]/g, '')}`} onClick={() => tap('phone')} className="underline underline-offset-4" style={{ color }}>{d.phone}</a>}
      {wa && (
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I'm interested in ${property.name} on e-resi.`)}`} target="_blank" rel="noopener noreferrer"
          onClick={() => tap('whatsapp')} className="underline underline-offset-4" style={{ color }}>WhatsApp</a>
      )}
    </div>
  );
}
