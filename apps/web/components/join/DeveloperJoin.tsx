'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Building2, Clapperboard, Drone, Glasses, ScanLine } from 'lucide-react';
import type { JoinHome, JoinPerson } from '../../lib/api/fetch-join';
import { Block, Bye, Everything, Faces, Homes, JoinButton, Questions, Scenes, Tile, Title, type Scene } from './kit';
import { TINT, greyPill } from './styles';
import { ChatScreen, HomesScreen, ProgressScreen, ShareScreen, SiteScreen, TourScreen, VisitorsScreen } from './screens';
import { toAddress } from './start';

/** "For developers": name the building, and see it as buyers would. */
export function DeveloperJoin({ people, homes, questions, everything }: { people: JoinPerson[]; homes: JoinHome[]; questions: [string, string][]; everything: { title: string; items: string[] }[] }) {
  const [name, setName] = useState('');
  const typed = name.trim();
  const shown = typed || 'Your development';
  const address = toAddress(typed, 'yourdevelopment');

  const scenes: Scene[] = [
    { key: 'tour', title: 'Walk buyers through', line: 'In 3D, in VR or on a live call. Even while it’s still a drawing.', tint: TINT.cyan, screen: <TourScreen guide={typed ? `The ${typed} team` : 'Your sales team'} /> },
    { key: 'share', title: 'A link that looks good', line: 'Send it to anyone. Your building shows up, not our logo.', tint: TINT.green, screen: <ShareScreen tower title={shown} from="your team" address={address} text="Come and have a look inside" reply="Wow. Is the 2 bedroom still free?" /> },
    { key: 'chat', title: 'Buyers talk to you', line: 'Questions and visits from everyone, in one place.', tint: TINT.pink, screen: <ChatScreen tower from="Njeri" about={shown} lines={[[false, 'Hi! I’m in London. Can I see a 2 bedroom?'], [true, 'Of course. Shall we do a video tour?'], [false, 'Perfect, Saturday works for me']]} /> },
    { key: 'homes', title: 'Every home, up to date', line: 'Free, reserved or sold. Change it in a tap.', tint: TINT.yellow, screen: <HomesScreen name={shown} /> },
    { key: 'progress', title: 'Let them watch it grow', line: 'Post a photo as each floor goes up. Buyers love it.', tint: TINT.cyan, screen: <ProgressScreen name={shown} /> },
    { key: 'who', title: 'See who’s looking', line: 'Where they are, how they found you and what they liked.', tint: TINT.green, screen: <VisitorsScreen name={shown} /> },
  ];

  return (
    <>
      <section className="grid items-center gap-10 pt-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:pt-12">
        <div>
          <Title>{typed ? <>Show people {typed} before it&rsquo;s built.</> : <>Show it before it&rsquo;s built.</>}</Title>
          <p className="mt-4 max-w-[38ch] text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px] lg:leading-7">Buyers walk through, ask and reserve while you&rsquo;re still building. What&rsquo;s yours called?</p>
          <label className="mt-7 block max-w-[460px]">
            <span className="sr-only">The name of your development</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={36} autoComplete="off" placeholder="Name of your development"
              className="h-[60px] w-full rounded-full border-2 border-black bg-white px-6 text-[19px] font-bold placeholder:font-medium placeholder:text-[var(--s-faint)]" />
          </label>
          <div className="mt-6 flex flex-wrap gap-3"><JoinButton role="developer" label="Join free" /><Link href="/3d-demo" className={greyPill}>Try a 3D tour</Link></div>
        </div>
        <div className="flex h-[560px] items-start justify-center overflow-hidden rounded-[40px] pt-9 lg:h-[640px] lg:items-center lg:pt-0" style={{ background: TINT.cyan }}>
          <SiteScreen name={shown} address={address} tower line="Now selling" />
        </div>
      </section>

      <Block title="Have a look around"><Scenes items={scenes} /></Block>

      <Block title="No photos? We’ll come and film" line="Pick what you need. You pay once, and it’s yours to use.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Tile href="/services" tint={TINT.pink} icon={<Clapperboard />} title="Film" />
          <Tile href="/services" tint={TINT.cyan} icon={<Drone />} title="Drone" />
          <Tile href="/services" tint={TINT.green} icon={<ScanLine />} title="3D scan" />
          <Tile href="/services" tint={TINT.yellow} icon={<Glasses />} title="VR" />
          <div className="col-span-2 lg:col-span-1"><Tile href="/services" tint={TINT.grey} icon={<Building2 />} title="From your drawings" /></div>
        </div>
      </Block>

      {people.length > 0 && <Block title="Who’s on e-resi"><Faces people={people} /></Block>}
      {homes.length > 0 && <Block title="What they’re building"><Homes homes={homes} label="What they’re building" /></Block>}

      <Questions items={questions} />
      <Everything groups={everything} />
      <Bye title={typed ? `Let’s show off ${typed}.` : 'Let’s show it off.'}><JoinButton role="developer" label="Join free" /></Bye>
    </>
  );
}
