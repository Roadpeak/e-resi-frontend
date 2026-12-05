'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Globe, LayoutDashboard, LogOut, Plus, Search, X } from 'lucide-react';
import { adminPropertiesApi, peopleApi } from '../../lib/api/admin';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { Logo } from '../brand/Logo';
import { UserAvatar } from '../account/UserAvatar';
import { DashboardThemeToggle } from '../dashboard/DashboardTheme';
import { NotificationBell } from '../notifications/NotificationBell';
import { ADMIN_CREATE, ADMIN_NAV, useAdminAccess } from './AdminNav';
import { CreateList } from '../dashboard/CreateMenu';
import { Avatar, fullName, words } from './ui';

/** The admin console's top bar: where you are, one search for everything, and you. */
export function AdminTopnav() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (menu.current && !menu.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, []);

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 px-4 sm:px-6">
      <Link href="/admin" aria-label="Admin home" className="shrink-0"><Logo markSize={26} onDark textClassName="text-white text-[1.15rem]" /></Link>
      <span className="rounded-md bg-[var(--s-red)] px-2 py-0.5 text-[11.5px] font-bold uppercase tracking-wide text-white">Admin</span>

      <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2">
        <FindAnything />
        <Create />
        <span className="max-sm:hidden"><DashboardThemeToggle /></span>
        <NotificationBell size={36} />
        <div className="relative" ref={menu}>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Account menu" className="cursor-pointer rounded-full">
            {user ? <UserAvatar user={user} size={36} /> : null}
          </button>
          {open && (
            <div className="absolute right-0 top-11 z-50 w-60 rounded-2xl bg-[var(--s-card)] p-2 shadow-[0_8px_30px_rgba(0,0,0,0.16)]">
              <div className="border-b border-[var(--s-hair)] px-3 pb-2 pt-1">
                <p className="truncate text-[14.5px] font-semibold text-[var(--s-ink)]">{fullName(user)}</p>
                <p className="truncate text-[12.5px] text-[var(--s-faint)]">{user?.email}</p>
              </div>
              {[{ label: 'Developer view', href: '/dashboard', icon: LayoutDashboard }, { label: 'Visit site', href: '/', icon: Globe }].map(({ label, href, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] text-[var(--s-text)] hover:bg-[var(--s-fill)]"><Icon size={16} /> {label}</Link>
              ))}
              <button type="button" onClick={async () => { await useAuthStore.getState().logout(); router.push('/'); }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] text-[var(--s-red-text)] hover:bg-[var(--s-fill)]"><LogOut size={16} /> Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/** Type a name, email or place: people, properties and pages come up together. */
function FindAnything() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) { setOpen(false); setPhone(false); } };
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); setPhone(true); setTimeout(() => input.current?.focus(), 0); } };
    document.addEventListener('mousedown', out); window.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', out); window.removeEventListener('keydown', key); };
  }, []);
  const { can } = useAdminAccess();
  const on = term.length >= 2;
  const { data: people, isFetching: f1 } = useQuery({ queryKey: ['admin-find', 'users', term], queryFn: () => peopleApi.users({ q: term, limit: 5 }), enabled: on && can('users') });
  const { data: places, isFetching: f2 } = useQuery({ queryKey: ['admin-find', 'props', term], queryFn: () => adminPropertiesApi.list({ q: term, limit: 5 }), enabled: on && (can('properties') || can('listings')) });
  const pages = on ? ADMIN_NAV.filter((p) => can(p.page) && p.label.toLowerCase().includes(term.toLowerCase())).slice(0, 4) : [];
  const go = (href: string) => { setOpen(false); setPhone(false); setQ(''); router.push(href); };
  const nothing = on && !f1 && !f2 && !people?.data.length && !places?.data.length && !pages.length;

  return (
    <div ref={box} className={cn('relative min-w-0 flex-1 md:max-w-md', !phone && 'max-md:flex-none')}>
      <button type="button" aria-label="Search" onClick={() => { setPhone(true); setTimeout(() => input.current?.focus(), 0); }}
        className={cn('flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--s-card)] md:hidden', phone && 'hidden')}><Search size={17} /></button>
      <label className={cn('dash-search h-10 items-center gap-2.5 rounded-full bg-[var(--s-card)] px-4 md:flex', phone ? 'flex' : 'hidden')}>
        <Search size={17} className="shrink-0 text-[var(--s-faint)]" />
        <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Find a person, property or page"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-[var(--s-ink)] outline-none placeholder:text-[var(--s-faint)]"
          onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); setPhone(false); } }} />
        {q ? <button type="button" aria-label="Clear" onClick={() => setQ('')} className="cursor-pointer text-[var(--s-faint)]"><X size={16} /></button>
          : <kbd className="hidden rounded-md bg-[var(--s-fill)] px-1.5 text-[11px] font-semibold text-[var(--s-faint)] lg:inline">⌘K</kbd>}
      </label>
      {open && on && (
        <div className="absolute inset-x-0 top-12 z-50 max-h-[70vh] min-w-[300px] overflow-y-auto rounded-2xl bg-[var(--s-card)] p-2 shadow-[0_8px_30px_rgba(0,0,0,0.16)] max-md:fixed max-md:inset-x-3 max-md:top-16">
          {!!people?.data.length && <Group title="People">{people.data.map((u) => (
            <Hit key={u.id} onClick={() => go(`/admin/users/${u.id}`)} lead={<Avatar name={fullName(u)} size={34} />} title={fullName(u)} sub={`${words(u.role)} · ${u.email}`} />
          ))}</Group>}
          {!!places?.data.length && <Group title="Properties">{places.data.map((p) => (
            <Hit key={p.id} onClick={() => go(`/admin/properties/${p.slug}`)} lead={<Avatar name={p.name} src={p.heroImageUrl} size={34} square />} title={p.name} sub={[p.neighborhood, p.city, words(p.status)].filter(Boolean).join(' · ')} />
          ))}</Group>}
          {!!pages.length && <Group title="Pages">{pages.map((p) => <Hit key={p.href} onClick={() => go(p.href)} title={p.label} sub={p.group || 'Admin'} />)}</Group>}
          {nothing && <p className="px-3 py-5 text-center text-[14px] text-[var(--s-faint)]">Nothing found for “{term}”.</p>}
          {(f1 || f2) && !people && !places && <p className="px-3 py-5 text-center text-[14px] text-[var(--s-faint)]">Looking…</p>}
        </div>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="py-1"><p className="px-3 pb-1 pt-2 text-[12.5px] font-semibold text-[var(--s-faint)]">{title}</p>{children}</div>;
}
function Hit({ onClick, lead, title, sub }: { onClick: () => void; lead?: React.ReactNode; title: string; sub: string }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--s-fill)]">
      {lead}<span className="min-w-0"><span className="block truncate text-[14.5px] font-semibold text-[var(--s-ink)]">{title}</span><span className="block truncate text-[12.5px] text-[var(--s-faint)]">{sub}</span></span>
    </button>
  );
}

/** The red button: start something new from any page. */
function Create() {
  const { can } = useAdminAccess();
  const items = ADMIN_CREATE.filter((i) => can(i.page));
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  if (!items.length) return null;
  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Create"
        className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--s-red)] px-3 text-[14.5px] font-semibold text-white hover:bg-[var(--s-red-hover)] sm:px-4">
        <Plus size={18} strokeWidth={2.6} /><span className="max-sm:hidden">Create</span>
      </button>
      {open && <div className="absolute right-0 top-11 z-50 w-[300px] max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto rounded-2xl bg-[var(--s-card)] p-2 shadow-[0_8px_30px_rgba(0,0,0,0.16)]"><CreateList items={items} onPick={() => setOpen(false)} /></div>}
    </div>
  );
}
