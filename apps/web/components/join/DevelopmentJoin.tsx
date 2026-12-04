'use client';

import Link from 'next/link';
import { BadgeCheck, Plane, Wallet } from 'lucide-react';
import type { JoinHome } from '../../lib/api/fetch-join';
import { Conversation, Plan, type Ask } from './Conversation';
import { AskButton, Block, Bye, Everything, Homes, JoinButton, Questions, Tile, Title } from './kit';
import { TINT, greyPill } from './styles';

const ASKS: Ask[] = [
  { key: 'name', say: () => 'Hi! We’d love to see what you’re building. What’s it called?', type: { placeholder: 'Type its name', skip: 'No name yet' } },
  { key: 'stage', say: (a) => `${a.name ? `${a.name}, nice.` : 'No problem, names take time.'} How far along is it?`, options: [['plans', 'Still on paper'], ['building', 'Going up now'], ['ready', 'Finished']] },
  { key: 'have', say: (a) => (a.stage === 'plans' ? 'That’s fine, plenty of homes sell from drawings. What do you have so far?' : 'Exciting! What do you have to show people?'),
    options: [['media', 'Photos or a film'], ['drawings', 'Drawings or renders'], ['nothing', 'Nothing yet']] },
  { key: 'sell', say: () => 'And who’ll be selling it?', options: [['team', 'Our own team'], ['agents', 'Agents'], ['both', 'Both'], ['unsure', 'Not sure yet']] },
];

const SHOW: Record<string, string> = {
  media: 'Add your photos and films. They go up the way you took them.',
  drawings: 'Add your drawings. We can also turn them into a 3D walk-through.',
  nothing: 'Ask us to come and film it, or to build it in 3D from your plans.',
};
const SELL: Record<string, string> = {
  team: 'Invite your sales team. You choose what each person can see.',
  agents: 'Set your commission, and agents can start bringing buyers.',
  both: 'Invite your team, and set a commission for agents to bring buyers too.',
  unsure: 'Share your link and answer buyers yourself. Agents can join later.',
};
const STAGE: Record<string, string> = {
  plans: 'Post each step as you build, so buyers can follow along.',
  building: 'Post a photo as each floor goes up, so buyers can follow along.',
  ready: 'Open your diary, and buyers book a visit on the days you choose.',
};

/** "List a development": a short chat that ends in a first plan. */
export function DevelopmentJoin({ homes, questions, everything }: { homes: JoinHome[]; questions: [string, string][]; everything: { title: string; items: string[] }[] }) {
  return (
    <>
      <section className="grid items-center gap-9 pt-8 lg:grid-cols-2 lg:gap-16 lg:pt-12">
        <div>
          <Title>What are you building?</Title>
          <p className="mt-4 max-w-[36ch] text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px] lg:leading-7">Tell us about it, and we&rsquo;ll show you how to list it and start selling.</p>
          <Link href="/for-developers" className={`${greyPill} mt-7 max-lg:hidden`}>See what buyers see</Link>
        </div>
        <Conversation asks={ASKS} label="Four quick questions" tint={TINT.yellow} result={(a) => (
          <Plan title={a.name ? `The plan for ${a.name}` : 'Here’s the plan'} steps={['Join free. We check your company, usually within a working day.', SHOW[a.have], STAGE[a.stage], SELL[a.sell]]}>
            <JoinButton role="developer" label="Let’s go" className="w-full" />
          </Plan>
        )} />
      </section>

      {homes.length > 0 && <Block title="You’ll be in good company" line="Tap one to see how a development looks on e-resi."><Homes homes={homes} label="Developments on e-resi" /></Block>}

      <Block title="Good to know">
        <div className="grid gap-4 sm:grid-cols-3">
          <Tile tint={TINT.green} icon={<BadgeCheck />} title="The full price is yours" line="We take nothing when a home sells." />
          <Tile tint={TINT.yellow} icon={<Wallet />} title="Buyers pay you" line="Money for a home never goes through us." />
          <Tile tint={TINT.pink} icon={<Plane />} title="Buyers from anywhere" line="Your link works in Nairobi, London and Dubai." />
        </div>
      </Block>

      <Questions items={questions} />
      <Everything groups={everything} />
      <Bye title="We can’t wait to see it." tint={TINT.cyan}><JoinButton role="developer" label="Join free" /><AskButton category="PARTNERSHIP" className="bg-white hover:bg-white/80" /></Bye>
    </>
  );
}
