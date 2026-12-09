'use client';

import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../../lib/api/client';
import { uploadInParts } from '../../../../lib/api/media';
import { Chip, Empty, Loading, PageHead, ago, btnDanger, btnInCard, btnRed, card } from '../../../../components/admin/ui';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';

interface Release { id: string; version: string; build: number; url: string; sizeBytes: number; notes: string | null; publishedAt: string }

const PART = 8 * 1024 * 1024;
const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;
const field = 'h-10 w-full rounded-lg bg-[var(--s-fill)] px-3 text-[15px] text-[var(--s-ink)] outline-none placeholder:text-[var(--s-faint)] focus:ring-2 focus:ring-[var(--s-ink)]/10';

/** Builds are named like e-resi-1.0.2-3.apk, so the form can fill itself in. */
function fromName(name: string): { version: string; build: string } | null {
  const m = name.match(/(\d+\.\d+\.\d+)[-+_](\d+)/);
  return m ? { version: m[1], build: m[2] } : null;
}

/** Admin → Phone app: the Android build people download from e-resi.com/app. */
export default function AppReleases() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'app-releases'], queryFn: () => apiClient.get<Release[]>('/admin/app-releases') });
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState('');
  const [build, setBuild] = useState('');
  const [notes, setNotes] = useState('');
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  if (isLoading || !data) return <Loading />;
  const newest = data[0];

  const pick = (f: File | null) => {
    setFile(f); setError(null);
    const got = f && fromName(f.name);
    if (got) { setVersion(got.version); setBuild(got.build); }
  };

  const publish = async () => {
    if (!file) return;
    setError(null);
    if (!file.name.toLowerCase().endsWith('.apk')) { setError('Choose the Android build: a file ending in .apk.'); return; }
    if (!/^\d+\.\d+\.\d+$/.test(version)) { setError('Version looks like 1.0.2.'); return; }
    const b = Number(build);
    if (!Number.isInteger(b) || b < 1) { setError('Build is a whole number, the one after + in the app version.'); return; }
    if (newest && b <= newest.build) { setError(`Build must be higher than ${newest.build}, the newest one published. Phones only update to a higher build.`); return; }
    abort.current = new AbortController();
    setPercent(0);
    try {
      const up = await uploadInParts(file, 'apps', PART, { signal: abort.current.signal, onProgress: (p) => setPercent(p.percent) });
      await apiClient.post('/admin/app-releases', { version, build: b, url: up.url, sizeBytes: file.size, notes: notes.trim() || undefined });
      setFile(null); setVersion(''); setBuild(''); setNotes('');
      await qc.invalidateQueries({ queryKey: ['admin', 'app-releases'] });
    } catch (e) {
      setError((e as Error).message || 'The upload did not finish. Please try again.');
    } finally {
      setPercent(null); abort.current = null;
    }
  };

  const takeDown = async (id: string) => {
    if (sure !== id) { setSure(id); return; }
    setSure(null);
    try { await apiClient.delete(`/admin/app-releases/${id}`); } catch (e) { setError((e as Error).message); }
    await qc.invalidateQueries({ queryKey: ['admin', 'app-releases'] });
  };

  return (
    <div className="space-y-5">
      <PageHead title="Phone app" sub={<>The Android app people download from <a href="/app" target="_blank" className="font-semibold underline">e-resi.com/app</a>. Phones with an older build are asked to update.</>} />

      <section className={card}>
        <h2 className="mb-1 text-[17px] font-bold text-[var(--s-ink)]">Publish a new build</h2>
        <p className="mb-4 text-[14px] text-[var(--s-faint)]">Upload the release .apk. The build number must be higher than the last one{newest ? ` (${newest.build})` : ''}.</p>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px_120px]">
          <label className={`${field} flex cursor-pointer items-center gap-2 truncate`}>
            <MaterialIcon name="android" size={20} />
            <span className="truncate">{file ? `${file.name} · ${mb(file.size)}` : 'Choose the .apk'}</span>
            <input type="file" accept=".apk,application/vnd.android.package-archive" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          </label>
          <input className={field} placeholder="Version, 1.0.2" value={version} onChange={(e) => setVersion(e.target.value.trim())} />
          <input className={field} placeholder="Build, 3" inputMode="numeric" value={build} onChange={(e) => setBuild(e.target.value.replace(/\D/g, ''))} />
        </div>
        <textarea className={`${field} mt-3 h-20 resize-none py-2`} placeholder="What's new (optional, shown when phones are asked to update)" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />
        {error && <p className="mt-3 rounded-xl bg-[#ffe1e6] px-3 py-2 text-[14px] text-[#b3123a]">{error}</p>}
        <div className="mt-4 flex items-center gap-3">
          {percent === null
            ? <button type="button" className={btnRed} disabled={!file} onClick={publish}><MaterialIcon name="upload" size={18} />Publish</button>
            : <>
                <div className="h-2 w-48 overflow-hidden rounded-full bg-[var(--s-fill)]"><div className="h-full bg-[var(--s-red)] transition-all" style={{ width: `${percent}%` }} /></div>
                <span className="text-[14px] text-[var(--s-faint)]">{percent}%</span>
                <button type="button" className={btnInCard} onClick={() => abort.current?.abort()}>Cancel</button>
              </>}
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-[17px] font-bold text-[var(--s-ink)]">Published builds</h2>
        {data.length === 0 ? <Empty>No build yet. Until one is published, the Get the app page offers Android nothing to download.</Empty> : (
          <ul className="divide-y divide-[var(--s-hair)]">
            {data.map((r, i) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[15px] font-semibold text-[var(--s-ink)]">
                    {r.version} <span className="font-normal text-[var(--s-faint)]">build {r.build} · {mb(r.sizeBytes)}</span>
                    {i === 0 && <Chip tone="good">Live</Chip>}
                  </p>
                  <p className="text-[13.5px] text-[var(--s-faint)]">Published {ago(r.publishedAt)}{r.notes ? ` · ${r.notes}` : ''}</p>
                </div>
                <a href={r.url} className={btnInCard}><MaterialIcon name="download" size={18} />Download</a>
                <button type="button" className={btnDanger} onClick={() => takeDown(r.id)} onBlur={() => setSure(null)}>{sure === r.id ? 'Take it down?' : 'Take down'}</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
