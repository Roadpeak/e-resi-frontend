import Link from 'next/link';
import { Logo } from '../brand/Logo';
import { FOOTER_COLUMNS } from './footer-links';
import { SocialLinks } from './SocialLinks';
import { LanguagePicker } from '../../lib/i18n/site/LanguagePicker';

const cols = FOOTER_COLUMNS;

export function Footer() {
  return (
    <footer className="bg-[#080808] border-t border-white/[0.05]">
      <div className="max-w-screen-xl mx-auto px-8 sm:px-14 lg:px-20 py-20">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-10 lg:gap-8 mb-20">
          {/* Brand */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <div className="mb-4">
              <Logo markSize={30} onDark textClassName="text-chalk text-2xl" />
            </div>
            <p className="text-stone/45 text-sm leading-relaxed max-w-xs">
              Immersive real estate experiences. Every property a world to explore.
            </p>
            <div className="w-6 h-px bg-warm-500 mt-6" />
            <SocialLinks tone="dark" className="mt-6" />
          </div>

          {/* Columns */}
          {cols.map((col) => (
            <div key={col.heading}>
              <p className="text-[10px] tracking-[0.2em] uppercase text-stone/35 mb-5">{col.heading}</p>
              <ul className="space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-stone/50 text-sm hover:text-chalk transition-colors duration-300"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom row */}
        <div className="border-t border-white/[0.05] pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-stone/25 text-xs tracking-wide">
            © {new Date().getFullYear()} e-resi. All rights reserved.
          </p>
          <LanguagePicker tone="dark" label up />
          <p className="text-stone/20 text-xs tracking-wide">
            Nairobi, Kenya
          </p>
        </div>
      </div>
    </footer>
  );
}
