import Link from 'next/link';
import { ArrowRight, Clock, MapPin, Search } from 'lucide-react';
import { ExploreShell } from '../social/ExploreShell';
import { AdvisorOrb } from '../advisor/AdvisorOrb';
import { formatPrice, slugify } from '../../lib/utils';
import type { GoneListing } from '../../lib/api/fetch-gone';

/**
 * What an old link to a taken-down listing shows instead of a 404: what it
 * was, that it is no longer available, and where to go next (homes like it
 * nearby, the people who listed it, the AI Advisor). Never says why it was
 * taken down; the owner may not want that public.
 */
export function ListingGone({ gone: g }: { gone: GoneListing }) {
  const rent = g.kind === 'rental';
  const where = g.area ?? g.city;
  const paused = g.state === 'paused';
  // The area's own page of homes, or everything when the listing never said where.
  const browse = g.area ? `/${rent ? 'rent' : 'properties'}/in/${slugify(g.area)}` : rent ? '/rent' : '/properties';
  const ask = `/advisor?q=${encodeURIComponent(`Find homes ${rent ? 'to rent' : 'for sale'} like ${g.name}${where ? ` in ${where}` : ''}`)}`;
  const when = new Date(g.takenDownAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <ExploreShell section={rent ? 'rent' : 'buy'}>
      <div className="mx-auto max-w-[1100px] pb-10 pt-6 lg:pt-10">
        <section className="grid items-center gap-6 rounded-[28px] bg-[var(--s-tile,#f8f8f8)] p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-10 lg:p-8">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-[var(--s-fill,#f2f2f2)]">
            {g.imageUrl
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={g.imageUrl} alt="" className="h-full w-full object-cover grayscale-[60%]" />
              : <span className="flex h-full items-center justify-center text-[var(--s-faint)]"><MapPin size={40} /></span>}
            <span className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1.5 text-[12.5px] font-bold text-white backdrop-blur-sm">
              {paused ? 'Temporarily unavailable' : 'No longer listed'}
            </span>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--s-muted,#5c5d63)]">
              <Clock size={14} /> {paused ? 'Offline for now' : `Taken down ${when}`}
            </p>
            <h1 className="mt-2 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-black sm:text-[34px]">
              {g.name} {paused ? 'isn’t available right now' : 'is no longer available'}
            </h1>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[var(--s-muted,#5c5d63)]">
              {paused
                ? `This ${rent ? 'rental' : 'listing'}${where ? ` in ${where}` : ''} is offline for the moment and may be back soon. Meanwhile, here are homes like it.`
                : `This ${rent ? 'rental' : 'listing'}${where ? ` in ${where}` : ''} has been taken down${g.owner ? ` by ${g.owner.name}` : ''}. It may have ${rent ? 'been let' : 'sold'} or been withdrawn. Here are homes like it that you can still see.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href={browse} className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-3 text-[14.5px] font-bold text-white hover:bg-black/85">
                <Search size={16} /> {where ? `Homes ${rent ? 'to rent' : 'for sale'} in ${where}` : `Browse homes ${rent ? 'to rent' : 'for sale'}`}
              </Link>
              <Link href={ask} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-[14.5px] font-bold text-black ring-1 ring-[var(--s-line,#d8d8da)] hover:ring-black/30">
                <AdvisorOrb size={22} /> Ask the AI Advisor
              </Link>
              {g.owner && (
                <Link href={g.owner.href} className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-[14.5px] font-bold text-black hover:bg-[var(--s-fill,#f2f2f2)]">
                  More from {g.owner.name} <ArrowRight size={15} />
                </Link>
              )}
            </div>
          </div>
        </section>

        {g.similar.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[20px] font-extrabold text-black sm:text-[22px]">{rent ? 'Rentals' : 'Homes'} like it{where ? ` in ${where}` : ''}</h2>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3">
              {g.similar.map((h) => (
                <Link key={h.slug} href={h.href} className="group block">
                  <span className="block aspect-[4/3] overflow-hidden rounded-[18px] bg-[var(--s-fill,#f2f2f2)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {h.imageUrl && <img src={h.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                  </span>
                  <span className="mt-2 block truncate text-[15px] font-bold text-black">{h.name}</span>
                  {h.area && <span className="block truncate text-[13.5px] text-[var(--s-muted,#5c5d63)]">{h.area}</span>}
                  {h.priceFrom ? <span className="mt-0.5 block text-[14px] font-semibold text-black">{h.rent ? '' : 'From '}{formatPrice(h.priceFrom, h.currency)}{h.rent ? ' / month' : ''}</span> : null}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </ExploreShell>
  );
}
