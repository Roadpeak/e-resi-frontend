'use client';

import '../social/social.css';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useFiltersStore } from '../../lib/stores/filters.store';
import { SearchBox } from '../social/SearchBox';
import { SocialShell } from '../social/SocialShell';
import { useMoveSavedToAccount, useSavedHomes } from './saved';

const LINKS = { home: '/', search: '/?view=search', saved: '/?view=saved', reels: '/reels?deal=SALE' };
const BROWSE = /^\/(apartments|villas|commercial)?\/?$/;

/** The sale pages' frame: the shared social one, with sale's links and search. */
export function SaleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const view = useSearchParams().get('view');
  const { slugs } = useSavedHomes();
  useMoveSavedToAccount();
  const tab = view === 'saved' ? 'saved' : view === 'search' ? 'search' : BROWSE.test(pathname) ? 'home' : undefined;
  return (
    <div className="social">
      <SocialShell section="buy" links={LINKS} tab={tab} saved={slugs.length} search={<SaleSearch />} fullFooter>{children}</SocialShell>
    </div>
  );
}

/** Search homes for sale by area, building or name. */
export function SaleSearch({ focus }: { focus?: boolean }) {
  const router = useRouter();
  const live = BROWSE.test(usePathname());
  const query = useFiltersStore((s) => s.filters.query);
  const setFilter = useFiltersStore((s) => s.setFilter);
  return <SearchBox query={query} onQuery={(q) => setFilter('query', q)} live={live} onGo={() => router.push('/?view=search')} focus={focus} label="Search homes for sale" />;
}
