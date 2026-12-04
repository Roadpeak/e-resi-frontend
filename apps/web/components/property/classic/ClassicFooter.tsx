import Link from 'next/link';
import type { Property } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { placeOf, sellerOf } from './data';
import { heading, wrap } from './ui';

const LINKS: [string, string][] = [['overview', 'Overview'], ['gallery', 'Photos'], ['tours', 'Tours'], ['floorplans', 'Floor plans'], ['units', 'Homes'], ['rentals', 'To rent'], ['location', 'Location'], ['insights', 'Amenities'], ['construction', 'Progress'], ['booking', 'Book a viewing']];

export function ClassicFooter({ property, sections, whiteLabel }: { property: Property; sections: string[]; whiteLabel: boolean }) {
  const s = sellerOf(property);
  const d = property.developer;
  const site = d?.website?.trim();
  const link = 'text-[16px] text-[#63635f] transition-colors hover:text-[#141414]';
  return (
    <footer className="bg-[#f5f5f4] pb-24 sm:pb-0">
      <div className={cn(wrap, 'pb-10 pt-14 sm:pt-20')}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <p className="text-balance text-[clamp(34px,5vw,68px)] font-semibold leading-[1] tracking-[-0.04em] [overflow-wrap:anywhere]" style={heading}>{property.name}</p>
            {placeOf(property) && <p className="mt-4 text-[17px] text-[#63635f]">{placeOf(property)}</p>}
          </div>
          <nav aria-label="On this page" className="columns-2 gap-8 self-start lg:pt-2">{LINKS.filter(([id]) => sections.includes(id)).map(([id, label]) => <a key={id} href={`#${id}`} className={cn(link, 'block break-inside-avoid py-1.5')}>{label}</a>)}</nav>
        </div>
        <div className="mt-14 flex flex-wrap items-center gap-x-7 gap-y-2 border-t border-[#dcdcd9] pt-6 text-[15px] text-[#63635f]">
          <span>© {new Date().getFullYear()} {d?.name || property.name}</span>
          {property.listedByAgent && s && <span>Marketed by {s.href ? <Link href={s.href} className="font-medium text-[#141414] hover:underline">{s.name}</Link> : s.name}</span>}
          {site && <a href={/^https?:/i.test(site) ? site : `https://${site}`} target="_blank" rel="noopener noreferrer" className="hover:text-[#141414]">{site.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</a>}
          <span className="sm:ml-auto">Details are provided by the seller.</span>
          {!whiteLabel && <Link href="/" className="hover:text-[#141414]">On <b className="font-semibold text-[#141414]">e-resi</b></Link>}
        </div>
      </div>
    </footer>
  );
}
