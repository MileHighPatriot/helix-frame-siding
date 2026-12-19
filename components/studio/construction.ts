/** Progress is absolute. Playing backwards and dragging use the same scene poses. */
export class Construction {
  constructor(public progress = 0) {}
  split: number | null = null;
  private annotation?: (x: number, y: number, label: string, opacity: number) => void;
  private invalidate?: () => void;

  connect(invalidate?: () => void) {
    this.invalidate = invalidate;
    invalidate?.();
  }

  annotate(callback?: Construction["annotation"]) {
    this.annotation = callback;
    this.invalidate?.();
  }

  point(x: number, y: number, label: string, opacity: number) {
    this.annotation?.(x, y, label, opacity);
  }

  seek(progress: number) {
    this.progress = progress;
    if (progress < 100) this.split = null;
    this.invalidate?.();
  }

  cut(split: number | null) {
    this.split = split;
    this.invalidate?.();
  }
}

export const phases = [
  { name: "Blueprint", start: 0, focus: 13, detail: "Trace the new footprint against the existing house." },
  { name: "Foundation", start: 16, focus: 29, detail: "Set the base level with the existing floor." },
  { name: "Framing", start: 30, focus: 63, detail: "Raise the walls and frame the roof." },
  { name: "Exterior", start: 64, focus: 81, detail: "Close in the walls, windows and roof." },
  { name: "Reveal", start: 86, focus: 100, detail: "See the addition meet the original house." },
];

export function between(value: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}
