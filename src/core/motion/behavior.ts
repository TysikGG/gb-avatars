import type { AgentState, AnimationResult, Expression } from '../types.js';

const { sin, cos, PI, abs } = Math;
const tau = PI * 2;

// Additional poses are relative to the authored clip. Angles are in degrees.
export function activityPose(state: AgentState | undefined, t: number): AnimationResult {
  const phase = t % 1;
  const breath = sin(t * 2.4);
  switch (state) {
    case 'listening': return { roll: 11 + 3 * breath, pitch: -6, lift: .06 * breath, zoom: 1.05 };
    case 'thinking': return { pitch: -18 + 4 * breath, yaw: 19 * Math.tanh(3 * sin(1.7 * t)), roll: -8 + breath * 4 };
    case 'searching': return { yaw: 38 * sin(3 * t), shift: .16 * sin(3 * t), pitch: 8 * cos(6 * t) };
    case 'reading': return { pitch: 12 + 6 * sin(t * 2), yaw: 25 * (phase < .85 ? phase / .85 : (1 - phase) / .15) - 12, roll: -4 };
    case 'coding': return { yaw: 15 * Math.tanh(4 * sin(t * 5)), pitch: 11 + 5 * sin(t * 19), lift: .038 * sin(t * 19) };
    case 'running': return { roll: 9 * sin(t * 10), lift: .22 * abs(sin(10 * t)), pitch: 14 };
    case 'computing': return { roll: 10 * sin(t * 4), zoom: .95 + .08 * sin(t * 8) };
    case 'controlling': return { pitch: 15 * cos(t * 4), yaw: 27 * sin(t * 4), shift: .1 * sin(t * 4) };
    case 'streaming': return { squash: [1 - .04 * sin(t * 16), 1 + .085 * sin(t * 16)], lift: .04 * sin(t * 8) };
    case 'waiting': return { yaw: 36 * sin(t * 1.6) ** 9, roll: 7 * sin(t * 1.6), lift: -.07 };
    case 'sleeping': return { pitch: 16, roll: -12, lift: -.12 + .04 * sin(1.5 * t), squash: [1, .9 + .04 * sin(1.5 * t)] };
    case 'shy': return { pitch: 21, yaw: -25 + 6 * breath, roll: 13, zoom: .88 };
    case 'sad': case 'failed': return { lift: -.13 + .025 * breath, pitch: 5 * sin(4 * t), squash: [1.04, .91] };
    case 'confused': return { roll: 17 * sin(3.2 * t) };
    case 'humming': return { roll: 10 * sin(t * 5), lift: .07 * sin(t * 10) };
    case 'dragging': return { roll: 14 * sin(t * 4), squash: [.85, 1.16] };
    // Older state names use only head movement, posture and eye direction.
    case 'orbit': return { yaw: 22 * cos(t * 2), pitch: 16 * sin(t * 2), roll: 7 * cos(t * 2) };
    case 'radar': return { yaw: 42 * sin(t * 2), pitch: -6, roll: -8 * sin(t * 2) };
    case 'progress': return { pitch: 9 * sin(t * 3), lift: .06 * breath };
    case 'loading': return { roll: 13 * sin(t * 3), pitch: 9 * cos(t * 3) };
    case 'dictating': return { pitch: 6 * sin(t * 11), squash: [1, 1 + .06 * sin(t * 16)] };
    case 'sending': return { yaw: 25 * sin(t * 2) ** 4, shift: .16 * sin(t * 2) ** 4 };
    case 'receiving': return { pitch: -10 * breath, roll: -12, zoom: .96 + .06 * breath };
    case 'uploading': return { pitch: -19, lift: .12 * sin(t * 3) };
    case 'writing': return { pitch: 18 + 4 * sin(t * 14), yaw: 15 * breath, roll: -7 };
    case 'alerting': return { roll: 12 * sin(t * 15) * sin(t * 2) ** 4, lift: .14 * sin(t * 2) ** 4 };
    case 'bouncing': return { lift: .4 * abs(sin(PI * t)), squash: [1 + .13 * cos(tau * t), 1 - .13 * cos(tau * t)] };
    case 'spawning': return { zoom: .72 + .28 * sin(t * 3), yaw: 360 * (t % 2) / 2 };
    case 'powering-down': return { pitch: 24, zoom: .83, squash: [1, .7] };
    default: return {};
  }
}

type ReactionDefinition = {
  face: Expression;
  duration: number;
  pose: (p: number, envelope: number) => AnimationResult;
};
export const REACTIONS = {
  success: { face: 'happy', duration: 1.1, pose: (p, e) => ({ lift: .35 * e, pitch: 22 * sin(tau * p) * e, roll: -8 * e }) },
  failure: { face: 'sad', duration: 1.45, pose: (p, e) => ({ pitch: 24 * e, yaw: sin(5 * tau * p) * 12 * e, lift: -.16 * e }) },
  celebrate: { face: 'happy', duration: 1.55, pose: (p, e) => ({ roll: 360 * (1 - cos(PI * p)) / 2, lift: .34 * e, zoom: 1 - .18 * e }) },
  laugh: { face: 'happy', duration: 1.4, pose: (p, e) => ({ pitch: -15 * e, lift: .22 * abs(sin(tau * 2 * p)) * e, squash: [1, 1 + .14 * sin(tau * 4 * p) * e] }) },
  approve: { face: 'calm', duration: .95, pose: (p, e) => ({ pitch: 28 * sin(tau * 2 * p) * e }) },
  reject: { face: 'angry', duration: .95, pose: (p, e) => ({ yaw: 35 * sin(tau * 2 * p) * e, roll: 5 * e }) },
  alert: { face: 'surprised', duration: 1.2, pose: (p, e) => ({ zoom: 1 + .14 * e, roll: 10 * sin(tau * 5 * p) * e, lift: .16 * e }) },
  excited: { face: 'surprised', duration: 1.5, pose: (p, e) => ({ shift: .2 * sin(tau * p) * e, lift: .32 * abs(sin(3 * PI * p)), roll: 16 * sin(tau * p) * e }) }
} satisfies Record<string, ReactionDefinition>;
export type Reaction = keyof typeof REACTIONS;
