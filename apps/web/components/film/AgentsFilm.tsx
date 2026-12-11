'use client';

import { Callout, FilmPlayer, makeCut, typed, GRAD, IMG, Kinetic, Window, clamp, fade, gradText, inOut, out3, prog } from './AdvisorFilm';

/**
 * "e-resi for agents": a 20 second film in the same look as the Advisor one.
 * Your own website, reels that sell, one link to share, every lead in one
 * place, developments to sell with the commission upfront. A pure function
 * of t, so it records frame by frame. Names, homes and figures are examples.
 */
export const AGENTS_FILM_LENGTH = 20;

/** The running order: each scene's drawn time, played in its slot (seconds). */
const cut = makeCut([
  [0, 4.4, 0, 4.0],       // Real estate agents, …
  [30, 33.1, 4.0, 6.8],   // a free website for your listings
  [4.4, 7.4, 6.8, 9.2],   // reels that sell
  [7.4, 9.8, 9.2, 11.2],  // one link to share
  [9.8, 12.8, 11.2, 13.4], // every lead, one place
  [12.8, 15.6, 13.4, 15.6], // developments, commission first
  [15.6, 17.4, 15.6, 17.2], // we never take a share
  [17.4, 20, 17.2, 20],   // sign-off
]);

const AGENT = 'Wanjiru Homes';
const SITE = 'wanjiru.e-resi.com';

function Pic({ src, style }: { src: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" style={{ display: 'block', objectFit: 'cover', ...style }} />;
}

/** A tall phone, glowing, for the reel. */
function Phone({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ position: 'absolute', width: 400, height: 820, borderRadius: 56, background: '#000', padding: 12,
      boxShadow: '0 0 0 2px rgba(255,255,255,0.12), 0 0 70px 10px rgba(255,59,107,0.35), 0 40px 90px rgba(0,0,0,0.7)', ...style }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 46, overflow: 'hidden', background: '#111' }}>
        <span style={{ position: 'absolute', left: '50%', top: 12, width: 110, height: 30, marginLeft: -55, borderRadius: 999, background: '#000', zIndex: 5 }} />
        {children}
      </div>
    </div>
  );
}

function Frame({ t }: { t: number }) {
  const scenes: React.ReactNode[] = [];

  // 1–2. Call agents out at once (0–4.4)
  if (t < 4.4) scenes.push(<Callout key="open" t={t} lead="Real estate" who="agents," beats={['More listings.', 'More leads.', 'More deals.']} />);

  // A free website for her listings (drawn at 30–33, played at 4.0–6.8)
  if (t >= 29.9 && t < 33.1) {
    const a = fade(t, 30, 33.1, 0.3);
    const cards: [string, string, string][] = [[IMG.d, '4 bed, Karen', 'KES 85M'], [IMG.b, '3 bed, Lavington', 'KES 42M'], [IMG.a, '2 bed, Kilimani', 'KES 95K/mo'], [IMG.c, '4 bed, Runda', 'KES 120M']];
    const site = out3(prog(t, 30.2, 30.8));
    const free = out3(prog(t, 32.2, 32.6));
    scenes.push(
      <div key="web" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 1800 }}>
        <p style={{ position: 'absolute', top: 70, left: 0, right: 0, textAlign: 'center', fontSize: 70, fontWeight: 600, color: '#fff', letterSpacing: '-0.03em' }}>
          A <span style={gradText}>free website</span> for your listings
        </p>
        <Window glow={0.4 + site * 0.8} style={{ left: 430, top: 210, width: 1060, height: 780, opacity: site, transform: `rotateY(${-8 + site * 4}deg) rotateX(6deg) scale(${0.92 + site * 0.08})` }}>
          <div style={{ margin: '26px 30px 0', height: 56, borderRadius: 999, background: '#1d1d24', display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', color: '#fff', fontSize: 26 }}>
            <span style={{ width: 14, height: 14, borderRadius: 999, background: '#34d399' }} />{typed(SITE, prog(t, 30.4, 31.2))}
          </div>
          <div style={{ padding: '26px 44px 0', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <p style={{ fontSize: 48, fontWeight: 700, color: '#fff', letterSpacing: '-0.02em' }}>{AGENT}</p>
            <p style={{ fontSize: 22, color: 'rgba(255,255,255,0.55)' }}>Every home you list shows up here</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20, padding: '24px 44px' }}>
            {cards.map(([src, title, price], i) => {
              // Each listing flies in from the left and lands in its slot.
              const p = out3(prog(t, 30.9 + i * 0.25, 31.6 + i * 0.25));
              return (
                <div key={title} style={{ height: 250, borderRadius: 20, overflow: 'hidden', position: 'relative', opacity: p,
                  transform: `translateX(${(1 - p) * -700}px) rotate(${(1 - p) * -8}deg) scale(${0.85 + p * 0.15})`, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
                  <Pic src={src} style={{ width: '100%', height: '100%' }} />
                  <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.75))' }} />
                  <span style={{ position: 'absolute', left: 18, bottom: 14, color: '#fff' }}>
                    <span style={{ display: 'block', fontSize: 24, fontWeight: 700 }}>{title}</span>
                    <span style={{ display: 'block', fontSize: 22, fontWeight: 800, ...gradText }}>{price}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </Window>
        <div style={{ position: 'absolute', left: 1400, top: 230, opacity: free, transform: `rotate(-8deg) scale(${0.6 + free * 0.4})`, padding: '18px 34px', borderRadius: 999, background: '#34d399', color: '#04291b', fontSize: 40, fontWeight: 900, boxShadow: '0 0 50px rgba(52,211,153,0.6)' }}>
          Free
        </div>
      </div>,
    );
  }

  // 3. A reel: filming, posted, views climb (4.4–7.4)
  if (t >= 4.3 && t < 7.5) {
    const a = fade(t, 4.4, 7.5, 0.3);
    const posted = t > 5.6;
    const views = Math.round(18_400 * out3(prog(t, 5.8, 7.2)));
    const enter = out3(prog(t, 4.4, 5));
    scenes.push(
      <div key="s3" style={{ position: 'absolute', inset: 0, opacity: a }}>
        <p style={{ position: 'absolute', left: 150, top: 330, width: 620, fontSize: 84, fontWeight: 600, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.05 }}>
          Reels that <span style={gradText}>sell</span>
        </p>
        <p style={{ position: 'absolute', left: 152, top: 540, width: 600, fontSize: 32, color: 'rgba(255,255,255,0.6)', lineHeight: 1.35 }}>
          Film a home on your phone. People tap straight through to it.
        </p>
        <Phone style={{ left: 1010, top: 130, transform: `translateY(${(1 - enter) * 80}px) rotate(${(1 - enter) * 6}deg)` }}>
          <Pic src={IMG.d} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: `scale(${1.25 - prog(t, 4.4, 7.4) * 0.18}) translateX(${-prog(t, 4.4, 7.4) * 30}px)` }} />
          <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.7))' }} />
          {!posted ? (
            <span style={{ position: 'absolute', left: '50%', top: 60, transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 18px', borderRadius: 999, background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: 22, fontWeight: 700 }}>
              <span style={{ width: 12, height: 12, borderRadius: 999, background: '#fe2c55', opacity: Math.floor(t * 3) % 2 ? 1 : 0.3 }} /> 0:{String(Math.min(32, Math.floor(prog(t, 4.4, 5.6) * 32))).padStart(2, '0')}
            </span>
          ) : (
            <>
              <div style={{ position: 'absolute', left: 22, right: 90, bottom: 40, color: '#fff' }}>
                <p style={{ fontSize: 24, fontWeight: 700 }}>@{AGENT.toLowerCase().replace(' ', '')}</p>
                <p style={{ marginTop: 8, fontSize: 21, opacity: 0.85 }}>4 bed with a garden, Karen</p>
                <span style={{ marginTop: 14, display: 'inline-flex', padding: '10px 18px', borderRadius: 14, background: 'rgba(255,255,255,0.95)', color: '#000', fontSize: 22, fontWeight: 800 }}>KES 85M · See home</span>
              </div>
              <div style={{ position: 'absolute', right: 18, bottom: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: '#fff' }}>
                <span style={{ fontSize: 46, color: '#fe2c55' }}>♥</span>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{Math.round(views / 9).toLocaleString('en-KE')}</span>
              </div>
              <span style={{ position: 'absolute', left: '50%', top: 60, transform: 'translateX(-50%)', padding: '8px 18px', borderRadius: 999, background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: 22, fontWeight: 700 }}>
                {views.toLocaleString('en-KE')} views
              </span>
              {[0, 1, 2, 3].map((i) => {
                const h = prog(t, 5.9 + i * 0.3, 6.9 + i * 0.3);
                return h > 0 && h < 1 ? <span key={i} style={{ position: 'absolute', right: 34 + (i % 2) * 18, bottom: 200 + h * 260, fontSize: 40, color: '#fe2c55', opacity: 1 - h }}>♥</span> : null;
              })}
            </>
          )}
        </Phone>
      </div>,
    );
  }

  // 4. One link on WhatsApp (7.4–9.8)
  if (t >= 7.3 && t < 9.9) {
    const a = fade(t, 7.4, 9.9, 0.3);
    const sent = out3(prog(t, 8.1, 8.6));
    const tag = out3(prog(t, 8.8, 9.3));
    scenes.push(
      <div key="s4" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 1800 }}>
        <p style={{ position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', fontSize: 64, fontWeight: 600, color: '#fff', letterSpacing: '-0.025em' }}>
          One link to <span style={gradText}>share</span>
        </p>
        <Window glow={0.8} style={{ left: 460, top: 300, width: 1000, height: 560, transform: `rotateX(${(1 - out3(prog(t, 7.4, 8))) * 16}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, background: '#0b141a' }} />
          <div style={{ position: 'absolute', right: 50, top: 60, width: 640, opacity: sent, transform: `translateY(${(1 - sent) * 40}px)`,
            borderRadius: 26, background: '#005c4b', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.4)' }}>
            <div style={{ display: 'flex', gap: 18, padding: 16, background: 'rgba(0,0,0,0.18)' }}>
              <Pic src={IMG.d} style={{ width: 130, height: 110, borderRadius: 14 }} />
              <div style={{ color: '#fff' }}>
                <p style={{ fontSize: 24, fontWeight: 700 }}>4 bed with a garden, Karen</p>
                <p style={{ marginTop: 6, fontSize: 20, opacity: 0.75 }}>{SITE}</p>
              </div>
            </div>
            <p style={{ padding: '16px 22px 20px', fontSize: 26, color: '#fff' }}>Hi! Here’s the house I mentioned 🏡</p>
          </div>
          <div style={{ position: 'absolute', left: 60, bottom: 60, opacity: tag, transform: `scale(${0.9 + tag * 0.1})`, display: 'inline-flex', alignItems: 'center', gap: 14, padding: '20px 30px', borderRadius: 999, background: GRAD, color: '#fff', fontSize: 30, fontWeight: 700 }}>
            Whoever opens it is your client
          </div>
        </Window>
      </div>,
    );
  }

  // 5. Leads stack up (9.8–12.8)
  if (t >= 9.7 && t < 12.9) {
    const a = fade(t, 9.8, 12.9, 0.3);
    const rows: [string, string, string][] = [
      ['Brian K.', 'wants to view the Karen house on Saturday', '#82e0e5'],
      ['Aisha M.', 'asked if the price is negotiable', '#ffc2d1'],
      ['New lead from your link', 'Peter, +254 7·· ··· 218', '#c9ecb4'],
      ['Grace W.', 'wants a video call from London', '#fbeb4f'],
    ];
    scenes.push(
      <div key="s5" style={{ position: 'absolute', inset: 0, opacity: a }}>
        <p style={{ position: 'absolute', left: 150, top: 300, width: 700, fontSize: 84, fontWeight: 600, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.05 }}>
          Every lead,<br /><span style={gradText}>one place</span>
        </p>
        <p style={{ position: 'absolute', left: 152, top: 540, width: 600, fontSize: 32, color: 'rgba(255,255,255,0.6)', lineHeight: 1.35 }}>
          Questions, visits and calls from every home and every link.
        </p>
        {rows.map(([who, what, tint], i) => {
          const p = out3(prog(t, 10.1 + i * 0.45, 10.6 + i * 0.45));
          return (
            <div key={who} style={{ position: 'absolute', left: 940, top: 200 + i * 175, width: 840, opacity: p, transform: `translateX(${(1 - p) * 120}px)`,
              display: 'flex', alignItems: 'center', gap: 22, padding: '24px 28px', borderRadius: 26, background: '#16161c', boxShadow: '0 0 0 2px rgba(255,255,255,0.08), 0 20px 50px rgba(0,0,0,0.5)' }}>
              <span style={{ width: 64, height: 64, borderRadius: 999, background: tint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800, color: '#000', flex: 'none' }}>{who[0]}</span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 30, fontWeight: 700, color: '#fff' }}>{who}</span>
                <span style={{ display: 'block', fontSize: 25, color: 'rgba(255,255,255,0.65)' }}>{what}</span>
              </span>
              <span style={{ marginLeft: 'auto', fontSize: 22, color: 'rgba(255,255,255,0.45)', flex: 'none' }}>now</span>
            </div>
          );
        })}
      </div>,
    );
  }

  // 6. Developments open to agents, commission upfront (12.8–15.6)
  if (t >= 12.7 && t < 15.7) {
    const a = fade(t, 12.8, 15.7, 0.3);
    const devs: [string, string, string, string][] = [
      [IMG.tower, 'Tower apartments, Westlands', '1–3 bed from KES 8.9M', '3% commission'],
      [IMG.c, 'Garden homes, Kilimani', '2–4 bed from KES 14M', '2.5% commission'],
      [IMG.e, 'Villas, Karen', '5 bed from KES 120M', '3% commission'],
    ];
    const accepted = t > 14.6;
    scenes.push(
      <div key="s6" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 2000 }}>
        <p style={{ position: 'absolute', top: 100, left: 0, right: 0, textAlign: 'center', fontSize: 64, fontWeight: 600, color: '#fff', letterSpacing: '-0.025em' }}>
          Sell new developments, <span style={gradText}>commission agreed first</span>
        </p>
        {devs.map(([src, name, line, fee], i) => {
          const p = out3(prog(t, 13.1 + i * 0.2, 13.7 + i * 0.2));
          const hot = i === 0;
          return (
            <div key={name} style={{ position: 'absolute', left: 190 + i * 530, top: 270, width: 480, borderRadius: 28, overflow: 'hidden', background: '#16161c', opacity: p,
              transform: `translateY(${(1 - p) * 100}px) rotateY(${(i - 1) * -8}deg)`, boxShadow: hot ? '0 0 0 3px #b46bff, 0 0 60px rgba(180,107,255,0.55)' : '0 0 0 2px rgba(255,255,255,0.1), 0 30px 60px rgba(0,0,0,0.5)' }}>
              <Pic src={src} style={{ width: '100%', height: 280 }} />
              <div style={{ padding: '22px 26px 26px', color: '#fff' }}>
                <p style={{ fontSize: 28, fontWeight: 700 }}>{name}</p>
                <p style={{ marginTop: 4, fontSize: 22, color: 'rgba(255,255,255,0.6)' }}>{line}</p>
                <span style={{ marginTop: 16, display: 'inline-flex', padding: '8px 16px', borderRadius: 999, background: 'rgba(52,211,153,0.18)', color: '#34d399', fontSize: 22, fontWeight: 800 }}>{fee}</span>
                <div style={{ marginTop: 18, height: 60, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800,
                  background: hot && accepted ? '#1f8f4e' : hot ? '#fe2c55' : 'rgba(255,255,255,0.08)', color: '#fff' }}>
                  {hot && accepted ? '✓ Accepted. It’s on your website' : 'Request to sell'}
                </div>
              </div>
            </div>
          );
        })}
      </div>,
    );
  }

  // 7. Kinetic: no share taken (15.6–17.4)
  if (t >= 15.5 && t < 17.5) scenes.push(<Kinetic key="s7" t={t} s={15.6} e={17.4} before="Your commission. We never take" hi="a share" size={90} />);

  // 8. Sign-off (17.4–20)
  if (t >= 17.3 && t < 20.1) {
    const a = prog(t, 17.4, 17.9);
    const z = inOut(prog(t, 17.4, 19));
    scenes.push(
      <div key="s8" style={{ position: 'absolute', inset: 0, opacity: a, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, transform: `scale(${0.95 + z * 0.05})` }}>
        <span style={{ width: 150, height: 150, borderRadius: 40, background: '#2f6bff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 96, fontWeight: 800, boxShadow: '0 0 80px rgba(47,107,255,0.55)' }}>e</span>
        <p style={{ fontSize: 100, fontWeight: 600, letterSpacing: '-0.035em', color: '#fff', opacity: prog(t, 17.7, 18.2) }}>
          List free on <span style={gradText}>e-resi</span>
        </p>
        <p style={{ fontSize: 36, color: 'rgba(255,255,255,0.65)', opacity: prog(t, 18.1, 18.6) }}>Your website, reels and leads. Free to join.</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, opacity: prog(t, 18.5, 19) }}>
          <span style={{ padding: '22px 44px', borderRadius: 999, background: '#fe2c55', color: '#fff', fontSize: 34, fontWeight: 800, transform: `scale(${1 + Math.sin(clamp(prog(t, 19, 19.6)) * Math.PI) * 0.05})` }}>Join free</span>
          <span style={{ fontSize: 36, fontWeight: 700, color: '#fff' }}>e-resi.com/for-agents</span>
        </div>
      </div>,
    );
  }

  return (
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 50% 110%, #1a0f22 0%, #07070a 55%, #000 100%)', overflow: 'hidden' }}>
      {scenes}
    </div>
  );
}

export function AgentsFilm({ record = false }: { record?: boolean }) {
  return <FilmPlayer length={AGENTS_FILM_LENGTH} record={record} render={(t) => <Frame t={cut(t)} />} />;
}
