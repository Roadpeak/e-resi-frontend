import type { Metadata } from 'next';
import Image from 'next/image';
import { Clapperboard, CodeXml, MessagesSquare } from 'lucide-react';
import { Block, Bye, Tile, Title } from '../../../components/join/kit';
import { TINT, redPill } from '../../../components/join/styles';
import { ExploreShell } from '../../../components/social/ExploreShell';

export const metadata: Metadata = {
  title: 'Careers',
  description:
    'Work at e-resi — production, engineering and sales roles building an immersive property platform in Nairobi.',
  alternates: { canonical: '/careers' },
};

export default function CareersPage() {
  return (
    <ExploreShell fullFooter>
      <section className="grid items-center gap-9 pt-8 lg:grid-cols-2 lg:gap-16 lg:pt-12">
        <div>
          <Title>Come and make this with us.</Title>
          <p className="mt-4 max-w-[38ch] text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px] lg:leading-7">We&rsquo;re a small team in Nairobi, letting people walk through homes that aren&rsquo;t built yet.</p>
          <a href="mailto:careers@e-resi.com" className={`${redPill} mt-7`}>Say hi</a>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[36px] bg-[var(--s-fill)]"><Image src="/images/nairobi-skyline-dusk.jpg" alt="Nairobi at dusk" fill priority sizes="(max-width: 1024px) 100vw, 700px" className="object-cover" /></div>
      </section>

      <Block title="Which one is you?">
        <div className="grid gap-4 sm:grid-cols-3">
          <Tile tint={TINT.pink} icon={<Clapperboard />} title="You film" line="Photos, drones, 3D scans and editing. You’re out on site with us." />
          <Tile tint={TINT.cyan} icon={<CodeXml />} title="You build" line="Web, 3D and VR that has to feel good on any phone." />
          <Tile tint={TINT.green} icon={<MessagesSquare />} title="You talk to people" line="You help developers and agents sell, and tell us what to fix." />
        </div>
      </Block>

      <Bye title="Send us something you made."><p className="w-full text-[17px] leading-[25px]">A film, some code, a walk-through. We like it better than a CV.</p><a href="mailto:careers@e-resi.com" className={redPill}>careers@e-resi.com</a></Bye>
    </ExploreShell>
  );
}
