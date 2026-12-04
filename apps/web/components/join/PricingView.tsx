'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Fees } from '../../lib/api/fetch-join';
import { cn } from '../../lib/utils';
import { AskButton, Block, JoinButton, Rail, Title } from './kit';
import { ServiceIcon } from '../services/ServiceIcon';
import { TINT, chip, redPill } from './styles';

export interface Pack { tier: string; label: string; price: number; currency: string; features: string[] }
export interface Service { key: string; label: string; category: string; price: number; currency: string }

type Who = 'home' | 'agent' | 'developer';
const WHO: [Who, string][] = [['home', 'I’m looking for a home'], ['agent', 'I’m an agent'], ['developer', 'I’m a developer']];
const money = (n: number, c: string) => `${c} ${n.toLocaleString('en-KE')}`;

/** Say who you are, see what you pay. Prices are the ones set in admin today. */
export function PricingView({ fees, freeMonths, packs, services, tax }: { fees: Fees | null; freeMonths: number; packs: Pack[]; services: Service[]; tax: number }) {
  const [who, setWho] = useState<Who>('home');
  const p = plan(who, fees, freeMonths);
  return (
    <>
      <section className="pt-8 lg:pt-12">
        <Title>What does it cost?</Title>
        <div className="mt-7 flex flex-wrap gap-2">
          {WHO.map(([k, l]) => <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={cn(chip, who === k ? 'border-black bg-black text-white' : 'border-[var(--s-fill)] bg-[var(--s-fill)] hover:border-[var(--s-line)]')}>{l}</button>)}
        </div>
        <div aria-live="polite" className="mt-6 grid gap-8 rounded-[36px] p-7 transition-colors duration-300 lg:grid-cols-2 lg:items-center lg:p-12" style={{ background: p.tint }}>
          <div key={who} className="join-in">
            <p className="text-[44px] font-extrabold tracking-[-0.03em] lg:text-[76px]" style={{ lineHeight: 1 }}>{p.price}</p>
            <p className="mt-3 text-[18px] leading-[25px] lg:text-[21px] lg:leading-7">{p.line}</p>
            <div className="mt-7">{who === 'home' ? <Link href="/properties" className={redPill}>See the homes</Link> : <JoinButton role={who} label="Join free" />}</div>
          </div>
          <ul className="space-y-3.5 text-[17px] font-bold leading-6 lg:text-[19px]">
            {p.gets.map((g) => <li key={g} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black text-white"><Check size={16} strokeWidth={3} aria-hidden /></span>{g}</li>)}
          </ul>
        </div>
      </section>

      {packs.length > 0 && (
        <Block title="Want us to film it?" line={`Pick one and pay once per development.${tax ? ` VAT of ${tax}% is added.` : ''}`}>
          <Rail label="Filming packages">
            {packs.map((t, i) => (
              <article key={t.tier} className="flex w-[270px] shrink-0 snap-start flex-col rounded-[32px] p-6 lg:w-[300px]" style={{ background: [TINT.pink, TINT.cyan, TINT.yellow, TINT.green][i % 4] }}>
                <h3 className="text-[21px] font-extrabold leading-6 tracking-[-0.01em]">{t.label}</h3>
                <p className="mt-1 text-[28px] font-extrabold leading-9 tracking-[-0.02em]">{t.price ? money(t.price, t.currency) : 'Free'}</p>
                <ul className="mt-5 space-y-2 text-[15.5px] leading-[21px]">{t.features.map((f) => <li key={f} className="flex gap-2"><Check size={17} strokeWidth={2.8} className="mt-0.5 shrink-0" aria-hidden />{f}</li>)}</ul>
              </article>
            ))}
          </Rail>
        </Block>
      )}

      {services.length > 0 && (
        <Block title="Or just one thing">
          <ul className="grid gap-x-12 sm:grid-cols-2">
            {services.map((s) => (
              <li key={s.key} className="flex items-center gap-4 border-b border-[var(--s-hair)] py-4">
                <ServiceIcon serviceKey={s.key} category={s.category} className={s.category === 'CAPTURE' ? 'bg-[#ffc2d1] text-black' : 'bg-[#82e0e5] text-black'} />
                <span className="min-w-0 flex-1 text-[17px] font-bold leading-[22px]">{s.label}</span>
                <span className="whitespace-nowrap text-[16.5px]">{money(s.price, s.currency)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/services" className={redPill}>Ask for a quote</Link><AskButton category="BILLING" label="Help me choose" /></div>
        </Block>
      )}
    </>
  );
}

function plan(who: Who, fees: Fees | null, freeMonths: number): { price: string; line: string; tint: string; gets: string[] } {
  if (who === 'home') return { price: 'Free', line: 'Always. Buyers and tenants never pay us.', tint: TINT.cyan, gets: ['Every home and every tour', 'Chat with who’s selling', 'Book a visit', 'Save the ones you love'] };
  const gets = who === 'agent'
    ? ['Your own page', 'Every client from your link', 'No share of your commission', 'No charge for enquiries']
    : ['A page for every development', 'Every buyer in one place', 'No share of any sale', 'No charge for enquiries'];
  const tint = who === 'agent' ? TINT.pink : TINT.yellow;
  if (!fees) return { price: 'Free to join', line: 'Listing prices are shown before you pay anything.', tint, gets };

  const f = fees[who];
  const monthly = f.plan === 'MONTHLY';
  const amounts = f[monthly ? 'monthly' : 'oneTime'];
  const each = typeof amounts === 'number' ? amounts : amounts.individual;
  const membership = who === 'agent' && fees.agent.membershipEnabled;
  if (!f.enabled || !each) {
    return membership
      ? { price: 'Free to join', line: 'There is a monthly membership, shown when you sign up.', tint, gets }
      : { price: 'Free', line: 'Joining and listing are free right now. You only pay for extras, like filming.', tint, gets };
  }
  const agency = typeof amounts === 'number' || amounts.company === amounts.individual ? '' : ` Agencies pay ${money(amounts.company, fees.currency)}.`;
  const free = who === 'developer' && monthly && freeMonths > 0 ? ` Your first ${freeMonths === 1 ? 'month is' : `${freeMonths} months are`} free.` : '';
  return {
    price: money(each, fees.currency),
    line: `${monthly ? 'A month' : 'Once'}, for each ${who === 'agent' ? 'home' : 'development'} you list.${agency}${free}${membership ? ' There is also a monthly membership, shown when you sign up.' : ''}`,
    tint, gets,
  };
}
