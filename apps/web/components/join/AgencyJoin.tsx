'use client';

import { Eye, HeartHandshake, UsersRound, Wallet } from 'lucide-react';
import type { JoinHome, JoinPerson } from '../../lib/api/fetch-join';
import { Conversation, Plan, type Answers, type Ask } from './Conversation';
import { AskButton, Block, Bye, Everything, FaceStack, Homes, JoinButton, Questions, Tile, Title } from './kit';
import { TINT } from './styles';
import { writeAgentStart } from './start';

const ASKS: Ask[] = [
  { key: 'who', say: () => 'Hi! Lovely to meet you. Is it just you, or a team?', options: [['INDIVIDUAL', 'Just me'], ['COMPANY', 'We’re a team']] },
  { key: 'want', say: (a) => `${a.who === 'COMPANY' ? 'Great, bring everyone.' : 'Great, you’re in good company.'} What would you like to do first?`,
    options: [['new', 'Sell new developments'], ['own', 'List homes I have'], ['rent', 'Find tenants for owners'], ['site', 'Get my own website']] },
  { key: 'where', say: () => 'Nice choice. Where are your clients?', options: [['kenya', 'Mostly in Kenya'], ['abroad', 'Mostly abroad'], ['both', 'A bit of both']] },
  { key: 'name', say: (a) => (a.who === 'COMPANY' ? 'Last one. What’s your agency called?' : 'Last one. What do clients call you?'), type: { placeholder: 'Type a name', skip: 'I’ll say later' } },
];

const FIRST: Record<string, string> = {
  new: 'Pick a development open to agents. You see the commission before you say yes.',
  own: 'Add your first home with a few photos. It gets its own page to share.',
  rent: 'Add a rental, or accept an owner’s invitation. Tenants then message you.',
  site: 'Choose a look for your website. Your homes fill it in by themselves.',
};
const THEN: Record<string, string> = {
  kenya: 'Share your link on WhatsApp. Anyone who opens it is your client.',
  abroad: 'Walk clients through on a live video call, whatever the time there.',
  both: 'Share your link at home, and give live video tours to clients abroad.',
};

/** "List your agency": a short chat that ends in a first plan. */
export function AgencyJoin({ people, homes, questions, everything }: { people: JoinPerson[]; homes: JoinHome[]; questions: [string, string][]; everything: { title: string; items: string[] }[] }) {
  const keep = (a: Answers) => writeAgentStart({ kind: a.who as 'INDIVIDUAL' | 'COMPANY' | undefined, ...(a.name ? { name: a.name } : {}) });
  return (
    <>
      <section className="grid items-center gap-9 pt-8 lg:grid-cols-2 lg:gap-16 lg:pt-12">
        <div>
          <Title>Come and sell with us.</Title>
          <p className="mt-4 max-w-[36ch] text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px] lg:leading-7">Tell us a little about you, and we&rsquo;ll show you where to start.</p>
          <div className="mt-7 hidden lg:block"><FaceStack people={people}>Agents already here</FaceStack></div>
        </div>
        <Conversation asks={ASKS} label="Four quick questions" tint={TINT.pink} onAnswer={keep} result={(a) => (
          <Plan title={a.name ? `Here’s your start, ${a.name}` : 'Here’s your start'} steps={[
            a.who === 'COMPANY' ? 'Join free, then show us your registration papers so clients can trust you.' : 'Join free, then show us your ID so clients can trust you.',
            FIRST[a.want], THEN[a.where],
          ]}><JoinButton role="agent" label="Let’s go" className="w-full" /></Plan>
        )} />
      </section>

      {homes.length > 0 && <Block title="New homes on e-resi" line="Tap one to look inside."><Homes homes={homes} label="New homes on e-resi" /></Block>}

      <Block title="Count on it">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Tile tint={TINT.cyan} icon={<HeartHandshake />} title="Your client stays yours" line="Anyone who opens your link is yours." />
          <Tile tint={TINT.green} icon={<Eye />} title="See the rate first" line="Then decide if you want to sell it." />
          <Tile tint={TINT.yellow} icon={<Wallet />} title="Keep what you earn" line="We take no share of it." />
          <Tile tint={TINT.pink} icon={<UsersRound />} title="Bring your team" line="Everyone works in one place." />
        </div>
      </Block>

      <Questions items={questions} />
      <Everything groups={everything} />
      <Bye title="Ready when you are." tint={TINT.cyan}><JoinButton role="agent" label="Join free" /><AskButton category="PARTNERSHIP" className="bg-white hover:bg-white/80" /></Bye>
    </>
  );
}
