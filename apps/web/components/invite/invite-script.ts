import type { InviteWelcome } from '../../lib/api/invites';
import type { GuideLine } from '../claim/ClaimGuide';
import { L, type Feature } from '../claim/claim-script';

/**
 * What the agent invite page's guide says, in English with {named}
 * placeholders, so the site dictionaries translate it on the page and in the
 * voice. Built around what an agent is here for: their own website, selling
 * developers' homes on commission, leads and being found by clients.
 */

export const firstNameOfInvite = (inv: InviteWelcome) => {
  const contact = inv.contactName?.trim();
  return contact && contact.toLowerCase() !== inv.name.trim().toLowerCase() ? contact.split(' ')[0] : '';
};

/** Invites credited to the team itself ("e-resi team"), not a named person. */
export const byTeam = (inv: Pick<InviteWelcome, 'referrer'>) => /e-?resi/i.test(inv.referrer);

export function agentFeatures(inv: InviteWelcome): Feature[] {
  const agency = inv.agentKind !== 'INDIVIDUAL';
  const list: Feature[] = [
    agency
      ? { id: 'agent-site', image: 'agent-site', title: 'A website for your agency', text: 'Your own website with every home you market, your logo, your colours and your reels, at an address you choose.' }
      : { id: 'agent-site', image: 'agent-site', title: 'Your own website, free', text: 'Your own website with every home you market, your logo, your colours and your reels, at an address you choose.' },
    { id: 'earn', image: 'earn', title: 'Earn on developers’ sales', text: 'Join developers’ sales opportunities, register your buyers, and get commission paid to M-Pesa or your bank.' },
    { id: 'protect', image: 'agents', title: 'Your buyers are protected', text: 'Register each buyer before the first viewing and they are protected for you, so nobody argues over who brought whom.' },
    { id: 'leads', image: 'leads', title: 'Every enquiry in one place', text: 'Every enquiry, chat, viewing request and phone reveal lands in one inbox, and tracked links show you who opened what you shared.' },
    { id: 'reels', image: 'reels', title: 'Reels, tours and the AI Advisor', text: 'Post short videos of your homes that open the listing in one tap. Our AI Advisor recommends you to buyers and tenants whose budget and area match.' },
  ];
  if (agency) list.push({ id: 'team', image: 'team', title: 'Bring your team', text: 'Invite your sales team, each with their own login and only the pages you choose.' });
  return list;
}

export function agentScript(inv: InviteWelcome): GuideLine[] {
  const s = inv.showcase;
  const first = firstNameOfInvite(inv);
  const out: GuideLine[] = [];
  const add = (section: string, text: string, slide?: number) => out.push({ section, text, slide });

  add('i-welcome', first ? L('Hi {name}, welcome.', { name: first }) : 'Welcome.');
  add('i-welcome', byTeam(inv)
    ? L('The e-resi team invited {agency} personally, so you are already verified. No documents and no waiting.', { agency: inv.name })
    : L('{referrer} from the e-resi team invited {agency} personally, so you are already verified. No documents and no waiting.', { referrer: inv.referrer, agency: inv.name }));

  add('i-site', inv.siteAddress
    ? L('First, your own website. {address} is ready for you, with every home you sell or let, your logo, your colours and your reels. It is free.', { address: inv.siteAddress })
    : 'First, your own website, free, with every home you sell or let, your logo, your colours and your reels.');

  if (s?.developersOffering) add('i-market', L('Right now, {count} developers are offering commission to agents on e-resi. Join an opportunity, register your buyer before the first viewing, and that buyer is protected for you.', { count: s.developersOffering }));
  if (s?.liveDevelopments) add('i-market', L('There are {developments} developments and {rentals} rentals live on e-resi for your clients to explore.', { developments: s.liveDevelopments, rentals: s.liveRentals }));
  if (s?.marketViews) add('i-market', L('And people are looking: e-resi pages were viewed {count} times in the last 30 days.', { count: s.marketViews }));
  if (s?.advisorChats) add('i-market', L('Our AI Advisor talked with {count} people looking for homes last month, and it recommends verified agents to them.', { count: s.advisorChats }));
  if (!out.some((l) => l.section === 'i-market')) add('i-market', 'Developers on e-resi post sales opportunities with a set commission for every unit you sell.');

  agentFeatures(inv).forEach((f, i) => add('i-features', f.text, i));

  add('i-dashboard', 'This is your dashboard: your listings, every lead, viewings, deals and your earnings, in one place.');
  add('i-signup', 'You are one step away. Your details are already filled in: choose a password, and your website goes live the moment you finish.');
  add('i-signup', 'There are no commissions to e-resi, and it is free to start.');
  add('i-signup', 'I am the e-resi Advisor. If you have a question, ask me: type it or tap the microphone, in any language on this page.');
  return out;
}

/* ── Answers when the AI is not available ───────────────────────── */

const TOPICS: { words: RegExp; answer: (inv: InviteWelcome) => string }[] = [
  { words: /\b(cost|costs|fee|fees|price|pricing|free|charge|subscription|pay e-resi|bei|gharama|ada|bure|prix|gratuit|precio|gratis|preço|grátis|kosten|kostenlos)\b|费用|免费|料金|無料|السعر|مجان|رسوم|стоим|бесплат/i,
    answer: () => 'It is free to start, and e-resi takes no commission on your sales. Your website, your listings and your leads cost nothing to switch on.' },
  { words: /\b(commission|earn|earning|money|paid|payout|wallet|tume|mapato|pesa|commission|gagner|comisión|ganar|comissão|ganhar|provision|verdienen)\b|佣金|赚|報酬|عمولة|комисс|заработ/i,
    answer: () => 'Developers post sales opportunities with a commission they set for every unit you sell. Join one, register your buyer before the first viewing, and when the developer confirms the sale your commission goes to your wallet, paid to M-Pesa or your bank.' },
  { words: /\b(protect\w*|steal\w*|claim|register\w*|who brought|linda|ulinzi|protéger|proteger|proteção|schutz)\b|保护|保護|حماية|защит/i,
    answer: () => 'Register each buyer on the opportunity before the first viewing. From then on that buyer is protected for you for the protection period the developer set, so nobody can argue over who brought whom.' },
  { words: /\b(website|site|domain|address|link|tovuti|anwani|web|página|sitio|adresse)\b|网站|ウェブサイト|موقع|сайт/i,
    answer: (inv) => inv.siteAddress
      ? L('Your website address is made from your name: {address}. It goes live the moment you finish, and you can pick a design, your colours and your logo.', { address: inv.siteAddress })
      : 'Your website address is made from your name, and it goes live the moment you finish. You can pick a design, your colours and your logo.' },
  { words: /\b(leads?|clients?|enquir|inquir|buyers?|tenants?|wateja|wanunuzi|clients|clientes|kunden)\b|客户|顧客|عملاء|клиент/i,
    answer: () => 'Every enquiry, chat, viewing request and phone reveal lands in your inbox with the person’s details. Links you share are tracked, so you see who opened them and what they looked at.' },
  { words: /\b(list|listing|listings|upload|my properties|my homes|rentals?|orodhesha|annonce|anuncio|anúncio|inserat)\b|房源|物件|إعلان|объявлен/i,
    answer: () => 'Add your own homes for sale and rentals from your dashboard. They show on your website and across the e-resi marketplace, and you can post reels for each one.' },
  { words: /\b(verif|documents?|papers|kyc|thibitisha|nyaraka|vérif|verific|verifiz|unterlagen)\b|认证|確認|توثيق|провер/i,
    answer: () => 'You are already verified because the e-resi team invited you personally. There are no documents to send, and you appear in the verified agent directory from day one.' },
  { words: /\b(reels?|videos?|tiktok|tours?|3d|vr|video|vídeo)\b|视频|動画|فيديو|видео/i,
    answer: () => 'Post short videos of your homes. Each reel opens the listing in one tap, viewers can comment, and you reply. Listings can also have 3D, VR and film tours.' },
  { words: /\b(team|staff|colleagues?|agents? in my|timu|équipe|equipo|equipe|mitarbeiter)\b|团队|チーム|فريق|команд/i,
    answer: () => 'Agencies can invite their team by email, each with their own login, and choose the pages each person can open.' },
  { words: /\b(advisor|ai|assistant|robot|msaidizi|conseiller|asesor|consultor|berater)\b|顾问|アドバイザー|مستشار|советник/i,
    answer: () => 'I am the e-resi Advisor. Buyers and tenants talk to me too, and I recommend listings and verified agents whose price, area and specialty match what they want.' },
  { words: /\b(safe|trust|legit|real|scam|genuine|salama|kweli|sûr|seguro|sicher)\b|安全|信頼|آمن|безопас/i,
    answer: () => 'e-resi is a Kenyan property platform. You sign up with your own email and password, we never ask for payment to create the account, and buyers always pay owners directly.' },
  { words: /\b(help|human|person|call|phone|contact|msaada|aide|ayuda|ajuda|hilfe)\b|帮助|ヘルプ|مساعدة|помощь/i,
    answer: (inv) => (byTeam(inv)
      ? 'The e-resi team invited you and is happy to help. You can reach the team on e-resi.com.'
      : L('{referrer} from the e-resi team invited you and is happy to help. You can also reach the team on e-resi.com.', { referrer: inv.referrer })) },
];

export function agentAnswer(inv: InviteWelcome, question: string): string {
  const hit = TOPICS.find((t) => t.words.test(question));
  return hit ? hit.answer(inv) : 'Good question. The quickest way to see it is to finish signing up: your details are filled in, and your website and dashboard are ready in about a minute. For anything else, the e-resi team is on e-resi.com.';
}
