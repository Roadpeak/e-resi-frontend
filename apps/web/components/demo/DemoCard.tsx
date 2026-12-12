'use client';

import Link from 'next/link';
import { MousePointer2, Play, Sparkles } from 'lucide-react';
import { useDemoProperty } from '../../lib/demo';

/**
 * The first card on the listings: a property on autopilot.
 *
 * Built like the reels card, but alive: the photo drifts, a pointer taps from
 * one spot to the next and a highlight follows it, as the demo itself will.
 * Opens /demo, which walks through everything a listing can do.
 */
export function DemoCard() {
  const { data } = useDemoProperty();
  const image = data?.image;

  return (
    <Link href="/demo" aria-label="Start the guided property demo"
      className="group relative flex min-h-[420px] overflow-hidden rounded-2xl bg-[#0b0d12] text-white">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="demo-drift absolute inset-0 h-full w-full object-cover opacity-80" />
      )}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />

      {/* What the demo does, in miniature: a highlight that hops and a pointer that taps. */}
      <span aria-hidden className="demo-spot pointer-events-none absolute rounded-xl ring-2 ring-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
      <span aria-hidden className="demo-pointer pointer-events-none absolute">
        <MousePointer2 size={26} className="fill-white text-black drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]" />
        <span className="demo-tap absolute -left-2 -top-2 h-10 w-10 rounded-full border-2 border-white/80" />
      </span>

      <span className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[14px] font-bold text-black">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff3b5c] opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff3b5c]" /></span>
        Live demo
      </span>

      <span className="relative mt-auto block p-6">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-white/70"><Sparkles size={14} aria-hidden /> Property on autopilot</span>
        <span className="mt-2 block text-[24px] font-extrabold leading-7">See everything a home on e-resi can do</span>
        <span className="mt-1.5 block text-[15px] text-white/85">Tours, VR, viewings, chat and reservations, shown to you step by step.</span>
        <span className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold text-black transition-transform group-hover:scale-[1.03]"><Play size={16} className="fill-current" aria-hidden /> Start the demo</span>
      </span>

      <style>{`
        @keyframes demo-drift { from { transform: scale(1.04) translate(0, 0); } to { transform: scale(1.16) translate(-3%, -2%); } }
        .demo-drift { animation: demo-drift 14s ease-in-out infinite alternate; }
        @keyframes demo-spot {
          0%, 18% { left: 8%; top: 14%; width: 46%; height: 18%; }
          25%, 43% { left: 54%; top: 30%; width: 38%; height: 14%; }
          50%, 68% { left: 10%; top: 40%; width: 60%; height: 12%; }
          75%, 93% { left: 40%; top: 18%; width: 48%; height: 16%; }
          100% { left: 8%; top: 14%; width: 46%; height: 18%; }
        }
        .demo-spot { animation: demo-spot 10s cubic-bezier(.65,0,.35,1) infinite; }
        @keyframes demo-pointer {
          0%, 18% { left: 40%; top: 26%; }
          25%, 43% { left: 80%; top: 40%; }
          50%, 68% { left: 52%; top: 49%; }
          75%, 93% { left: 74%; top: 29%; }
          100% { left: 40%; top: 26%; }
        }
        .demo-pointer { animation: demo-pointer 10s cubic-bezier(.65,0,.35,1) infinite; }
        @keyframes demo-tap { 0%, 12% { transform: scale(.4); opacity: 0; } 16% { opacity: 1; } 24% { transform: scale(1.3); opacity: 0; } 100% { opacity: 0; } }
        .demo-tap { animation: demo-tap 2.5s ease-out infinite; }
        @media (prefers-reduced-motion: reduce) { .demo-drift, .demo-spot, .demo-pointer, .demo-tap { animation: none; } }
      `}</style>
    </Link>
  );
}
