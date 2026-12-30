import { memo, useEffect, useRef, useState } from 'react';
import { Aperture, Moon, Music, RotateCcw } from 'lucide-react';
import { IrisOverlay } from './IrisOverlay';
import { soundscape } from '../lib/soundscape';
import { lockScroll, scrollToTarget } from '../lib/motion';
import { useReveal } from '../hooks/useReveal';

interface NightCurtainProps {
  year: string;
  soundOn: boolean;
  onReplayIntro: () => void;
}

function getTimeMessage(now: Date) {
  const h = now.getHours();
  const hh = String(h).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const timeStr = `${hh}:${mm}:${ss}`;

  if (h >= 5 && h <= 7) {
    return {
      timeStr,
      badge: 'UNRECORDED DAWN · 清晨留白',
      headline: '你走进了数据里从未出现过的时刻',
      copy: `此刻是清晨 ${hh}:${mm}。整个 2026 年的 365 天里，05:00 至 07:59 是一段彻底的零次留白——很高兴在这片难得的晨光里见到你。`,
    };
  }
  if (h === 23 || h <= 4) {
    return {
      timeStr,
      badge: 'NIGHTWATCH PEAK · 守夜时刻',
      headline: '窗灯最亮的时候，也别忘了合上屏幕',
      copy: `此刻已是 ${hh}:${mm}，正是今年灯火最盛的守夜窗口。这一年你做得很扎实，今晚不必赶赴下一座山，把台灯拧暗一点吧。`,
    };
  }
  if (h >= 19 && h <= 22) {
    return {
      timeStr,
      badge: 'TWILIGHT HIGHWAY · 暮色初沉',
      headline: '暮色漫上湿黑路面，今年快要走到最后一格',
      copy: `此刻是 ${hh}:${mm}。在十一点的波峰到来之前，不妨慢下来，让这一整年的火光在眼前安静落定。`,
    };
  }
  return {
    timeStr,
    badge: 'DAYLIGHT STILL · 白昼片刻',
    headline: '白昼里回看夜色，底片上的纹路会更清',
    copy: `此刻是 ${hh}:${mm}。那些在深夜写下、推演与验证过的念头，在日光下依然稳稳地站着。`,
  };
}

function getCountdownTo2027(now: Date): string | null {
  const target = new Date('2027-01-01T00:00:00+08:00').getTime();
  const diff = target - now.getTime();
  if (diff <= 0 || diff > 1000 * 60 * 60 * 24 * 60) return null;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return `距离 2027 年下一卷未曝光底片，还有 ${days} 天 ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const NightCurtain = memo(function NightCurtain({
  year,
  soundOn,
  onReplayIntro,
}: NightCurtainProps) {
  const { ref, visible } = useReveal();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [curtainPhase, setCurtainPhase] = useState<'idle' | 'closing' | 'closed' | 'opening'>(
    'idle'
  );

  // Only tick the 1-second clock when Finale or Goodnight curtain is actually on screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView && curtainPhase === 'idle') return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [inView, curtainPhase]);

  useEffect(() => {
    const locked = curtainPhase === 'closing' || curtainPhase === 'closed';
    lockScroll(locked);
    return () => lockScroll(false);
  }, [curtainPhase]);

  const msg = getTimeMessage(now);
  const countdown = getCountdownTo2027(now);

  const closeShutter = () => {
    if (curtainPhase !== 'idle') return;
    // Respect silent mode if user explicitly muted / entered silently
    if (soundscape.isEnabled()) soundscape.playIris(false);
    setCurtainPhase('closing');
  };

  const reopenShutter = () => {
    if (curtainPhase !== 'closed') return;
    if (soundscape.isEnabled()) soundscape.playIris(true);
    setCurtainPhase('opening');
  };

  return (
    <>
      <section id="finale" ref={sectionRef} className="section-block finale">
        <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
          <div className="finale__card">
            <div className="finale__beam" aria-hidden="true" />
            <div className="finale__badge">
              <span className="finale__dot" aria-hidden="true" />
              <span>{msg.badge}</span>
            </div>

            <div className="finale__clock tabular" aria-label={`当前时间 ${msg.timeStr}`}>
              {msg.timeStr}
            </div>

            <h2 className="finale__title">{msg.headline}</h2>
            <p className="finale__copy">{msg.copy}</p>

            {countdown ? <p className="finale__countdown mono">{countdown}</p> : null}

            <div className="finale__actions">
              <button
                type="button"
                className="shutter-btn"
                data-magnetic
                data-cursor="hover"
                data-cursor-label="晚安"
                onClick={closeShutter}
              >
                <span className="shutter-btn__shine" aria-hidden="true" />
                <Moon size={17} aria-hidden="true" />
                合上快门，道一声晚安
              </button>

              <button
                type="button"
                className="ghost-link"
                data-magnetic
                onClick={() => {
                  scrollToTarget(0, 0);
                  window.setTimeout(() => onReplayIntro(), 450);
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                重新装片回看 {year}
              </button>
            </div>
          </div>
        </div>
      </section>

      {curtainPhase !== 'idle' ? (
        <IrisOverlay
          initial={curtainPhase === 'closing' ? 1 : 0}
          target={curtainPhase === 'opening' ? 1 : 0}
          duration={1400}
          className={`goodnight ${curtainPhase === 'closed' ? 'goodnight--shown' : ''}`}
          onSettled={(val) => {
            if (val === 0 && curtainPhase === 'closing') {
              setCurtainPhase('closed');
              soundscape.playMusicBox();
            } else if (val === 1 && curtainPhase === 'opening') {
              setCurtainPhase('idle');
            }
          }}
        >
          <div className="goodnight__inner">
            <span className="goodnight__star" aria-hidden="true" />
            <div className="goodnight__time mono">{msg.timeStr}</div>
            <h2 className="goodnight__title">晚安，L3theEden</h2>
            <p className="goodnight__note">
              {year} 年的底片已经安稳收进暗盒。真正的好火种，隔一夜也不会灭。
            </p>
            <div className="goodnight__actions">
              <button
                type="button"
                className="intro__release"
                data-magnetic
                onClick={reopenShutter}
              >
                <Aperture size={16} aria-hidden="true" />
                再次推开取景器
              </button>
              {!soundOn ? (
                <button
                  type="button"
                  className="intro__silent"
                  onClick={() => {
                    soundscape.enable();
                    window.setTimeout(() => soundscape.playMusicBox(), 160);
                  }}
                >
                  <Music size={14} aria-hidden="true" style={{ marginRight: 6, verticalAlign: -2 }} />
                  播放晚安八音盒
                </button>
              ) : null}
              <button
                type="button"
                className="intro__silent"
                onClick={() => {
                  setCurtainPhase('idle');
                  scrollToTarget(0, 0);
                  onReplayIntro();
                }}
              >
                重新装片
              </button>
            </div>
          </div>
        </IrisOverlay>
      ) : null}
    </>
  );
});
