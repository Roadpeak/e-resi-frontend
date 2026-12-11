import type { Metadata } from 'next';
import {
  PageShell,
  LegalBody,
  Clause,
  Term,
  MailLink,
} from '../../../components/marketing/PageShell';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How e-resi collects, uses and protects personal data, and the rights you have under the Kenya Data Protection Act.',
  alternates: { canonical: '/privacy' },
  robots: { index: true, follow: true },
};

const UPDATED = '11 December 2026';

const CONTENTS = [
  { id: 'who-we-are', label: 'Who we are' },
  { id: 'what-we-collect', label: 'What we collect' },
  { id: 'why-we-use-it', label: 'Why we use it' },
  { id: 'who-we-share-with', label: 'Who we share it with' },
  { id: 'how-long', label: 'How long we keep it' },
  { id: 'your-rights', label: 'Your rights' },
  { id: 'security', label: 'Security' },
  { id: 'cookies', label: 'Cookies and storage' },
  { id: 'changes', label: 'Changes' },
];

export default function PrivacyPage() {
  return (
    <PageShell
      title="Privacy Policy"
      lede={`How we handle personal data on e-resi. Last updated ${UPDATED}.`}
    >
      <LegalBody contents={CONTENTS}>
        <Clause id="who-we-are" title="Who we are">
          <p>
            e-resi is a property platform operating in Kenya. For the purposes of the Kenya
            Data Protection Act, 2019, e-resi is the data controller for the personal data
            described here. Developers, agents and owners who receive your details through
            e-resi are responsible for how they use them once received. You can reach us at{' '}
            <MailLink email="info@e-resi.com" />.
          </p>
        </Clause>

        <Clause id="what-we-collect" title="What we collect">
          <p>
            <Term>Account details.</Term> Your name, email address, phone number and password
            (stored only as a cryptographic hash, never in readable form), and optionally a
            profile photo. If you sign in with Google, we receive your name, email address and
            profile photo from Google.
          </p>
          <p>
            <Term>Business verification.</Term> For developer and agent accounts: company or
            trading name, registration and tax details, logo, public contact details and
            identification documents for directors or the individual agent. We need these to
            confirm that a business listing property is real. Where our team invites a
            business, we record who invited it and the details entered on the invitation.
          </p>
          <p>
            <Term>Listings and websites.</Term> Property and rental details, photos, videos and
            locations you upload, and the content of agent websites. You can choose to show
            only the area of a rental rather than its exact location.
          </p>
          <p>
            <Term>Enquiries and contact requests.</Term> Your name, phone number, email and
            message when you send an enquiry, book a viewing, reserve a unit, subscribe to an
            agent&apos;s newsletter, or leave your number to see the phone number of an agent, developer or owner.
          </p>
          <p>
            <Term>Activity on the platform.</Term> Properties you save, chats with developers,
            agents and owners, reviews you write, and taps on call and WhatsApp buttons, so a
            listing&apos;s manager can see the interest it receives.
          </p>
          <p>
            <Term>Reels, likes and comments.</Term> Videos you post, and the likes and comments
            you leave on reels. Comments are public and show with your name. Notifications and
            messages we send you are kept in your account&apos;s notifications page.
          </p>
          <p>
            <Term>Property Advisor.</Term> The questions you ask the Property Advisor, its
            replies and the page you started from, so you can return to the conversation. If
            you are not signed in, we keep a hashed form of your network address to apply daily
            limits. Please do not share sensitive personal details, such as ID or bank numbers,
            in the chat.
          </p>
          <p>
            <Term>Help and support.</Term> Messages you send through the help button or contact
            page, and our replies.
          </p>
          <p>
            <Term>The e-resi app.</Term> When you download or open the app we record the
            platform, the app version and a random identifier created by the app, counted at
            most once a day, and, if you are signed in, your account. We use this to count
            downloads and active users and to see which accounts use the app.
          </p>
          <p>
            <Term>Emails we send.</Term> Some emails contain a small image and tracked links
            that tell us whether the email was opened and which links were clicked. We use this
            to avoid sending messages that are not wanted and to improve them.
          </p>
          <p>
            <Term>Businesses we list from public information.</Term> To help buyers find new
            developments, our team may list a development or rental using information its
            developer, agency or owner has published, such as on their own website, including
            their business name, email, phone number and website. We contact them so they can
            take the listing over, correct it or ask us to remove it.
          </p>
          <p>
            <Term>Team activity.</Term> If you are invited as staff on a developer or agency
            account, the actions you take in that account are recorded and visible to the
            account holder.
          </p>
          <p>
            <Term>Visit analytics.</Term> When you visit e-resi, whether or not you are signed
            in, we record each page you view, the time you spend on it, the site, campaign or
            agent link that referred you, your IP address and the approximate location derived
            from it (country, region and city), and your device type, operating system,
            browser, screen size and language. Your browser stores a random identifier so we
            can tell repeat visits apart. If you are signed in, the visit is linked to your
            account. Aggregated figures are shown to the developer or agent whose listing you
            viewed; individual visit records are visible only to e-resi administrators. This
            data is never sold or used for advertising.
          </p>
          <p>
            <Term>Your location, if you allow it.</Term> On the property pages your browser may
            ask to share your location so we can show the nearest homes first. If you agree, we
            round it to about 100 metres and use it only to order the list. It is kept in your
            browser for up to a day and is not added to your account. You can stop at any time
            with the link above the list, or in your browser settings.
          </p>
          <p>
            <Term>Payment data.</Term> Card payments are handled by Paystack and M-Pesa
            payments by Safaricom. Card numbers are never stored on our systems; we keep only a
            token, the last four digits and the card type, plus invoices and M-Pesa
            transaction references.
          </p>
        </Clause>

        <Clause id="why-we-use-it" title="Why we use it">
          <p>
            To run your account and let you use the platform; to verify developers and agents
            before they are listed; to connect buyers, investors and tenants with the people
            who manage the listings they are interested in; to publish agent websites; to
            process payments and issue invoices; to send messages and notifications about your
            account, enquiries, viewings, reservations, reels and billing, including automated
            reminders; to answer questions through the Property Advisor and support; to tell
            businesses about offers such as free or discounted accounts; to prevent fraud and abuse; and to
            improve the product.
          </p>
          <p>
            We rely on performing our contract with you, our legitimate interest in running and
            securing the platform, legal obligations such as tax record-keeping, and your
            consent where we ask for it. We do not sell personal data.
          </p>
        </Clause>

        <Clause id="who-we-share-with" title="Who we share it with">
          <p>
            <Term>Developers, agents and owners</Term> receive your name and contact details
            when you send them an enquiry, book a viewing, reserve a unit, start a chat or
            leave your number to see theirs. Where an agent markets a developer&apos;s
            property, leads may be shared between the two so they can respond.
          </p>
          <p>
            <Term>Reel owners.</Term> When someone likes or comments on a reel, its owner is
            told. If you have an investor account, the owner receives your name and your phone
            number or email, because you may be interested in the property; for everyone else
            the owner is told only that someone liked it, and sees comments as they are shown
            publicly.
          </p>
          <p>
            <Term>The public</Term> sees what is meant to be public: listings, agent and
            developer profiles, agent websites and reviews, including the reviewer&apos;s first
            name.
          </p>
          <p>
            <Term>Service providers</Term> who act on our instructions: DigitalOcean (hosting),
            Cloudinary (photo and video storage), Cloudflare (custom domains and DNS), Resend
            (email delivery), Google (sign-in), Paystack and Safaricom (payments),
            OpenStreetMap services (maps and address search) and Anthropic, which processes
            Property Advisor questions to write its answers and does not use them to train its
            models. Some of these process data
            outside Kenya, under safeguards required by the Data Protection Act.
          </p>
          <p>
            <Term>Authorities</Term>, where we are legally required to disclose.
          </p>
        </Clause>

        <Clause id="how-long" title="How long we keep it">
          <p>
            Account data for as long as your account is open, and for a period afterwards
            where we are required to retain records. Verification documents for as long as the
            developer or agent is active, plus any statutory retention period. Enquiries,
            messages and leads for as long as the related account is open. Invoices and
            transaction records for seven years, as tax law requires. Visit analytics and app
            usage records for up to 24 months, after which individual records are deleted.
            Property Advisor conversations and support messages for as long as your account is
            open, or until you ask us to delete them. Business details we gathered from public
            sources for a listing are removed when the business asks us to.
          </p>
        </Clause>

        <Clause id="your-rights" title="Your rights">
          <p>
            Under the Data Protection Act you may request access to your data, correction of
            anything inaccurate, deletion, restriction of how it is processed, and a portable
            copy. You can object to processing, and withdraw consent where processing relies
            on it. To stop hearing from a developer, agent or owner you contacted, you can also
            ask them directly. Every non-essential email we send has an unsubscribe link.
          </p>
          <p>
            Write to <MailLink email="info@e-resi.com" /> and we will respond within the
            statutory period. You also have the right to complain to the Office of the Data
            Protection Commissioner.
          </p>
        </Clause>

        <Clause id="security" title="Security">
          <p>
            Data is transmitted over encrypted connections and passwords are hashed with
            bcrypt. Access to production data is restricted, staff access on business accounts
            is limited to the pages the account holder allows, and administrative actions on
            the platform are recorded in an audit log.
          </p>
        </Clause>

        <Clause id="cookies" title="Cookies and storage">
          <p>
            We use cookies that are necessary to keep you signed in, and browser storage to
            remember preferences such as saved homes, your chosen view and whether you have
            already shared your number with an agent, developer or owner in this session. The
            app stores your sign-in and its random identifier on your phone. Analytics use a random
            visitor identifier kept in your browser&apos;s storage (see Visit analytics above).
            You can clear these at any time by clearing your browser&apos;s site data. We do not
            use advertising cookies.
          </p>
        </Clause>

        <Clause id="changes" title="Changes">
          <p>
            We will post any changes to this policy on this page and update the date above.
            Material changes will be notified to account holders directly.
          </p>
        </Clause>
      </LegalBody>
    </PageShell>
  );
}
