import type { SvgNode } from './svg-renderer.js';

type Attributes = SvgNode['attrs'];
const node = (tag: string, attrs: Attributes, children: SvgNode[] = []): SvgNode => ({ tag, attrs, children });
const { sin, cos, PI, abs } = Math;
const tau = PI * 2;
const n = (value: number) => +value.toFixed(3);
const xy = (a: number, r: number) => [n(r * cos(a)), n(r * sin(a))];
const path = (d: string, attrs: Attributes = {}) => node('path', { d, fill: 'none', ...attrs });
const circle = (r: number, attrs: Attributes = {}) => node('circle', { r, fill: 'none', ...attrs });
const dot = (cx: number, cy: number, r: number, fill: string, opacity = 1) =>
  circle(n(r), { cx: n(cx), cy: n(cy), fill, stroke: 'none', opacity: n(opacity) });

// Draw in a centered 100-unit space so exports and live frames share all layers.
export function decorateSVG(tree: SvgNode, size: number, color: string,
  { effect, effectTime: t, progress }: { effect?: string; effectTime: number; progress: number }) {
  if (!effect || effect === 'none') return tree;
  const front: SvgNode[] = [];
  const back: SvgNode[] = [];
  const light = '#8edaff';
  const a = t * PI;
  let scale = .78;
  let opacity = 1;
  switch (effect) {
    case 'orbit': {
      const orbit = 'rotate(-23)';
      const ring = node('ellipse', { rx: 46, ry: 14, transform: orbit, 'stroke-width': .85, opacity: .7, fill: 'none' });
      back.push(ring);
      front.push(path('M-46 0 A46 14 0 0 0 46 0', { transform: orbit, stroke: light, 'stroke-width': .85 }));
      for (let i = 0; i < 2; i++) {
        const angle = a * .82 + i * PI;
        const layer = sin(angle) >= 0 ? front : back;
        layer.push(node('g', { transform: orbit }, [dot(46 * cos(angle), 14 * sin(angle), 2.8 + sin(angle), i ? '#ffe09c' : light)]));
      }
      break;
    }
    case 'radar':
      for (const r of [36, 45]) back.push(circle(r, { opacity: .45, 'stroke-width': .7 }));
      for (let j = 0; j < 12; j++) {
        const angle = a - .08 * j;
        back.push(path('M0 0 L' + xy(angle, 45).join(' '), { 'stroke-width': 3.5, opacity: n(.85 - j * .07) }));
      }
      for (const angle of [1, 3.5, 5]) {
        const [x,y] = xy(angle, 40);
        front.push(dot(x, y, 2.2, light, .25 + .75 * Math.max(0, cos(a - angle)) ** 4));
      }
      break;
    case 'progress':
      back.push(circle(44, { opacity: .18, 'stroke-width': 3 }));
      if (progress > 0) front.push(circle(44, { pathLength: 100, 'stroke-width': 3,
        'stroke-dasharray': n(progress * 100) + ' 100', transform: 'rotate(-90)' }));
      break;
    case 'loading':
      for (let i = 0; i < 14; i++) {
        const [x, y] = xy(a * 2.2 - i * .35, 44);
        front.push(dot(x, y, 3.2 - i * .16, color, 1 - i / 15));
      }
      break;
    case 'dictating': case 'audio-wave':
      for (let i = -5; i <= 5; i++) {
        const h = n(1.3 + (8 - abs(i)) * abs(sin(9 * t + i * .8) * cos(4 * t - i)));
        front.push(path('M' + i * 5 + ' ' + (39 - h) + 'v' + (2 * h), { 'stroke-width': 2.8 }));
      }
      break;
    case 'power-down': case 'powering-down': {
      const down = Math.min(1, t / 1.15);
      scale = .9 - .36 * down;
      opacity = 1 - .72 * down;
      front.push(path('M-4 -5 A7 7 0 1 0 4 -5 M0 -9 V0', { stroke: light, 'stroke-width': 2, opacity: n(down) }));
      break;
    }
    case 'thinking': case 'writing':
      for (let i = 0; i < 3; i++) front.push(dot((i - 1) * 9, effect === 'writing' ? 41 : -41,
        2.4 + sin(6 * t - i * 1.6), color));
      break;
    case 'sending': case 'receiving': case 'uploading':
      for (let i = 0; i < 3; i++) {
        const phase = (t + i / 3) % 1;
        const rotation = effect === 'uploading' ? 0 : effect === 'sending' ? 90 : -90;
        front.push(path('M-6 3 L0 -3 6 3', { transform: 'rotate(' + rotation + ') translate(0 ' + n(-24 - phase * 23) + ')',
          opacity: n(sin(phase * PI)), stroke: light }));
      }
      break;
    case 'alerting': case 'spawning':
      for (let i = 0; i < 2; i++) {
        const phase = (t * .8 + i / 2) % 1;
        back.push(circle(n(20 + 28 * phase), { opacity: n(1 - phase), stroke: effect === 'alerting' ? '#ff9754' : color }));
      }
      break;
    default: return tree;
  }
  const layer = (children: SvgNode[]) => node('g', {
    transform: 'translate(' + size / 2 + ' ' + size / 2 + ') scale(' + size / 100 + ')',
    stroke: color, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': 2
  }, children);
  const inset = n((1 - scale) * size / 2);
  tree.children = [layer(back), node('g', {
    transform: 'translate(' + inset + ' ' + inset + ') scale(' + n(scale) + ')', opacity: n(opacity)
  }, tree.children), layer(front)];
  tree.attrs['data-effect'] = effect;
  return tree;
}
