'use client';

import './social.css';
import { useSavedHomes } from '../sale/saved';
import { SocialShell, type SocialSection } from './SocialShell';

const LINKS = { home: '/properties', search: '/properties?view=search', saved: '/properties?view=saved', reels: '/reels' };

/** The social frame for pages about people and places: agents, developers, neighbourhoods, notifications. */
export function ExploreShell({ section, fullFooter, children }: { section?: SocialSection; /** Every link on the site, for pages people reach from search. */ fullFooter?: boolean; children: React.ReactNode }) {
  const { slugs } = useSavedHomes();
  return <div className="social"><SocialShell section={section} fullFooter={fullFooter} links={LINKS} saved={slugs.length}>{children}</SocialShell></div>;
}
