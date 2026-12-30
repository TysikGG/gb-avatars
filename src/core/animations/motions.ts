import type { AnimationResult, Expression } from '../types.js';
import { defineAnimation } from './define.js';
import { PRESET_ANIMATIONS } from './presets.js';

const { sin, cos, abs, PI, exp } = Math;
const tau = PI * 2;
const ease = (p: number) => .5 - .5 * cos(PI * p);
const ramp = (p: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (p - from) / (to - from))));
const bell = (p: number, center: number, width: number) => exp(-(((p - center) / width) ** 2));
const stretch = (value: number): [number, number] => [exp(-value), exp(value)];

export type Family = 'Basics' | 'Gestures' | 'Flight' | 'Elastic' | 'Rhythm' | 'Illusions';
interface Movement {
  name: string;
  family: Family;
  duration: number;
  expression: Expression;
  pose: (p: number, angle: number, envelope: number) => AnimationResult;
}

// p spans one complete take. Every take starts and ends at the resting pose.
const movements: Movement[] = [
  { name: 'Barrel roll', family: 'Flight', duration: 2, expression: 'happy',
    pose: (p, a, e) => ({ roll: 360 * ease(p), yaw: 30 * sin(a), lift: .42 * e, shift: -.38 * sin(a), zoom: 1 - .25 * e }) },
  { name: 'Figure eight', family: 'Flight', duration: 3.2, expression: 'curious',
    pose: (p, a, e) => ({ shift: .62 * sin(a), lift: .31 * sin(2 * a), yaw: 32 * sin(a), roll: 18 * sin(2 * a), zoom: 1 - .32 * e }) },
  { name: 'Moonwalk', family: 'Flight', duration: 2.8, expression: 'suspicious',
    pose: (p, a, e) => ({ yaw: -40 * e, shift: .44 * sin(a), lift: .14 * abs(sin(a * 3)), roll: 9 * sin(6 * a), zoom: 1 - .2 * e }) },
  { name: 'Slingshot', family: 'Flight', duration: 2.3, expression: 'scared',
    pose: (p, a, e) => {
      const wind = ramp(p, 0, .38) - ramp(p, .38, .52);
      const fly = ramp(p, .38, .58) - ramp(p, .58, 1);
      return { shift: .46 * (fly - wind), yaw: 360 * ramp(p, .38, .78), lift: .32 * fly,
        zoom: 1 - .27 * e, squash: stretch(.22 * wind - .3 * bell(p,.5,.065)) };
    } },
  { name: 'Cosmic dive', family: 'Flight', duration: 3, expression: 'surprised',
    pose: (p, a, e) => ({ pitch: 720 * ease(p), roll: 42 * sin(a), lift: .72 * sin(a) * e, zoom: 1 - .62 * e, shift: .65 * sin(2 * a) * e }) },
  { name: 'Paper plane', family: 'Flight', duration: 2.65, expression: 'calm',
    pose: (p, a, e) => ({ roll: -52 * sin(a), yaw: -64 * sin(a), shift: -.62 * sin(a), lift: .3 * sin(a * 3) * e, zoom: 1 - .38 * e }) },

  { name: 'Jelly drop', family: 'Elastic', duration: 2.2, expression: 'happy',
    pose: (p, a, e) => {
      const fall = Math.max(0, p - .44);
      const impact = sin(42 * fall) * exp(-6 * fall);
      return { lift: .43 * (ramp(p, 0, .26) - ramp(p, .27, .47)) + .15 * abs(impact),
        squash: stretch(.17 * bell(p,.38,.07) - .45 * impact * e), zoom: 1 - .18 * e };
    } },
  { name: 'Accordion', family: 'Elastic', duration: 2, expression: 'squinted',
    pose: (p, a, e) => ({ squash: stretch(.38 * sin(a * 3) * e), roll: 13 * sin(a * 1.5), zoom: 1 - .25 * e }) },
  { name: 'Wormhole', family: 'Elastic', duration: 2.8, expression: 'inspecting',
    pose: (p, a, e) => ({ roll: -720 * ease(p), squash: stretch(.65 * sin(a) * e), zoom: 1 - .87 * e ** 2 }) },
  { name: 'Water balloon', family: 'Elastic', duration: 2.6, expression: 'surprised',
    pose: (p, a, e) => ({ pitch: -18 * e, lift: .2 * e, zoom: 1 + .1 * e - .38 * bell(p, .7, .07),
      squash: stretch(.19 * sin(4 * a) * e), roll: 8 * sin(a * 3) }) },
  { name: 'Spring coil', family: 'Elastic', duration: 2.4, expression: 'angry',
    pose: (p, a, e) => {
      const coil = ramp(p,0,.4) - ramp(p,.43,.55);
      return { squash: stretch(-.48 * coil + .32 * bell(p,.56,.06)), lift: -.2 * coil + .51 * bell(p,.66,.13),
        zoom: 1 - .28 * e, yaw: -80 * coil + 360 * ramp(p,.46,.88) };
    } },
  { name: 'Pendulum', family: 'Elastic', duration: 3.5, expression: 'shy',
    pose: (p, a, e) => {
      const swing = 1.05 * sin(a * 2.5) * (1 - p);
      return { shift: .56 * sin(swing), lift: .6 * (1 - cos(swing)), roll: swing * 54, zoom: 1 - .25 * abs(swing) };
    } },

  { name: 'Bass kick', family: 'Rhythm', duration: 2, expression: 'angry',
    pose: (p, a, e) => {
      const kick = sin(2 * a) ** 8;
      return { zoom: 1 + .32 * kick, pitch: 20 * kick, yaw: 22 * sin(a), squash: stretch(-.14 * kick) };
    } },
  { name: 'Robot lock', family: 'Rhythm', duration: 2.4, expression: 'suspicious',
    pose: (p, a, e) => ({ yaw: 36 * Math.tanh(12 * sin(a * 3)) * e, roll: 18 * Math.tanh(12 * cos(a * 2)) * e,
      pitch: 21 * Math.tanh(9 * sin(a * 2)) * e, shift: .17 * Math.tanh(12 * sin(a)) * e }) },
  { name: 'Samba', family: 'Rhythm', duration: 2.5, expression: 'happy',
    pose: (p, a, e) => ({ shift: .32 * sin(2 * a), lift: .22 * abs(sin(a * 4)), yaw: 36 * sin(a * 2),
      roll: -20 * sin(2 * a), squash: stretch(.1 * sin(8 * a)), zoom: 1 - .15 * e }) },
  { name: 'Vinyl scratch', family: 'Rhythm', duration: 2.3, expression: 'confused',
    pose: (p, a, e) => ({ roll: 118 * sin(a * 2 + sin(3 * a)) * e, yaw: 35 * sin(5 * a) * e, zoom: 1 - .16 * e }) },
  { name: 'Breakdance', family: 'Rhythm', duration: 2.9, expression: 'happy',
    pose: (p, a, e) => ({ roll: 180 * (ramp(p,0,.32) - ramp(p,.73,1)), yaw: 720 * ramp(p,.2,.85),
      pitch: 27 * sin(2 * a), lift: .23 * abs(sin(2 * a)), zoom: 1 - .2 * e }) },
  { name: 'Heartbeat', family: 'Rhythm', duration: 2.45, expression: 'shy',
    pose: (p, a, e) => {
      const beat = bell(p,.18,.04) + .55 * bell(p,.31,.05) + bell(p,.65,.04) + .55 * bell(p,.78,.05);
      return { zoom: 1 + .17 * beat * e, roll: 8 * sin(a), lift: .12 * beat * e, squash: stretch(.085 * beat * e) };
    } },

  { name: 'Phase shift', family: 'Illusions', duration: 2.3, expression: 'curious',
    pose: (p, a, e) => ({ shift: .65 * Math.tanh(10 * sin(3 * a)) * e, yaw: 82 * sin(3 * a),
      zoom: 1 - .48 * e, squash: stretch(-.57 * cos(a * 3) ** 12 * e) }) },
  { name: 'Coin trick', family: 'Illusions', duration: 2.6, expression: 'surprised',
    pose: (p, a, e) => ({ yaw: 1080 * ease(p), pitch: 23 * e, lift: .42 * e, zoom: 1 - .28 * e,
      squash: [1 - .68 * e * sin(6 * PI * ease(p)) ** 2, 1] }) },
  { name: 'Black hole', family: 'Illusions', duration: 3.6, expression: 'scared',
    pose: (p, a, e) => ({ shift: 1.4 * e * sin(3 * a), lift: 1.4 * e * cos(3 * a), zoom: 1 - .89 * e, roll: 1080 * ease(p) }) },
  { name: 'Glitch skip', family: 'Illusions', duration: 1.9, expression: 'squinted',
    pose: (p, a, e) => {
      const i = Math.floor(p * 21);
      return { shift: .3 * sin(i * 42) * e, yaw: 44 * cos(i * 7) * e, roll: 18 * sin(i * 13) * e,
        squash: stretch(.24 * cos(i * 11) * e), zoom: 1 - .25 * e };
    } },
  { name: 'Eclipse', family: 'Illusions', duration: 3.1, expression: 'sleepy',
    pose: (p, a, e) => ({ pitch: 180 * e ** 3, yaw: 180 * e, roll: 42 * sin(a), zoom: 1 - .42 * e }) },
  { name: 'Hologram', family: 'Illusions', duration: 2.8, expression: 'inspecting',
    pose: (p, a, e) => ({ lift: .31 * sin(2 * a), yaw: 360 * ease(p), zoom: 1 - .27 * e,
      squash: [1 + .11 * sin(9 * a), 1 - .84 * sin(a) ** 12] }) }
];

function sample(item: Movement, p: number, strength = 1): AnimationResult {
  const pose = item.pose(p, tau * p, sin(PI * p));
  // Preserve whole turns at every intensity to avoid a snap at the loop boundary.
  const angle = (v = 0) => v + (strength - 1) * 55 * sin(v * PI / 180);
  const scale = (v = 1) => Math.max(.08, 1 + (v - 1) * strength);
  return { pitch: angle(pose.pitch), yaw: angle(pose.yaw), roll: angle(pose.roll),
    lift: (pose.lift ?? 0) * strength, shift: (pose.shift ?? 0) * strength, zoom: scale(pose.zoom),
    squash: [scale(pose.squash?.[0]), scale(pose.squash?.[1])] };
}

const basics = Object.entries(PRESET_ANIMATIONS).map(([id, animation]) => ({
  id,
  name: id === 'celebrate' ? 'Victory spin' : animation.label ?? id,
  family: ['nod', 'shake', 'wiggle', 'tilt', 'wave', 'recoil', 'celebrate'].includes(id) ? 'Gestures' : 'Basics',
  expression: 'neutral',
  duration: typeof animation.duration === 'number' ? animation.duration : animation.duration(1),
  pose: p => animation.evaluate(p, 1)
}) satisfies Movement & { id: string });

const catalog = [...basics, ...movements.map(item => ({ ...item, id: item.name.toLowerCase().replace(/ /g, '-') }))];
export const motionPresets = catalog.map(({ id, name, family, duration, expression }) =>
  ({ id, name, family, duration, expression }));

export function createMotionPreset(id: string, { speed = 1, intensity = 1 } = {}) {
  const item = catalog.find(entry => entry.id === id);
  if (!item) throw new RangeError('Unknown motion preset: ' + id);
  if (!Number.isFinite(speed) || speed <= 0 || !Number.isFinite(intensity) || intensity < 0)
    throw new RangeError('Expected positive speed and non-negative intensity');
  return defineAnimation({ name: id, duration: item.duration / speed, evaluate: p => sample(item, p, intensity) });
}
