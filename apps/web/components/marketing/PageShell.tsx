import { ExploreShell } from '../social/ExploreShell';
import { EnglishOnly } from '../../lib/i18n/site/EnglishOnly';

/** The frame of e-resi's reading pages: terms and privacy. */
export function PageShell({ title, lede, children }: { title: string; lede?: string; children: React.ReactNode }) {
  return (
    <ExploreShell fullFooter>
      <header className="pb-10 pt-8 lg:pb-14 lg:pt-12">
        <h1 className="text-[40px] font-extrabold tracking-[-0.03em] sm:text-[52px]" style={{ lineHeight: 1.06 }}>{title}</h1>
        {lede && <p className="mt-3 text-[17px] leading-[25px] text-[var(--s-muted)]">{lede}</p>}
      </header>
      {children}
    </ExploreShell>
  );
}

/**
 * Legal-document layout: a sticky contents rail beside the body copy, with the
 * whole document on a single white sheet. Sections must be given ids matching
 * the contents entries so the rail can link to them.
 */
export function LegalBody({
  contents,
  children,
}: {
  contents: { id: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:gap-14">
      <nav aria-label="Contents" className="lg:sticky lg:top-28 lg:self-start">
        <p className="mb-4 text-[17px] font-bold">
          Contents
        </p>
        <ol className="space-y-2.5">
          {contents.map((c) => (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                className="block text-[15px] leading-snug text-[var(--s-muted)] transition-colors hover:text-black"
              >
                {c.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <EnglishOnly className="min-w-0 max-w-[70ch]">{children}</EnglishOnly>
    </div>
  );
}

/** A numbered clause within a legal document. */
export function Clause({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mb-11 scroll-mt-28 last:mb-0">
      <h2 className="text-[22px] font-bold tracking-[-0.01em] sm:text-[25px]">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-[16.5px] leading-[27px] text-[var(--s-text)]">{children}</div>
    </section>
  );
}

/** Emphasised lead-in inside legal copy. */
export function Term({ children }: { children: React.ReactNode }) {
  return <strong className="font-bold text-black">{children}</strong>;
}

/** Inline mailto/link in legal copy. */
export function MailLink({ email }: { email: string }) {
  return (
    <a
      href={`mailto:${email}`}
      className="font-bold text-black underline underline-offset-4"
    >
      {email}
    </a>
  );
}
