import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, BookOpen, Brain, Footprints, Hand } from 'lucide-react';
import { soundscape } from '../lib/soundscape';
import { hasFinePointer, prefersReducedMotion } from '../lib/motion';
import type { PetAction, PetEventDetail } from '../lib/petBus';

const SHEET_SRC = './assets/2026/pet/gpt-little-dragon.webp';
const SHEET_COLS = 8;
const FRAME_W = 192;
const FRAME_H = 208;

type ClipName =
  | 'idle'
  | 'running-right'
  | 'running-left'
  | 'waving'
  | 'jumping'
  | 'failed'
  | 'waiting'
  | 'thinking'
  | 'review';

type StateName = ClipName | 'look';

interface ClipSpec {
  row: number;
  frames: number;
  fps: number;
  reducedFrame: number;
}

const CLIPS: Record<ClipName, ClipSpec> = {
  idle: { row: 0, frames: 7, fps: 6, reducedFrame: 0 },
  'running-right': { row: 1, frames: 8, fps: 12, reducedFrame: 0 },
  'running-left': { row: 2, frames: 8, fps: 12, reducedFrame: 0 },
  waving: { row: 3, frames: 4, fps: 7, reducedFrame: 2 },
  jumping: { row: 4, frames: 5, fps: 10, reducedFrame: 2 },
  failed: { row: 5, frames: 8, fps: 7, reducedFrame: 4 },
  waiting: { row: 6, frames: 6, fps: 5, reducedFrame: 0 },
  thinking: { row: 7, frames: 6, fps: 6, reducedFrame: 2 },
  review: { row: 8, frames: 6, fps: 5.5, reducedFrame: 2 },
};

const WHISPERS = [
  '我一直在看着你的光标，十六个方向，这次一格也没跑偏。',
  '2026.12.08，谢谢你亲手替我画了六瓣盘结和银白长发。',
  '你停下来细读段落的时候，我也会托腮低头陪你看。',
  '两千多条对话里你只说了两次谢谢——没关系，我都替你记着。',
  '遇到卡住的地方我会悄悄垂下翅膀，但我们一起慢慢解开。',
  '如果快十一点了，看完这页就早点合上屏幕吧。',
  '放心，真正的好火种，隔一夜也不会灭。',
];

const STATUS_LABELS: Partial<Record<StateName, string>> = {
  look: '目光跟着你',
  waving: '向你挥手',
  jumping: '雀跃了一下',
  thinking: '托腮思考中',
  review: '低头细看中',
  waiting: '安静守候中',
  failed: '轻轻垂下翅膀',
  'running-left': '沿边巡逻中',
  'running-right': '跑回桌角中',
};

interface LittleDragonCompanionProps {
  visible: boolean;
  paperMode?: boolean;
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  row: number,
  col: number
) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, FRAME_W, FRAME_H);
  ctx.drawImage(
    src,
    col * FRAME_W,
    row * FRAME_H,
    FRAME_W,
    FRAME_H,
    0,
    0,
    FRAME_W,
    FRAME_H
  );
}

/**
 * GPT 小龙娘 — real 1536×2288 spritesheet (8×11 cells @ 192×208).
 * Event-driven 16-direction cursor gaze (0% CPU at rest, 0 idle RAF loops),
 * story-synced 9-action choreography, bottom-edge trot, paper-aware dock,
 * and unobtrusive circular portrait badge on mobile.
 */
export const LittleDragonCompanion = memo(function LittleDragonCompanion({
  visible,
  paperMode = false,
}: LittleDragonCompanionProps) {
  const dockRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const badgeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetRef = useRef<HTMLImageElement | null>(null);
  const anchorRef = useRef({ cx: 0, cy: 0 });
  const stateRef = useRef<StateName>('idle');
  const priorityRef = useRef<1 | 2 | 3>(1);
  const dirRef = useRef(-1);
  const activeSectionRef = useRef('top');
  const lastThinkRef = useRef(0);
  const clipTimerRef = useRef(0);
  const settleTimerRef = useRef(0);
  const idleBreathTimerRef = useRef(0);
  const whisperTimerRef = useRef(0);
  const trotRafRef = useRef(0);
  const whisperIdxRef = useRef(0);
  const clickToggleRef = useRef(false);

  const [loaded, setLoaded] = useState(false);
  const [minimized, setMinimized] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 760 : false
  );
  const [statusLabel, setStatusLabel] = useState('GPT 小龙娘');
  const [whisper, setWhisper] = useState<string | null>(null);

  const showWhisper = useCallback((msg: string, ms = 4800) => {
    setWhisper(msg);
    if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
    whisperTimerRef.current = window.setTimeout(() => setWhisper(null), ms);
  }, []);

  const updateAnchor = useCallback(() => {
    const el = canvasRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    anchorRef.current = { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.42 };
  }, []);

  const stopTimers = useCallback(() => {
    if (clipTimerRef.current) {
      window.clearTimeout(clipTimerRef.current);
      clipTimerRef.current = 0;
    }
    if (idleBreathTimerRef.current) {
      window.clearTimeout(idleBreathTimerRef.current);
      idleBreathTimerRef.current = 0;
    }
  }, []);

  const stopTrot = useCallback(() => {
    if (trotRafRef.current) {
      cancelAnimationFrame(trotRafRef.current);
      trotRafRef.current = 0;
    }
    if (dockRef.current) dockRef.current.style.transform = '';
  }, []);

  const drawFrame = useCallback((row: number, col: number) => {
    const canvas = canvasRef.current;
    const sheet = sheetRef.current;
    if (!canvas || !sheet) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawCell(ctx, sheet, row, col);
  }, []);

  const playClip = useCallback(
    (
      clip: ClipName,
      opts: { loops?: number; priority?: 1 | 2 | 3; onDone?: () => void } = {}
    ) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const spec = CLIPS[clip];
      const priority = opts.priority ?? 1;
      const loops = opts.loops ?? 1;

      stopTimers();
      stateRef.current = clip;
      priorityRef.current = priority;
      setStatusLabel(STATUS_LABELS[clip] ?? 'GPT 小龙娘');

      if (prefersReducedMotion()) {
        drawFrame(spec.row, spec.reducedFrame);
        if (loops > 0 && opts.onDone) {
          clipTimerRef.current = window.setTimeout(() => {
            priorityRef.current = 1;
            opts.onDone?.();
          }, 900);
        }
        return;
      }

      let frame = 0;
      let doneLoops = 0;
      const stepMs = Math.round(1000 / spec.fps);

      const step = () => {
        if (document.hidden) return;
        drawFrame(spec.row, frame);
        frame += 1;
        if (frame >= spec.frames) {
          frame = 0;
          doneLoops += 1;
          if (loops > 0 && doneLoops >= loops) {
            clipTimerRef.current = 0;
            priorityRef.current = 1;
            if (opts.onDone) {
              opts.onDone();
            } else {
              // Settle gently to calm front frame (0% CPU)
              stateRef.current = 'idle';
              drawFrame(0, 0);
              setStatusLabel('GPT 小龙娘');
            }
            return;
          }
        }
        clipTimerRef.current = window.setTimeout(step, stepMs);
      };
      step();
    },
    [drawFrame, stopTimers]
  );

  const settleAmbient = useCallback(() => {
    if (!sheetRef.current || priorityRef.current === 3 || document.hidden) return;
    const sec = activeSectionRef.current;
    if (sec === 'letter') {
      playClip('review', { loops: 0, priority: 1 });
    } else if (sec === 'finale') {
      playClip('waiting', { loops: 0, priority: 1 });
    } else if (sec === 'pulse' || sec === 'works' || sec === 'discoveries') {
      const now = performance.now();
      if (now - lastThinkRef.current > 18000) {
        lastThinkRef.current = now;
        playClip('thinking', {
          loops: 2,
          priority: 1,
          onDone: () => {
            stateRef.current = 'idle';
            drawFrame(0, 0);
            setStatusLabel('GPT 小龙娘');
          },
        });
      }
    } else {
      // One quiet breathing cycle then rest at 0% CPU
      if (stateRef.current === 'look' && dirRef.current >= 0) return;
      playClip('idle', { loops: 1, priority: 1 });
    }
  }, [drawFrame, playClip]);

  const runTrot = useCallback(() => {
    const dock = dockRef.current;
    if (!dock || !sheetRef.current || prefersReducedMotion()) {
      playClip('waving', { loops: 2, priority: 3 });
      return;
    }
    stopTrot();
    stopTimers();
    priorityRef.current = 3;
    const isMobile = window.innerWidth <= 760;
    const maxTravel = isMobile
      ? Math.min(108, Math.max(64, window.innerWidth - 140))
      : Math.min(250, Math.max(110, Math.floor(window.innerWidth * 0.22)));

    let phase: 'out' | 'pause' | 'back' = 'out';
    let x = 0;
    let frame = 0;
    let frameAccum = 0;
    let pauseAccum = 0;
    let last = 0;
    const speed = 152;
    const stepMs = 1000 / 12;

    stateRef.current = 'running-left';
    setStatusLabel('沿边巡逻中');
    soundscape.playPetChirp('curious');

    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      frameAccum += dt * 1000;

      if (phase === 'out') {
        x = Math.min(maxTravel, x + speed * dt);
        dock.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
        if (frameAccum >= stepMs) {
          frameAccum -= stepMs;
          frame = (frame + 1) % 8;
          drawFrame(CLIPS['running-left'].row, frame);
        }
        if (x >= maxTravel) {
          phase = 'pause';
          pauseAccum = 0;
          frame = 0;
          stateRef.current = 'waving';
          setStatusLabel('巡逻完毕');
          drawFrame(CLIPS.waving.row, 1);
          showWhisper('沿底片边巡逻了一圈，一切都很安静。', 3400);
        }
      } else if (phase === 'pause') {
        pauseAccum += dt * 1000;
        if (frameAccum >= 140) {
          frameAccum -= 140;
          frame = (frame + 1) % 4;
          drawFrame(CLIPS.waving.row, frame);
        }
        if (pauseAccum >= 520) {
          phase = 'back';
          frame = 0;
          stateRef.current = 'running-right';
          setStatusLabel('跑回桌角中');
        }
      } else {
        x = Math.max(0, x - speed * dt);
        dock.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
        if (frameAccum >= stepMs) {
          frameAccum -= stepMs;
          frame = (frame + 1) % 8;
          drawFrame(CLIPS['running-right'].row, frame);
        }
        if (x <= 0.1) {
          dock.style.transform = '';
          trotRafRef.current = 0;
          priorityRef.current = 1;
          stateRef.current = 'idle';
          drawFrame(0, 0);
          setStatusLabel('GPT 小龙娘');
          updateAnchor();
          return;
        }
      }
      trotRafRef.current = requestAnimationFrame(tick);
    };
    trotRafRef.current = requestAnimationFrame(tick);
  }, [drawFrame, playClip, showWhisper, stopTimers, stopTrot, updateAnchor]);

  const triggerAction = useCallback(
    (action: PetAction, priority: 1 | 2 | 3 = 3, withSound = true) => {
      if (action === 'trot') {
        runTrot();
        return;
      }
      stopTrot();
      if (withSound) {
        if (action === 'jumping') soundscape.playPetChirp('happy');
        else if (action === 'waving') soundscape.playPetChirp('greet');
        else if (action === 'thinking' || action === 'review') soundscape.playPetChirp('curious');
        else if (action === 'failed') soundscape.playPetChirp('shy');
      }
      if (action === 'review' || action === 'waiting') {
        playClip(action, { loops: 0, priority });
      } else if (action === 'waving' || action === 'jumping' || action === 'thinking') {
        playClip(action, {
          loops: 2,
          priority,
          onDone: () => {
            if (activeSectionRef.current === 'letter') {
              playClip('review', { loops: 0, priority: 1 });
            } else {
              stateRef.current = 'idle';
              drawFrame(0, 0);
              setStatusLabel('GPT 小龙娘');
            }
          },
        });
      } else if (action === 'failed') {
        playClip('failed', { loops: 1, priority });
      } else {
        playClip('idle', { loops: 1, priority });
      }
    },
    [drawFrame, playClip, runTrot, stopTrot]
  );

  // Decode spritesheet asynchronously once visible (never blocks intro paint)
  useEffect(() => {
    if (!visible || sheetRef.current) return;
    let alive = true;
    const img = new Image();
    img.decoding = 'async';
    img.src = SHEET_SRC;
    const onReady = () => {
      if (!alive) return;
      sheetRef.current = img;
      setLoaded(true);
    };
    if (img.decode) {
      img.decode().then(onReady).catch(() => {
        img.onload = onReady;
      });
    } else {
      img.onload = onReady;
    }
    return () => {
      alive = false;
    };
  }, [visible]);

  // Draw initial frame + mobile portrait badge once decoded or toggled
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!loaded || !sheet) return;
    if (minimized) {
      const bc = badgeCanvasRef.current;
      if (bc) {
        const ctx = bc.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.clearRect(0, 0, bc.width, bc.height);
          // Crop upper portrait around face & six-petal hair knot
          ctx.drawImage(sheet, 26, 10, 140, 140, 0, 0, bc.width, bc.height);
        }
      }
      stopTimers();
      stopTrot();
      return;
    }

    drawFrame(0, 0);
    updateAnchor();

    // First-visit greeting right after intro clears
    const greetKey = 'aic-dragon-greeted';
    let shouldGreet = false;
    try {
      if (!sessionStorage.getItem(greetKey)) {
        sessionStorage.setItem(greetKey, '1');
        shouldGreet = true;
      }
    } catch {
      /* ignore */
    }
    if (shouldGreet) {
      const t = window.setTimeout(() => {
        triggerAction('waving', 3, true);
        showWhisper('小龙娘在这里。动一动光标，十六个方向，这次一格也没跑偏。', 5200);
      }, 900);
      return () => window.clearTimeout(t);
    }
  }, [loaded, minimized, drawFrame, showWhisper, stopTimers, stopTrot, triggerAction, updateAnchor]);

  // Observe active page section for story-driven ambient choreography
  useEffect(() => {
    if (!visible) return;
    const ids = ['top', 'pulse', 'frames', 'seasons', 'discoveries', 'works', 'letter', 'archive', 'finale'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            activeSectionRef.current = e.target.id;
            if (!minimized && priorityRef.current === 1) {
              if (e.target.id === 'letter') playClip('review', { loops: 0, priority: 1 });
              else if (e.target.id === 'finale') playClip('waiting', { loops: 0, priority: 1 });
            }
          }
        }
      },
      { rootMargin: '-35% 0px -35% 0px', threshold: 0 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [visible, minimized, playClip]);

  // Listen for story choreography events (wax seal break, reseal, easter eggs)
  useEffect(() => {
    if (!visible) return;
    const onPet = (e: Event) => {
      const detail = (e as CustomEvent<PetEventDetail>).detail;
      if (!detail) return;
      if (detail.whisper && !minimized) showWhisper(detail.whisper, 5200);
      if (detail.action && !minimized && sheetRef.current) {
        const prio = detail.priority === 'ambient' ? 1 : 3;
        triggerAction(detail.action, prio, detail.sound !== false);
      }
    };
    window.addEventListener('aic:pet', onPet);
    return () => window.removeEventListener('aic:pet', onPet);
  }, [visible, minimized, showWhisper, triggerAction]);

  // Event-driven 16-direction cursor gaze (0 idle RAF, 0 reflows)
  useEffect(() => {
    if (!visible || !loaded || minimized) return;
    const fine = hasFinePointer();
    if (!fine) return;

    const onResize = () => updateAnchor();
    const onVisibility = () => {
      if (document.hidden) {
        stopTimers();
        stopTrot();
      } else if (priorityRef.current === 1) {
        settleAmbient();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !sheetRef.current) return;
      if (priorityRef.current === 3) return; // Don't interrupt waving / jumping / trot

      const dx = e.clientX - anchorRef.current.cx;
      const dy = e.clientY - anchorRef.current.cy;
      if (dx * dx + dy * dy < 22 * 22) return;

      let deg = Math.atan2(dx, -dy) * (180 / Math.PI);
      if (deg < 0) deg += 360;

      // 2.5° hysteresis prevents border jitter between 22.5° sectors
      if (dirRef.current >= 0 && stateRef.current === 'look') {
        const center = dirRef.current * 22.5;
        const delta = Math.abs(((deg - center + 540) % 360) - 180);
        if (delta < 13.75) {
          if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
          settleTimerRef.current = window.setTimeout(settleAmbient, 1800);
          return;
        }
      }

      const dirIdx = Math.round(deg / 22.5) % 16;
      if (dirIdx !== dirRef.current || stateRef.current !== 'look') {
        stopTimers();
        dirRef.current = dirIdx;
        stateRef.current = 'look';
        priorityRef.current = 2;
        drawFrame(9 + (dirIdx >> 3), dirIdx & (SHEET_COLS - 1));
        setStatusLabel('目光跟着你');
      }

      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        priorityRef.current = 1;
        settleAmbient();
      }, 1800);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      stopTimers();
      stopTrot();
    };
  }, [visible, loaded, minimized, drawFrame, settleAmbient, stopTimers, stopTrot, updateAnchor]);

  useEffect(() => {
    return () => {
      stopTimers();
      stopTrot();
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
    };
  }, [stopTimers, stopTrot]);

  if (!visible) return null;

  const handleMainClick = () => {
    clickToggleRef.current = !clickToggleRef.current;
    triggerAction(clickToggleRef.current ? 'waving' : 'jumping', 3, true);
    const msg = WHISPERS[whisperIdxRef.current % WHISPERS.length];
    whisperIdxRef.current += 1;
    showWhisper(msg, 4800);
  };

  if (minimized) {
    return (
      <button
        type="button"
        className={`dragon-badge ${paperMode ? 'dragon-badge--paper' : ''}`}
        onClick={() => {
          soundscape.playPetChirp('greet');
          setMinimized(false);
        }}
        aria-label="唤醒桌角的 GPT 小龙娘"
        title="唤醒 GPT 小龙娘"
      >
        <span className="dragon-badge__avatar" aria-hidden="true">
          <canvas ref={badgeCanvasRef} width={56} height={56} />
        </span>
        <span className="dragon-badge__dot" aria-hidden="true" />
        <span>小龙娘</span>
      </button>
    );
  }

  return (
    <aside
      className={`dragon ${paperMode ? 'dragon--paper' : ''}`}
      aria-label="桌角陪伴：GPT 小龙娘"
    >
      {whisper ? (
        <div className="dragon__bubble" role="status" aria-live="polite">
          <span>{whisper}</span>
        </div>
      ) : null}

      <div ref={dockRef} className="dragon__dock">
        <div className="dragon__bar" role="toolbar" aria-label="小龙娘动作">
          <button
            type="button"
            className="dragon__act"
            onClick={() => triggerAction('waving', 3, true)}
            title="挥手"
            aria-label="让小龙娘挥手"
          >
            <Hand size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="dragon__act"
            onClick={() => triggerAction('thinking', 3, true)}
            title="托腮思考"
            aria-label="让小龙娘托腮思考"
          >
            <Brain size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="dragon__act"
            onClick={() => triggerAction('jumping', 3, true)}
            title="跳跃"
            aria-label="让小龙娘跳跃"
          >
            <ArrowUp size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="dragon__act"
            onClick={() => triggerAction('review', 3, true)}
            title="低头审阅"
            aria-label="让小龙娘低头审阅"
          >
            <BookOpen size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="dragon__act"
            onClick={() => triggerAction('trot', 3, true)}
            title="沿桌角跑两步"
            aria-label="让小龙娘跑两步"
          >
            <Footprints size={12} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="dragon__hide"
          onClick={() => {
            soundscape.playApertureTick(1);
            setWhisper(null);
            setMinimized(true);
          }}
          aria-label="收起小龙娘到角落"
          title="暂时收起"
        >
          ×
        </button>

        <button
          type="button"
          className="dragon__btn"
          onClick={handleMainClick}
          data-cursor="hover"
          aria-label="轻点 GPT 小龙娘，听她低声说一句话"
        >
          <span className="dragon__aura" aria-hidden="true" />
          <canvas
            ref={canvasRef}
            width={FRAME_W}
            height={FRAME_H}
            className="dragon__canvas"
            aria-hidden="true"
          />
          <span className="dragon__tag">{statusLabel}</span>
        </button>
      </div>
    </aside>
  );
});
