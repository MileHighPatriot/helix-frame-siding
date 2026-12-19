import { between } from "./construction";
import type { StageView } from "./views";

type Shot = [number, number, number, number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Each take is evaluated from absolute time. Hard cuts change the scale of the
// shot, while the assembly itself continues uninterrupted under the edit.
export function filmCamera(p: number, aspect: number, two: boolean, end: StageView): Shot {
  const portrait = between(1 / aspect, 0.86, 1.5);
  const high = two ? 5.6 : 2.9;
  const travel = (start: number, stop: number) => Math.min(1, Math.max(0, (p - start) / (stop - start)));
  const orbit = (x: number, y: number, z: number, bearing: number, pitch: number, length: number): Shot => {
    const radius = length * Math.cos(pitch);
    return [x + radius * Math.sin(bearing), y + length * Math.sin(pitch), z + radius * Math.cos(bearing), x, y, z];
  };

  if (p < 30) {
    const pan = between(p, 0, 13);
    const lift = between(p, 14, 29);
    const yaw = -0.44 * (1 - pan) + lift * 0.76;
    const offset = (1 - pan) * (1 - portrait) * Math.min(aspect * 2.4, 6);
    const x = 1.8 + lift * 0.5 - Math.cos(yaw) * offset;
    const z = -0.3 + Math.sin(yaw) * offset - 3.4 * portrait * (1 - pan);
    const distance = mix(mix(12.5, 17.3 - portrait * 5.3, pan), (two ? 20.8 : 17.2) - portrait * 2.2, lift);
    return orbit(x, lift * (two ? 3.55 : 2.2), z, yaw, 1.5707 - 0.69 * (1 - pan) - 1.13 * lift, distance);
  }
  if (p < 41) {
    // At sill height, dolly past the near corner and follow the studs up.
    const t = travel(30, 41);
    const rise = between(p, 31.5, 40);
    return [6.55 - t * 2.35, 0.77 + rise * 1.1, 4.25 + t * 2.55,
      2.9 - 0.55 * t, 0.64 + rise * (two ? 1.94 : 1.08), 2.85];
  }
  if (p < 50) {
    const t = travel(41, 50);
    return orbit(2.3, two ? 3.08 : 2.6, 0.15, 0.15 + 0.85 * t, 1.13 - t * 0.47, 10 + t * 3.2);
  }
  if (p < 69) {
    const t = travel(50, 69);
    const raise = between(p, 50, 64);
    return orbit(2.3, 0.66 + high * 0.41 + raise * 0.94, -0.3, 1.28 - t * 0.88,
      0.11 + 0.22 * t, (two ? 17.9 : 14.5) + 3.5 * raise - portrait * 2.4);
  }
  if (p < 82) {
    // Track the finish line along the window jamb and across the gable.
    const t = travel(69, 82);
    return [9.6 + 1.5 * t, 1.65 + high * t * 0.47, 4.5 - t * 5.6,
      4.58, 1.15 + t * (high - 0.45), 1.7 - 2.4 * t];
  }
  const t = travel(82, 100);
  const k = between(p, 82, 100);
  const [ex, ey, ez] = end.position;
  const [tx, ty, tz] = end.target;
  return [mix(7, ex, t), mix(1.4, ey, k), mix(16.7, ez, k) + Math.sin(t * Math.PI) * 2.6,
    mix(2.2, tx, k), mix(high * 0.55 + 0.73, ty, k), mix(1.5, tz, t)];
}
