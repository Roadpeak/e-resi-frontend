'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CalendarDays, Check, Loader2, MapPin, Video } from 'lucide-react';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { useBooking } from '../templates/hooks';
import { BrandLogo } from '../BrandLogo';
import { skinFor, type Skin } from './skins';
import { Band, button, Head, Inner } from './parts';

type Form = ReturnType<typeof useBooking>;
const font = { fontFamily: 'var(--tpl-font-heading)' } as const;
const TIMES = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const clock = (t: string) => { const [h = 0, m = 0] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; };

const chip = (on: boolean) => cn('shrink-0 rounded-[max(min(var(--b),18px),0px)] border text-center transition-colors', on ? 'border-[var(--a)] bg-[var(--a)] text-[var(--ao)]' : 'border-[var(--l)] hover:border-[var(--i)]');

function Error({ of: text }: { of?: string }) { return text ? <p role="alert" className="mt-1.5 text-[14px] text-[#e5484d]">{text}</p> : null; }

/** The next two weeks to press, instead of a box to type a date into. */
function Days({ b, rows }: { b: Form; rows?: boolean }) {
  const [days, setDays] = useState<Date[]>([]);
  // Made in the browser: the page itself may have been built on another day.
  useEffect(() => { const t = new Date(); setDays(Array.from({ length: 14 }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + i + 1))); }, []);
  const picked = b.form.watch('preferredDate');
  const other = useRef<HTMLInputElement>(null);
  const set = (v: string) => b.form.setValue('preferredDate', v, { shouldValidate: true });
  const own = picked && !days.some((d) => key(d) === picked);
  return (
    <div>
      <div role="group" aria-label="Day" className={cn('gap-2', rows ? 'grid grid-cols-5 sm:grid-cols-7' : '-mx-5 flex overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0')}>
        {(rows ? days.slice(0, 13) : days).map((d) => (
          <button key={key(d)} type="button" aria-pressed={picked === key(d)} aria-label={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => set(key(d))} className={cn(chip(picked === key(d)), 'h-[76px]', !rows && 'w-[66px]')}>
            <span className="block text-[14px] opacity-75">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span><span className="block text-[21px] font-medium leading-tight tabular-nums">{d.getDate()}</span><span className="block text-[13px] opacity-75">{d.toLocaleDateString('en-GB', { month: 'short' })}</span>
          </button>
        ))}
        <button type="button" onClick={() => { try { other.current?.showPicker(); } catch { other.current?.focus(); } }} aria-pressed={!!own} className={cn(chip(!!own), 'relative h-[76px]', !rows && 'w-[84px]')}>
          <CalendarDays size={20} strokeWidth={1.6} aria-hidden className="mx-auto" /><span className="mt-1 block text-[14px]">{own ? new Date(`${picked}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Later'}</span>
          <input ref={other} type="date" tabIndex={-1} aria-label="Another day" min={days[0] && key(days[0])} value={own ? picked : ''} onChange={(e) => set(e.target.value)} className="pointer-events-none absolute inset-0 opacity-0" />
        </button>
      </div>
      <Error of={b.errors.preferredDate?.message} />
    </div>
  );
}

function Times({ b }: { b: Form }) {
  const picked = b.form.watch('preferredTime');
  return <div role="group" aria-label="Time" className="flex flex-wrap gap-2">{TIMES.map((t) => <button key={t} type="button" aria-pressed={picked === t} onClick={() => b.form.setValue('preferredTime', t)} className={cn(chip(picked === t), 'h-11 px-4 text-[15.5px]')}>{clock(t)}</button>)}</div>;
}

function How({ b, wide }: { b: Form; wide?: boolean }) {
  return (
    <div role="group" aria-label="How to view" className={cn('grid gap-2', wide ? 'sm:grid-cols-2' : 'grid-cols-2')}>
      {([['physical', 'In person', 'Meet us at the building', MapPin], ['virtual', 'Video call', 'We walk you round live', Video]] as const).map(([k, l, s, Icon]) => (
        <button key={k} type="button" aria-pressed={b.viewType === k} onClick={() => b.setViewType(k)} className={cn('flex items-center gap-3 rounded-[max(min(var(--b),16px),0px)] border p-3.5 text-left transition-colors', b.viewType === k ? 'border-[var(--i)] shadow-[inset_0_0_0_1px_var(--i)]' : 'border-[var(--l)] hover:border-[var(--m)]')}>
          <Icon size={22} strokeWidth={1.6} aria-hidden className="shrink-0" /><span><span className="block text-[16px] font-medium leading-tight">{l}</span><span className={cn('mt-0.5 text-[14px] leading-tight text-[var(--m)]', wide ? 'block' : 'hidden sm:block')}>{s}</span></span>
        </button>
      ))}
    </div>
  );
}

const FIELD: Record<Skin['field'], string> = {
  box: 'h-[54px] w-full rounded-[min(var(--b),14px)] border border-[var(--l)] bg-transparent px-4 text-[16.5px] outline-none focus:border-[var(--i)]',
  soft: 'h-[54px] w-full rounded-[min(var(--b),18px)] border border-transparent bg-[color-mix(in_srgb,var(--i)_6%,var(--g))] px-5 text-[16.5px] outline-none focus:border-[var(--i)]',
  line: 'h-[54px] w-full rounded-none border-0 border-b border-[var(--l)] bg-transparent px-0 text-[18px] outline-none focus:border-[var(--i)]',
};

function Field({ b, name, label, skin, type = 'text', auto, className }: { b: Form; name: 'name' | 'email' | 'phone'; label: string; skin: Skin; type?: string; auto: string; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] text-[var(--m)]">{label}</label>
      <input id={id} type={type} autoComplete={auto} aria-invalid={!!b.errors[name]} {...b.register(name)} className={FIELD[skin.field]} />
      <Error of={b.errors[name]?.message} />
    </div>
  );
}

function Who({ b, skin, two = true }: { b: Form; skin: Skin; two?: boolean }) {
  const id = useId();
  return (
    <div className={cn('grid gap-4', two && 'sm:grid-cols-2')}>
      <Field b={b} skin={skin} name="name" label="Your name" auto="name" className={two ? 'sm:col-span-2' : ''} />
      <Field b={b} skin={skin} name="phone" label="Phone" type="tel" auto="tel" />
      <Field b={b} skin={skin} name="email" label="Email" type="email" auto="email" />
      <div className={two ? 'sm:col-span-2' : ''}><label htmlFor={id} className="mb-1.5 block text-[15px] text-[var(--m)]">Anything we should know? (optional)</label><textarea id={id} rows={2} {...b.register('message')} className={cn(FIELD[skin.field], 'h-auto resize-none py-3')} /></div>
    </div>
  );
}

function Send({ b, label, className }: { b: Form; label: string; className?: string }) {
  return (
    <div className={className}>
      {b.serverError && <p role="alert" className="mb-3 text-[15px] text-[#e5484d]">{b.serverError}</p>}
      <button type="submit" disabled={b.isSubmitting} className={cn(button, 'h-14 w-full sm:w-auto sm:px-9')}>{b.isSubmitting && <Loader2 size={18} className="animate-spin" aria-hidden />}{b.isSubmitting ? 'Sending…' : label}</button>
    </div>
  );
}

const Step = ({ n, children, title }: { n: number; title: string; children: React.ReactNode }) => (
  <fieldset className="min-w-0"><legend className="mb-3 flex items-center gap-2.5 text-[17px] font-medium"><span className="text-[var(--m)] tabular-nums">{n}</span>{title}</legend>{children}</fieldset>
);

export function BookingSection({ property, template, copy, ctaLabel }: { property: Property; template?: string | null; copy?: SectionCopy; ctaLabel?: string }) {
  const skin = skinFor(template);
  const b = useBooking(property);
  const how = skin.layouts.booking;
  const pics = [...new Set([property.heroImageUrl, ...(property.galleryImages ?? [])].filter(Boolean))] as string[];
  const photo = pics[2] ?? pics[0];
  const seller = property.listedByAgent ? { name: property.listedByAgent.displayName, logo: property.listedByAgent.logoUrl ?? null } : { name: property.developer?.name, logo: property.developer?.logoUrl ?? null };
  const team = seller.name || property.name;
  const label = ctaLabel || 'Book a viewing';
  const when = b.form.watch('preferredDate');
  const time = b.form.watch('preferredTime');
  const day = useMemo(() => (when ? new Date(`${when}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : ''), [when]);

  if (b.submitted) return (
    <Band skin={skin}><Inner skin={skin}>
      <div role="status" className="mx-auto max-w-2xl py-10 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--a)] text-[var(--ao)]"><Check size={30} aria-hidden /></span>
        <p className="mt-6 text-[34px] leading-tight sm:text-[44px]" style={{ ...font, fontWeight: skin.heading.weight }}>Request sent</p>
        <p className="mt-3 text-[18px] text-[var(--m)]">{day && `${day} at ${clock(time)}. `}{team} will be in touch to confirm.</p>
      </div>
    </Inner></Band>
  );

  const steps = (rows?: boolean) => (
    <div className="space-y-8">
      <Step n={1} title="How would you like to see it?"><How b={b} /></Step>
      <Step n={2} title="Which day?"><Days b={b} rows={rows} /></Step>
      <Step n={3} title="What time?"><Times b={b} /></Step>
      <Step n={4} title="Who is coming?"><Who b={b} skin={skin} /></Step>
      <Send b={b} label={label} />
    </div>
  );
  // eslint-disable-next-line @next/next/no-img-element
  const picture = (className: string) => photo && <img src={photo} alt={property.name} loading="lazy" className={cn('h-full w-full object-cover', className)} />;

  // Said as you would say it, with gaps to fill.
  if (how === 'sentence') {
    const gap = 'mx-1 inline-block min-w-0 border-0 border-b-2 border-[var(--l)] bg-transparent px-1 text-center text-[var(--i)] outline-none placeholder:text-[var(--m)] focus:border-[var(--a)]';
    return (
      <Band skin={skin}><Inner skin={skin}>
        <Head skin={skin} of="booking" copy={copy} />
        <form onSubmit={b.onSubmit} noValidate>
          <p className="max-w-[26ch] text-[28px] leading-[1.7] sm:max-w-none sm:text-[44px] sm:leading-[1.6]" style={{ ...font, fontWeight: skin.heading.weight }}>
            My name is <input aria-label="Your name" autoComplete="name" placeholder="your name" {...b.register('name')} className={cn(gap, 'w-[9ch]')} /> and I would like to see {property.name}{' '}
            <button type="button" onClick={() => b.setViewType(b.viewType === 'virtual' ? 'physical' : 'virtual')} aria-label={`${b.viewType === 'virtual' ? 'On a video call' : 'In person'}. Press to change.`} className="border-b-2 border-[var(--a)] text-[var(--k)]">{b.viewType === 'virtual' ? 'on a video call' : 'in person'}</button>
            {day ? <> on <span className="border-b-2 border-[var(--a)]">{day}</span> at <span className="border-b-2 border-[var(--a)]">{clock(time)}</span></> : null}. Reach me on <input aria-label="Phone" type="tel" autoComplete="tel" placeholder="phone" {...b.register('phone')} className={cn(gap, 'w-[9ch]')} /> or <input aria-label="Email" type="email" autoComplete="email" placeholder="email" {...b.register('email')} className={cn(gap, 'w-[12ch]')} />.
          </p>
          <Error of={b.errors.name?.message ?? b.errors.phone?.message ?? b.errors.email?.message} />
          <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"><div className="min-w-0 space-y-4"><Days b={b} /><Times b={b} /></div><Send b={b} label={label} /></div>
        </form>
      </Inner></Band>
    );
  }

  // The form on a card, over the building.
  if (how === 'overlay') return (
    <Band skin={skin} flush>
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 h-[480px] lg:h-full">{picture('')}<span className="absolute inset-0 bg-black/35" /></div>
        <Inner skin={skin} className="relative pb-14 pt-[300px] lg:py-24">
          <div className="p-6 sm:p-10 lg:ml-auto lg:w-[600px]" style={{ background: 'var(--g)', borderRadius: 'var(--r)' }}>
            <Head skin={skin} of="booking" copy={copy} center={false} className="!mb-7" />
            <form onSubmit={b.onSubmit} noValidate>{steps()}</form>
          </div>
        </Inner>
      </div>
    </Band>
  );

  // Who you will meet on one side, when on the other.
  if (how === 'contact') return (
    <Band skin={skin}><Inner skin={skin} className="grid gap-8 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <Head skin={skin} of="booking" copy={copy} center={false} className="!mb-6" />
        <div className="rounded-[var(--r)] bg-[var(--p)] p-6">
          {seller.logo ? <BrandLogo name={team} logoUrl={seller.logo} size={52} onDark={skin.dark} /> : null}
          <p className={cn('text-[20px] leading-tight', seller.logo && 'mt-5')} style={font}>{team}</p>
          <p className="mt-1.5 text-[16px] text-[var(--m)]">{property.listedByAgent ? 'is showing' : 'will show you'} {property.name}{property.address?.neighborhood ? ` in ${property.address.neighborhood.replace(/ ward$/i, '')}` : ''}.</p>
          {day && <p className="mt-5 border-t border-[var(--l)] pt-4 text-[17px]"><span className="block text-[15px] text-[var(--m)]">Your viewing</span>{day}, {clock(time)}<span className="block">{b.viewType === 'virtual' ? 'On a video call' : 'In person'}</span></p>}
        </div>
      </div>
      <form onSubmit={b.onSubmit} noValidate className="min-w-0">{steps(true)}</form>
    </Inner></Band>
  );

  // Ruled lines and nothing else.
  if (how === 'ledger') return (
    <Band skin={skin}><Inner skin={skin}>
      <Head skin={skin} of="booking" copy={copy} center={false} />
      <form onSubmit={b.onSubmit} noValidate className="border-t border-[var(--i)] [&>div]:grid [&>div]:gap-4 [&>div]:border-b [&>div]:border-[var(--l)] [&>div]:py-7 lg:[&>div]:grid-cols-[260px_minmax(0,1fr)]">
        {([['Viewing', <How key="h" b={b} wide />], ['Day', <Days key="d" b={b} />], ['Time', <Times key="t" b={b} />], ['Your details', <Who key="w" b={b} skin={skin} />]] as const).map(([t, el]) => <div key={t}><p className="text-[18px]" style={font}>{t}</p><div className="min-w-0">{el}</div></div>)}
        <Send b={b} label={label} className="!block !border-0" />
      </form>
    </Inner></Band>
  );

  // One card in the middle: days first, details after.
  if (how === 'card') return (
    <Band skin={skin}><Inner skin={skin}>
      <Head skin={skin} of="booking" copy={copy} center />
      <form onSubmit={b.onSubmit} noValidate className="mx-auto grid max-w-[980px] overflow-hidden rounded-[var(--r)] bg-[var(--p)] shadow-[0_24px_70px_rgb(0_0_0/0.09)] md:grid-cols-2">
        <div className="min-w-0 space-y-6 p-6 sm:p-9"><How b={b} /><Days b={b} rows /><Times b={b} /></div>
        <div className="min-w-0 space-y-6 border-t border-[var(--l)] p-6 sm:p-9 md:border-l md:border-t-0"><p className="text-[22px] leading-tight" style={font}>{day ? `${day}, ${clock(time)}` : 'Choose a day to begin'}</p><Who b={b} skin={skin} two={false} /><Send b={b} label={label} className="[&_button]:!w-full" /></div>
      </form>
    </Inner></Band>
  );

  // The building beside the form.
  return (
    <Band skin={skin}><Inner skin={skin} className="grid gap-8 lg:grid-cols-2 lg:gap-16">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--r)] lg:aspect-auto">{picture('absolute inset-0')}</div>
      <div className="min-w-0"><Head skin={skin} of="booking" copy={copy} center={false} className="!mb-8" /><form onSubmit={b.onSubmit} noValidate>{steps()}</form></div>
    </Inner></Band>
  );
}
