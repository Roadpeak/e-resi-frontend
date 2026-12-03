'use client';

import Image from 'next/image';
import Link from 'next/link';
import { MapPinned, UserSearch } from 'lucide-react';
import type { Area } from '../../lib/seo/areas';
import { NeedAgentHelp } from '../agents/NeedAgentHelp';
import { ReelsStrip } from '../reels/ReelsStrip';
import { Bright, Empty, solid, white } from '../social/feed';

/** Every neighbourhood as a picture to tap, with what is for sale and to rent in each. */
export function AreasPage({ areas }: { areas: Area[] }) {
  const byCity = new Map<string, Area[]>();
  for (const a of areas) byCity.set(a.city, [...(byCity.get(a.city) ?? []), a]);

  return (
    <>
      <div className="mb-6 pt-5 lg:mb-8 lg:pt-9">
        <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[40px] lg:leading-[46px]">Find your neighbourhood{byCity.size === 1 ? ` in ${areas[0].city}` : ''}</h1>
        <p className="mt-1 max-w-[60ch] text-[15.5px] text-[var(--s-muted)] lg:text-[17px]">What each area is like, what is nearby, and the homes there now.</p>
      </div>

      {areas.length === 0 && <Empty icon={MapPinned} title="Area guides are on their way" body="Until then, browse every home." action={<Link href="/properties" className={solid}>See homes</Link>} />}

      {[...byCity].map(([city, list]) => (
        <section key={city} className="mb-12">
          {byCity.size > 1 && <h2 className="mb-4 text-[22px]">{city}</h2>}
          <div className="grid gap-5 sm:grid-cols-2 lg:gap-7">
            {list.map((a, i) => {
              const photo = a.heroImageUrl || a.photos?.[0];
              return (
                <article key={a.slug} className="min-w-0">
                  <Link href={`/neighbourhoods/${a.slug}`} className="group relative flex aspect-[4/3] items-end overflow-hidden rounded-3xl bg-black text-white sm:aspect-[3/2]">
                    {photo && <Image src={photo} alt="" fill priority={i < 2} sizes="(max-width: 640px) 100vw, 600px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 to-transparent" />
                    <span className="relative block p-5 lg:p-7">
                      <span className="block text-[26px] font-extrabold leading-8 tracking-[-0.02em] lg:text-[32px] lg:leading-10">{a.name}</span>
                      {byCity.size === 1 && <span className="text-[15px]">{a.city}</span>}
                    </span>
                  </Link>
                  {a.description && <p className="mt-3 line-clamp-2 text-[15px] leading-[22px] text-[var(--s-text)]">{a.description}</p>}
                  <p className="mt-3 flex flex-wrap gap-2 text-[14.5px] font-bold">
                    <Link href={`/properties/in/${a.slug}`} className="flex h-10 items-center rounded-full bg-[var(--s-fill)] px-4 hover:bg-[var(--s-fill-hover)]">{a.propertyCount} for sale</Link>
                    <Link href={`/rent/in/${a.slug}`} className="flex h-10 items-center rounded-full bg-[var(--s-fill)] px-4 hover:bg-[var(--s-fill-hover)]">{a.rentCount} to rent</Link>
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <ReelsStrip title="Fresh reels" tone="plain" className="mt-12" />
      <div className="mt-12">
        <Bright tint="#fbeb4f" icon={UserSearch} title="Not sure where to live?" body="Tell an agent about your work, family and budget. They know these streets.">
          <NeedAgentHelp deal="BUY" label="Ask an agent" className={white} />
        </Bright>
      </div>
    </>
  );
}
