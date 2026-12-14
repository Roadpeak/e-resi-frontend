/**
 * Builds the admin summary reports (Traffic, Analytics, Payments) as real
 * PDFs from the figures, not from a picture of the page: headline numbers,
 * a few plain-language highlights, a daily chart and short tables.
 * Loaded only when an admin asks for a report.
 */
import type { jsPDF as JsPDF } from 'jspdf';

const INK = 20;
const MUTED = 110;
const BLUE: [number, number, number] = [37, 125, 224];
const M = 14;

export const num = (n: number) => Math.round(n).toLocaleString('en-GB');
export const kes = (n: number, cur = 'KES') => `${cur} ${Math.round(n).toLocaleString('en-GB')}`;
export const pct = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '–');

/** "up 12% on the previous period", or null when there is nothing to compare. */
export function change(now: number, before: number, short = false) {
  if (!before) return now ? 'new this period' : null;
  const d = ((now - before) / before) * 100;
  if (Math.abs(d) < 0.5) return short ? 'same as before' : 'about the same as the previous period';
  return `${d > 0 ? 'up' : 'down'} ${Math.abs(d).toFixed(0)}% ${short ? 'vs before' : 'on the previous period'}`;
}

export async function startReport(title: string, period: string) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  return new Report(new jsPDF({ unit: 'mm', format: 'a4' }), autoTable, title, period);
}

type AutoTable = typeof import('jspdf-autotable').autoTable;

export class Report {
  private y = 0;
  private W: number;
  private H: number;

  constructor(private doc: JsPDF, private autoTable: AutoTable, private title: string, period: string) {
    this.W = doc.internal.pageSize.getWidth();
    this.H = doc.internal.pageSize.getHeight();
    const made = new Date().toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    doc.setFillColor(...BLUE).rect(0, 0, this.W, 3, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...BLUE).text('E-RESI', M, 14);
    doc.setFontSize(20).setTextColor(INK).text(`${title} report`, M, 24);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(MUTED).text(`${period}  ·  Made ${made}`, M, 31);
    this.y = 40;
  }

  private room(h: number) {
    if (this.y + h > this.H - 16) { this.doc.addPage(); this.y = 18; }
  }

  section(t: string) {
    this.room(16);
    this.y += 4;
    this.doc.setFont('helvetica', 'bold').setFontSize(12.5).setTextColor(INK).text(t, M, this.y);
    this.y += 5;
  }

  note(t: string) {
    const lines = this.doc.setFont('helvetica', 'normal').setFontSize(9).splitTextToSize(t, this.W - M * 2);
    this.room(lines.length * 4 + 2);
    this.doc.setTextColor(MUTED).text(lines, M, this.y + 3);
    this.y += lines.length * 4 + 3;
  }

  /** Headline figures in boxes, four to a row. */
  kpis(items: { label: string; value: string; sub?: string | null }[]) {
    const cols = 4;
    const gap = 3;
    const w = (this.W - M * 2 - gap * (cols - 1)) / cols;
    const h = 22;
    for (let i = 0; i < items.length; i += cols) {
      this.room(h + gap);
      items.slice(i, i + cols).forEach((k, j) => {
        const x = M + j * (w + gap);
        this.doc.setFillColor(245, 246, 248).roundedRect(x, this.y, w, h, 2, 2, 'F');
        this.doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(MUTED).text(k.label, x + 4, this.y + 6);
        this.doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor(INK).text(k.value, x + 4, this.y + 13.5);
        if (k.sub) this.doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(MUTED).text(this.doc.splitTextToSize(k.sub, w - 8)[0], x + 4, this.y + 18.5);
      });
      this.y += h + gap;
    }
  }

  bullets(lines: string[]) {
    this.doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(INK);
    for (const l of lines) {
      const wrapped = this.doc.splitTextToSize(l, this.W - M * 2 - 5);
      this.room(wrapped.length * 4.6 + 1.5);
      this.doc.setFillColor(...BLUE).circle(M + 1, this.y + 2.2, 0.8, 'F');
      this.doc.text(wrapped, M + 5, this.y + 3.3);
      this.y += wrapped.length * 4.6 + 1.5;
    }
  }

  /** A bar chart of a daily series; long periods are grouped by week or month. */
  bars(dates: string[], values: number[], fmt: (n: number) => string = num) {
    let pts = dates.map((d, i) => ({ d, v: values[i] ?? 0 }));
    let unit = 'day';
    if (pts.length > 120) { pts = group(pts, (d) => d.slice(0, 7)); unit = 'month'; }
    else if (pts.length > 45) { pts = group(pts, weekOf); unit = 'week'; }
    const h = 42;
    this.room(h + 12);
    const x0 = M + 18;
    const w = this.W - M - x0;
    const top = this.y + 2;
    const max = Math.max(1, ...pts.map((p) => p.v));
    const doc = this.doc;
    doc.setDrawColor(230).setLineWidth(0.2);
    [0, 0.5, 1].forEach((f) => {
      const yy = top + h - h * f;
      doc.line(x0, yy, x0 + w, yy);
      doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(MUTED).text(fmt(max * f), x0 - 2, yy + 1, { align: 'right' });
    });
    const slot = w / Math.max(1, pts.length);
    const bw = Math.max(0.6, slot * 0.7);
    doc.setFillColor(...BLUE);
    pts.forEach((p, i) => {
      const bh = (p.v / max) * h;
      if (bh > 0) doc.rect(x0 + i * slot + (slot - bw) / 2, top + h - bh, bw, bh, 'F');
    });
    const label = (d: string) => (unit === 'month' ? monthName(d) : shortDate(d));
    doc.setFontSize(7).setTextColor(MUTED);
    if (pts.length) {
      doc.text(label(pts[0].d), x0, top + h + 4);
      if (pts.length > 1) doc.text(label(pts[pts.length - 1].d), x0 + w, top + h + 4, { align: 'right' });
    }
    doc.text(`By ${unit}`, x0 + w / 2, top + h + 4, { align: 'center' });
    this.y = top + h + 8;
  }

  table(head: string[], rows: (string | number)[][], opts: { right?: number[]; empty?: string } = {}) {
    if (!rows.length) { this.note(opts.empty ?? 'Nothing in this period.'); return; }
    this.room(18);
    const right = Object.fromEntries((opts.right ?? []).map((i) => [i, { halign: 'right' as const }]));
    this.autoTable(this.doc, {
      startY: this.y,
      head: [head],
      body: rows.map((r) => r.map(String)),
      margin: { left: M, right: M, top: 18, bottom: 16 },
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 9, textColor: INK, cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 } },
      headStyles: { fontStyle: 'bold', textColor: MUTED, fontSize: 8.5, lineWidth: { bottom: 0.3 }, lineColor: 200 },
      bodyStyles: { lineWidth: { bottom: 0.1 }, lineColor: 230 },
      columnStyles: right,
      didParseCell: (c) => { if (c.section === 'head' && right[c.column.index]) c.cell.styles.halign = 'right'; },
    });
    this.y = ((this.doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 3;
  }

  save() {
    const n = this.doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      this.doc.setPage(i);
      this.doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(150);
      this.doc.text(`e-resi · ${this.title} report · Confidential`, M, this.H - 8);
      this.doc.text(`Page ${i} of ${n}`, this.W - M, this.H - 8, { align: 'right' });
    }
    const date = new Date().toISOString().slice(0, 10);
    this.doc.save(`e-resi-${this.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-report-${date}.pdf`);
  }
}

function group(pts: { d: string; v: number }[], key: (d: string) => string) {
  const out: { d: string; v: number }[] = [];
  for (const p of pts) {
    const k = key(p.d);
    const last = out[out.length - 1];
    if (last && last.d === k) last.v += p.v; else out.push({ d: k, v: p.v });
  }
  return out;
}

function weekOf(d: string) {
  const t = new Date(`${d.slice(0, 10)}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
}

const shortDate = (d: string) => (d.length > 10
  ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }));
const monthName = (d: string) => new Date(`${d.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
