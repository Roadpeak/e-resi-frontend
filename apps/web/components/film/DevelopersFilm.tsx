'use client';

import { Callout, FilmPlayer, GRAD, IMG, Kinetic, Window, fade, gradText, inOut, makeCut, out3, prog, typed } from './AdvisorFilm';

function Pic({ src, style }: { src: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" style={{ display: 'block', objectFit: 'cover', ...style }} />;
}

/**
 * "e-resi for developers": a 20 second film in the same look as the others.
 * Your own website, tours before it's built, every home up to date, agents
 * selling for you with every buyer credited, and who's looking. A pure
 * function of t. The development, names and figures are examples.
 */
export const DEVELOPERS_FILM_LENGTH = 20;

/** The running order: each scene's drawn time, played in its slot (seconds). */
const cut = makeCut([
  [0, 4.4, 0, 4.0],       // Property developers, …
  [30, 33.5, 4.0, 7.0],   // its own website, in seconds
  [4.4, 7.4, 7.0, 9.2],   // walk buyers through
  [7.4, 10.2, 9.2, 11.4], // every home up to date
  [10.2, 13, 11.4, 13.6], // agents sell it for you
  [13, 15.6, 13.6, 15.6], // see who's looking
  [15.6, 17.4, 15.6, 17.2], // your building, not our logo
  [17.4, 20, 17.2, 20],   // sign-off
]);


function Heading({ top, children }: { top: number; children: React.ReactNode }) {
  return <p style={{ position: 'absolute', top, left: 0, right: 0, textAlign: 'center', fontSize: 64, fontWeight: 600, color: '#fff', letterSpacing: '-0.025em' }}>{children}</p>;
}

function Frame({ t }: { t: number }) {
  const scenes: React.ReactNode[] = [];

  // 1–2. Call developers out at once (0–4.4)
  if (t < 4.4) scenes.push(<Callout key="open" t={t} lead="Property" who="developers," beats={['Sell off-plan.', 'Fill every floor.', 'Reach buyers abroad.']} />);

  // Its own website, built in seconds (drawn at 30–33.5, played at 4.0–7.0)
  if (t >= 29.9 && t < 33.6) {
    const a = fade(t, 30, 33.6, 0.3);
    const build = prog(t, 30.2, 32.9);
    const secs = (build * 6.2).toFixed(1);
    const live = t > 32.9;
    const hero = out3(prog(t, 30.5, 31.1));
    const sections = ['Photos', 'Floor plans', 'Location', 'Book a visit'];
    scenes.push(
      <div key="web" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 1800 }}>
        <p style={{ position: 'absolute', top: 70, left: 0, right: 0, textAlign: 'center', fontSize: 66, fontWeight: 600, color: '#fff', letterSpacing: '-0.03em' }}>
          Every development gets <span style={gradText}>its own website, in seconds</span>
        </p>
        <div style={{ position: 'absolute', left: 120, top: 470, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 210, height: 210, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: `conic-gradient(${live ? '#34d399' : '#ff5a7a'} ${build * 360}deg, rgba(255,255,255,0.08) 0)`, boxShadow: live ? '0 0 60px rgba(52,211,153,0.6)' : '0 0 40px rgba(255,90,120,0.4)' }}>
            <span style={{ width: 176, height: 176, borderRadius: 999, background: '#0b0b10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 56, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{secs}s</span>
          </span>
          <span style={{ fontSize: 28, fontWeight: 700, color: live ? '#34d399' : 'rgba(255,255,255,0.6)' }}>{live ? 'Live' : 'Building…'}</span>
        </div>
        <Window glow={0.5 + build * 0.7} style={{ left: 470, top: 200, width: 1330, height: 800, transform: 'rotateY(-7deg) rotateX(5deg)' }}>
          <div style={{ position: 'absolute', left: 30, right: 30, top: 24, height: 56, borderRadius: 999, background: 'rgba(20,20,26,0.9)', zIndex: 3, display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', color: '#fff', fontSize: 25 }}>
            <span style={{ width: 14, height: 14, borderRadius: 999, background: live ? '#34d399' : 'rgba(255,255,255,0.3)' }} />
            {typed('amaniheights.co.ke', prog(t, 31.8, 32.6))}
            {live && <span style={{ marginLeft: 'auto', padding: '6px 16px', borderRadius: 999, background: '#34d399', color: '#04291b', fontSize: 20, fontWeight: 800 }}>Live</span>}
          </div>
          {/* The page fills in: photo, name, status, then its sections. */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 520, overflow: 'hidden', background: 'rgba(255,255,255,0.04)' }}>
            <Pic src={IMG.tower} style={{ width: '100%', height: '100%', opacity: hero, transform: `scale(${1.1 - hero * 0.1})` }} />
            <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(0,0,0,0.7), rgba(0,0,0,0.1) 70%)', opacity: hero }} />
            <div style={{ position: 'absolute', left: 60, top: 190, color: '#fff' }}>
              <span style={{ display: 'inline-flex', padding: '8px 18px', borderRadius: 999, background: '#34d399', color: '#04291b', fontSize: 22, fontWeight: 800, opacity: prog(t, 31.3, 31.6) }}>Now selling</span>
              <p style={{ marginTop: 16, fontSize: 86, fontWeight: 700, letterSpacing: '-0.035em' }}>{typed('Amani Heights', prog(t, 30.8, 31.4))}</p>
              <p style={{ fontSize: 28, opacity: prog(t, 31.4, 31.8) * 0.85 }}>1, 2 and 3 bedroom apartments in Westlands</p>
            </div>
          </div>
          <div style={{ position: 'absolute', left: 50, right: 50, top: 560, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18 }}>
            {sections.map((name, i) => {
              const p = out3(prog(t, 31.7 + i * 0.22, 32.2 + i * 0.22));
              return (
                <div key={name} style={{ height: 170, borderRadius: 20, background: '#1b1b22', boxShadow: '0 0 0 2px rgba(255,255,255,0.08)', opacity: p, transform: `translateY(${(1 - p) * 60}px) scale(${0.9 + p * 0.1})`,
                  display: 'flex', alignItems: 'flex-end', padding: 20, color: '#fff', fontSize: 28, fontWeight: 700 }}>{name}</div>
              );
            })}
          </div>
        </Window>
      </div>,
    );
  }

  // 3. Tours: a floor plan turning in 3D, a live call from abroad (4.4–7.4)
  if (t >= 4.3 && t < 7.5) {
    const a = fade(t, 4.4, 7.5, 0.3);
    const spin = -30 + prog(t, 4.4, 7.4) * 60;
    const call = out3(prog(t, 5.6, 6.1));
    const rooms: [number, number, number, number, string][] = [
      [0, 0, 300, 260, 'Living'], [300, 0, 220, 260, 'Kitchen'], [0, 260, 230, 220, 'Bedroom'], [230, 260, 130, 220, 'Bath'], [360, 260, 160, 220, 'Balcony'],
    ];
    scenes.push(
      <div key="s3" style={{ position: 'absolute', inset: 0, opacity: a }}>
        <p style={{ position: 'absolute', left: 150, top: 320, width: 640, fontSize: 84, fontWeight: 600, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.05 }}>
          Walk buyers <span style={gradText}>through</span>
        </p>
        <p style={{ position: 'absolute', left: 152, top: 530, width: 600, fontSize: 32, color: 'rgba(255,255,255,0.6)', lineHeight: 1.35 }}>
          In 3D, in VR or on a live call. Even while it’s still a drawing.
        </p>
        <div style={{ position: 'absolute', left: 980, top: 230, width: 560, height: 520, perspective: 1400 }}>
          <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateX(58deg) rotateZ(${spin}deg)` }}>
            {rooms.map(([x, y, w, h, name], i) => {
              const up = out3(prog(t, 4.6 + i * 0.12, 5.2 + i * 0.12));
              return (
                <div key={name} style={{ position: 'absolute', left: x, top: y, width: w, height: h, border: '3px solid rgba(255,255,255,0.75)', background: `rgba(${i % 2 ? '180,107,255' : '255,90,120'},${0.12 + up * 0.12})`,
                  boxShadow: `0 0 ${30 * up}px rgba(180,107,255,0.45)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 23, fontWeight: 700, opacity: up }}>
                  {name}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ position: 'absolute', left: 1240, top: 760, opacity: call, transform: `translateY(${(1 - call) * 30}px)`, display: 'flex', alignItems: 'center', gap: 16, padding: '18px 28px', borderRadius: 999, background: '#16161c', boxShadow: '0 0 0 2px rgba(255,255,255,0.12), 0 0 50px rgba(52,211,153,0.4)' }}>
          <span style={{ width: 16, height: 16, borderRadius: 999, background: '#34d399' }} />
          <span style={{ fontSize: 28, color: '#fff', fontWeight: 700 }}>Live tour · Nairobi to Dubai</span>
        </div>
      </div>,
    );
  }

  // 4. Every home up to date (7.4–10.2)
  if (t >= 7.3 && t < 10.3) {
    const a = fade(t, 7.4, 10.3, 0.3);
    const floors = 6, per = 8;
    // A fixed pattern of sold / reserved, then one home changes as we watch.
    const base = (f: number, u: number) => ((f * 7 + u * 3) % 10 < 5 ? 'sold' : (f * 7 + u * 3) % 10 < 7 ? 'reserved' : 'free');
    const hot: [number, number] = [2, 5];
    const hotState = t < 8.6 ? 'free' : t < 9.3 ? 'reserved' : 'sold';
    const colour = { free: 'rgba(255,255,255,0.16)', reserved: '#fbbf24', sold: '#ff3b6b' } as const;
    let sold = 0;
    for (let f = 0; f < floors; f++) for (let u = 0; u < per; u++) {
      const s = f === hot[0] && u === hot[1] ? hotState : base(f, u);
      if (s === 'sold') sold++;
    }
    scenes.push(
      <div key="s4" style={{ position: 'absolute', inset: 0, opacity: a }}>
        <Heading top={110}>Every home, <span style={gradText}>up to date</span></Heading>
        <div style={{ position: 'absolute', left: 460, top: 280, display: 'grid', gridTemplateColumns: `90px repeat(${per}, 110px)`, gap: 14 }}>
          {Array.from({ length: floors }, (_, i) => floors - 1 - i).map((f) => (
            <div key={f} style={{ display: 'contents' }}>
              <span style={{ alignSelf: 'center', fontSize: 24, color: 'rgba(255,255,255,0.5)' }}>Floor {f + 1}</span>
              {Array.from({ length: per }, (_, u) => {
                const isHot = f === hot[0] && u === hot[1];
                const s = isHot ? hotState : base(f, u);
                const p = out3(prog(t, 7.5 + (f + u) * 0.03, 7.9 + (f + u) * 0.03));
                const pulse = isHot ? 1 + Math.sin(prog(t, 8.5, 9.5) * Math.PI) * 0.12 : 1;
                return <span key={u} style={{ height: 74, borderRadius: 14, background: colour[s], opacity: p, transform: `scale(${p * pulse})`, boxShadow: isHot ? '0 0 0 3px #fff, 0 0 40px rgba(255,255,255,0.4)' : s === 'free' ? 'inset 0 0 0 2px rgba(255,255,255,0.35)' : 'none' }} />;
              })}
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 460, top: 860, display: 'flex', gap: 40, fontSize: 28, color: '#fff' }}>
          {(['free', 'reserved', 'sold'] as const).map((k) => <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 26, height: 26, borderRadius: 8, background: colour[k], boxShadow: k === 'free' ? 'inset 0 0 0 2px rgba(255,255,255,0.3)' : 'none' }} />{k[0].toUpperCase() + k.slice(1)}</span>)}
          <span style={{ marginLeft: 120, fontWeight: 800, ...gradText }}>{sold} of {floors * per} sold</span>
        </div>
      </div>,
    );
  }

  // 5. Agents sell it, every buyer credited (10.2–13)
  if (t >= 10.1 && t < 13.1) {
    const a = fade(t, 10.2, 13.1, 0.3);
    const agents: [string, string, string, number][] = [['Wanjiru Homes', 'Agency', '#82e0e5', 4], ['Brian Otieno', 'Agent', '#ffc2d1', 2], ['Keys & Co.', 'Agency', '#c9ecb4', 3]];
    scenes.push(
      <div key="s5" style={{ position: 'absolute', inset: 0, opacity: a }}>
        <Heading top={110}>Let agents <span style={gradText}>sell it for you</span></Heading>
        <p style={{ position: 'absolute', top: 210, left: 0, right: 0, textAlign: 'center', fontSize: 30, color: 'rgba(255,255,255,0.6)' }}>Commission agreed first. Every buyer credited to the agent who brought them.</p>
        {agents.map(([name, kind, tint, buyers], i) => {
          const p = out3(prog(t, 10.5 + i * 0.25, 11.1 + i * 0.25));
          const n = Math.round(buyers * out3(prog(t, 11.6 + i * 0.2, 12.5 + i * 0.2)));
          return (
            <div key={name} style={{ position: 'absolute', left: 200 + i * 530, top: 330, width: 480, padding: 34, borderRadius: 30, background: '#16161c', opacity: p, transform: `translateY(${(1 - p) * 90}px)`,
              boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 0 50px rgba(180,107,255,0.25), 0 30px 60px rgba(0,0,0,0.5)', color: '#fff' }}>
              <span style={{ width: 88, height: 88, borderRadius: 999, background: tint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38, fontWeight: 800, color: '#000' }}>{name[0]}</span>
              <p style={{ marginTop: 20, fontSize: 32, fontWeight: 700 }}>{name}</p>
              <p style={{ fontSize: 24, color: 'rgba(255,255,255,0.6)' }}>{kind} · 3% commission</p>
              <div style={{ marginTop: 26, padding: '18px 22px', borderRadius: 18, background: 'rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: 24, color: 'rgba(255,255,255,0.7)' }}>Buyers brought</span>
                <span style={{ fontSize: 44, fontWeight: 800, ...gradText }}>{n}</span>
              </div>
            </div>
          );
        })}
      </div>,
    );
  }

  // 6. Who's looking (13–15.6)
  if (t >= 12.9 && t < 15.7) {
    const a = fade(t, 13, 15.7, 0.3);
    const c = out3(prog(t, 13.3, 14.8));
    const stats: [string, number][] = [['Views', 24_800], ['Visits booked', 312], ['Reserved', 18]];
    const places: [string, number][] = [['Nairobi', 58], ['Dubai', 14], ['London', 11], ['Mombasa', 9], ['Toronto', 8]];
    scenes.push(
      <div key="s6" style={{ position: 'absolute', inset: 0, opacity: a }}>
        <Heading top={110}>See who’s <span style={gradText}>looking</span></Heading>
        <div style={{ position: 'absolute', left: 200, top: 300, display: 'flex', flexDirection: 'column', gap: 34 }}>
          {stats.map(([k, v]) => (
            <div key={k}>
              <p style={{ fontSize: 30, color: 'rgba(255,255,255,0.6)' }}>{k}</p>
              <p style={{ fontSize: 96, fontWeight: 800, color: '#fff', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{Math.round(v * c).toLocaleString('en-KE')}</p>
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 900, top: 320, width: 820 }}>
          <p style={{ fontSize: 30, color: 'rgba(255,255,255,0.6)', marginBottom: 24 }}>Where buyers are</p>
          {places.map(([city, pct], i) => {
            const p = out3(prog(t, 13.4 + i * 0.15, 14.4 + i * 0.15));
            return (
              <div key={city} style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 22 }}>
                <span style={{ width: 170, fontSize: 30, color: '#fff' }}>{city}</span>
                <span style={{ flex: 1, height: 26, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <span style={{ display: 'block', height: '100%', width: `${pct * p * (100 / 58)}%`, borderRadius: 999, background: GRAD }} />
                </span>
                <span style={{ width: 70, textAlign: 'right', fontSize: 28, fontWeight: 700, color: '#fff' }}>{Math.round(pct * p)}%</span>
              </div>
            );
          })}
        </div>
      </div>,
    );
  }

  // 7. Kinetic (15.6–17.4)
  if (t >= 15.5 && t < 17.5) scenes.push(<Kinetic key="s7" t={t} s={15.6} e={17.4} before="Buyers see" hi="your building," after="not our logo." size={88} />);

  // 8. Sign-off (17.4–20)
  if (t >= 17.3 && t < 20.1) {
    const a = prog(t, 17.4, 17.9);
    const z = inOut(prog(t, 17.4, 19));
    scenes.push(
      <div key="s8" style={{ position: 'absolute', inset: 0, opacity: a, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, transform: `scale(${0.95 + z * 0.05})` }}>
        <span style={{ width: 150, height: 150, borderRadius: 40, background: '#2f6bff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 96, fontWeight: 800, boxShadow: '0 0 80px rgba(47,107,255,0.55)' }}>e</span>
        <p style={{ fontSize: 96, fontWeight: 600, letterSpacing: '-0.035em', color: '#fff', opacity: prog(t, 17.7, 18.2) }}>
          List your development on <span style={gradText}>e-resi</span>
        </p>
        <p style={{ fontSize: 36, color: 'rgba(255,255,255,0.65)', opacity: prog(t, 18.1, 18.6) }}>Your website, tours, agents and buyers, in one place.</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, opacity: prog(t, 18.5, 19) }}>
          <span style={{ padding: '22px 44px', borderRadius: 999, background: '#fe2c55', color: '#fff', fontSize: 34, fontWeight: 800 }}>Get started</span>
          <span style={{ fontSize: 36, fontWeight: 700, color: '#fff' }}>e-resi.com/for-developers</span>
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

export function DevelopersFilm({ record = false }: { record?: boolean }) {
  return <FilmPlayer length={DEVELOPERS_FILM_LENGTH} record={record} render={(t) => <Frame t={cut(t)} />} />;
}
