import { Phone } from 'lucide-react';
import type { DeveloperCard } from '../../lib/api/developers';
import { waHref } from '../agents/PhoneGate';
import { WhatsAppGlyph } from '../social/actions';
import { PersonCard } from '../social/PersonCard';

/** A developer in a list. */
export function DeveloperPost({ developer: d }: { developer: DeveloperCard }) {
  const n = d._count.properties;
  const facts = [[n, n === 1 ? 'development' : 'developments'], [d.reels, d.reels === 1 ? 'reel' : 'reels'], [d.completedProjects, 'finished']].filter(([x]) => !!x) as [number, string][];
  return (
    <PersonCard href={`/developers/${d.id}`} name={d.companyName} image={d.logoUrl} verified={d.verified} facts={facts} reels={d.reels > 0}
      meta={d.areas.slice(0, 2).join(', ') || d.location || 'Developer'} about={d.description} />
  );
}

/** Call and WhatsApp, where the developer's number is shown. */
export function DeveloperContact({ developer: d }: { developer: { companyName: string; phone: string | null; whatsapp: string | null } }) {
  return (
    <>
      {d.phone && <a href={`tel:${d.phone.replace(/[^\d+]/g, '')}`} aria-label={`Call ${d.companyName}`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><Phone size={19} strokeWidth={2.2} /></a>}
      {d.whatsapp && <a href={waHref(d.whatsapp, 'Hi, I found you on e-resi.')} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${d.companyName}`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white hover:bg-[#1ebe5b]"><WhatsAppGlyph size={23} /></a>}
    </>
  );
}
