'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BadgeCheck, Box, FileText, MapPin, MessageCircle, Plane, Video } from 'lucide-react';
import type { PropertiesQuery } from '../../lib/api/properties';
import { useProperties } from '../../lib/api/queries';
import { cn } from '../../lib/utils';
import { SaleCard } from '../sale/SaleCard';
import { grid } from '../social/feed';
import { FIRST_HOMES } from './first-homes';
import { Block, Bye, Questions, Tile, Title } from './kit';
import { TINT, chip, greyPill, redPill } from './styles';

const BUDGETS: [string, string, Pick<PropertiesQuery, 'priceMin' | 'priceMax'>][] = [
  ['any', 'Any budget', {}], ['a', 'Under KES 8M', { priceMax: 8_000_000 }], ['b', 'KES 8M to 15M', { priceMin: 8_000_000, priceMax: 15_000_000 }], ['c', 'Over KES 15M', { priceMin: 15_000_000 }],
];

/** "For investors": say where and how much, and see real homes at once. */
export function InvestorJoin({ areas, questions }: { areas: string[]; questions: [string, string][] }) {
  const [area, setArea] = useState('');
  const [budget, setBudget] = useState('any');
  const { data, isPlaceholderData, isError } = useProperties({ ...FIRST_HOMES, neighborhood: area || undefined, ...BUDGETS.find(([k]) => k === budget)![2] }, { keep: true });
  const homes = data?.items ?? [];
  const pick = (on: boolean) => cn(chip, on ? 'border-black bg-black text-white' : 'border-[var(--s-fill)] bg-[var(--s-fill)] hover:border-[var(--s-line)]');

  return (
    <>
      <section className="pt-8 lg:pt-12">
        <Title className="max-w-[14ch]">Find a home worth buying.</Title>
        <div className="mt-7 grid gap-6 lg:grid-cols-2">
          <fieldset><legend className="mb-2.5 text-[17px] font-bold">Where do you like?</legend>
            <div className="flex flex-wrap gap-2">{[['', 'Anywhere'], ...areas.map((a) => [a, a])].map(([v, l]) => <button key={l} type="button" aria-pressed={area === v} onClick={() => setArea(v)} className={pick(area === v)}>{l}</button>)}</div></fieldset>
          <fieldset><legend className="mb-2.5 text-[17px] font-bold">What&rsquo;s your budget?</legend>
            <div className="flex flex-wrap gap-2">{BUDGETS.map(([k, l]) => <button key={k} type="button" aria-pressed={budget === k} onClick={() => setBudget(k)} className={pick(budget === k)}>{l}</button>)}</div></fieldset>
        </div>

        <div aria-live="polite" className={cn('mt-10 transition-opacity', isPlaceholderData && 'opacity-50')}>
          {homes.length > 0 ? (
            <>
              <div className={grid}>{homes.map((p) => <SaleCard key={p.id} property={p} />)}</div>
              <div className="mt-10 flex justify-center"><Link href="/properties" className={redPill}>See all homes</Link></div>
            </>
          ) : data ? (
            <div className="rounded-[32px] bg-[var(--s-fill)] px-6 py-14 text-center">
              <p className="text-[22px] font-extrabold">Nothing there just now</p>
              <p className="mb-5 mt-1 text-[16px] text-[var(--s-muted)]">Try another area, or a different budget.</p>
              <button type="button" onClick={() => { setArea(''); setBudget('any'); }} className={cn(greyPill, 'bg-white hover:bg-white/80')}>Show me everything</button>
            </div>
          ) : isError ? <Link href="/properties" className={redPill}>See all homes</Link>
            : <div aria-hidden className={grid}>{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-[var(--s-fill)]" />)}</div>}
        </div>
      </section>

      <Block title="Look before you buy" line="From your sofa, in any time zone.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Tile href="/3d-demo" tint={TINT.cyan} icon={<Box />} title="Step inside in 3D" line="Try one now, right in your browser." />
          <Tile href="/reels?deal=SALE" tint={TINT.pink} icon={<Video />} title="Watch the reels" line="Short videos from agents and developers." />
          <Tile href="/neighbourhoods" tint={TINT.green} icon={<MapPin />} title="Meet the area" line="What’s nearby, and what it costs." />
        </div>
      </Block>

      <Block title="Buy with a clear head">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Tile href="/developers" tint={TINT.grey} icon={<BadgeCheck />} title="Know who’s building" line="See what else they have built." />
          <Tile href="/guides/buying-off-plan-in-kenya" tint={TINT.grey} icon={<FileText />} title="Buying off plan" line="What to check before you sign." />
          <Tile href="/guides/buying-property-in-kenya-from-abroad" tint={TINT.grey} icon={<Plane />} title="Buying from abroad" line="Paperwork and paying safely." />
          <Tile href="/agents" tint={TINT.grey} icon={<MessageCircle />} title="Ask an agent" line="Someone local to look with you." />
        </div>
      </Block>

      <Questions items={questions} />
      <Bye title="Your next home is a tap away." tint={TINT.yellow}><Link href="/properties" className={redPill}>Start looking</Link></Bye>
    </>
  );
}
