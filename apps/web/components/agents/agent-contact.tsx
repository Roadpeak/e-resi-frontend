'use client';

import { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import type { Agent, RevealedContact } from '../../lib/api/agents';
import { cn } from '../../lib/utils';
import { WhatsAppGlyph } from '../social/actions';
import { PhoneGate, revealedContact, waHref } from './PhoneGate';

/** What an agent does, in the words of someone looking for one. */
export const roleOf = (a: Pick<Agent, 'kind'>) => (a.kind === 'COMPANY' ? 'Property agency' : 'Property agent');

/**
 * Call and WhatsApp. An agent's number is shown only to someone who has left
 * theirs, so the first tap asks, and after that they work straight away.
 */
export function AgentContact({ agent, wide = false }: { agent: Agent; /** Spell the call button out, and show the number once known. */ wide?: boolean }) {
  const [gate, setGate] = useState(false);
  const [known, setKnown] = useState<RevealedContact | null>(null);
  useEffect(() => { setKnown(revealedContact(agent.id)); }, [agent.id]);
  if (!agent.phone && !agent.whatsapp) return null;

  const call = cn('flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--s-fill)] text-[15.5px] font-bold hover:bg-[var(--s-fill-hover)]', wide ? 'min-w-12 px-3.5 min-[375px]:px-5' : 'w-12');
  const wa = 'flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#25d366] text-white hover:bg-[#1ebe5b]';
  const phoneIcon = <Phone size={19} strokeWidth={2.2} aria-hidden />;
  return (
    <>
      {agent.phone && (known?.phone
        ? <a href={`tel:${known.phone.replace(/\s/g, '')}`} aria-label={`Call ${agent.displayName}`} className={call}>{phoneIcon}{wide && <><span className="max-[374px]:hidden sm:hidden">Call</span><span className="hidden tabular-nums sm:inline">{known.phone}</span></>}</a>
        : <button type="button" onClick={() => setGate(true)} aria-label={`Call ${agent.displayName}`} className={call}>{phoneIcon}{wide && <span className="max-[374px]:hidden">Call</span>}</button>)}
      {agent.whatsapp && (known?.whatsapp
        ? <a href={waHref(known.whatsapp, 'Hi, I found you on e-resi.')} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${agent.displayName}`} className={wa}><WhatsAppGlyph size={23} /></a>
        : <button type="button" onClick={() => setGate(true)} aria-label={`WhatsApp ${agent.displayName}`} className={wa}><WhatsAppGlyph size={23} /></button>)}
      <PhoneGate open={gate} onClose={() => setGate(false)} agentId={agent.id} agentName={agent.displayName} onRevealed={setKnown} />
    </>
  );
}
