/**
 * Procedural 3D Physics Animations (Poke Dynamics)
 *
 * Evaluates active animations using the extensible animation registry.
 * All built-in and user-registered animations are evaluated dynamically.
 */

import type { AnimationResult } from '../types.js';
import { getAnimation } from '../animations/registry.js';
import '../animations/presets.js'; // Ensure default presets are registered

export interface PokeState {
  poke: string;
  animation?: import('../animations/define.js').CustomAnimation;
  t: number;
  turns: number;
}

export type ActivePoke = PokeState;

type Face = Pick<AnimationResult, 'gaze' | 'expression' | 'lids'>;
export interface PokeOffset extends Face {
  shift: number;
  roll: number;
  zoom: number;
  pitch: number;
  yaw: number;
  lift: number;
  squash: [number, number];
}

/**
 * Returns the duration of an animation in seconds from the registry.
 */
export function getPokeDuration(poke: string, turns: number = 1): number {
  const anim = getAnimation(poke);
  if (!anim) return 0.5;
  return typeof anim.duration === 'function' ? anim.duration(turns) : anim.duration;
}

/**
 * Calculates blended pitch, yaw, lift, and squash deformations across all active pokes.
 */
export function computePokesOffset(pokes: PokeState[]): PokeOffset {
  const face: Face = {};
  let shift = 0, roll = 0, zoom = 1;
  let pitch = 0;
  let yaw = 0;
  let lift = 0;
  let squashX = 1;
  let squashY = 1;

  for (const item of pokes) {
    const anim = item.animation ?? getAnimation(item.poke);
    if (!anim) continue;

    const duration = typeof anim.duration === 'function' ? anim.duration(item.turns) : anim.duration;
    const progress = Math.min(1, item.t / duration);

    const res = anim.evaluate(progress, item.turns);
    if (res.expression !== undefined) face.expression = res.expression;
    if (res.lids !== undefined) face.lids = res.lids;
    if (res.gaze !== undefined) face.gaze = res.gaze;
    shift += res.shift ?? 0;
    roll += res.roll ?? 0;
    zoom *= res.zoom ?? 1;
    if (res.pitch) pitch += res.pitch;
    if (res.yaw) yaw += res.yaw;
    if (res.lift) lift += res.lift;
    if (res.squash) {
      squashX *= res.squash[0];
      squashY *= res.squash[1];
    }
  }

  return {
    ...face, shift, roll, zoom, pitch,
    yaw,
    lift,
    squash: [squashX, squashY]
  };
}
