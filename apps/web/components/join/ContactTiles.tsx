'use client';

import { Building2, CircleHelp, HeartHandshake, KeyRound, Newspaper, ReceiptText } from 'lucide-react';
import type { SupportCategory } from '../../lib/api/support';
import { useAuthStore } from '../../lib/stores/auth.store';
import { Tile, Title } from './kit';
import { TINT } from './styles';

const ABOUT: [SupportCategory, string, string, string, typeof KeyRound][] = [
  ['ENQUIRY', 'A home I saw', 'To buy or to rent', TINT.cyan, KeyRound],
  ['HELP', 'Something isn’t working', 'We’ll sort it out', TINT.pink, CircleHelp],
  ['PARTNERSHIP', 'Listing with you', 'Agents and developers', TINT.yellow, Building2],
  ['BILLING', 'A payment', 'Invoices and prices', TINT.green, ReceiptText],
  ['PARTNERSHIP', 'Working together', 'Partners and friends', TINT.grey, HeartHandshake],
  ['OTHER', 'Press, or anything else', 'Go on, surprise us', TINT.grey, Newspaper],
];

/** "What's it about?": each answer opens the chat on that subject. */
export function ContactTiles() {
  const name = useAuthStore((s) => s.user)?.firstName;
  return (
    <section className="pt-8 lg:pt-12">
      <Title>{name ? `Hi ${name}, what’s up?` : 'Hi, what’s up?'}</Title>
      <p className="mt-4 text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px]">Tap what it&rsquo;s about and start typing. Real people answer.</p>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {ABOUT.map(([category, title, line, tint, Icon]) => (
          <Tile key={title} title={title} line={line} tint={tint} icon={<Icon />} onClick={() => window.dispatchEvent(new CustomEvent('eresi:help', { detail: category }))} />
        ))}
      </div>
      <p className="mt-8 text-[17px] leading-[26px]">Rather write an email? <a href="mailto:info@e-resi.com" className="font-bold underline underline-offset-4">info@e-resi.com</a></p>
    </section>
  );
}
