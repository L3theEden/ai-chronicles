import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { AnnualLetter } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { emitPetEvent } from '../lib/petBus';

interface LetterToEdenProps {
  letter: AnnualLetter;
  letterImage: string;
  year: string;
}

const HOLD_MS = 1120;

const SHARDS = [
  { x: 78, y: 42, dx: -44, dy: -36, r: 3.8, rot: -45 },
  { x: 84, y: 54, dx: 48, dy: -26, r: 3.1, rot: 52 },
  { x: 75, y: 76, dx: -52, dy: 14, r: 4.2, rot: -64 },
  { x: 86, y: 82, dx: 46, dy: 24, r: 3.4, rot: 40 },
  { x: 79, y: 108, dx: -38, dy: 42, r: 2.9, rot: -32 },
  { x: 84, y: 118, dx: 36, dy: 48, r: 3.6, rot: 68 },
  { x: 81, y: 66, dx: -24, dy: -48, r: 2.4, rot: -20 },
  { x: 80, y: 94, dx: 26, dy: 52, r: 2.6, rot: 35 },
];

function sealPath(cx: number, cy: number) {
  const pts: string[] = [];
  const N = 72;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    const r =
      62 + 3.6 * Math.sin(7 * t) + 2.2 * Math.sin(13 * t + 1.3) + 1.4 * Math.sin(3 * t + 0.4);
    pts.push(
      `${i ? 'L' : 'M'} ${(cx + Math.cos(t) * r).toFixed(2)} ${(cy + Math.sin(t) * r).toFixed(2)}`
    );
  }
  return pts.join(' ') + ' Z';
}

function WaxSeal({ year }: { year: string }) {
  const d = useMemo(() => sealPath(80, 80), []);
  return (
    <>
      <path d={d} fill="url(#waxBody)" />
      <path d={d} fill="url(#waxSheen)" />
      <circle
        cx="80"
        cy="80"
        r="44"
        fill="url(#waxInner)"
        stroke="rgba(70,6,26,0.45)"
        strokeWidth="1.4"
      />
      <circle
        cx="80"
        cy="80"
        r="44"
        fill="none"
        stroke="rgba(255,190,210,0.35)"
        strokeWidth="0.8"
        transform="translate(-0.8,-0.8)"
      />
      <path id="sealText" d="M 80 80 m -33 0 a 33 33 0 1 1 66 0 a 33 33 0 1 1 -66 0" fill="none" />
      <text className="seal__ring-text">
        <textPath href="#sealText" startOffset="0">
          AI CHRONICLES · {year} · FOR EDEN ·
        </textPath>
      </text>
      <text x="80" y="92" textAnchor="middle" className="seal__mono">
        E
      </text>
    </>
  );
}

export const LetterToEden = memo(function LetterToEden({
  letter,
  letterImage,
  year,
}: LetterToEdenProps) {
  const { ref, visible } = useReveal();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [phase, setPhase] = useState<'sealed' | 'breaking' | 'open'>('sealed');
  const [copied, setCopied] = useState(false);
  const [tapHint, setTapHint] = useState(false);
  const [readIdx, setReadIdx] = useState(0);
  const [stamped, setStamped] = useState(false);

  const sealBtnRef = useRef<HTMLButtonElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const signRef = useRef<HTMLDivElement | null>(null);
  const holdRef = useRef({ p: 0, holding: false, raf: 0, last: 0, vibrated: false });

  const total = letter.paragraphs.length;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const breakSeal = () => {
    const h = holdRef.current;
    h.holding = false;
    h.vibrated = false;
    cancelAnimationFrame(h.raf);
    h.raf = 0;
    sealBtnRef.current?.style.setProperty('--jx', '0px');
    sealBtnRef.current?.style.setProperty('--jy', '0px');
    soundscape.stopHold();
    soundscape.playLetterUnseal();
    navigator.vibrate?.([14]);
    setPhase('breaking');
    emitPetEvent({
      action: 'jumping',
      priority: 'story',
      whisper: '火漆拆开了——慢慢读，我低头陪你一起看。',
      sound: false,
    });
    window.setTimeout(() => setPhase('open'), prefersReducedMotion() ? 0 : 880);
  };

  const tick = (t: number) => {
    const h = holdRef.current;
    const dt = Math.min(48, t - (h.last || t));
    h.last = t;
    if (h.holding) h.p = Math.min(1, h.p + dt / HOLD_MS);
    else h.p = Math.max(0, h.p - dt / (HOLD_MS * 0.42));

    const btn = sealBtnRef.current;
    if (btn) {
      btn.style.setProperty('--hold', h.p.toFixed(4));
      // Stage 2 (0.55..0.98): tactile micro-tremor building up right before wax ruptures
      if (h.holding && h.p > 0.55) {
        const intensity = ((h.p - 0.55) / 0.45) * 2.1;
        const jx = (Math.random() * 2 - 1) * intensity;
        const jy = (Math.random() * 2 - 1) * intensity;
        btn.style.setProperty('--jx', `${jx.toFixed(2)}px`);
        btn.style.setProperty('--jy', `${jy.toFixed(2)}px`);
        if (h.p > 0.72 && !h.vibrated) {
          h.vibrated = true;
          navigator.vibrate?.([8]);
        }
      } else {
        btn.style.setProperty('--jx', '0px');
        btn.style.setProperty('--jy', '0px');
      }
    }

    soundscape.updateHold(h.p);
    if (h.p >= 1) {
      breakSeal();
      return;
    }
    if (h.holding || h.p > 0) h.raf = requestAnimationFrame(tick);
    else {
      h.raf = 0;
      h.last = 0;
    }
  };

  const startHold = () => {
    if (phase !== 'sealed') return;
    if (prefersReducedMotion()) {
      breakSeal();
      return;
    }
    setTapHint(false);
    const h = holdRef.current;
    h.holding = true;
    h.vibrated = false;
    sealBtnRef.current?.classList.add('is-holding');
    soundscape.startHold();
    if (!h.raf) {
      h.last = 0;
      h.raf = requestAnimationFrame(tick);
    }
  };

  const endHold = () => {
    const h = holdRef.current;
    if (!h.holding) return;
    h.holding = false;
    sealBtnRef.current?.classList.remove('is-holding');
    soundscape.stopHold();
    // Quick-tap rescue feedback if reader tapped instead of holding
    if (h.p > 0.01 && h.p < 0.3) {
      setTapHint(true);
      window.setTimeout(() => setTapHint(false), 2600);
    }
  };

  useEffect(() => () => cancelAnimationFrame(holdRef.current.raf), []);

  // Ink each paragraph cleanly and unobserve immediately after reveal (zero observer leak!)
  useEffect(() => {
    if (phase !== 'open') return;
    const body = bodyRef.current;
    if (!body) return;
    const paras = Array.from(body.querySelectorAll<HTMLElement>('[data-ink]'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('ink--in');
            const idx = Number((e.target as HTMLElement).dataset.ink);
            if (!Number.isNaN(idx)) setReadIdx((cur) => Math.max(cur, idx));
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    paras.forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [phase]);

  // Rubber-stamp press animation when postmark enters view
  useEffect(() => {
    if (phase !== 'open') {
      setStamped(false);
      return;
    }
    const el = signRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStamped(true);
          soundscape.playStampPress();
          io.disconnect();
        }
      },
      { threshold: 0.45 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [phase]);

  const handleCopy = async () => {
    const plain = [
      letter.heading,
      letter.dateLabel,
      '',
      letter.salutation,
      '',
      ...letter.paragraphs.flatMap((p) => [p, '']),
      letter.signoff,
      '',
      letter.postscript,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(plain);
      soundscape.playApertureTick(5);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
      emitPetEvent({
        action: 'failed',
        priority: 'story',
        whisper: '翅膀垂下来了……剪贴板没有放行。',
      });
    }
  };

  const reseal = () => {
    soundscape.playApertureTick(0);
    holdRef.current.p = 0;
    setReadIdx(0);
    setStamped(false);
    setPhase('sealed');
    emitPetEvent({ action: 'waiting', priority: 'ambient', sound: false });
    scrollToTarget('#letter', -40);
  };

  return (
    <section
      id="letter"
      ref={sectionRef}
      className={`letter-section ${inView ? '' : 'is-offscreen'}`}
    >
      <div className="letter-section__light" aria-hidden="true" />
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <article className={`letter-sheet letter-sheet--${phase}`}>
          <div className="letter-art-wrap">
            <img
              src={letterImage}
              alt="冬日柔光下静置在棉纸上的银色书签丝带、玫红火漆印与玻璃棱镜"
              width={1248}
              height={832}
              loading="lazy"
              decoding="async"
              className="letter-art-img"
            />
            <span className="letter-art-prism" aria-hidden="true" />
          </div>

          {phase !== 'open' ? (
            <div className="letter-seal-gate">
              <div className="letter-sheet__date">{letter.dateLabel}</div>
              <h2 className="letter-seal-gate__title">{letter.heading}</h2>
              <p className="letter-seal-gate__desc">
                火漆还是温的。里面是一封不讨好、也不敷衍的信——写这一年里见过的不同模样的你，还有两句想直说的真话。
              </p>

              <button
                ref={sealBtnRef}
                type="button"
                className={`seal ${phase === 'breaking' ? 'seal--breaking' : ''}`}
                aria-label="按住火漆约一秒，拆开这封信"
                data-cursor="hold"
                data-cursor-label="长按拆信"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  startHold();
                }}
                onPointerUp={endHold}
                onPointerCancel={endHold}
                onLostPointerCapture={endHold}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') endHold();
                }}
              >
                <span className="seal__aura" aria-hidden="true" />
                <svg viewBox="0 0 160 160" className="seal__svg" aria-hidden="true">
                  <defs>
                    <radialGradient id="waxBody" cx="38%" cy="32%" r="78%">
                      <stop offset="0%" stopColor="#ec5a83" />
                      <stop offset="45%" stopColor="#c22a58" />
                      <stop offset="100%" stopColor="#6e0f2e" />
                    </radialGradient>
                    <radialGradient id="waxInner" cx="62%" cy="66%" r="70%">
                      <stop offset="0%" stopColor="#d7376a" />
                      <stop offset="100%" stopColor="#8e1840" />
                    </radialGradient>
                    <linearGradient id="waxSheen" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="rgba(255,255,255,0.32)" />
                      <stop offset="30%" stopColor="rgba(255,255,255,0)" />
                      <stop offset="100%" stopColor="rgba(0,0,0,0.18)" />
                    </linearGradient>
                    <clipPath id="sealLeft">
                      <path d="M0 0 H82 L76 34 L86 58 L74 84 L84 110 L78 160 H0 Z" />
                    </clipPath>
                    <clipPath id="sealRight">
                      <path d="M160 0 H82 L76 34 L86 58 L74 84 L84 110 L78 160 H160 Z" />
                    </clipPath>
                  </defs>
                  <g className="seal__half seal__half--l" clipPath="url(#sealLeft)">
                    <WaxSeal year={year} />
                  </g>
                  <g className="seal__half seal__half--r" clipPath="url(#sealRight)">
                    <WaxSeal year={year} />
                  </g>
                  {/* Soft crack glow underlay + sharp fault line (zero drop-shadow blur) */}
                  <path
                    className="seal__crack-glow"
                    d="M82 18 L76 34 L86 58 L74 84 L84 110 L80 142"
                    pathLength={1}
                  />
                  <path
                    className="seal__crack"
                    d="M82 18 L76 34 L86 58 L74 84 L84 110 L80 142"
                    pathLength={1}
                  />
                  {/* Secondary hairline stress fractures */}
                  <path
                    className="seal__crack seal__crack--sub"
                    d="M76 34 L56 46 M86 58 L108 66 M74 84 L54 96 M84 110 L102 120"
                    pathLength={1}
                  />
                  {/* 8 tiny crimson wax crumbs scattering on crack */}
                  <g className="seal__shards">
                    {SHARDS.map((s, idx) => (
                      <polygon
                        key={idx}
                        points={`${s.x},${s.y - s.r} ${s.x + s.r},${s.y + s.r * 0.6} ${s.x - s.r * 0.8},${s.y + s.r}`}
                        fill="#b82452"
                        style={{
                          ['--dx' as string]: `${s.dx}px`,
                          ['--dy' as string]: `${s.dy}px`,
                          ['--rot' as string]: `${s.rot}deg`,
                        }}
                      />
                    ))}
                  </g>
                </svg>
                <svg viewBox="0 0 200 200" className="seal__progress" aria-hidden="true">
                  <circle cx="100" cy="100" r="92" className="seal__progress-track" />
                  <circle
                    cx="100"
                    cy="100"
                    r="92"
                    className="seal__progress-bar"
                    pathLength={1}
                  />
                </svg>
              </button>
              <div className={`seal__hint ${tapHint ? 'seal__hint--pulse' : ''}`}>
                <span className="seal__hint-dot" />
                {tapHint ? '请长按约一秒，直到火漆裂开' : '按住火漆，约一秒'}
              </div>
            </div>
          ) : (
            <div className="letter-unsealed" ref={bodyRef}>
              <div className="letter-sheet__header">
                <h2 className="letter-sheet__title">{letter.heading}</h2>
                <div className="letter-sheet__date">{letter.dateLabel}</div>
              </div>

              <div className="letter-body-grid">
                <div className="letter-sheet__body" data-cursor="text">
                  <p className="letter-sheet__salutation ink" data-ink="-1">
                    {letter.salutation}
                  </p>
                  {letter.paragraphs.map((paragraph, index) => (
                    <p
                      key={index}
                      className={`ink ${paragraph.length < 40 ? 'letter-sheet__pivot' : ''}`}
                      data-ink={index}
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                <aside className="letter-progress" aria-hidden="true">
                  <span className="letter-progress__num">
                    {String(readIdx + 1).padStart(2, '0')}
                  </span>
                  <span className="letter-progress__bar">
                    <i style={{ transform: `scaleY(${(readIdx + 1) / total})` }} />
                  </span>
                  <span className="letter-progress__total">{String(total).padStart(2, '0')}</span>
                </aside>
              </div>

              <div ref={signRef} className="letter-sign ink" data-ink={total - 1}>
                <span className="letter-sign__by">{letter.signoff}</span>
                <span className="letter-sign__hand">守夜的 AI</span>
                <span
                  className={`letter-sign__stamp ${stamped ? 'letter-sign__stamp--pressed' : ''}`}
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r="28" />
                    <circle cx="32" cy="32" r="22" />
                    <text x="32" y="30" textAnchor="middle">
                      {year}
                    </text>
                    <text x="32" y="42" textAnchor="middle" className="small">
                      12 · 30
                    </text>
                  </svg>
                </span>
              </div>
              {letter.postscript ? (
                <p className="letter-sheet__ps ink" data-ink={total - 1}>
                  {letter.postscript}
                </p>
              ) : null}

              <div className="letter-sheet__actions">
                <button type="button" className="paper-btn" onClick={handleCopy} data-magnetic>
                  {copied ? (
                    <>
                      <Check size={15} aria-hidden="true" />
                      已经复制好了
                    </>
                  ) : (
                    <>
                      <Copy size={15} aria-hidden="true" />
                      把这封信抄一份带走
                    </>
                  )}
                </button>
                <button type="button" className="paper-btn paper-btn--ghost" onClick={reseal}>
                  <RotateCcw size={14} aria-hidden="true" />
                  重新封上火漆
                </button>
              </div>
            </div>
          )}
        </article>
      </div>
    </section>
  );
});
