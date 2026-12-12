'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Clapperboard, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { apiClient, ApiError } from '../../lib/api/client';
import { uploadFile, type UploadProgress } from '../../lib/api/media';
import { FilmsCard, Photos360Card } from './ToursManager';
import { UploadProgressBar } from './UploadProgressBar';
import { tr } from '../../lib/i18n';

/* ── Shared types ───────────────────────────────────────────────── */

interface MediaAsset {
  id: string;
  url: string;
  type: string;
  title?: string | null;
}

/* ── Root ───────────────────────────────────────────────────────── */

export function PropertyMediaManager({
  slug,
  heroImageUrl,
  heroVideoUrl,
  /**
   * Whether the person editing is e-resi staff.
   *
   * Passed explicitly rather than read from the session: this component is
   * mounted from both the developer dashboard and the admin studio, and which
   * one it is says more about what should be editable than the viewer's role
   * alone does.
   */
  isAdmin = false,
}: {
  slug: string;
  heroImageUrl?: string | null;
  heroVideoUrl?: string | null;
  isAdmin?: boolean;
}) {
  return (
    <div className="space-y-6">
      <HeroVideoCard slug={slug} current={heroVideoUrl ?? null} poster={heroImageUrl ?? null} />
      <GalleryCard slug={slug} />
      <AreaPhotosCard slug={slug} />
      <LogoCard slug={slug} heroImageUrl={heroImageUrl} />
      <FilmsCard slug={slug} />
      {isAdmin ? <Photos360Card slug={slug} /> : (
        <p className="rounded-3xl border border-[#dadce0] bg-white p-6 text-sm text-[#5f6368]">
          {tr('3D tours and VR scenes are captured and published by e-resi. Order them from production services below.')}
        </p>
      )}
    </div>
  );
}

/* ── Gallery photos ─────────────────────────────────────────────── */

/**
 * Photographs of the surrounding area.
 *
 * Shown under Neighbourhood beside Street View, and deliberately kept out of
 * the gallery: a shot of the local high street among the apartment photography
 * reads as a mistake. Tagged with a sentinel title rather than given its own
 * table, which is the same mechanism the property logo already uses.
 */
const AREA_TAG = '__area__';

function AreaPhotosCard({ slug }: { slug: string }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const { data: media } = useQuery({
    queryKey: ['property-media', slug],
    queryFn: () => apiClient.get<MediaAsset[]>(`/media/properties/${slug}`),
  });
  const photos = (media ?? []).filter((m) => m.title === AREA_TAG);

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    setError('');
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      for (const file of files) {
        const uploaded = await uploadFile(file, 'properties', {
          onProgress: setProgress,
          signal: controller.signal,
        });
        await apiClient.post(`/media/properties/${slug}`, {
          type: 'PHOTO',
          url: uploaded.url,
          // The tag is what separates these from the gallery.
          title: AREA_TAG,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['property-media', slug] });
    } catch (err) {
      const message = err instanceof ApiError || err instanceof Error ? err.message : tr('Upload failed.');
      setError(message === 'Upload cancelled' ? '' : tr(message));
      queryClient.invalidateQueries({ queryKey: ['property-media', slug] });
    } finally {
      setBusy(false);
      setProgress(null);
      abortRef.current = null;
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function remove(id: string) {
    setError('');
    await apiClient.delete(`/media/${id}`).catch((e) => setError(e instanceof Error ? e.message : tr('That didn’t work. Please try again.')));
    queryClient.invalidateQueries({ queryKey: ['property-media', slug] });
  }

  return (
    <div className="rounded-3xl border border-[#dadce0] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[18px] font-normal text-[#202124]">{tr('Neighbourhood photos')}</h3>
          <p className="text-sm text-[#5f6368]">
            {tr('The area around the development — the street, local shops, the park. Shown beside Street View, and kept out of the main gallery.')}
          </p>
        </div>
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-50 cursor-pointer"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {tr('Add photos')}
        </button>
      </div>

      {progress && (
        <div className="mt-3">
          <UploadProgressBar
            progress={progress}
            label={tr('Uploading')}
            onCancel={() => abortRef.current?.abort()}
          />
        </div>
      )}

      {error && <p className="mt-3 rounded-xl bg-[#fce8e6] px-4 py-2.5 text-sm text-[#c5221f]">{tr(error)}</p>}

      {photos.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-[#f8f9fa] px-4 py-3 text-[13px] text-[#5f6368]">
          {tr('None yet. Without these the Neighbourhood tab stays hidden — Street View still works from the map pin.')}
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((p) => (
            <div key={p.id} className="group relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image src={p.url} alt="" fill className="object-cover" sizes="200px" unoptimized />
              <button
                onClick={() => remove(p.id)}
                aria-label={tr('Remove photo')}
                className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GalleryCard({ slug }: { slug: string }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [currentFile, setCurrentFile] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const { data: media, isLoading } = useQuery({
    queryKey: ['property-media', slug],
    queryFn: () => apiClient.get<MediaAsset[]>(`/media/properties/${slug}`),
  });
  // Area photos live in their own card, so they must not appear here too.
  const photos = (media ?? []).filter(
    (m) => ['PHOTO', 'DRONE_PHOTO'].includes(m.type)
      && m.title !== '__logo__'
      && m.title !== AREA_TAG,
  );

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setError('');
    setBusy(true);
    const images = files.filter((f) => f.type.startsWith('image/'));
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      for (const [i, file] of images.entries()) {
        // Named per file rather than as one total: a batch of thirty photos
        // reads as "3 of 30" progress, which is what the person is watching.
        setCurrentFile(`${file.name} (${i + 1}/${images.length})`);
        const uploaded = await uploadFile(file, 'properties', {
          onProgress: setProgress,
          signal: controller.signal,
        });
        await apiClient.post(`/media/properties/${slug}`, {
          type: 'PHOTO',
          url: uploaded.url,
          title: file.name,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['property-media', slug] });
      queryClient.invalidateQueries({ queryKey: ['dash-property', slug] });
    } catch (err) {
      const message = err instanceof ApiError || err instanceof Error
        ? err.message
        : tr('Upload failed.');
      // Photos already uploaded before a cancel are kept — they are on the
      // server and listed, so discarding them would lose real work.
      setError(message === 'Upload cancelled' ? '' : tr(message));
      queryClient.invalidateQueries({ queryKey: ['property-media', slug] });
    } finally {
      setProgress(null);
      setCurrentFile('');
      abortRef.current = null;
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function remove(id: string) {
    setError('');
    await apiClient.delete(`/media/${id}`).catch((e) => setError(e instanceof Error ? e.message : tr('That didn’t work. Please try again.')));
    queryClient.invalidateQueries({ queryKey: ['property-media', slug] });
  }

  return (
    <div className="rounded-3xl border border-[#dadce0] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[18px] font-normal text-[#202124]">{tr('Gallery photos')}</h3>
          <p className="text-sm text-[#5f6368]">{tr('Shown on the property page, search results and unit views.')}</p>
        </div>
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] font-medium text-[#1a73e8] hover:bg-[#f8fbff] transition-colors cursor-pointer disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {tr('Add photos')}
        </button>
      </div>

      {progress && (
        <div className="mt-3">
          <UploadProgressBar
            progress={progress}
            fileName={currentFile}
            label={tr('Uploading')}
            onCancel={() => abortRef.current?.abort()}
          />
        </div>
      )}

      {error && <p className="mt-3 rounded-xl bg-[#fce8e6] px-4 py-2.5 text-sm text-[#c5221f]">{tr(error)}</p>}

      <div className="mt-4">
        {isLoading ? (
          <div className="flex h-24 items-center justify-center"><Loader2 size={18} className="animate-spin text-[#80868b]" /></div>
        ) : photos.length === 0 ? (
          <button
            onClick={() => inputRef.current?.click()}
            className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#dadce0] bg-[#f8f9fa] text-[#5f6368] hover:border-[#1a73e8] hover:bg-[#f8fbff] transition-colors cursor-pointer"
          >
            <ImagePlus size={20} />
            <span className="text-[15px] font-medium text-[#1a73e8]">{tr('Upload gallery photos')}</span>
            <span className="text-[13px] text-[#80868b]">{tr('Select several at once')}</span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((p) => (
              <div key={p.id} className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f1f3f4]">
                <Image src={p.url} alt={tr(p.title) ?? ''} fill className="object-cover" sizes="200px" />
                <button
                  onClick={() => remove(p.id)}
                  aria-label={tr('Remove photo')}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#c5221f] opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Hero video ─────────────────────────────────────────────────── */

/**
 * A film for the top of the property page, in place of the first photo. The
 * cover photo stays as its poster, shown while the video loads and on slow
 * connections. Every page design already plays it once it is set.
 */
function HeroVideoCard({ slug, current, poster }: { slug: string; current: string | null; poster: string | null }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(current);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(next: string | null) {
    await apiClient.patch(`/properties/${slug}`, { heroVideoUrl: next });
    setUrl(next);
    queryClient.invalidateQueries({ queryKey: ['property', slug] });
    queryClient.invalidateQueries({ queryKey: ['dash-property', slug] });
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (!file.type.startsWith('video/')) { setError(tr('Choose a video file (MP4 or MOV).')); return; }
    setBusy(true);
    try {
      const uploaded = await uploadFile(file, 'tours', { onProgress: setProgress });
      await save(uploaded.url);
    } catch (err) {
      setError(err instanceof ApiError ? tr(err.message) : tr('The video could not be uploaded. Try again.'));
    } finally {
      setBusy(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="rounded-3xl border border-[#dadce0] bg-white p-6">
      <h3 className="text-[18px] font-normal text-[#202124]">{tr('Hero video')}</h3>
      <p className="text-sm text-[#5f6368]">{tr('A short film that plays at the top of your property page instead of the first photo. It plays muted and on a loop; your cover photo shows while it loads.')}</p>
      <input ref={inputRef} type="file" accept="video/mp4,video/quicktime,video/webm,video/*" className="hidden" onChange={handleFile} />
      <div className="mt-4 flex flex-wrap items-start gap-4">
        <div className="relative flex aspect-video w-64 items-center justify-center overflow-hidden rounded-2xl border border-[#dadce0] bg-[#f8f9fa]">
          {url
            ? <video src={url} poster={poster ?? undefined} muted loop autoPlay playsInline className="h-full w-full object-cover" />
            : <Clapperboard size={24} className="text-[#80868b]" />}
          {busy && <span className="absolute inset-0 flex items-center justify-center bg-white/70"><Loader2 size={20} className="animate-spin text-[#1a73e8]" /></span>}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] font-medium text-[#1a73e8] transition-colors hover:bg-[#f8fbff] disabled:opacity-50 cursor-pointer">
              <Clapperboard size={14} /> {url ? tr('Replace video') : tr('Upload video')}
            </button>
            {url && !busy && (
              <button type="button" onClick={() => void save(null).catch(() => setError(tr('Could not remove the video.')))}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] px-4 py-2 text-[14px] font-medium text-[#c5221f] transition-colors hover:bg-[#fce8e6] cursor-pointer">
                <Trash2 size={14} /> {tr('Remove')}
              </button>
            )}
          </div>
          {progress && <UploadProgressBar progress={progress} />}
          <p className="text-[13px] text-[#80868b]">{tr('Landscape, 15 to 60 seconds, MP4 works best. Keep it free of text and logos so it looks right on phones.')}</p>
          {error && <p className="text-[13px] text-[#c5221f]">{error}</p>}
        </div>
      </div>
    </div>
  );
}

/* ── Property logo ──────────────────────────────────────────────── */

function LogoCard({ slug }: { slug: string; heroImageUrl?: string | null }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const { data: media } = useQuery({
    queryKey: ['property-media', slug],
    queryFn: () => apiClient.get<MediaAsset[]>(`/media/properties/${slug}`),
  });
  const logo = (media ?? []).find((m) => m.title === '__logo__');

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      if (logo) await apiClient.delete(`/media/${logo.id}`).catch(() => {});
      const uploaded = await uploadFile(file, 'logos');
      await apiClient.post(`/media/properties/${slug}`, {
        type: 'PHOTO',
        url: uploaded.url,
        title: '__logo__',
      });
      queryClient.invalidateQueries({ queryKey: ['property-media', slug] });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="rounded-3xl border border-[#dadce0] bg-white p-6">
      <h3 className="text-[18px] font-normal text-[#202124]">{tr('Property logo')}</h3>
      <p className="text-sm text-[#5f6368]">{tr('Branding mark for this development — shown on its dedicated page.')}</p>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <div className="mt-4 flex items-center gap-4">
        <div className="flex h-24 w-40 items-center justify-center overflow-hidden rounded-2xl border border-[#dadce0] bg-[#f8f9fa]">
          {busy ? (
            <Loader2 size={20} className="animate-spin text-[#1a73e8]" />
          ) : logo ? (
            <Image src={logo.url} alt={tr('Property logo')} width={160} height={96} className="h-full w-full object-contain p-3" />
          ) : (
            <Building2 size={22} className="text-[#80868b]" />
          )}
        </div>
        <div>
          <button
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] font-medium text-[#1a73e8] hover:bg-[#f8fbff] transition-colors cursor-pointer disabled:opacity-50"
          >
            <ImagePlus size={14} /> {logo ? tr('Replace logo') : tr('Upload logo')}
          </button>
          <p className="mt-2 text-[13px] text-[#80868b]">{tr('PNG or SVG with transparency works best.')}</p>
        </div>
      </div>
    </div>
  );
}
