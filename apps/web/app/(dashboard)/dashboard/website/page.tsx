'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, ExternalLink, Globe, Loader2, MessageCircle, Share2 } from 'lucide-react';
import { apiClient, ApiError } from '../../../../lib/api/client';
import { DEVELOPER_SITE_TEMPLATES, type DeveloperSiteData } from '../../../../components/developer-site/DeveloperSite';
import { tr } from '../../../../lib/i18n';
import { cn } from '../../../../lib/utils';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://e-resi.com';
const card = 'rounded-3xl border border-[#dadce0] bg-white p-6';

interface Me { id: string; companyName: string; kybStatus: string; siteTemplate?: string | null; siteTagline?: string | null }

/**
 * The developer's own website: the link to share, the design, and a line under
 * their name. It is free and always on once their account is verified, and it
 * shows only their company, so it is safe to send to clients.
 */
export default function DeveloperWebsitePage() {
  const queryClient = useQueryClient();
  const { data: me } = useQuery({ queryKey: ['developer-profile'], queryFn: () => apiClient.get<Me>('/users/developers/me') });
  const { data: site, isLoading, isError } = useQuery({
    queryKey: ['developer-site', me?.id],
    queryFn: () => apiClient.get<DeveloperSiteData>(`/users/developers/site/${me!.id}`),
    enabled: !!me && me.kybStatus === 'APPROVED',
    retry: false,
  });
  const [template, setTemplate] = useState('ATELIER');
  const [tagline, setTagline] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (me) { setTemplate(me.siteTemplate ?? 'ATELIER'); setTagline(me.siteTagline ?? ''); }
  }, [me]);

  const url = site ? `${SITE}/by/${site.developer.key}` : '';

  async function save() {
    setSaving(true); setError('');
    try {
      await apiClient.patch('/users/developers/me', { siteTemplate: template, siteTagline: tagline.trim() });
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['developer-profile'] }), queryClient.invalidateQueries({ queryKey: ['developer-site'] })]);
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError(e instanceof ApiError ? tr(e.message) : tr('Could not save. Try again.'));
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(url).catch(() => undefined);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    if (navigator.share) await navigator.share({ title: site?.developer.companyName, url }).catch(() => undefined);
    else await copy();
  }

  if (!me) return <div className="flex h-64 items-center justify-center"><Loader2 size={26} className="animate-spin text-[#80868b]" /></div>;

  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="text-[26px] font-normal text-[#202124]">{tr('Your website')}</h1>
        <p className="text-[14px] text-[#5f6368]">{tr('A website for your company with only your developments, homes to rent, reels and partner agents. Share it with clients: nothing on it leads to other developers.')}</p>
      </div>

      {me.kybStatus !== 'APPROVED' ? (
        <div className={card}><p className="text-[15px] text-[#202124]">{tr('Your website goes live as soon as your company is verified.')}</p><a href="/dashboard/profile" className="mt-3 inline-block text-[14px] font-medium text-[#1a73e8]">{tr('Check verification')}</a></div>
      ) : isLoading ? (
        <div className={card}><Loader2 size={22} className="animate-spin text-[#80868b]" /></div>
      ) : isError || !site ? (
        <div className={card}><p className="text-[15px] text-[#5f6368]">{tr('Your website could not be loaded. Try again shortly.')}</p></div>
      ) : (
        <>
          <div className={card}>
            <p className="flex items-center gap-2 text-[13px] font-medium uppercase tracking-wide text-[#188038]"><span className="h-2 w-2 rounded-full bg-[#188038]" /> {tr('Live')}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-[#f1f3f4] px-4 py-3 text-[15px] text-[#202124]"><Globe size={17} className="shrink-0 text-[#5f6368]" /><span className="truncate">{url.replace(/^https?:\/\//, '')}</span></span>
              <button type="button" onClick={copy} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1a73e8] px-5 text-[14px] font-medium text-white hover:bg-[#1765cc]">{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? tr('Copied') : tr('Copy link')}</button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`${site.developer.companyName}: ${url}`)}`} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#dadce0] px-5 text-[14px] font-medium text-[#202124] hover:bg-[#f8f9fa]"><MessageCircle size={16} /> WhatsApp</a>
              <button type="button" onClick={share} className="inline-flex h-12 items-center gap-2 rounded-full border border-[#dadce0] px-5 text-[14px] font-medium text-[#202124] hover:bg-[#f8f9fa]"><Share2 size={16} /> {tr('Share')}</button>
              <a href={url} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#dadce0] px-5 text-[14px] font-medium text-[#1a73e8] hover:bg-[#f8fbff]"><ExternalLink size={16} /> {tr('Open')}</a>
            </div>
            <p className="mt-3 text-[13px] text-[#5f6368]">{tr('{sale} for sale · {rent} to rent · {reels} reels · {partners} partner agents', { sale: site.sale.length, rent: site.rent.length, reels: site.reels.length, partners: site.partners.length })}</p>
          </div>

          <div className={card}>
            <h2 className="text-[18px] font-normal text-[#202124]">{tr('Design')}</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {DEVELOPER_SITE_TEMPLATES.map((t) => (
                <button key={t.key} type="button" onClick={() => setTemplate(t.key)} className={cn('overflow-hidden rounded-2xl border-2 text-left transition-colors', template === t.key ? 'border-[#1a73e8]' : 'border-[#dadce0] hover:border-[#bdc1c6]')}>
                  <div className="relative h-[220px] overflow-hidden bg-[#f1f3f4]">
                    <iframe src={`/by/${site.developer.key}?template=${t.key}`} title={t.label} tabIndex={-1} loading="lazy"
                      className="pointer-events-none absolute left-0 top-0 origin-top-left border-0" style={{ width: '400%', height: '400%', transform: 'scale(0.25)' }} />
                  </div>
                  <div className="p-4"><p className="flex items-center gap-2 text-[15px] font-medium text-[#202124]">{template === t.key && <Check size={16} className="text-[#1a73e8]" />}{t.label}</p><p className="mt-0.5 text-[13px] text-[#5f6368]">{tr(t.note)}</p></div>
                </button>
              ))}
            </div>
            <label className="mt-6 block text-[14px] font-medium text-[#202124]" htmlFor="tagline">{tr('A line under your name')}</label>
            <input id="tagline" value={tagline} maxLength={140} onChange={(e) => setTagline(e.target.value)} placeholder={tr('Homes built by {name}', { name: site.developer.companyName })}
              className="mt-2 w-full rounded-xl border border-[#dadce0] px-3.5 py-2.5 text-[15px] focus:border-[#1a73e8] focus:outline-none" />
            <div className="mt-5 flex items-center gap-3">
              <button type="button" onClick={save} disabled={saving} className="h-11 rounded-full bg-[#1a73e8] px-6 text-[14px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-50">{saving ? tr('Saving…') : tr('Save')}</button>
              {saved && <span className="text-[14px] text-[#188038]">{tr('Saved')}</span>}
              {error && <span className="text-[14px] text-[#c5221f]">{error}</span>}
            </div>
            <p className="mt-4 text-[13px] text-[#5f6368]">{tr('Your logo, description, contacts and location come from your company profile.')}</p>
          </div>
        </>
      )}
    </div>
  );
}
