import Link from 'next/link';
import { ArrowRight, BadgeCheck, Building2, Code2, Megaphone, Percent, ShieldCheck, Wallet, Webhook } from 'lucide-react';
import { ExploreShell } from '../social/ExploreShell';

const BASE = 'https://api.e-resi.com/exchange/v1';

/** A code sample: dark, scrollable sideways on phones. */
function Code({ children, label }: { children: string; label?: string }) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl bg-[#111214]">
      {label && <p className="border-b border-white/10 px-4 py-2 text-[12.5px] font-semibold text-white/60">{label}</p>}
      <pre className="overflow-x-auto p-4 text-[12.5px] leading-[1.7] text-white"><code>{children}</code></pre>
    </div>
  );
}

function Endpoint({ method, path, children }: { method: 'GET' | 'POST'; path: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-[var(--s-hair,#ececee)] py-6 first:border-0 first:pt-0">
      <p className="flex flex-wrap items-center gap-2 font-mono text-[14px]">
        <span className={method === 'GET' ? 'rounded-md bg-[#e8f0fe] px-2 py-0.5 text-[12px] font-bold text-[#1a56c8]' : 'rounded-md bg-[#e6f4ea] px-2 py-0.5 text-[12px] font-bold text-[#137333]'}>{method}</span>
        <span className="font-semibold text-black">{path}</span>
      </p>
      <div className="mt-2 text-[15px] leading-relaxed text-[var(--s-text,#2b2c31)]">{children}</div>
    </div>
  );
}

const H2 = ({ id, children }: { id?: string; children: React.ReactNode }) => <h2 id={id} className="scroll-mt-24 text-[24px] font-extrabold tracking-[-0.02em] text-black sm:text-[28px]">{children}</h2>;
const P = ({ children }: { children: React.ReactNode }) => <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--s-muted,#5c5d63)]">{children}</p>;
const card = 'rounded-[22px] bg-[var(--s-tile,#f8f8f8)] p-5 sm:p-6';

/**
 * For property portals, listing sites, agencies and marketers: what the
 * e-resi Exchange partnership is, what it pays, the rules, and the full
 * partner API guide.
 */
export function PlatformPartners() {
  return (
    <ExploreShell fullFooter>
      <div className="mx-auto max-w-[1100px] pb-16 pt-6 lg:pt-10">
        {/* Hero */}
        <section className="rounded-[28px] bg-[var(--s-tile,#f8f8f8)] p-6 sm:p-10">
          <p className="text-[13.5px] font-bold uppercase tracking-wide text-[var(--s-muted,#5c5d63)]">e-resi Exchange · for property platforms</p>
          <h1 className="mt-3 max-w-3xl text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-black sm:text-[46px]">Show Kenya’s developments on your site. Get paid for every buyer you send.</h1>
          <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-[var(--s-muted,#5c5d63)]">
            Property portals, listing apps, agencies and marketers connect to e-resi once and get live developments with photos, prices and available units. Developers pay for each verified buyer enquiry, or a commission for each sale, and you keep the partner share.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link href="/for-property-platforms/apply" className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-3 text-[15px] font-bold text-white hover:bg-black/85">Apply to partner <ArrowRight size={16} /></Link>
            <a href="#api" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] font-bold text-black ring-1 ring-[var(--s-line,#d8d8da)] hover:ring-black/30"><Code2 size={16} /> Read the API guide</a>
          </div>
          <p className="mt-4 text-[14px] text-[var(--s-muted,#5c5d63)]">Already a partner? <Link href="/login?redirect=/account/partner" className="font-semibold text-black underline">Sign in</Link></p>
        </section>

        {/* What you get */}
        <section className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            [Building2, 'Live inventory', 'Developments open to partners, with photos, unit types, prices and what’s still available. Pull it as often as you like; it is always current.'],
            [Megaphone, 'Paid leads', 'Lead campaigns pay a set amount for every verified enquiry you send. Leads are checked the moment they arrive, so you know at once whether one counts.'],
            [Percent, 'Sales commission', 'Sales campaigns pay a fixed amount or a percentage when the developer confirms a sale to a buyer you registered.'],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Building2;
            return (
              <div key={t as string} className={card}>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white"><I size={20} /></span>
                <h3 className="mt-4 text-[18px] font-extrabold text-black">{t as string}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--s-muted,#5c5d63)]">{d as string}</p>
              </div>
            );
          })}
        </section>

        {/* How it works */}
        <section className="mt-14">
          <H2>How it works</H2>
          <ol className="mt-5 grid gap-4 md:grid-cols-4">
            {[
              ['Apply', 'Tell us who you are and how you find buyers. We check every partner, usually within a working day.'],
              ['Connect', 'Create an API key on your partner page and pull the inventory, or use the page itself if you have no developers.'],
              ['Join campaigns', 'Pick the developments you want to promote and accept their terms. Terms you accepted don’t change under you.'],
              ['Send buyers, get paid', 'Send leads or register buyers. Earnings collect in your wallet and are paid to M-Pesa or your bank.'],
            ].map(([t, d], i) => (
              <li key={t} className={card}>
                <span className="text-[13px] font-bold text-[var(--s-muted,#5c5d63)]">Step {i + 1}</span>
                <h3 className="mt-1 text-[17px] font-extrabold text-black">{t}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--s-muted,#5c5d63)]">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Rules */}
        <section className="mt-14 grid gap-6 md:grid-cols-2">
          <div>
            <H2>What counts as a lead</H2>
            <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-[var(--s-text,#2b2c31)]">
              <li className="flex gap-3"><BadgeCheck size={19} className="mt-0.5 shrink-0" /> A real person who asked about that development and agreed to be contacted by the developer. Every lead must carry their consent.</li>
              <li className="flex gap-3"><BadgeCheck size={19} className="mt-0.5 shrink-0" /> A name and a valid phone number, plus anything else the campaign asks for (email, budget, when they plan to buy).</li>
              <li className="flex gap-3"><BadgeCheck size={19} className="mt-0.5 shrink-0" /> Someone new: the same phone about the same development within the duplicate window, or a person the developer already knew, is not paid.</li>
              <li className="flex gap-3"><BadgeCheck size={19} className="mt-0.5 shrink-0" /> Unusual patterns (many leads in an hour, made-up names) are held for a quick human check instead of being paid at once.</li>
            </ul>
          </div>
          <div>
            <H2>How you get paid</H2>
            <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-[var(--s-text,#2b2c31)]">
              <li className="flex gap-3"><Wallet size={19} className="mt-0.5 shrink-0" /> Accepted leads show as pending. The developer has a short window to dispute one; after that it moves to available.</li>
              <li className="flex gap-3"><Wallet size={19} className="mt-0.5 shrink-0" /> Sales commission is pending from the moment the developer confirms the sale, and available once they have paid it.</li>
              <li className="flex gap-3"><ShieldCheck size={19} className="mt-0.5 shrink-0" /> Buyers you register for a sales campaign are protected for you once the developer approves them, for the number of days the campaign sets.</li>
              <li className="flex gap-3"><Wallet size={19} className="mt-0.5 shrink-0" /> Withdraw to M-Pesa or a bank account once you pass the minimum. Every movement is recorded and visible on your partner page.</li>
            </ul>
          </div>
        </section>

        {/* API guide */}
        <section id="api" className="mt-16 scroll-mt-24">
          <H2>Partner API guide</H2>
          <P>A small JSON API over HTTPS. Everything a partner can do on the partner page, your systems can do here.</P>

          <div className="mt-8 grid gap-6 lg:grid-cols-[220px_1fr]">
            <nav className="hidden lg:block">
              <ul className="sticky top-24 space-y-1.5 text-[14px] font-semibold text-[var(--s-muted,#5c5d63)]">
                {[['auth', 'Authentication'], ['responses', 'Responses and errors'], ['inventory', 'Inventory'], ['campaigns', 'Campaigns'], ['leads', 'Leads'], ['prospects', 'Buyers (sales)'], ['earnings', 'Earnings'], ['webhooks', 'Webhooks'], ['statuses', 'Statuses']].map(([id, t]) => (
                  <li key={id}><a href={`#${id}`} className="hover:text-black">{t}</a></li>
                ))}
              </ul>
            </nav>

            <div className="min-w-0 space-y-12">
              <div id="auth" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Authentication</h3>
                <P>Create a key on your partner page (Account → Exchange partner → API & webhooks). It is shown once; we keep only a fingerprint of it. Send it in the <code className="font-mono text-black">X-Api-Key</code> header on every request. Revoke a key there at any time.</P>
                <Code label="Base URL and a first call">{`${BASE}

curl ${BASE}/campaigns \\
  -H "X-Api-Key: erx_xxxxxxxxxxxx_your-secret"`}</Code>
                <P>Up to 120 requests a minute per key. Keep keys on your server; never put one in a web page or an app.</P>
              </div>

              <div id="responses" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Responses and errors</h3>
                <P>Every response is JSON wrapped the same way. Errors carry a message you can show or log.</P>
                <Code>{`{ "success": true, "data": … }

{ "success": false, "statusCode": 403, "error": "Join this campaign first" }`}</Code>
                <ul className="mt-3 space-y-1 text-[14.5px] text-[var(--s-text,#2b2c31)]">
                  <li><b>400</b> a field is missing or wrong · <b>401</b> missing, wrong or revoked key · <b>403</b> not approved yet, or not part of that campaign · <b>404</b> no such campaign · <b>429</b> slow down</li>
                </ul>
              </div>

              <div id="inventory" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Inventory</h3>
                <Endpoint method="GET" path="/inventory">
                  Developments in campaigns open to you, nothing else. Each comes with its photos, unit types with how many are available, a link to its e-resi page, and the campaigns you can join for it.
                  <Code>{`[{
  "id": "cmb1x…", "slug": "riverside-gardens", "name": "Riverside Gardens",
  "neighborhood": "Riverside", "city": "Nairobi", "latitude": -1.27, "longitude": 36.8,
  "priceFrom": 8500000, "priceTo": 14200000, "currency": "KES",
  "status": "OFF_PLAN", "completionDate": "2027-06-30T00:00:00.000Z",
  "url": "https://e-resi.com/riverside-gardens",
  "photos": ["https://…/1.jpg", "https://…/2.jpg"],
  "unitTypes": [{ "id": "cmb2…", "name": "2 Bedroom", "bedrooms": 2, "priceFrom": 8500000, "available": 6 }],
  "campaigns": [{ "id": "cmc9…", "kind": "LEAD", "costPerLead": 300, "joined": true }],
  "updatedAt": "2026-12-17T09:12:44.000Z"
}]`}</Code>
                  Use <code className="font-mono">updatedAt</code> to refresh only what changed. When a development leaves every campaign open to you it stops appearing; take it down on your side too.
                </Endpoint>
              </div>

              <div id="campaigns" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Campaigns</h3>
                <Endpoint method="GET" path="/campaigns?kind=LEAD|SALES&area=Kilimani">
                  Live campaigns you can see, with the development, developer, and terms: <code className="font-mono">costPerLead</code> and <code className="font-mono">leadRequirements</code> for lead campaigns; <code className="font-mono">commission</code>, <code className="font-mono">commissionType</code>, <code className="font-mono">conditions</code> and <code className="font-mono">protectionDays</code> for sales campaigns. <code className="font-mono">joined</code> says whether you’re in.
                </Endpoint>
                <Endpoint method="GET" path="/campaigns/:id">One campaign. Campaigns you joined stay readable after they close.</Endpoint>
                <Endpoint method="POST" path="/campaigns/:id/join">
                  Accept the campaign’s terms and join. You must join before sending leads or buyers.
                  <Code>{`{ "accept": true }`}</Code>
                </Endpoint>
              </div>

              <div id="leads" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Leads</h3>
                <Endpoint method="POST" path="/leads">
                  Send one buyer enquiry for a lead campaign. It is checked at once and the answer tells you whether it counts. Send an <code className="font-mono">Idempotency-Key</code> header (your own id for the lead): sending the same key again returns the first answer instead of creating a second lead, so retries are safe.
                  <Code label="Request">{`curl -X POST ${BASE}/leads \\
  -H "X-Api-Key: erx_…" -H "Content-Type: application/json" \\
  -H "Idempotency-Key: your-lead-8841" \\
  -d '{
    "campaignId": "cmc9…",
    "name": "Grace Wanjiku",
    "phone": "0722 123 418",
    "email": "grace@example.com",
    "message": "Interested in a 3 bedroom, can I view on Saturday?",
    "budget": "KES 10M", "timeline": "Within 3 months",
    "consent": true
  }'`}</Code>
                  <Code label="Response">{`{ "id": "cmd0…", "campaignId": "cmc9…", "status": "ACCEPTED",
  "reason": null, "earning": 270, "reviewUntil": "2026-12-20T10:00:00.000Z" }

{ "id": "cmd1…", "status": "REJECTED",
  "reason": "This person already enquired about this development recently", "earning": 0 }`}</Code>
                  Phone numbers may be written any Kenyan way (07…, +2547…, 2547…). <code className="font-mono">earning</code> is what you get after the e-resi share.
                </Endpoint>
                <Endpoint method="GET" path="/leads?campaignId=&status=">Your leads, newest first, with their status and reason.</Endpoint>
              </div>

              <div id="prospects" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Buyers (sales campaigns)</h3>
                <Endpoint method="POST" path="/prospects">
                  Register a buyer before you introduce them. The developer approves or declines; once approved, the buyer is yours for the campaign’s protection period. A buyer already registered by another partner is declined straight away.
                  <Code>{`{ "campaignId": "cmc7…", "name": "Brian Otieno", "phone": "0711 000 902",
  "email": "brian@example.com", "unitLabel": "3 bed, high floor",
  "notes": "Cash buyer, moving from Mombasa", "consent": true }`}</Code>
                </Endpoint>
                <Endpoint method="GET" path="/prospects?campaignId=">Your buyers with their status, history and, once sold, the commission.</Endpoint>
              </div>

              <div id="earnings" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Earnings</h3>
                <Endpoint method="GET" path="/earnings">
                  Your wallet: <code className="font-mono">pending</code>, <code className="font-mono">available</code>, <code className="font-mono">inPayout</code>, <code className="font-mono">paid</code>, earnings by campaign, payouts and every movement. Payouts are requested on the partner page.
                </Endpoint>
              </div>

              <div id="webhooks" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black flex items-center gap-2"><Webhook size={20} /> Webhooks</h3>
                <P>Add an https address on your partner page and we POST changes to it as they happen: <code className="font-mono text-black">lead.status</code>, <code className="font-mono text-black">prospect.status</code> and <code className="font-mono text-black">sale.confirmed</code>. Each is signed with your webhook secret so you can check it came from us.</P>
                <Code label="What we send">{`POST https://your-site.com/eresi-hook
X-Eresi-Signature: sha256=5f2c…

{ "type": "lead.status", "at": "2026-12-17T10:02:11.000Z",
  "data": { "id": "cmd0…", "campaignId": "cmc9…", "status": "CREDITED", "reason": null } }`}</Code>
                <Code label="Checking the signature (Node.js)">{`import { createHmac, timingSafeEqual } from 'node:crypto';

function fromEresi(rawBody, header, secret) {
  const mine = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex');
  return header?.length === mine.length && timingSafeEqual(Buffer.from(header), Buffer.from(mine));
}`}</Code>
                <P>Answer with any 2xx within 8 seconds. Use the raw body as received. Webhooks aren’t retried, so read <code className="font-mono text-black">GET /leads</code> or <code className="font-mono text-black">GET /prospects</code> now and then to catch anything missed.</P>
              </div>

              <div id="statuses" className="scroll-mt-24">
                <h3 className="text-[20px] font-extrabold text-black">Statuses</h3>
                <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-[var(--s-hair,#ececee)]">
                  <table className="w-full min-w-[520px] text-left text-[14.5px]">
                    <tbody>
                      {[
                        ['Lead', 'ACCEPTED', 'Counts. Pending in your wallet during the review window.'],
                        ['Lead', 'UNDER_REVIEW', 'Held for a human check; becomes ACCEPTED or REJECTED.'],
                        ['Lead', 'REJECTED', 'Not paid; reason says why.'],
                        ['Lead', 'DISPUTED', 'The developer questioned it; e-resi decides.'],
                        ['Lead', 'CREDITED', 'Review window over: the earning is available.'],
                        ['Buyer', 'PENDING → APPROVED / DECLINED', 'The developer’s decision on a registered buyer.'],
                        ['Buyer', 'CONTACTED → VIEWING → NEGOTIATION', 'Steps you can record.'],
                        ['Buyer', 'RESERVED → PAYMENT → SOLD / LOST', 'Steps the developer records. SOLD comes with a confirmed sale.'],
                      ].map(([k, s, d]) => (
                        <tr key={s} className="border-t border-[var(--s-hair,#ececee)] first:border-0">
                          <td className="px-4 py-3 text-[var(--s-muted,#5c5d63)]">{k}</td>
                          <td className="px-4 py-3 font-mono text-[13px] font-semibold text-black">{s}</td>
                          <td className="px-4 py-3 text-[var(--s-text,#2b2c31)]">{d}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="mt-16 rounded-[28px] bg-black p-7 text-white sm:p-10">
          <h2 className="text-[26px] font-extrabold tracking-[-0.02em] sm:text-[32px]">Ready to connect?</h2>
          <p className="mt-2 max-w-xl text-[16px] text-white/75">Apply in two minutes. Once approved you can create keys, join campaigns and start sending buyers the same day.</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/for-property-platforms/apply" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] font-bold text-black hover:bg-white/90">Apply to partner <ArrowRight size={16} /></Link>
            <Link href="/contact" className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-bold text-white ring-1 ring-white/30 hover:ring-white/60">Talk to us</Link>
          </div>
          <p className="mt-6 text-[13px] text-white/55">Agents and agencies already on e-resi don’t need to apply: open Sales opportunities in your dashboard.</p>
        </section>
      </div>
    </ExploreShell>
  );
}
