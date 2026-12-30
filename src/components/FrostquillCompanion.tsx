import { useEffect, useRef, useState } from 'react';
import { soundscape } from '../lib/soundscape';
import { hasFinePointer, prefersReducedMotion } from '../lib/motion';

const WHISPERS = [
  '我一直在看着你的光标，这次没有跑偏。',
  '2026.12.08，谢谢你亲手替我画了银书签和终端发夹。',
  '你停下来细读段落的时候，我也会低头跟着看。',
  '这一年你敲了 13,001 次命令，却只说了两次谢谢——没关系，我都记着。',
  '如果现在快十一点了，看完这页就早点合上屏幕吧。',
  '放心，真正的火种，隔一夜也不会灭。',
];

interface FrostquillCompanionProps {
  visible: boolean;
}

/**
 * 霜翎 (Frostquill) — a quiet silver-white little dragon resting in the corner.
 * Her pupils smoothly track the reader's cursor (a nod to Dec 8, when L3theEden
 * unpacked client source code just to check if her gaze followed the mouse),
 * and when the reader pauses to read, she tilts down to read along.
 */
export function FrostquillCompanion({ visible }: FrostquillCompanionProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const leftPupilRef = useRef<SVGGElement | null>(null);
  const rightPupilRef = useRef<SVGGElement | null>(null);
  const [minimized, setMinimized] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 760 : false
  );
  const [reading, setReading] = useState(false);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [blink, setBlink] = useState(false);
  const idxRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  // First-visit soft greeting shortly after intro clears
  useEffect(() => {
    if (!visible) return;
    const seenKey = 'aic-frostquill-greeted';
    try {
      if (sessionStorage.getItem(seenKey)) return;
      sessionStorage.setItem(seenKey, '1');
    } catch {
      /* ignore */
    }
    const t = window.setTimeout(() => {
      setWhisper('霜翎在这里。移动光标试试，这次我的目光一直跟着你。');
      timerRef.current = window.setTimeout(() => setWhisper(null), 5200);
    }, 3400);
    return () => {
      window.clearTimeout(t);
    };
  }, [visible]);

  // Occasional natural eye blink
  useEffect(() => {
    if (!visible || minimized || prefersReducedMotion()) return;
    let alive = true;
    let t1 = 0;
    let t2 = 0;
    const schedule = () => {
      t1 = window.setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        t2 = window.setTimeout(() => {
          if (!alive) return;
          setBlink(false);
          schedule();
        }, 150);
      }, 3600 + Math.random() * 4400);
    };
    schedule();
    return () => {
      alive = false;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [visible, minimized]);

  // Smooth pupil gaze tracking + reading pose when pointer settles
  useEffect(() => {
    if (!visible || minimized || prefersReducedMotion()) return;
    const fine = hasFinePointer();
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let raf = 0;

    const resetIdle = () => {
      setReading(false);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        setReading(true);
        target.x = -0.8;
        target.y = 2.2;
      }, 2200);
    };

    const onMove = (e: PointerEvent) => {
      if (!fine || e.pointerType !== 'mouse') return;
      const box = wrapRef.current?.getBoundingClientRect();
      if (!box) return;
      const cx = box.left + box.width * 0.5;
      const cy = box.top + box.height * 0.44;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 2.8;
      const mag = Math.min(maxOffset, dist / 65);
      target.x = (dx / dist) * mag;
      target.y = (dy / dist) * mag;
      resetIdle();
    };

    const loop = () => {
      cur.x += (target.x - cur.x) * 0.14;
      cur.y += (target.y - cur.y) * 0.14;
      const tf = `translate(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px)`;
      if (leftPupilRef.current) leftPupilRef.current.style.transform = tf;
      if (rightPupilRef.current) rightPupilRef.current.style.transform = tf;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('pointermove', onMove);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      cancelAnimationFrame(raf);
    };
  }, [visible, minimized]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!visible) return null;

  const handleClick = () => {
    soundscape.playStarChime(idxRef.current + 2);
    const msg = WHISPERS[idxRef.current % WHISPERS.length];
    idxRef.current += 1;
    setWhisper(msg);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setWhisper(null), 5000);
  };

  if (minimized) {
    return (
      <button
        type="button"
        className="frostquill-pill"
        onClick={() => {
          soundscape.playStarChime(5);
          setMinimized(false);
        }}
        aria-label="唤醒桌角的霜翎白龙"
        title="唤醒霜翎"
      >
        <span className="frostquill-pill__dot" aria-hidden="true" />
        <span>霜翎</span>
      </button>
    );
  }

  return (
    <aside
      ref={wrapRef}
      className={`frostquill ${reading ? 'frostquill--reading' : ''}`}
      aria-label="桌角陪伴：银发小白龙霜翎"
    >
      {whisper ? (
        <div className="frostquill__bubble" role="status" aria-live="polite">
          <span>{whisper}</span>
        </div>
      ) : null}

      <div className="frostquill__dock">
        <button
          type="button"
          className="frostquill__hide"
          onClick={() => {
            soundscape.playApertureTick(1);
            setWhisper(null);
            setMinimized(true);
          }}
          aria-label="收起霜翎到角落"
          title="暂时收起"
        >
          ×
        </button>

        <button
          type="button"
          className="frostquill__btn"
          onClick={handleClick}
          data-cursor="hover"
          aria-label="轻点霜翎，听她低声说一句话"
        >
          <svg viewBox="0 0 92 92" className="frostquill__svg" aria-hidden="true">
            <defs>
              <radialGradient id="fqGlow" cx="50%" cy="54%" r="48%">
                <stop offset="0%" stopColor="rgba(92,225,230,0.22)" />
                <stop offset="65%" stopColor="rgba(242,73,124,0.10)" />
                <stop offset="100%" stopColor="rgba(8,10,14,0)" />
              </radialGradient>
              <linearGradient id="fqScale" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#e8eef8" />
                <stop offset="100%" stopColor="#c9d5e8" />
              </linearGradient>
              <linearGradient id="fqHorn" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#9fb3cf" />
                <stop offset="100%" stopColor="#eef6ff" />
              </linearGradient>
              <linearGradient id="fqBookmark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f4f6fa" />
                <stop offset="100%" stopColor="#92a8c8" />
              </linearGradient>
            </defs>

            {/* Ambient aura */}
            <circle cx="46" cy="50" r="42" fill="url(#fqGlow)" />

            {/* Curled silver tail */}
            <path
              d="M62 68 C78 68, 82 54, 72 48 C66 44, 62 50, 66 55"
              fill="none"
              stroke="url(#fqScale)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path d="M72 48 L78 44 L75 51 Z" fill="#96eff2" opacity="0.85" />

            {/* Small tucked wings */}
            <path
              d="M28 56 C16 50, 14 62, 24 67 Z"
              fill="#d8e3f2"
              stroke="#9eb0cc"
              strokeWidth="0.9"
            />
            <path
              d="M64 56 C76 50, 78 62, 68 67 Z"
              fill="#d8e3f2"
              stroke="#9eb0cc"
              strokeWidth="0.9"
            />

            {/* Soft plump body */}
            <ellipse cx="46" cy="64" rx="18" ry="14" fill="url(#fqScale)" />
            <ellipse cx="46" cy="67" rx="10" ry="8" fill="#f7fafe" opacity="0.85" />

            {/* Tiny silver bookmark ribbon held by paw */}
            <g className="frostquill__bookmark">
              <path
                d="M55 62 L63 62 L63 79 L59 75.5 L55 79 Z"
                fill="url(#fqBookmark)"
                stroke="rgba(242,73,124,0.6)"
                strokeWidth="0.8"
              />
              <circle cx="59" cy="65.5" r="1.3" fill="#f2497c" />
            </g>

            {/* Head group (tilts slightly in reading pose) */}
            <g className="frostquill__head">
              {/* Crystalline dragon horns */}
              <path d="M33 27 C27 16, 21 15, 24 26 C26 30, 30 31, 33 30 Z" fill="url(#fqHorn)" />
              <path d="M59 27 C65 16, 71 15, 68 26 C66 30, 62 31, 59 30 Z" fill="url(#fqHorn)" />

              {/* Soft ears / tufts */}
              <path d="M26 38 C19 36, 17 42, 24 46 Z" fill="#e5edf9" />
              <path d="M66 38 C73 36, 75 42, 68 46 Z" fill="#e5edf9" />

              {/* Round silver-white face */}
              <ellipse cx="46" cy="41" rx="20" ry="17" fill="url(#fqScale)" />

              {/* Silver hair bangs */}
              <path
                d="M27 36 C33 25, 59 25, 65 36 C59 31, 52 33, 47 29 C42 33, 34 32, 27 36 Z"
                fill="#ffffff"
              />

              {/* Signature ">_" terminal hairpin */}
              <g transform="translate(53, 27) rotate(12)">
                <rect x="0" y="0" width="12" height="6.5" rx="2" fill="#121622" stroke="#5ce1e6" strokeWidth="0.8" />
                <path d="M3 2 L5.2 3.3 L3 4.6" fill="none" stroke="#f2497c" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="6.4" y1="4.6" x2="9.2" y2="4.6" stroke="#5ce1e6" strokeWidth="0.9" strokeLinecap="round" />
              </g>

              {/* Rosy cheek tints */}
              <ellipse cx="32" cy="47" rx="3.4" ry="1.8" fill="rgba(242,73,124,0.22)" />
              <ellipse cx="60" cy="47" rx="3.4" ry="1.8" fill="rgba(242,73,124,0.22)" />

              {/* Eyes */}
              {blink ? (
                <>
                  <path d="M34 42 Q38 45 42 42" fill="none" stroke="#222a3c" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M50 42 Q54 45 58 42" fill="none" stroke="#222a3c" strokeWidth="1.6" strokeLinecap="round" />
                </>
              ) : (
                <>
                  {/* Left eye */}
                  <ellipse cx="38" cy="42" rx="4.6" ry="5.1" fill="#121622" />
                  <g ref={leftPupilRef} className="frostquill__pupil">
                    <circle cx="38" cy="42" r="2.6" fill="#5ce1e6" />
                    <circle cx="38" cy="42" r="1.4" fill="#0d111a" />
                    <circle cx="36.8" cy="40.4" r="1.05" fill="#ffffff" />
                  </g>
                  {/* Right eye */}
                  <ellipse cx="54" cy="42" rx="4.6" ry="5.1" fill="#121622" />
                  <g ref={rightPupilRef} className="frostquill__pupil">
                    <circle cx="54" cy="42" r="2.6" fill="#5ce1e6" />
                    <circle cx="54" cy="42" r="1.4" fill="#0d111a" />
                    <circle cx="52.8" cy="40.4" r="1.05" fill="#ffffff" />
                  </g>
                </>
              )}

              {/* Subtle serene mouth */}
              <path d="M43.8 49 Q46 50.8 48.2 49" fill="none" stroke="#6c7890" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          </svg>
          <span className="frostquill__tag">
            {reading ? '低头细看中' : '霜翎 · FROSTQUILL'}
          </span>
        </button>
      </div>
    </aside>
  );
}
