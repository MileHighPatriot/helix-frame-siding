"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArrowLeftRight, Pause, Play, Repeat, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { between, phases, type Construction } from "./construction";
import styles from "./build.module.css";

const duration = 38000;
const revealHold = 4000;

function timecode(progress: number) {
  const seconds = Math.floor(progress * duration / 100000);
  return "00:" + String(seconds).padStart(2, "0");
}

function FilmTitles({ p }: { p: number }) {
  // The intertitles follow the playhead so they also dissolve in reverse.
  const title = 1 - between(p, 8, 13);
  const shots = [
    [18, 29, "01", "The footprint."],
    [31, 40, "02", "The first wall."],
    [53, 64, "03", "The roofline."],
    [70, 81, "04", "The envelope."],
    [88, 99, "05", "Home."],
  ] as const;
  const shot = shots.find(([start, end]) => p > start && p < end);
  return (
    <div className={styles.picture} aria-hidden>
      {title > 0 && (
        <div className={styles.title} style={{ opacity: title, transform: `translateY(${-p * 0.65}px)` }}>
          <span>Denver, Colorado &nbsp; / &nbsp; A concept film</span>
          <strong>Blueprint<br /><em>to Reality.</em></strong>
        </div>
      )}
      {shot && (
        <div className={styles.sceneTitle} style={{ opacity: between(p, shot[0], shot[0] + 1.8) * (1 - between(p, shot[1] - 1.8, shot[1])) }}>
          <span>Study &nbsp; {shot[2]}</span>
          <strong>{shot[3]}</strong>
        </div>
      )}
    </div>
  );
}

export function BuildTimeline({ build, calm, active, cutaway, onComplete }: {
  build: Construction;
  calm: boolean;
  active: boolean;
  cutaway: boolean;
  onComplete: (complete: boolean) => void;
}) {
  const [progress, setProgress] = useState(build.progress);
  const [restart, setRestart] = useState(0);
  const dock = useRef<HTMLDivElement>(null);
  const [loop, setLoop] = useState(!calm);
  const score = useRef<HTMLAudioElement>(null);
  const [sound, setSound] = useState(false);
  const [direction, setDirection] = useState(1);
  const [playing, setPlaying] = useState(!calm);
  const [destination, setDestination] = useState<number | null>(null);
  const phase = phases.findLastIndex((item) => progress >= item.start);
  const current = phases[phase];

  // Sound is opt-in. Reversing and jumping to a chapter are silent edits.
  const audible = playing && active && direction === 1 && destination === null && progress < 100;
  useEffect(() => {
    const player = score.current;
    if (!sound || !audible || !player) return;
    const sync = () => {
      if (document.hidden) {
        player.pause();
        return;
      }
      player.currentTime = build.progress * duration / 100000;
      void player.play().catch((error) => {
        if (error.name !== "AbortError") setSound(false);
      });
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      player.pause();
    };
  }, [build, sound, audible, restart]);

  function draw(value: number) {
    const player = score.current;
    const seconds = value * duration / 100000;
    if (sound && audible && player && !player.paused && !player.seeking && Math.abs(player.currentTime - seconds) > 0.24) {
      player.currentTime = seconds;
    }
    if ((build.progress === 100) !== (value === 100)) {
      onComplete(value === 100);
    }
    build.seek(value);
    setProgress(value);
  }

  function seek(target: number) {
    setPlaying(false);
    setDestination(null);
    draw(target);
  }

  // A visitor may turn motion reduction on while the film is playing.
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      if (!preference.matches) return;
      setLoop(false);
      setPlaying(false);
      setDestination(null);
    };
    preference.addEventListener("change", stop);
    return () => preference.removeEventListener("change", stop);
  }, []);

  // Let visitors explore the finished model without a replay interrupting them.
  const holding = playing && direction === 1 && progress === 100;
  useEffect(() => {
    const controls = dock.current;
    const stage = controls?.parentElement;
    if (!holding || !stage) return;
    const inspect = (event: Event) => {
      if (event.target instanceof Node && !controls.contains(event.target)) setPlaying(false);
    };
    const events = ["pointerdown", "wheel", "focusin", "click"];
    events.forEach((type) => stage.addEventListener(type, inspect, true));
    return () => events.forEach((type) => stage.removeEventListener(type, inspect, true));
  }, [holding]);

  const renderFrame = useEffectEvent(draw);
  useEffect(() => {
    if (!active || (!playing && destination === null)) return;
    const from = build.progress;
    let last = 0;
    let elapsed = 0;
    let frame: number;
    function tick(now: number) {
      const dt = last && !document.hidden ? Math.min(now - last, 500) : 0;
      last = now;
      elapsed += dt;
      if (destination !== null) {
        const t = between(elapsed, 0, 650);
        renderFrame(t === 1 ? destination : from + (destination - from) * t);
        if (t === 1) {
          setDestination(null);
          return;
        }
      } else {
        const next = Math.min(100, Math.max(0, from + direction * elapsed * 100 / duration));
        if (next !== build.progress) renderFrame(next);
        if (direction > 0 && next === 100 && loop) {
          if (elapsed >= (100 - from) * duration / 100 + revealHold) {
            renderFrame(0);
            setRestart((n) => n + 1);
            return;
          }
        } else if (direction > 0 ? next === 100 : next === 0) {
          setPlaying(false);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [build, playing, direction, destination, active, restart, loop]);

  function play(dir: number) {
    setDestination(null);
    if (dir === 1 && progress === 100) draw(0);
    if (dir === -1 && progress === 0) draw(100);
    setDirection(dir);
    setPlaying(true);
  }

  const moving = playing || destination !== null;
  const detail = holding ? "Replaying shortly. Interact with the house to stay here."
    : progress < 100 ? current.detail : cutaway
    ? "Drag the divider to compare framing and finishes."
    : "Choose Cutaway to see the frame beneath your finishes.";
  const action = moving ? "Pause" : direction < 0 ? "Play backwards" : "Play";
  return (
    <>
    <FilmTitles p={progress} />
    <div ref={dock} className={styles.dock} role="group" aria-label="Construction timeline">
      <audio ref={score} preload="none" src="/blueprint.m4a" />
      <div className="flex items-center gap-1">
        <button data-play type="button" aria-label={action} title={action} className={styles.play}
          onClick={() => moving ? seek(progress) : play(direction)}>
          {moving ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className={direction < 0 ? "rotate-180" : ""} />}
        </button>
        <button type="button" aria-label="Restart" title="Restart" onClick={() => {
          seek(calm ? phases[0].focus : 0);
          setRestart((n) => n + 1);
          setDirection(1);
          setPlaying(!calm);
        }}><RotateCcw size={16} /></button>
        <button type="button" aria-label="Reverse playback" aria-pressed={direction < 0} title="Reverse playback"
          onClick={() => play(progress === 100 ? -1 : -direction)}>
          <ArrowLeftRight size={16} />
        </button>
        <button type="button" aria-label="Loop film" aria-pressed={loop}
          title={loop ? "Turn off loop" : "Loop film"} onClick={() => setLoop(!loop)}>
          <Repeat size={16} />
        </button>
        <button type="button" aria-label="Film sound" aria-pressed={sound}
          title={sound ? "Mute film" : "Enable sound for forward playback"} onClick={() => setSound(!sound)}>
          {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>
        <div className="ml-2 border-l border-white/20 pl-3">
          <div className="flex items-center gap-2" aria-live="polite">
            <span className="font-mono text-[11px] text-[#f5a474]">0{phase + 1}</span>
            <span className="font-heading text-xl leading-tight">{current.name}</span>
          </div>
          <p className={styles.detail}>{detail}</p>
        </div>
        <span className={styles.clock}>{timecode(progress)}<span className={styles.total}> / 00:38</span></span>
      </div>
      <div className="relative mt-1">
        <div className={styles.track}>
          <div style={{ width: progress + "%" }} />
          {phases.slice(1).map(({ start }) => <i key={start} style={{ left: start + "%" }} />)}
        </div>
        <input className={styles.range} aria-label="Construction progress" aria-valuetext={current.name + ", " + Math.floor(progress) + "%"}
          type="range" min="0" max="100" step="0.1" value={progress} onChange={(e) => seek(e.target.valueAsNumber)} />
      </div>
      <div className={styles.phases}>
        {phases.map(({ name, focus }, i) => (
          <button key={name} type="button" aria-current={phase === i ? "step" : undefined}
            onClick={() => {
              setDirection(1);
              if (calm) return seek(focus);
              setPlaying(false);
              setDestination(focus);
            }}>{name}</button>
        ))}
      </div>
    </div>
    </>
  );
}

/** Keep a single SVG leader attached to the projected location as the camera moves. */
export function PartNote({ build }: { build: Construction }) {
  const note = useRef<SVGSVGElement>(null);
  const pin = useRef<SVGCircleElement>(null);
  const line = useRef<SVGPathElement>(null);
  const caption = useRef<SVGTextElement>(null);
  useEffect(() => {
    build.annotate((x, y, label, opacity) => {
      if (!note.current || !pin.current || !line.current || !caption.current) return;
      note.current.style.opacity = String(opacity);
      if (!opacity) return;
      if (caption.current.textContent !== label) caption.current.textContent = label;
      const top = y < 145 ? y + 54 : y - 40;
      pin.current.setAttribute("cx", String(x));
      pin.current.setAttribute("cy", String(y));
      line.current.setAttribute("d", `M 30 ${top} H ${x - Math.abs(top - y)} L ${x} ${y}`);
      caption.current.setAttribute("y", x === 0 ? "94%" : String(top - 10));
    });
    return () => build.annotate();
  }, [build]);
  return (
    <svg ref={note} aria-hidden className={styles.note}>
      <path ref={line} stroke="#f8cbac" fill="none" />
      <circle ref={pin} r="4" fill="#d06a3a" stroke="#fff3e3" strokeWidth="1.5" />
      <text ref={caption} x="30" fill="#fff3e3" />
    </svg>
  );
}

export function Cutaway({ build }: { build: Construction }) {
  const [position, setPosition] = useState(58);
  const guide = useRef<HTMLDivElement>(null);
  function move(value: number) {
    setPosition(value);
    build.cut(value / 100);
  }
  useEffect(() => {
    build.cut(0.58);
    return () => build.cut(null);
  }, [build]);
  return (
    <div ref={guide} className={styles.cut}>
      <div style={{ left: position + "%" }}>
        <button type="button" role="slider" aria-label="Framing cutaway" aria-valuemin={0} aria-valuemax={100} aria-valuenow={position}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const rect = guide.current!.getBoundingClientRect();
            move(Math.max(0, Math.min(100, Math.round(100 * (e.clientX - rect.left) / rect.width))));
          }}
          onKeyDown={(e) => {
            const targets: Record<string, number> = {
              ArrowLeft: position - 2, ArrowRight: position + 2, ArrowDown: position - 2, ArrowUp: position + 2,
              Home: 0, End: 100,
            };
            if (!(e.key in targets)) return;
            e.preventDefault();
            move(Math.max(0, Math.min(100, targets[e.key])));
          }}>
          <ArrowLeftRight size={18} />
        </button>
      </div>
    </div>
  );
}
