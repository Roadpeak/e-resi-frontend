import type { ClaimView } from '../../lib/api/managed-listings';
import type { SiteLanguage } from '../../lib/i18n/site/languages';

/**
 * Everything the claim page's guide says, in English. Each line is written
 * with {named} placeholders and filled in here, so the site's dictionaries
 * (public/i18n) translate the filled line through the same pattern, both on
 * the page and in the guide's voice.
 */

export const L = (template: string, values: Record<string, string | number> = {}) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = values[k];
    return typeof v === 'number' ? v.toLocaleString('en-US') : (v ?? '');
  });

export type SectionId = 'c-property' | 'c-waiting' | 'c-features' | 'c-dashboard' | 'c-signup';
export interface Line { section: SectionId; text: string; slide?: number }

export interface Feature { id: string; image: string; title: string; text: string }

const FEATURES: (Feature & { owners: string[]; sale: boolean; rent: boolean })[] = [
  { id: 'website', image: 'website', owners: ['DEVELOPER'], sale: true, rent: false, title: 'Its own website',
    text: 'A full website for it, with photos, floor plans, prices, a map and viewing bookings. Pick a design and give it an address of its own.' },
  { id: 'agent-site', image: 'agent-site', owners: ['AGENCY', 'AGENT'], sale: true, rent: true, title: 'A website for your agency',
    text: 'Your own website with every home you market, your logo, your colours and your reels, at an address you choose.' },
  { id: 'leads', image: 'leads', owners: ['DEVELOPER', 'AGENCY', 'AGENT', 'LANDLORD'], sale: true, rent: true, title: 'Every enquiry in one place',
    text: 'Enquiries, chats and viewing requests land in one inbox, and you always know who was interested.' },
  { id: 'agents', image: 'agents', owners: ['DEVELOPER'], sale: true, rent: false, title: 'Agents sell it on commission',
    text: 'Set a commission once. Verified agents bring their buyers, every buyer is registered before the first viewing, and you pay only when a sale is confirmed.' },
  { id: 'earn', image: 'earn', owners: ['AGENCY', 'AGENT'], sale: true, rent: true, title: 'Earn on developers’ sales',
    text: 'Join developers’ sales opportunities, register your buyers, and get commission paid to M-Pesa or your bank.' },
  { id: 'partners', image: 'partners', owners: ['DEVELOPER'], sale: true, rent: false, title: 'Shown on partner sites',
    text: 'Partner property sites show it automatically, with your prices and available units, and their enquiries come back to your inbox.' },
  { id: 'results', image: 'results', owners: ['DEVELOPER'], sale: true, rent: false, title: 'Pay only for real buyers',
    text: 'Set a budget and a price per lead. You pay only for enquiries that pass our checks.' },
  { id: 'team', image: 'team', owners: ['DEVELOPER', 'AGENCY'], sale: true, rent: true, title: 'Bring your team',
    text: 'Invite your sales team, each with their own login and only the pages you choose.' },
  { id: 'reels', image: 'reels', owners: ['DEVELOPER', 'AGENCY', 'AGENT', 'LANDLORD'], sale: true, rent: true, title: 'Reels, tours and the AI Advisor',
    text: 'Post short videos that link straight to the listing. Our AI Advisor recommends it to people whose budget and area match it.' },
];

export function featuresFor(v: ClaimView): Feature[] {
  const kind = v.ownerKind ?? 'DEVELOPER';
  return FEATURES.filter((f) => f.owners.includes(kind) && (v.type === 'RENT' ? f.rent : f.sale));
}

export const firstNameOf = (v: ClaimView) => (v.owner?.contactName ?? '').trim().split(/\s+/)[0] || '';

/** The guide's walk through the page, section by section. */
export function scriptFor(v: ClaimView): Line[] {
  const s = v.showcase;
  const st = v.stats;
  const first = firstNameOf(v);
  const listing = v.name;
  const developerSale = v.type === 'SALE' && (v.ownerKind ?? 'DEVELOPER') === 'DEVELOPER';
  const out: Line[] = [];
  const add = (section: SectionId, text: string, slide?: number) => out.push({ section, text, slide });

  add('c-property', first ? L('Hi {name}, welcome.', { name: first }) : 'Welcome.');
  add('c-property', v.live
    ? L('{listing} is already live on e-resi. Our team listed it for you and has been looking after it.', { listing })
    : L('{listing} is ready on e-resi. Our team set it up for you.', { listing }));
  if (st && st.views > 0) {
    add('c-property', st.enquiries > 0
      ? L('Since it went live, it has been viewed {views} times, and {enquiries} people have asked about it.', { views: st.views, enquiries: st.enquiries })
      : L('Since it went live, it has been viewed {views} times.', { views: st.views }));
  }

  if (st && st.enquiries > 0) add('c-waiting', L('{count} enquiries are waiting for you. Sign up to see who they are and reply yourself.', { count: st.enquiries }));
  if (s?.areaViews && s.place) {
    const values = { area: s.place.split(',')[0], count: s.areaViews };
    add('c-waiting', v.type === 'RENT'
      ? L('Tenants are already looking in {area}: homes there were viewed {count} times in the last month.', values)
      : L('Buyers are already looking in {area}: homes there were viewed {count} times in the last month.', values));
  }
  if (developerSale && s?.verifiedAgents) add('c-waiting', L('{count} verified agents can sell it for you on commission, and you pay only when a sale is confirmed.', { count: s.verifiedAgents }));
  if (developerSale && s?.partnerSites) add('c-waiting', 'Partner property sites can show it too, and every enquiry comes back to you.');
  if (!out.some((l) => l.section === 'c-waiting')) add('c-waiting', 'Everything people send about it is kept for you, ready the moment you sign up.');

  featuresFor(v).forEach((f, i) => add('c-features', f.text, i));

  add('c-dashboard', L('This is your dashboard. Everything about {listing} in one place: who is interested, chats, viewing requests, and how it does every week.', { listing }));
  add('c-signup', 'You are one step away from it. Your details are already filled in: choose a password and you are in. It takes about a minute.');
  add('c-signup', v.fee ? 'Signing up is free, and the listing stays live exactly as it is.' : 'Signing up is free, and there is no fee to take it over.');
  add('c-signup', 'I am the e-resi Advisor. If you have a question, ask me: type it or tap the microphone, in any language on this page.');
  return out;
}

/* ── Answers when the AI is not available ───────────────────────── */

interface Topic { words: RegExp; answer: (v: ClaimView) => string }

const TOPICS: Topic[] = [
  { words: /\b(payments?|deposit|escrow|money|buyers? pay|pay through|pay you|malipo|pesa|paiement|pago|pagamento|zahlung)\b|付款|支払|الدفع|оплат/i,
    answer: () => 'Buyers pay for homes directly to you, never through e-resi. Only platform fees, such as the listing fee, are paid to e-resi, by M-Pesa or card.' },
  { words: /\b(cost|costs|fee|fees|price|pricing|free|charge|charges|pay|paying|subscription|bei|gharama|ada|bure|lipa|prix|gratuit|coût|precio|gratis|costo|preço|grátis|kosten|kostenlos|gebühr)\b|费用|免费|料金|無料|السعر|مجان|رسوم|стоим|бесплат|плат/i,
    answer: (v) => v.fee
      ? L('Signing up is free. Once the listing is in your account, its standard listing fee applies: {fee}, plus any tax. You can pay by M-Pesa or card.', { fee: `${v.fee.currency} ${v.fee.amount.toLocaleString('en-US')} ${v.fee.plan === 'ONE_TIME' ? 'once' : 'a month'}` })
      : 'Signing up is free, and there is no listing fee to take this listing over.' },
  { words: /\b(after|next|then|steps?|how long|minutes|process|baada|hatua|ensuite|después|depois|danach)\b|之后|次に|بعد|после/i,
    answer: () => 'Choose a password in the form and you go straight to your dashboard. The listing moves into your account with its enquiries and numbers, and stays live exactly as it is. It takes about a minute.' },
  { words: /\b(edit|change|update|photos?|pictures?|units?|prices?|badili|picha|modifier|cambiar|editar|ändern)\b|修改|編集|تعديل|изменить/i,
    answer: () => 'Once it is yours, you can change prices, units, photos and every detail whenever you like, and mark units reserved or sold. Changes show everywhere at once.' },
  { words: /\b(leads?|enquir|inquir|interested|contacts?|wanunuzi|wapangaji|maswali|contacts|clients|interesados|interessados|anfragen)\b|询问|問い合わせ|استفسار|заявк/i,
    answer: (v) => v.stats?.enquiries
      ? L('{count} people have asked about it so far. Sign up to see who they are, read what they asked and reply to them yourself.', { count: v.stats.enquiries })
      : 'Every enquiry, chat and viewing request lands in your inbox, with the person’s contact, and you get a weekly summary of views and leads.' },
  { words: /\b(agents?|commission|brokers?|madalali|wakala|tume|courtier|agentes?|comisión|comissão|makler|provision)\b|佣金|代理|手数料|عمولة|وكيل|комисс|агент/i,
    answer: () => 'You set a commission once. Verified agents on e-resi bring their buyers, every buyer is registered before the first viewing so nobody argues over who brought whom, and you pay only when you confirm a sale.' },
  { words: /\b(website|site|domain|tovuti|web|página|sitio)\b|网站|ウェブサイト|موقع|сайт/i,
    answer: () => 'It already has its own website on e-resi. Once you sign up, you can pick a design, change the colours and words, and give it an address of its own, with no web designer and no hosting bill.' },
  { words: /\b(partners?|other sites|syndicat|washirika|partenaires|socios|parceiros)\b|合作|パートナー|شركاء|партн/i,
    answer: () => 'Property sites partnered with e-resi can show your listing with its photos, prices and available units. Change something on e-resi and it updates everywhere, and their enquiries come back to your inbox.' },
  { words: /\b(team|staff|colleagues?|employees?|timu|wafanyakazi|équipe|equipo|equipe|mitarbeiter)\b|团队|チーム|فريق|команд/i,
    answer: () => 'You can invite your team by email, each with their own login, and choose the pages each person can open.' },
  { words: /\b(stop|remove|delete|unsubscribe|not interested|ondoa|acha|supprimer|eliminar|remover|löschen)\b|删除|停止|削除|إلغاء|удалить/i,
    answer: () => 'If you would rather not, use the stop link at the bottom of any of our emails and we will stop writing to you. To take the listing down, contact us on e-resi.com.' },
  { words: /\b(why|how did you|who listed|my data|privacy|kwa nini|pourquoi|por qué|warum)\b|为什么|なぜ|لماذا|почему/i,
    answer: () => 'Our team listed it so buyers could already find it while you decide, and we have been answering them for you. Taking it over puts you in charge of it and of everyone who asks about it.' },
  { words: /\b(safe|trust|legit|real|scam|genuine|verified|salama|kweli|sûr|seguro|sicher)\b|安全|信頼|آمن|безопас/i,
    answer: () => 'e-resi is a Kenyan property platform. Sign up with your own email and password; we never ask for payment to create the account, and buyers always pay you directly.' },
  { words: /\b(tours?|3d|vr|video|film|virtual|ziara|visite|recorrido|tour)\b|导览|ツアー|جولة|тур/i,
    answer: () => 'Listings on e-resi can have a cinematic film, a 3D model and 360 degree rooms that work in VR headsets, plus live guided video tours with a buyer. You can order them from your dashboard.' },
  { words: /\b(advisor|ai|assistant|robot|msaidizi|conseiller|asesor|consultor|berater)\b|顾问|アドバイザー|مستشار|советник/i,
    answer: () => 'I am the e-resi Advisor. Buyers and tenants talk to me too, and I recommend listings whose price, area and size match what they want.' },
  { words: /\b(help|human|person|call|phone|contact|msaada|aide|ayuda|ajuda|hilfe)\b|帮助|ヘルプ|مساعدة|помощь/i,
    answer: () => 'You can reach the e-resi team on e-resi.com, and we are happy to help you sign up.' },
];

export function answerFromList(v: ClaimView, question: string): string {
  const hit = TOPICS.find((t) => t.words.test(question));
  return hit ? hit.answer(v) : 'Good question. The quickest way to see it for yourself is to sign up: your details are filled in, and you will be on your dashboard in about a minute. For anything else, the e-resi team is on e-resi.com.';
}

/* ── Switching language by asking ───────────────────────────────── */

const NAMES: [SiteLanguage, RegExp][] = [
  ['en', /english|kiingereza|anglais|inglés|ingles|inglês|englisch|英语|英語|الإنجليزية|английск/i],
  ['sw', /swahili|kiswahili|souahéli|suajili|suaíli|suaheli|斯瓦希里|スワヒリ|السواحيلية|суахили/i],
  ['zh', /chinese|mandarin|中文|汉语|普通话|chinois|chino|chinês|chinesisch|kichina|中国語|الصينية|китайск/i],
  ['fr', /french|français|francais|kifaransa|francés|frances|francês|französisch|法语|フランス語|الفرنسية|французск/i],
  ['de', /german|deutsch|allemand|alemán|aleman|alemão|kijerumani|德语|ドイツ語|الألمانية|немецк/i],
  ['es', /spanish|español|espanol|espagnol|espanhol|spanisch|kihispania|西班牙语|スペイン語|الإسبانية|испанск/i],
  ['pt', /portuguese|português|portugues|portugais|portugués|portugiesisch|kireno|葡萄牙语|ポルトガル語|البرتغالية|португальск/i],
  ['ar', /arabic|العربية|عربي|arabe|árabe|arabisch|kiarabu|阿拉伯语|アラビア語|арабск/i],
  ['ru', /russian|русск|russe|ruso|russo|russisch|kirusi|俄语|ロシア語|الروسية/i],
  ['ja', /japanese|日本語|japonais|japonés|japones|japonês|japanisch|kijapani|日语|японск|اليابانية/i],
];

/** A short request naming a language ("speak Swahili", "en français") switches to it. */
export function languageAskedFor(question: string): SiteLanguage | null {
  if (question.length > 80) return null;
  return NAMES.find(([, re]) => re.test(question))?.[0] ?? null;
}

/** The voice to ask the browser for, per site language. */
export const SPEECH_LANG: Record<SiteLanguage, string> = {
  en: 'en-GB', zh: 'zh-CN', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR', ar: 'ar-SA', ru: 'ru-RU', ja: 'ja-JP', sw: 'sw-KE',
};
