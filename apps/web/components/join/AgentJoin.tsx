'use client';

import { useEffect, useState } from 'react';
import type { JoinPerson } from '../../lib/api/fetch-join';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { ReelsStrip } from '../reels/ReelsStrip';
import { Block, Bye, Everything, FaceStack, Faces, JoinButton, Questions, Scenes, Title, type Scene } from './kit';
import { TINT, chip } from './styles';
import { ChatScreen, DealScreen, ProfileScreen, ReelScreen, ShareScreen, SiteScreen, TourScreen } from './screens';
import { readAgentStart, toAddress, writeAgentStart } from './start';
import { Story } from './Story';
import {
  AcceptedScreen, AddressScreen, EditorScreen, FilmScreen, LeadScreen, LinkHomeScreen, NewDomainScreen, OwnDomainScreen,
  PitchScreen, PoolScreen, ReelPostedScreen, ShareReelScreen, TapThroughScreen, TemplatesScreen,
} from './story-screens';

/** "For agents": say your name, and see your own page, website and chats. */
export function AgentJoin({ people, questions, everything }: { people: JoinPerson[]; questions: [string, string][]; everything: { title: string; items: string[] }[] }) {
  const user = useAuthStore((s) => s.user);
  const [name, setName] = useState('');
  const [team, setTeam] = useState(false);

  useEffect(() => {
    const told = readAgentStart();
    if (told.name) setName(told.name);
    if (told.kind) setTeam(told.kind === 'COMPANY');
  }, []);
  // Someone signed in should not have to introduce themselves.
  useEffect(() => { if (user?.firstName) setName((n) => n || `${user.firstName} ${user.lastName ?? ''}`.trim()); }, [user]);

  const typed = name.trim();
  const shown = typed || (team ? 'Your agency' : 'Your name');
  const address = toAddress(typed, 'yourname');
  const tell = (v: { name?: string; team?: boolean }) => {
    if (v.name !== undefined) setName(v.name);
    if (v.team !== undefined) setTeam(v.team);
    writeAgentStart({ name: (v.name ?? name).trim(), kind: (v.team ?? team) ? 'COMPANY' : 'INDIVIDUAL' });
  };

  const scenes: Scene[] = [
    { key: 'site', title: 'Your own website', line: 'Pick a look. Every home you list shows up on it.', tint: TINT.cyan, screen: <SiteScreen name={shown} address={address} line="Homes for sale and to rent" /> },
    { key: 'share', title: 'One link to share', line: 'Send it on WhatsApp. Whoever opens it is your client.', tint: TINT.green, screen: <ShareScreen title="4 bedroom house with a garden" from={shown} address={address} text="This one made me think of you" reply="Oh I love it! When can I see it?" /> },
    { key: 'reel', title: 'Reels that sell', line: 'Film a home on your phone. People tap straight through to it.', tint: TINT.pink, screen: <ReelScreen name={shown} /> },
    { key: 'chat', title: 'All your chats', line: 'Questions and visits from every home, in one place.', tint: TINT.yellow, screen: <ChatScreen from="Brian" about="3 bedroom house" lines={[[false, 'Hi! Is the house still available?'], [true, 'Hi Brian, it is. Want to come and see it?'], [false, 'Yes please, Saturday morning?']]} /> },
    { key: 'tour', title: 'Show it from anywhere', line: 'Walk a client through on a live call, even if they live abroad.', tint: TINT.cyan, screen: <TourScreen guide={typed ? shown : 'Your agent'} /> },
    { key: 'money', title: 'Commission you can see', line: 'Agree the rate first. We never take a share.', tint: TINT.green, screen: <DealScreen name={shown} /> },
  ];

  return (
    <>
      <section className="grid items-center gap-10 pt-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:pt-12">
        <div>
          <Title>{typed ? <>{typed}, this is your place.</> : <>Agents, this is your place.</>}</Title>
          <p className="mt-4 max-w-[38ch] text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px] lg:leading-7">Your page, your homes and your clients, all together. Type your name and have a look.</p>
          <label className="mt-7 block max-w-[460px]">
            <span className="sr-only">Your name, or your agency&rsquo;s</span>
            <input value={name} onChange={(e) => tell({ name: e.target.value })} maxLength={40} autoComplete="off" placeholder={team ? 'Your agency’s name' : 'Your name'}
              className="h-[60px] w-full rounded-full border-2 border-black bg-white px-6 text-[19px] font-bold placeholder:font-medium placeholder:text-[var(--s-faint)]" />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {([[false, 'Just me'], [true, 'We’re an agency']] as const).map(([v, l]) => (
              <button key={l} type="button" aria-pressed={team === v} onClick={() => tell({ team: v })} className={cn(chip, team === v ? 'border-black bg-black text-white' : 'border-[var(--s-fill)] bg-[var(--s-fill)] hover:border-[var(--s-line)]')}>{l}</button>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-5">
            <JoinButton role="agent" label="Join free" />
            <FaceStack people={people}>Agents already here</FaceStack>
          </div>
        </div>
        <div className="flex h-[560px] items-start justify-center overflow-hidden rounded-[40px] pt-9 lg:h-[640px] lg:items-center lg:pt-0" style={{ background: TINT.yellow }}>
          <ProfileScreen name={shown} address={address} team={team} />
        </div>
      </section>

      <Block title={typed ? `A look around, ${typed.split(' ')[0]}` : 'Have a look around'}><Scenes items={scenes} /></Block>

      <Story kicker="Reels" tint={TINT.pink} title="From a reel to a buyer" line="Film a home in under a minute. Whoever’s watching can go straight to it."
        steps={[
          { label: 'Film it', line: 'Walk through the home with your phone. Up to 45 seconds.', screen: <FilmScreen /> },
          { label: 'Link it to the home', line: 'Pick which of your homes it shows. That’s all.', screen: <LinkHomeScreen /> },
          { label: 'It goes in the feed', line: 'People scrolling reels see it, with the home and price on it.', screen: <ReelPostedScreen name={shown} /> },
          { label: 'They tap straight through', line: 'To the home itself, to book a visit, ask, buy or rent.', screen: <TapThroughScreen name={shown} /> },
          { label: 'They share it', line: 'On WhatsApp and everywhere else. Your name travels with it.', screen: <ShareReelScreen name={shown} /> },
          { label: 'The buyer comes to you', line: 'Visits and questions land in your chats.', screen: <LeadScreen name={shown} /> },
        ]} />

      <Story flip kicker="Your website" tint={TINT.cyan} title="A website that looks like you" line="Every home you list is on it, and it’s always up to date."
        steps={[
          { label: 'Pick a look', line: 'Choose from ready-made designs. Change it any time.', screen: <TemplatesScreen /> },
          { label: 'Make it yours', line: 'Your colour, your words, your photos.', screen: <EditorScreen name={shown} /> },
          { label: 'Choose your address', line: 'A free e-resi address straight away, or one of your own.', screen: <AddressScreen address={address} /> },
          { label: 'Get a new address', line: 'Pick a name that’s free and we set it all up.', screen: <NewDomainScreen address={address} /> },
          { label: 'Or use one you own', line: 'We show you what to change, or do it with you.', screen: <OwnDomainScreen address={address} /> },
          { label: 'You’re live', line: 'Share it on your cards, your posts and your WhatsApp status.', screen: <SiteScreen name={shown} address={address} host={`${address}.co.ke`} line="Homes for sale and to rent" /> },
        ]} />

      <Story kicker="Work with developers" tint={TINT.yellow} title="Sell new developments, commission agreed first" line="Developers open their projects to agents. You choose what to sell."
        steps={[
          { label: 'See what’s open to agents', line: 'New developments, each with its commission shown upfront.', screen: <PoolScreen /> },
          { label: 'Ask to sell one', line: 'Tell the developer why you’re the right agent.', screen: <PitchScreen name={shown} /> },
          { label: 'Get accepted', line: 'It joins your listings, with a link that’s only yours.', screen: <AcceptedScreen name={shown} address={address} /> },
          { label: 'Share your link', line: 'Every buyer who comes through it is credited to you.', screen: <ShareScreen tower title="Riverside Gardens" from={shown} address={address} text="New in Riverside, have a look" reply="Love it. Is there a 2 bedroom?" /> },
          { label: 'Get what you agreed', line: 'You and the developer see the same record of every sale.', screen: <DealScreen name={shown} /> },
        ]} />

      {people.length > 0 && <Block title="Say hello to the others" line="Tap anyone to see what your page could look like."><Faces people={people} /></Block>}

      <div className="mt-20 lg:mt-28"><ReelsStrip title="Reels from agents" tone="plain" /></div>

      <Questions items={questions} />
      <Everything groups={everything} />
      <Bye title={typed ? `See you inside, ${typed.split(' ')[0]}.` : 'See you inside.'} tint={TINT.pink}><JoinButton role="agent" label="Join free" /></Bye>
    </>
  );
}
