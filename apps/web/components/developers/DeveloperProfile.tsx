'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, Building2, Info, MapPin, MessageCircle, SquarePlay, UserRound, UsersRound } from 'lucide-react';
import { apiClient } from '../../lib/api/client';
import { developersApi, type DeveloperProfileDetail } from '../../lib/api/developers';
import { useProperties } from '../../lib/api/queries';
import { compactCount, reelsApi } from '../../lib/api/reels';
import type { Property } from '../../lib/types';
import { PartnersStrip } from '../directory/PartnersStrip';
import { RentCardSkeleton as PostSkeleton } from '../rent/RentCard';
import { SaleCard } from '../sale/SaleCard';
import { ShareButton } from '../social/actions';
import { EnquiryModal } from '../social/EnquiryModal';
import { grid } from '../social/feed';
import { Profile, ProfileSkeleton, ReelGrid, mainAction, tag, type ProfileTab } from '../social/profile';
import { DeveloperContact } from './DeveloperPost';

/** A developer's page: everything they are selling as posts, their reels, and who they are. */
export function DeveloperProfile({ id }: { id: string }) {
  const { data: d, isLoading, isError } = useQuery({ queryKey: ['developer-profile', id], queryFn: () => developersApi.get(id), retry: false });
  const { data: homes, isLoading: homesLoading } = useProperties({ developer: d?.id ?? id, limit: 100, sortBy: 'newest' }, { enabled: !!d });
  const { data: feed } = useQuery({ queryKey: ['reels-strip', '', `developer:${d?.id}`], queryFn: () => reelsApi.feed({ developerId: d!.id, limit: 12 }), enabled: !!(d?.account ?? d?.verified), staleTime: 2 * 60_000 });
  // Same query as the strip on the Agents tab, so it is asked for once.
  const { data: partners } = useQuery({ queryKey: ['public-partners', 'developer', d?.id], queryFn: () => apiClient.get<{ id: string }[]>(`/partnerships/public/developer/${d!.id}`), enabled: !!(d?.account ?? d?.verified) });
  const [ask, setAsk] = useState(false);

  if (isLoading) return <ProfileSkeleton />;
  if (isError || !d) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><Building2 size={34} aria-hidden /></span>
        <h1 className="text-[22px] font-bold">This developer isn&apos;t on e-resi right now</h1>
        <Link href="/developers" className="mt-6 flex h-12 items-center rounded-full bg-[var(--s-red)] px-6 text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)]">See all developers</Link>
      </div>
    );
  }

  const n = d.properties.length;
  const areas = [...new Set(d.properties.map((p) => p.neighborhood || p.city).filter(Boolean))];
  const posts = (homes?.items ?? []) as unknown as Property[];
  const reels = feed?.items ?? [];
  const total = feed?.total ?? 0;
  const tabs: ProfileTab[] = [
    ...(n ? [{ key: 'homes', label: 'Homes', n, icon: Building2, content: homesLoading ? <div className={grid}><PostSkeleton /><PostSkeleton /></div> : <div className={grid}>{posts.map((p, i) => <SaleCard key={p.id} property={p} priority={i === 0} />)}</div> }] : []),
    ...(reels.length ? [{ key: 'reels', label: 'Reels', n: total, icon: SquarePlay, content: <ReelGrid reels={reels} total={total} query={`developer=${d.id}`} /> }] : []),
    { key: 'about', label: 'About', icon: UserRound, content: <About developer={d} areas={areas} /> },
    ...(partners?.length ? [{ key: 'agents', label: 'Agents', n: partners.length, icon: UsersRound, content: <div className="mx-auto max-w-[760px] [&>section]:py-0"><PartnersStrip side="developer" profileId={d.id} embedded /></div> }] : []),
  ];

  return (
    <>
      <Profile wide name={d.companyName} image={d.logoUrl} verified={d.verified} bio={d.description} website={d.website} socials={d.socials as Partial<Record<string, string>> | null}
        meta={['Property developer', d.location || areas.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}
        reelsHref={total > 0 ? `/reels?developer=${d.id}` : undefined} tabs={tabs}
        stats={[
          ...(n ? [{ n: String(n), label: n === 1 ? 'development' : 'developments', to: 'homes' }] : []),
          ...(total ? [{ n: compactCount(total), label: total === 1 ? 'reel' : 'reels', to: 'reels' }] : []),
          ...(d.completedProjects ? [{ n: String(d.completedProjects), label: 'finished' }] : []),
          ...(d.establishedYear ? [{ n: String(d.establishedYear), label: 'founded' }] : []),
        ]}
        actions={<>
          {n > 0 && <div className="min-w-0 flex-1 sm:max-w-[220px]"><button type="button" onClick={() => setAsk(true)} className={mainAction}><MessageCircle size={19} aria-hidden /> Message</button></div>}
          <DeveloperContact developer={d} />
          <ShareButton title={d.companyName} path={`/developers/${d.id}`} size={21} className="!h-12 !w-12 shrink-0 bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]" />
        </>} />
      {ask && <EnquiryModal mode="ENQUIRY" listingName={d.companyName} choices={d.properties.map(({ id: pid, slug, name }) => ({ id: pid, slug, name }))} onClose={() => setAsk(false)} />}
    </>
  );
}

function About({ developer: d, areas }: { developer: DeveloperProfileDetail; areas: string[] }) {
  return (
    <div className="mx-auto max-w-[640px] space-y-8">
      {d.description && <section><h2 className="mb-2 text-[19px]">About {d.companyName}</h2><p className="whitespace-pre-line text-[15.5px] leading-[24px] text-[var(--s-text)]">{d.description}</p></section>}
      {areas.length > 0 && (
        <section><h2 className="mb-3 text-[19px]">Building in</h2>
          <ul className="flex flex-wrap gap-2">{areas.map((a) => <li key={a} className={tag}><MapPin size={16} aria-hidden /> {a}</li>)}</ul></section>
      )}
      {d.verified
        ? <p className="flex items-start gap-3 rounded-2xl bg-[#e7f5fd] p-4 text-[15px] leading-[21px]"><BadgeCheck size={22} className="shrink-0 fill-[#20a7f4] text-white" aria-hidden /> e-resi has checked this company&apos;s documents.</p>
        : d.account ? null : <p className="flex items-start gap-3 rounded-2xl bg-[var(--s-fill)] p-4 text-[15px] leading-[21px]"><Info size={21} className="shrink-0" aria-hidden /><span>e-resi looks after this page. Is this your company? <Link href="/contact" className="font-bold underline underline-offset-2">Ask to take it over</Link>.</span></p>}
    </div>
  );
}
