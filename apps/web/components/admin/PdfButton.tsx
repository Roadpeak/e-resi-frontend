'use client';

import { useState, type RefObject } from 'react';
import { Download } from 'lucide-react';
import { btnInCard } from './ui';

/**
 * Saves what an admin report shows (figures, charts, tables) as an A4 PDF.
 * The page is pictured in the light theme whatever the admin is using, and
 * anything marked data-pdf-hide (buttons, this button) is left out.
 */
export function PdfButton({ target, title, period }: { target: RefObject<HTMLElement | null>; title: string; period?: string }) {
  const [busy, setBusy] = useState(false);

  async function save() {
    const el = target.current;
    if (!el || busy) return;
    setBusy(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
      const canvas = await html2canvas(el, {
        scale: 2,
        backgroundColor: '#f5f5f5',
        useCORS: true,
        windowWidth: 1280,
        ignoreElements: (n) => n instanceof HTMLElement && n.dataset.pdfHide !== undefined,
        onclone: (doc) => doc.documentElement.classList.remove('dash-dark'),
      });

      const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
      const W = pdf.internal.pageSize.getWidth();
      const H = pdf.internal.pageSize.getHeight();
      const m = 12;
      const top = 26;
      const imgW = W - m * 2;
      const pxPerMm = canvas.width / imgW;
      const pages: number[] = [];
      for (let y = 0; y < canvas.height; ) {
        const room = ((pages.length === 0 ? H - top - m : H - m * 2 - 6)) * pxPerMm;
        pages.push(y);
        y += room;
      }

      const stamp = new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      pages.forEach((y, i) => {
        if (i > 0) pdf.addPage();
        const startY = i === 0 ? top : m;
        const room = (i === 0 ? H - top - m : H - m * 2 - 6) * pxPerMm;
        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = Math.min(room, canvas.height - y);
        slice.getContext('2d')!.drawImage(canvas, 0, y, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
        if (i === 0) {
          pdf.setFont('helvetica', 'bold').setFontSize(16).setTextColor(20).text(`e-resi · ${title}`, m, 15);
          pdf.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(110).text([period, `Made ${stamp}`].filter(Boolean).join('  ·  '), m, 21);
        }
        pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', m, startY, imgW, slice.height / pxPerMm);
        pdf.setFontSize(8.5).setTextColor(140).text(`Page ${i + 1} of ${pages.length}`, W - m, H - 6, { align: 'right' });
      });

      const date = new Date().toISOString().slice(0, 10);
      pdf.save(`e-resi-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${date}.pdf`);
    } catch (e) {
      console.error('PDF failed', e);
      window.alert('The PDF could not be made. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" data-pdf-hide onClick={save} disabled={busy} className={`${btnInCard} inline-flex items-center gap-1.5 disabled:opacity-60`}>
      <Download size={15} strokeWidth={2.4} /> {busy ? 'Making PDF…' : 'Download PDF'}
    </button>
  );
}
