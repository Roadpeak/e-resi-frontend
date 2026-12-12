'use client';

import Link from 'next/link';
import { ArrowRight, Building2, Map, Sparkles, type LucideIcon } from 'lucide-react';

/**
 * Cards that close the last row of the homes grid.
 *
 * The grid holds a demo card and the page's homes, so its last row is often
 * short: one home, then blank space. These fill exactly the gaps each screen
 * width would leave (2, 3 or 4 columns), and are hidden where nothing is
 * missing, so the grid always ends square.
 */
function Tile({ icon: Icon, tint, title, body, cta, href, onClick, className }: {
  icon: LucideIcon; tint: string; title: string; body: string; cta: string; href?: string; onClick?: () => void; className: string;
}) {
  const inner = (
    <>
      <Icon size={200} strokeWidth={2} aria-hidden className="pointer-events-none absolute -bottom-10 -right-10 opacity-[0.08]" />
      <span className="relative mt-auto block p-6">
        <span className="block text-[23px] font-extrabold leading-7">{title}</span>
        <span className="mt-1.5 block text-[15px] leading-[21px] opacity-80">{body}</span>
        <span className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-black px-5 text-[15px] font-bold text-white">{cta} <ArrowRight size={16} aria-hidden /></span>
      </span>
    </>
  );
  const cls = `relative min-h-[420px] flex-col overflow-hidden rounded-2xl text-black ${className}`;
  return href
    ? <Link href={href} className={cls} style={{ background: tint }}>{inner}</Link>
    : <button type="button" onClick={onClick} className={`${cls} text-left`} style={{ background: tint }}>{inner}</button>;
}

/** Which fillers each breakpoint needs for `count` grid items: [2-col, 3-col, 4-col]. */
const need = (count: number) => [2, 3, 4].map((c) => (c - (count % c)) % c);

export function GridFillers({ count, onMap }: { count: number; onMap: () => void }) {
  const [two, three, four] = need(count);
  // One class set per filler slot: shown only at the widths that are short of it.
  const show = (j: number) => ['hidden', two > j ? 'sm:flex' : '', three > j ? 'lg:flex' : 'lg:hidden', four > j ? 'min-[1380px]:flex' : 'min-[1380px]:hidden'].join(' ');
  if (!two && !three && !four) return null;
  return (
    <>
      <Tile className={show(0)} icon={Sparkles} tint="#dff3ff" title="Not sure where to start?" body="Tell the Advisor your budget and the areas you like. It finds the homes that fit." cta="Ask the Advisor" href="/advisor" />
      <Tile className={show(1)} icon={Building2} tint="#fbeb4f" title="Selling a development?" body="List it and it gets its own website, tours and a page like these within minutes." cta="List your property" href="/list-development" />
      <Tile className={show(2)} icon={Map} tint="#ffe1e6" title="See them on the map" body="Every home here, by area, with prices on the pins." cta="Open the map" onClick={onMap} />
    </>
  );
}
