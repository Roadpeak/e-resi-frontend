import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { AskButton, Block, Bye, Faces, Homes, Questions, Title } from '../../../components/join/kit';
import { TINT, greyPill, redPill } from '../../../components/join/styles';
import { WhoTiles } from '../../../components/join/WhoTiles';
import { Story } from '../../../components/join/Story';
import { ChatScreen, TourScreen } from '../../../components/join/screens';
import { ReelPostedScreen, ReserveScreen, TapThroughScreen } from '../../../components/join/story-screens';
import { faqSchema } from '../../../components/seo/ContentShell';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { fetchAgentFaces, fetchDeveloperFaces, fetchJoinHomes } from '../../../lib/api/fetch-join';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'About E-resi — Kenya’s Immersive Property Platform',
  description:
    'E-resi lets buyers, investors and tenants see property in Kenya before they visit — off-plan developments, '
    + 'homes for sale and rentals in cinematic film, 3D and VR — and gives developers and agents the media, '
    + 'websites and tools to sell and let them.',
  alternates: { canonical: '/about' },
  openGraph: {
    siteName: 'E-resi',
    title: 'About E-resi — See property in Kenya before you visit',
    description:
      'Off-plan developments, homes for sale and rentals you can walk through in film, 3D and VR, from '
      + 'developers and agents across Kenya. Built in Nairobi.',
    url: '/about',
    type: 'website',
  },
};

const QUESTIONS: [string, string][] = [
  ['Is it free for buyers and tenants?', 'Yes, always. Looking, saving, chatting and booking a visit cost nothing.'],
  ['So how do you make money?', 'Developers and agents pay for things like filming and extras. We take no share of a sale, so we have no reason to push one home over another.'],
  ['Do you check who’s listing?', 'Yes. Developers and agents who join show us their papers. Look for the blue tick.'],
  ['Can I use it from outside Kenya?', 'Yes. Tours, chats and video calls work from anywhere.'],
];

/** Why we are here, in three pictures. */
const STORY: [string, string, string][] = [
  ['/images/hero-mobile-tower.jpg', 'Homes are sold before they exist.', 'All you get is a drawing and a promise.'],
  ['/images/hero-mobile-rrr.jpg', 'And you might be miles away.', 'In London, Dubai or just stuck at work.'],
  ['/images/prop4.jpg', 'So we open the door for you.', 'Walk in, look around, ask anything. Then decide.'],
];

export default async function AboutPage() {
  const [agents, developers, homes] = await Promise.all([fetchAgentFaces(), fetchDeveloperFaces(), fetchJoinHomes()]);
  return (
    <ExploreShell fullFooter>
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }])} />
      <JsonLd data={faqSchema(QUESTIONS)} />

      <section className="pt-8 lg:pt-12">
        <Title className="max-w-[16ch]">See a home before you go.</Title>
        <p className="mt-4 max-w-[44ch] text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px] lg:leading-7">That&rsquo;s the whole idea. We&rsquo;re e-resi, and we&rsquo;re from Nairobi.</p>
        <div className="mt-9 grid gap-4 sm:grid-cols-3 lg:gap-5">
          {STORY.map(([src, t, l], i) => (
            <figure key={src} className="relative aspect-[4/5] overflow-hidden rounded-[32px] bg-black text-white sm:aspect-[3/4]">
              <Image src={src} alt="" fill priority={i === 0} sizes="(max-width: 640px) 100vw, 480px" className="object-cover" />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              <figcaption className="absolute inset-x-6 bottom-6 lg:inset-x-8 lg:bottom-8">
                <span className="block text-[27px] font-extrabold leading-[31px] tracking-[-0.02em] lg:text-[34px] lg:leading-[38px]">{t}</span>
                <span className="mt-2 block text-[16.5px] leading-[23px]">{l}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <Block title="And you are?">
        <WhoTiles />
      </Block>

      <Story kicker="How it works" tint={TINT.green} title="From a reel to your new home" line="Find it, look around, ask, visit and reserve, without the running around."
        steps={[
          { label: 'Spot it', line: 'Scroll short videos of real homes, made by the people selling them.', screen: <ReelPostedScreen name="Amina Homes" /> },
          { label: 'Open it', line: 'Price, photos and everything you need, in one tap.', screen: <TapThroughScreen name="Amina Homes" /> },
          { label: 'Look around', line: 'Walk through in 3D, or on a live video call from anywhere.', screen: <TourScreen guide="Amina" /> },
          { label: 'Ask and visit', line: 'Chat to the seller and book a visit that suits you.', screen: <ChatScreen from="Amina" about="4 bedroom house" lines={[[true, 'Hi! Can I see it this weekend?'], [false, 'Of course! Saturday at 10?'], [true, 'Perfect, see you then']]} /> },
          { label: 'Reserve it', line: 'Pick your home and hold it while your advocate checks the papers.', screen: <ReserveScreen /> },
        ]} />

      {homes.length > 0 && <Block title="Have a peek"><Homes homes={homes} label="Homes on e-resi" /></Block>}
      {agents.length + developers.length > 0 && <Block title="The people you’ll meet"><Faces people={[...agents, ...developers]} /></Block>}

      <Questions items={QUESTIONS} />
      <Bye title="Come on in." tint={TINT.cyan}>
        <Link href="/properties" className={redPill}>See the homes</Link>
        <AskButton label="Say hello" className="bg-white hover:bg-white/80" />
        <Link href="/careers" className={`${greyPill} bg-white hover:bg-white/80`}>Work with us</Link>
      </Bye>
    </ExploreShell>
  );
}
