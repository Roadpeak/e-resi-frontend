'use client';

import { useState } from 'react';
import { Phone } from 'lucide-react';
import { PhoneGate, revealedContact } from '../agents/PhoneGate';
import { track } from '../../lib/analytics/track';
import type { Property } from '../../lib/types';

/**
 * Call whoever sells a development: its agent, its developer, or the owner
 * e-resi lists it for. Like an agent's number on a rental, it is shown once
 * the visitor leaves theirs (signed-in people with a phone go straight
 * through), and the seller gets the lead.
 */
export function CallSeller({ property, tone = 'light' }: { property: Property; tone?: 'light' | 'dark' }) {
  const [gate, setGate] = useState(false);
  const agent = property.listedByAgent && !property.developer?.id ? property.listedByAgent : null;
  const key = agent?.id ?? property.slug;
  const name = agent?.displayName ?? property.developer?.name;

  function call() {
    track({ type: 'CONTACT_CLICK', propertyId: property.id, metadata: { channel: 'phone' } });
    const c = revealedContact(key);
    if (c?.phone) { window.location.href = `tel:${c.phone.replace(/[^\d+]/g, '')}`; return; }
    setGate(true);
  }

  const onDark = tone === 'dark';
  return (
    <>
      <button type="button" onClick={call} aria-label={`Call ${name ?? 'the seller'}`} title="Call"
        className={`inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
          onDark ? 'border-white/40 bg-black/35 text-white backdrop-blur-md hover:border-white/70 hover:bg-black/50' : 'border-[#dadce0] bg-white text-[#188038] hover:bg-[#fafafa]'
        }`}>
        <Phone size={19} />
      </button>
      <PhoneGate open={gate} onClose={() => setGate(false)} agentId={agent?.id} agentName={name}
        context={{ propertySlug: property.slug, label: property.name }} />
    </>
  );
}
