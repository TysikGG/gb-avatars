import type { AnimationDefinition, AnimationResult } from '../types.js';
import { smoothstep, easeOutCubic } from '../math/easing.js';

const curves = {
  linear: (t: number) => t,
  easeIn: (t: number) => t ** 3,
  easeOut: easeOutCubic,
  easeInOut: smoothstep,
  step: (t: number) => t < 1 ? 0 : 1
};
export type AnimationEasing = keyof typeof curves;
export interface AnimationKeyframe extends AnimationResult {
  /** Fraction of the animation, from 0 to 1. */
  at: number;
  /** Interpolation into this keyframe. */
  easing?: AnimationEasing;
}
export interface CustomAnimation extends AnimationDefinition {
  name: string;
  duration: number;
}
export type AnimationOptions = Pick<CustomAnimation, 'name' | 'duration'> & (
  | { keyframes: readonly AnimationKeyframe[]; easing?: AnimationEasing; evaluate?: never }
  | { evaluate: AnimationDefinition['evaluate']; keyframes?: never; easing?: never }
);

function curve(name: AnimationEasing) {
  if (!Object.prototype.hasOwnProperty.call(curves, name)) throw new TypeError('Unknown animation easing: ' + name);
  return curves[name];
}

const channels = ['shift', 'lift', 'pitch', 'yaw', 'roll', 'zoom', 'squash'] as const;

/** Compile independent tracks once. No global registration or playback state. */
export function defineAnimation(options: AnimationOptions): CustomAnimation {
  const { name, duration, keyframes, evaluate } = options;
  if (typeof name !== 'string' || !name.trim()) throw new TypeError('Animation name is required');
  if (!Number.isFinite(duration) || duration <= 0) throw new RangeError('Duration must be positive seconds');
  if (typeof evaluate === 'function' && keyframes === undefined) return { name, duration, evaluate };
  if (!Array.isArray(keyframes) || !keyframes.length || evaluate !== undefined)
    throw new TypeError('Provide keyframes or an evaluate function');

  const defaultCurve = curve(options.easing ?? 'easeInOut');
  let previous = -1;
  for (const frame of keyframes) {
    if (!Number.isFinite(frame.at) || frame.at < 0 || frame.at > 1 || frame.at <= previous)
      throw new RangeError('Keyframe times must increase strictly from 0 to 1');
    previous = frame.at;
    if (frame.easing !== undefined) curve(frame.easing);
  }

  type Point = { at: number; x: number; y: number; ease: typeof smoothstep };
  const tracks: ((p: number, result: AnimationResult) => void)[] = [];
  for (const key of channels) {
    const points: Point[] = [];
    for (const frame of keyframes) {
      const value = frame[key];
      if (value === undefined) continue;
      const scale = key === 'zoom' || key === 'squash';
      if (key === 'squash' && (!Array.isArray(value) || value.length !== 2))
        throw new TypeError('Expected squash: [scaleX, scaleY]');
      const x = key === 'squash' ? value[0] : value;
      const y = key === 'squash' ? value[1] : 1;
      if (!Number.isFinite(x) || !Number.isFinite(y) || (scale && (x <= 0 || y <= 0)))
        throw new RangeError('Invalid animation value for ' + key);
      points.push({ at: frame.at, x, y, ease: frame.easing ? curve(frame.easing) : defaultCurve });
    }
    if (!points.length) continue;
    const rest = { x: key === 'zoom' || key === 'squash' ? 1 : 0, y: 1, ease: defaultCurve };
    if (points[0].at > 0) points.unshift({ at: 0, ...rest });
    if (points[points.length - 1].at < 1) points.push({ at: 1, ...rest });
    tracks.push((p, result) => {
      let i = 1;
      while (i < points.length - 1 && p > points[i].at) i++;
      const a = points[i - 1], b = points[i];
      const t = b.ease((p - a.at) / (b.at - a.at));
      const x = a.x + (b.x - a.x) * t;
      if (key === 'squash') result.squash = [x, a.y + (b.y - a.y) * t];
      else result[key] = x;
    });
  }
  if (!tracks.length) throw new TypeError('Keyframes must animate at least one channel');
  return { name, duration, evaluate(progress) {
    const result: AnimationResult = {};
    const p = Math.max(0, Math.min(1, progress));
    for (const sample of tracks) sample(p, result);
    return result;
  } };
}
