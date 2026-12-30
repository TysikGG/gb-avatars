import type { EngineConfig } from '../config.js';
import type { KeyframePoint } from '../states/types.js';
import { RUNTIME_EXPRESSION_EYES, type RuntimeEyeSpec } from '../geometry/expressions.js';
import { clamp } from '../math/easing.js';

export const DEFAULT_EASING: [number, number, number, number] = [0.42, 0, 0.58, 1];
const MORPH_DURATION = 0.28;
const LID_MORPH_DURATION = 0.35;
const BLINK_DURATION = 0.26;
const BLINK_BOUNCE = 1.06;

/**
 * Evaluates a cubic Bezier curve at parameter t
 */
export function solveCubicBezier(t: number, p1x: number, p1y: number, p2x: number, p2y: number): number {
  let u = t;
  for (let i = 0; i < 8; i++) {
    const inv = 1 - u;
    const currentX = 3 * inv * inv * u * p1x + 3 * inv * u * u * p2x + u * u * u;
    const dx = 3 * inv * inv * p1x + 6 * inv * u * (p2x - p1x) + 3 * u * u * (1 - p2x);
    if (Math.abs(currentX - t) < 1e-6 || Math.abs(dx) < 1e-6) break;
    u = clamp(u - (currentX - t) / dx, 0, 1);
  }
  const inv = 1 - u;
  return 3 * inv * inv * u * p1y + 3 * inv * u * u * p2y + u * u * u;
}

/**
 * Samples a keyframe track at time t with Bezier interpolation
 */
export function sampleTrack<T extends number[]>(track: KeyframePoint<T>[], time: number): T | null {
  if (track.length === 0) return null;
  if (time <= track[0].t) return track[0].v;
  const last = track[track.length - 1];
  if (time >= last.t) return last.v;

  let idx = 0;
  while (idx < track.length - 2 && track[idx + 1].t <= time) {
    idx++;
  }

  const p0 = track[idx];
  const p1 = track[idx + 1];
  const ease = p0.ease ?? DEFAULT_EASING;
  const progress = (time - p0.t) / Math.max(p1.t - p0.t, 1e-9);
  const factor = solveCubicBezier(progress, ease[0], ease[1], ease[2], ease[3]);

  return p0.v.map((startVal, i) => startVal + (p1.v[i] - startVal) * factor) as T;
}

export function applyBlinkDeformation(eye: RuntimeEyeSpec, closeAmount: number): RuntimeEyeSpec {
  if (closeAmount <= 0) return eye;
  // Lid height factor: drops to 0.03 when fully closed
  const factor = Math.max(0.03, 1 - closeAmount);
  const drop = 0.035 * closeAmount;
  const tilt = eye.tilt || 0;
  const cosT = Math.cos(-tilt);
  const sinT = Math.sin(-tilt);

  return {
    ...eye,
    off: [eye.off[0] - sinT * drop, eye.off[1] + cosT * drop],
    lidY: (eye.lidY ?? 1) * factor,
    wid: closeAmount >= 0.98 ? 0 : eye.wid,
    oval: eye.oval ? [eye.oval[0], eye.oval[1] * factor] : eye.oval
  };
}

/**
 * Expression State Machine Manager
 */
export class ExpressionState {
  constructor(private config: () => EngineConfig) {}
  currentName: string = 'neutral';
  private inspectWeightVal: number = 0;
  private activeTransition: any = null;
  private currentEyes: [RuntimeEyeSpec, RuntimeEyeSpec] = RUNTIME_EXPRESSION_EYES.neutral;

  get name(): string {
    return this.currentName;
  }

  get isMorphing(): boolean {
    return this.activeTransition != null && this.activeTransition.kind !== 'blink' && !this.activeTransition.isHeld;
  }

  private computeBlinkCloseAmount(): { close: number; phase: 'closing' | 'hold' | 'opening' } {
    if (!this.activeTransition) return { close: 0, phase: 'closing' };
    const dur = Math.max(this.activeTransition.dur, 0.05);
    const progress = Math.min(this.activeTransition.t / dur, 1);
    const inU = Math.min(0.28, (4.25 / 60) / dur);
    const u1 = (1 - inU) * 0.42;
    const u2 = u1 + inU;

    if (progress < u1) {
      const p = progress / u1;
      return { close: p * p * (3 - 2 * p), phase: 'closing' };
    }
    if (progress <= u2) {
      return { close: 1, phase: 'hold' };
    }
    const p = (progress - u2) / Math.max(1e-6, 1 - u2);
    let openProgress: number;
    const bounceFactor = this.config().motion?.blinkBounce ?? BLINK_BOUNCE;
    if (p < 0.7) {
      const q = p / 0.7;
      openProgress = (1 - (1 - q) * (1 - q)) * bounceFactor;
    } else {
      const q = (p - 0.7) / 0.3;
      openProgress = bounceFactor - (bounceFactor - 1.0) * (q * q * (3 - 2 * q));
    }
    return { close: Math.max(0, 1 - openProgress), phase: 'opening' };
  }

  eyes(): [RuntimeEyeSpec, RuntimeEyeSpec] {
    if (this.activeTransition == null) return this.currentEyes;

    if (this.activeTransition.kind === 'blink' || this.activeTransition.kind === 'lidMorph') {
      const { close, phase } = this.computeBlinkCloseAmount();
      const baseEyes =
        this.activeTransition.kind === 'lidMorph' && phase === 'opening'
          ? this.activeTransition.to
          : this.activeTransition.from;

      const left = applyBlinkDeformation(baseEyes[0], close);
      const right = applyBlinkDeformation(baseEyes[1], close);
      const res: any = [left, right];
      res.lids = [close, close];
      return res;
    }

    if (this.activeTransition.kind === 'morph') {
      const dur = Math.max(this.activeTransition.dur, 0.05);
      const progress = Math.min(this.activeTransition.t / dur, 1);
      const factor = progress * progress * (3 - 2 * progress);
      const from = this.activeTransition.from;
      const to = this.activeTransition.to;

      const blendEye = (e1: RuntimeEyeSpec, e2: RuntimeEyeSpec): RuntimeEyeSpec => ({
        ...e2,
        off: [e1.off[0] + (e2.off[0] - e1.off[0]) * factor, e1.off[1] + (e2.off[1] - e1.off[1]) * factor],
        tilt: (e1.tilt || 0) + ((e2.tilt || 0) - (e1.tilt || 0)) * factor,
        wid: (e1.wid || 0) + ((e2.wid || 0) - (e1.wid || 0)) * factor,
        lidY: (e1.lidY || 1) + ((e2.lidY || 1) - (e1.lidY || 1)) * factor,
        oval: [e1.oval[0] + (e2.oval[0] - e1.oval[0]) * factor, e1.oval[1] + (e2.oval[1] - e1.oval[1]) * factor]
      });

      return [blendEye(from[0], to[0]), blendEye(from[1], to[1])];
    }

    return this.activeTransition.to;
  }

  inspectWeight(): number {
    return this.inspectWeightVal;
  }

  blinkAmount(): number | null {
    if (this.activeTransition?.kind !== 'blink' || this.activeTransition.isHeld) return null;
    return this.computeBlinkCloseAmount().close;
  }

  morph(nextName: string): void {
    const nextEyes = RUNTIME_EXPRESSION_EYES[nextName] ?? RUNTIME_EXPRESSION_EYES.neutral;
    this.activeTransition = {
      kind: 'morph',
      from: this.eyes(),
      to: nextEyes,
      t: 0,
      dur: this.config().motion?.morphDuration ?? MORPH_DURATION,
      isHeld: false
    };
    this.currentName = nextName;
  }

  lidMorph(nextName: string): void {
    const nextEyes = RUNTIME_EXPRESSION_EYES[nextName] ?? RUNTIME_EXPRESSION_EYES.neutral;
    this.activeTransition = {
      kind: 'lidMorph',
      from: this.eyes(),
      to: nextEyes,
      t: 0,
      dur: this.config().motion?.lidMorphDuration ?? LID_MORPH_DURATION,
      isHeld: false
    };
    this.currentName = nextName;
  }

  blink(): void {
    if (this.activeTransition == null || this.activeTransition.isHeld) {
      this.activeTransition = {
        kind: 'blink',
        from: this.currentEyes,
        to: RUNTIME_EXPRESSION_EYES[this.currentName] ?? RUNTIME_EXPRESSION_EYES.neutral,
        t: 0,
        dur: this.config().motion?.blinkDuration ?? BLINK_DURATION,
        isHeld: false
      };
    }
  }

  play(kf: KeyframePoint<string>): void {
    if (kf.v !== this.currentName) {
      if (!kf.cut) {
        this.lidMorph(kf.v);
      } else {
        this.morph(kf.v);
      }
    }
  }

  step(dt: number): void {
    if (this.activeTransition != null && !this.activeTransition.isHeld) {
      this.activeTransition.t += dt;
      if (this.activeTransition.t >= this.activeTransition.dur) {
        this.currentEyes = this.activeTransition.to;
        this.activeTransition = null;
      }
    }
  }

  release(): void {
    if (this.activeTransition != null) {
      this.activeTransition.isHeld = false;
    }
  }

  seek(exprTrack: KeyframePoint<string>[], time: number): void {
    this.currentName = 'neutral';
    this.currentEyes = RUNTIME_EXPRESSION_EYES.neutral;
    this.activeTransition = null;

    let targetExpr = 'neutral';
    for (const kf of exprTrack) {
      if (kf.t <= time + 1e-9) {
        targetExpr = kf.v;
      } else {
        break;
      }
    }
    this.currentName = targetExpr;
    this.currentEyes = RUNTIME_EXPRESSION_EYES[targetExpr] ?? RUNTIME_EXPRESSION_EYES.neutral;
  }
}
