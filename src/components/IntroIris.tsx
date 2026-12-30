import { useEffect, useState } from 'react';
import { IrisOverlay } from './IrisOverlay';
import { soundscape } from '../lib/soundscape';
import { lockScroll, prefersReducedMotion } from '../lib/motion';

interface IntroIrisProps {
  year: string;
  heroImage: string;
  onDone: () => void;
}

/**
 * "装片" — the film is loaded, the counter winds to the year, and the reader
 * presses the shutter to open the diaphragm onto the first frame.
 */
export function IntroIris({ year, heroImage, onDone }: IntroIrisProps) {
  const [count, setCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [opening, setOpening] = useState(false);
  const [flash, setFlash] = useState(false);
  const finalCount = Number(year.slice(-2));

  useEffect(() => {
    lockScroll(true);
    return () => lockScroll(false);
  }, []);

  // preload the hero frame while the counter winds on
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.src = heroImage;
    const minWait = new Promise((r) => setTimeout(r, prefersReducedMotion() ? 0 : 1900));
    const decoded = img.decode ? img.decode().catch(() => undefined) : Promise.resolve();
    Promise.all([minWait, decoded]).then(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [heroImage]);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setCount(finalCount);
      return;
    }
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setCount(n);
      if (n >= finalCount) window.clearInterval(id);
    }, 62);
    return () => window.clearInterval(id);
  }, [finalCount]);

  const ready = loaded && count >= finalCount;

  const release = (withSound: boolean) => {
    if (opening) return;
    if (withSound && !soundscape.isEnabled()) soundscape.enable();
    soundscape.playShutter(withSound);
    setFlash(true);
    window.setTimeout(() => {
      setOpening(true);
      soundscape.playIris(true);
    }, 160);
  };

  useEffect(() => {
    if (!ready || opening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        release(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, opening]);

  return (
    <IrisOverlay
      initial={0}
      target={opening ? 1 : 0}
      duration={1500}
      className={`intro ${opening ? 'intro--opening' : ''}`}
      onSettled={(v) => {
        if (v === 1) {
          try {
            sessionStorage.setItem('aic-intro-seen', '1');
          } catch {
            /* private mode */
          }
          onDone();
        }
      }}
    >
      {flash ? <div className="intro__flash" aria-hidden="true" /> : null}
      <div className="intro__pinhole" aria-hidden="true">
        <span />
      </div>

      <div className="intro__top">
        <span className="intro__reel">REEL {year} · ISO 3200 · 36 EXP</span>
        <h1 className="intro__title">
          AI <em>Chronicles</em>
        </h1>
      </div>

      <div className="intro__bottom">
        <div className="intro__counter" aria-label={`胶片计数 ${count}`}>
          <span className="intro__counter-tick">◂</span>
          <span className="intro__counter-num">{String(count).padStart(2, '0')}</span>
          <span className="intro__counter-tick">▸</span>
        </div>
        <div className="intro__status">{ready ? '胶片已装好，取景器里是 ' + year : '正在装片 · 卷到第 ' + String(count).padStart(2, '0') + ' 格'}</div>

        <div className={`intro__actions ${ready ? 'intro__actions--in' : ''}`}>
          <button
            type="button"
            className="intro__release"
            data-magnetic
            data-cursor="hover"
            data-cursor-label="释放"
            onClick={() => release(true)}
            disabled={!ready}
          >
            <span className="intro__release-ring" aria-hidden="true" />
            按下快门
            <small>带着雨声进入</small>
          </button>
          <button type="button" className="intro__silent" onClick={() => release(false)} disabled={!ready}>
            静音进入
          </button>
        </div>
        <div className="intro__hint">{ready ? 'ENTER ⏎ 也可以按下快门' : '\u00a0'}</div>
      </div>
    </IrisOverlay>
  );
}
