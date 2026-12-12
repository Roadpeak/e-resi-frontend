'use client';

import { VerifiedBadge } from '../../social/VerifiedBadge';
import { useState } from 'react';
import Link from 'next/link';
import { avatarImage } from '../../../lib/media/cdn';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { cn, formatPrice, formatPriceRange, pluralize } from '../../../lib/utils';
import { ChatWithDeveloper } from '../../chat/ChatWithDeveloper';
import { OwnerContactLinks } from '../OwnerContactLinks';
import { PropertyMonogram } from '../PropertyMonogram';
import { factsOf, placeOf, sellerOf } from './data';
import { heading, solid, toBooking } from './ui';

function Face({ name, image, size }: { name: string; image?: string | null; size: number }) {
  if (!image) return <PropertyMonogram name={name} size={size} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={avatarImage(image, size)} alt="" width={size} height={size} className="shrink-0 rounded-full border border-black/5 object-cover" style={{ width: size, height: size }} />;
}

function Seller({ property }: { property: Property }) {
  const s = sellerOf(property);
  if (!s) return null;
  const body = <><Face name={s.name} image={s.image} size={52} /><span className="min-w-0"><span className="flex items-center gap-1.5 text-[17px] font-semibold"><span className="truncate">{s.name}</span>{s.verified && <VerifiedBadge size={17} />}</span><span className="block text-[15px] text-[#63635f]">{s.role}</span></span></>;
  return s.href ? <Link href={s.href} className="flex items-center gap-3.5 hover:opacity-75">{body}</Link> : <div className="flex items-center gap-3.5">{body}</div>;
}

/** The text in full, or its start with a way to read on when it is long. */
function Story({ text }: { text: string }) {
  const long = text.length > 720;
  const [all, setAll] = useState(false);
  return (
    <>
      <p className={cn('mt-6 max-w-[68ch] whitespace-pre-line text-[17px] leading-[1.7] text-[#4b4b48] sm:text-[18px]', long && !all && 'line-clamp-[9]')}>{text}</p>
      {long && <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className="mt-4 cursor-pointer text-[16px] font-semibold underline underline-offset-4">{all ? 'Show less' : 'Read more'}</button>}
    </>
  );
}

export function Overview({ property, copy, ctaLabel }: { property: Property; copy?: SectionCopy; ctaLabel: string }) {
  const facts = factsOf(property);
  const d = property.developer;
  const record = [d?.establishedYear ? `Since ${d.establishedYear}` : null, d?.completedProjects > 0 ? `${pluralize(d.completedProjects, 'project')} completed` : null].filter(Boolean).join(' · ');
  // Worth its own lines only when there is more to say than the name on the card.
  const behind = d?.name && (d.description?.trim() || record || (property.listedByAgent && d.name.trim().toLowerCase() !== property.name.trim().toLowerCase()));
  const about = copy?.body?.trim() || property.description?.trim();
  // A listing nobody has described yet still says what it is, and how to learn more.
  const bare = !about && !behind && !property.tagline?.trim();
  const where = placeOf(property);
  const line = copy?.heading?.trim() || property.tagline?.trim() || (bare ? `For sale${where ? ` in ${where}` : ''}` : '');
  const { priceFrom: from, priceTo: to, currency } = property;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20 xl:gap-28">
      <div>
        {facts.length > 0 && (
          <dl className="mb-10 grid grid-cols-2 gap-x-6 gap-y-7 border-b border-[#e4e4e1] pb-9 sm:mb-12 sm:flex sm:flex-wrap sm:gap-x-14 sm:pb-11">
            {facts.map((f) => <div key={f.label} className="flex flex-col-reverse justify-end"><dt className="mt-1.5 text-[15px] text-[#63635f]">{f.label}</dt><dd className="text-[24px] font-semibold leading-tight tracking-[-0.02em] sm:text-[28px]" style={heading}>{f.value}</dd></div>)}
          </dl>
        )}
        {line && <h2 className={cn('text-balance font-semibold tracking-[-0.022em]', line.length > 60 ? 'max-w-[34ch] text-[24px] leading-[1.25] sm:text-[30px]' : 'max-w-[22ch] text-[30px] leading-[1.12] sm:text-[42px]')} style={heading}>{line}</h2>}
        {(about || bare) && <Story text={about || 'Ask about prices, sizes and what is still available, or book a time to see it.'} />}
        {behind && (
          <div className="mt-11 flex items-start gap-4">
            <PropertyMonogram name={d.name} logoUrl={d.logoUrl} size={52} />
            <div className="min-w-0">
              <p className="text-[17px] font-semibold">{property.listedByAgent ? `Built by ${d.name}` : d.name}</p>
              {record && <p className="text-[15px] text-[#63635f]">{record}</p>}
              {d.description?.trim() && <p className="mt-2 max-w-[60ch] text-[16px] leading-relaxed text-[#4b4b48]">{d.description.trim()}</p>}
            </div>
          </div>
        )}
      </div>

      <aside className="self-start rounded-[28px] border border-[#e4e4e1] bg-white p-6 shadow-[0_10px_40px_rgb(0_0_0/0.06)] sm:p-7 lg:sticky lg:top-[100px]">
        <div className="mb-6 hidden lg:block"><p className="text-[15px] text-[#63635f]">{from > 0 ? (to > from ? 'Price range' : 'Homes from') : 'Price'}</p>
        <p className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.02em]" style={heading}>{from > 0 ? (to > from ? formatPriceRange(from, to, currency) : formatPrice(from, currency)) : 'On request'}</p></div>
        <button type="button" onClick={toBooking} className={cn(solid, 'w-full')}>{ctaLabel}</button>
        <ChatWithDeveloper propertySlug={property.slug} className="mt-3" />
        {sellerOf(property) && <div className="mt-6 border-t border-[#e4e4e1] pt-6"><Seller property={property} /><OwnerContactLinks property={property} className="mt-4" /></div>}
      </aside>
    </div>
  );
}
