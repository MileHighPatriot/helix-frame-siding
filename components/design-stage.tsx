"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowUpRight, Camera, Maximize2, Minimize2, Minus, Moon, Move3d, Play, Plus, RotateCcw, Sun, Sunset } from "lucide-react";
import { stageLights, stageViews, type LightId, type StageApi } from "@/components/studio/views";
import type { ServiceSlug } from "@/lib/content-types";
import type { Selection } from "@/lib/scenes";
import { BuildTimeline, Cutaway, PartNote } from "./studio/build-timeline";
import { Construction, phases } from "./studio/construction";
import styles from "./studio/build.module.css";
import { cn } from "cn";

const StageCanvas = dynamic(() => import("@/components/studio/stage-canvas"), { ssr: false });

let webglSupport: boolean | undefined;
function detectWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}
const noop = () => () => {};

class StageBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function launchFilm() {
  if (!detectWebGL()) return null;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return new Construction(calm ? phases[0].focus : 0);
}

export function ConstructionButton({ start }: { start: (build: Construction) => void }) {
  const webgl = useSyncExternalStore(noop, detectWebGL, () => undefined);
  if (!webgl) return null;
  return (
    <button type="button" onClick={() => {
      const film = launchFilm();
      if (film) start(film);
    }}
      className="flex w-fit items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
      <Play size={14} fill="currentColor" aria-hidden /> Blueprint to Reality
    </button>
  );
}

export function DesignStage({
  service,
  selection,
  interactive = true,
  controls = true,
  build,
  closeBuild,
  className,
}: {
  service: ServiceSlug;
  selection: Selection;
  interactive?: boolean;
  controls?: boolean;
  build?: Construction | null;
  closeBuild?: () => void;
  className?: string;
}) {
  const webgl = useSyncExternalStore(noop, detectWebGL, () => undefined);
  const views = stageViews[service];
  const [viewId, setViewId] = useState(views[0].id);
  const [ready, setReady] = useState(false);
  const [selectedLight, setLight] = useState<LightId>();
  const light = selectedLight ?? (build ? "dusk" : "noon");
  const [touched, setTouched] = useState(false);
  const [seen, setSeen] = useState(false);
  const [calm, setCalm] = useState(true);
  const [full, setFull] = useState(false);
  const [inlineFilm, setInlineFilm] = useState<Construction | null>(null);
  const expanded = build ? inlineFilm !== build : full;
  function setExpanded(value: boolean) {
    if (build) setInlineFilm(value ? null : build);
    else setFull(value);
  }
  const [finished, setFinished] = useState<Construction | null>(null);
  const [cutaway, setCutaway] = useState(false);
  const directing = !!build && finished !== build;
  const apiRef = useRef<StageApi | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const fallback = <StageFallback />;

  // The idle turn only runs while the model is on screen, and never under reduced motion.
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCalm(motion.matches);
    update();
    motion.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(node);
    return () => {
      motion.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!build || expanded) return;
    rootRef.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [build, expanded]);

  function enterStudio() {
    setTouched(true);
    setLight(light);
    closeBuild?.();
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: "center", behavior: "instant" }));
  }

  // Full-window mode: Escape closes it, and the page behind does not scroll.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (build) setInlineFilm(build);
        else setFull(false);
      }
      if (event.code === "Space" && build && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        rootRef.current?.querySelector<HTMLButtonElement>("button[data-play]")?.click();
      }
      if (event.key === "Tab") {
        const items = rootRef.current?.querySelectorAll<HTMLElement>("button, input");
        if (!items?.length) return;
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    rootRef.current?.focus({ preventScroll: true });
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [expanded, build]);

  function savePicture() {
    const url = apiRef.current?.snapshot();
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = `helix-${service}-design.jpg`;
    link.click();
  }

  const lightIcons = { noon: Sun, golden: Sunset, dusk: Moon };

  return (
    <div
      ref={rootRef}
      role={expanded ? "dialog" : undefined}
      aria-modal={expanded || undefined}
      aria-label={expanded ? build ? "Blueprint to Reality" : "Full view" : undefined}
      tabIndex={-1}
      className={cn(
        "relative isolate overflow-hidden bg-[#dce2e5] [&_canvas]:touch-pan-y!",
        className,
        build && styles.stage,
        build && expanded && styles.cinema,
        build && !expanded && "aspect-auto! min-h-[clamp(465px,68svh,640px)] min-w-0",
        expanded ? "fixed! inset-0! z-[80] aspect-auto! h-dvh! max-h-none! min-h-0! w-screen! rounded-none!" : undefined,
      )}
    >
      {webgl === false ? (
        fallback
      ) : webgl ? (
        <StageBoundary fallback={fallback}>
          <div style={{ bottom: build ? "var(--dock)" : 0 }} className={cn("absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none", ready ? "opacity-100" : "opacity-0")}>
            <StageCanvas
              service={service}
              selection={selection}
              viewId={viewId}
              light={light}
              build={build ?? undefined}
              sway={!build && interactive && controls && ready && seen && !touched && !calm}
              interactive={interactive && !directing}
              apiRef={apiRef}
              onReady={() => setReady(true)}
              onTouch={() => setTouched(true)}
            />
          </div>
        </StageBoundary>
      ) : null}

      {webgl !== false && !ready ? (
        <div className="absolute inset-0 grid place-items-center">
          <div className="flex items-center gap-3 rounded-full bg-white/70 px-4 py-2 font-mono text-[11px] tracking-[0.14em] text-neutral-700 uppercase backdrop-blur">
            <span className="size-2 animate-pulse rounded-full bg-primary" />
            Building the model
          </div>
        </div>
      ) : null}

      {build && ready ? (
        <>
          <PartNote build={build} />
          <BuildTimeline build={build} active={seen} calm={calm} cutaway={cutaway} onComplete={(done) => {
            setViewId(views[0].id);
            setTouched(true);
            setFinished(done ? build : null);
            setCutaway(false);
          }} />
          {directing ? (
            <div className={styles.mast}>
              <span className={styles.mark}>Helix <small>Frame &amp; Siding</small></span>
              <div className="flex items-center gap-3">
                <button type="button" onClick={enterStudio} className="flex items-center gap-2 text-xs">
                  Skip to studio <ArrowUpRight size={15} />
                </button>
                <StageButton label={expanded ? "Close full view" : "Full view"} onClick={() => setExpanded(!expanded)}>
                  {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </StageButton>
              </div>
            </div>
          ) : (
            <>
              {cutaway && <Cutaway build={build} />}
              <div className="absolute top-3 left-3 flex rounded-full bg-white/90 p-1 shadow-sm">
                <button type="button" aria-pressed={cutaway} className="rounded-full px-2 py-2 text-xs font-medium aria-pressed:bg-neutral-900 aria-pressed:text-white"
                  onClick={() => setCutaway(!cutaway)}>Cutaway</button>
                <button type="button" className="px-2 text-xs font-medium" aria-label="Customize in studio" onClick={enterStudio}>Customize</button>
              </div>
            </>
          )}
        </>
      ) : null}

      {controls && webgl !== false && !directing ? (
        <>
          {interactive && !build ? (
            <div className={cn(
              "pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 font-mono text-[10.5px] tracking-[0.12em] text-neutral-700 uppercase shadow-sm backdrop-blur",
              service === "additions" && "max-[390px]:hidden",
            )}>
              <Move3d className="size-3.5" aria-hidden />
              Drag to turn
            </div>
          ) : null}
          {interactive ? (
            <div className={cn("absolute right-3 flex items-center gap-2", build ? styles.tools : "top-3")}>
              <div role="group" aria-label="Time of day" className="flex rounded-full bg-white/85 p-1 shadow-sm backdrop-blur">
                {stageLights.map((item) => {
                  const Icon = lightIcons[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={light === item.id}
                      aria-label={item.label}
                      title={item.label}
                      onClick={() => {
                        setLight(item.id);
                        setTouched(true);
                      }}
                      className={cn(
                        "grid size-8 place-items-center rounded-full text-neutral-700 transition-colors",
                        light === item.id ? "bg-neutral-900 text-white" : "hover:bg-black/5",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </button>
                  );
                })}
              </div>
              <div className="flex rounded-full bg-white/85 p-1 shadow-sm backdrop-blur">
                <StageButton label="Save a picture" onClick={savePicture}>
                  <Camera className="size-4" />
                </StageButton>
                <StageButton label={expanded ? "Close full view" : "Full view"} onClick={() => setExpanded(!expanded)}>
                  {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                </StageButton>
              </div>
            </div>
          ) : null}
          <div style={build ? { bottom: "calc(var(--dock) + 12px)" } : undefined} className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
            <div role="group" aria-label="Camera view" className="flex rounded-full bg-white/85 p-1 shadow-sm backdrop-blur">
              {views.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  aria-pressed={viewId === view.id}
                  onClick={() => {
                    if (viewId === view.id) apiRef.current?.reset();
                    setViewId(view.id);
                    setTouched(true);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors",
                    service === "additions" && "max-sm:px-2",
                    viewId === view.id ? "bg-neutral-900 text-white" : "hover:bg-black/5",
                  )}
                >
                  {view.label}
                </button>
              ))}
            </div>
            {interactive ? (
              <div className="flex rounded-full bg-white/85 p-1 shadow-sm backdrop-blur">
                <StageButton label="Zoom in" onClick={() => apiRef.current?.zoom(1.6)}>
                  <Plus className="size-4" />
                </StageButton>
                <StageButton label="Zoom out" onClick={() => apiRef.current?.zoom(-1.6)}>
                  <Minus className="size-4" />
                </StageButton>
                <StageButton label="Reset view" onClick={() => apiRef.current?.reset()}>
                  <RotateCcw className="size-3.5" />
                </StageButton>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

function StageButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-full text-neutral-700 transition-colors hover:bg-black/5"
    >
      {children}
    </button>
  );
}

function StageFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center p-6 text-center">
      <div className="max-w-sm">
        <p className="font-mono text-[11px] tracking-[0.14em] text-neutral-600 uppercase">3D preview unavailable</p>
        <p className="mt-2 text-sm text-neutral-700">
          This browser could not start the 3D model. Every option and the written spec still work, and they go into the estimate the same way.
        </p>
      </div>
    </div>
  );
}
