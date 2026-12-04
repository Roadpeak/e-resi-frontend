import type { Metadata } from 'next';
import { FaqChat, type FaqGroup } from '../../../components/join/FaqChat';
import { faqSchema } from '../../../components/seo/ContentShell';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { ExploreShell } from '../../../components/social/ExploreShell';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description:
    'Answers for buyers, tenants, agents and developers on e-resi: tours, viewings, reservations, payments, listing, pricing and verification.',
  alternates: { canonical: '/faq' },
  openGraph: { siteName: 'E-resi', title: 'FAQ — E-resi', description: 'Answers for buyers, tenants, agents and developers.', url: '/faq', type: 'website' },
};

const GROUPS: FaqGroup[] = [
  {
    id: 'buyers', title: 'I’m buying', more: { label: 'How to buy off plan', href: '/guides/buying-off-plan-in-kenya' },
    items: [
      ['Is e-resi free for buyers?', 'Yes. Tours, saving homes, chatting and booking a visit are all free.'],
      ['What kinds of tours are there?', 'A film you watch, a 3D tour you move around in, and VR if you have a headset. Each home shows the ones it has.'],
      ['Can someone show me round online?', 'Yes. Ask for a live tour, and the sales team takes you through it on a video call.'],
      ['Do I pay for a home through e-resi?', 'No. You pay the developer, into the account named in your sale agreement. We help you keep track of your reservation.'],
      ['How do I know who I’m dealing with?', 'Look for the blue tick: it means we checked their papers. Have an advocate look at everything before you pay.'],
      ['Can I buy from outside Kenya?', 'Yes. See it on a tour or a video call, then read our guide to buying from abroad for the paperwork.'],
    ],
  },
  {
    id: 'renting', title: 'I’m renting', more: { label: 'How to rent in Nairobi', href: '/guides/renting-in-nairobi' },
    items: [
      ['How do I ask about a home?', 'Open it and send a message, book a visit, or use WhatsApp or the phone if they’re shown.'],
      ['Who will I be talking to?', 'The landlord, the developer or their agent. The home’s page says which.'],
      ['Should I pay before I see it?', 'No. Never pay for a home you haven’t seen, and only pay the landlord or agent in a way you can trace.'],
    ],
  },
  {
    id: 'agents', title: 'I’m an agent', more: { label: 'See what agents get', href: '/for-agents' },
    items: [
      ['What does it cost an agent?', 'Joining is free. Today’s prices are on our pricing page.'],
      ['Can I list my own homes?', 'Yes, for sale and to rent. You can also sell for developers.'],
      ['Do I get a website?', 'Yes. Pick a look and use an e-resi address or your own. Your homes fill it in.'],
      ['How do you keep track of my commission?', 'Clients from your link are marked as yours, and each sale is on a record that you and the developer both see.'],
    ],
  },
  {
    id: 'developers', title: 'I’m a developer', more: { label: 'See what buyers see', href: '/for-developers' },
    items: [
      ['Do you take a share of a sale?', 'No. The full price is yours. You pay for things like filming, and our prices are on the pricing page.'],
      ['Can you make a tour before it’s built?', 'Yes. We make it from your drawings, and you post photos as the building goes up.'],
      ['How long do your checks take?', 'Usually about a working day, once we have your company registration, tax registration and a director’s ID.'],
    ],
  },
];

export default function FaqPage() {
  return (
    <ExploreShell fullFooter>
      <JsonLd data={faqSchema(GROUPS.flatMap((g) => g.items))} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }])} />
      <FaqChat groups={GROUPS} />
    </ExploreShell>
  );
}
