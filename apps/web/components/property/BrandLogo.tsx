'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

const STORED = /^https:\/\/res\.cloudinary\.com\/([a-z0-9_-]+)\/image\/upload\/(?:[^/]+\/)*?(v\d+)\/(e-resi\/(?:logos|properties|avatars)\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp|avif|svg|gif))$/;

/** The logo without its background, for a dark or a light bar. See app/brand-mark. */
export function liftedLogo(url: string, onDark: boolean): string {
  const m = STORED.exec(url);
  return m ? `/brand-mark/${onDark ? 'dark' : 'light'}/${m[1]}/${m[2]}/${m[3]}.png` : url;
}

/** This wide or wider, a logo is the name written out, and needs no name beside it. */
export const WORDMARK = 1.55;

/**
 * A logo sitting straight on the page: no tile, no ring.
 *
 * Sized by the space it covers, not by its height. At one height a wide name
 * would shout and a round emblem would vanish; this way they carry equal weight.
 */
export function BrandLogo({ name, logoUrl, size = 36, onDark = false, onShape, className }: {
  name: string;
  logoUrl: string;
  size?: number;
  onDark?: boolean;
  /** Its width over its height, once known. */
  onShape?: (ratio: number) => void;
  className?: string;
}) {
  const img = useRef<HTMLImageElement>(null);
  const [ratio, setRatio] = useState(0);
  const [plain, setPlain] = useState(false);
  const told = useRef(onShape);
  told.current = onShape;
  const read = (el: HTMLImageElement) => {
    if (!el.naturalWidth) return;
    const r = el.naturalWidth / el.naturalHeight;
    setRatio(r);
    told.current?.(r);
  };
  // It can have arrived before the page came to life.
  useEffect(() => { if (img.current?.complete) read(img.current); }, []);

  // Square marks get their full size; a wordmark trades height for width.
  const r = ratio || 1;
  const height = Math.round(Math.min(size * 1.35, Math.sqrt((size * size * 3.4) / r)));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} src={plain ? logoUrl : liftedLogo(logoUrl, onDark)} alt={`${name} logo`} onLoad={(e) => read(e.currentTarget)}
      onError={() => setPlain(true)} className={cn('w-auto max-w-[46vw] shrink-0 object-contain transition-opacity duration-300 sm:max-w-[220px]', ratio ? 'opacity-100' : 'opacity-0', className)}
      style={{ height }} />
  );
}

/**
 * A development's name on a bar: its logo, its name, or both. A logo that
 * already spells the name out stands alone.
 */
export function Brand({ name, logoUrl, size = 34, onDark = false, fallback, className, style, children }: {
  name: string;
  logoUrl?: string | null;
  size?: number;
  onDark?: boolean;
  /** Drawn beside the name when there is no logo. */
  fallback?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** The name as this bar writes it. */
  children?: React.ReactNode;
}) {
  const [ratio, setRatio] = useState(0);
  const written = !!logoUrl && (!ratio || ratio >= WORDMARK);
  return (
    <>
      {logoUrl ? <BrandLogo name={name} logoUrl={logoUrl} size={size} onDark={onDark} onShape={setRatio} /> : fallback}
      {written ? <span className="sr-only">{name}</span> : <span className={cn('min-w-0 truncate', className)} style={style}>{children ?? name}</span>}
    </>
  );
}
