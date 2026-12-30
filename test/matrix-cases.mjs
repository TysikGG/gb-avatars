import { ALL_BUILTIN_SHAPES, registerCustomShape } from 'gb-avatars/core';

registerCustomShape('kite', { path: 'M 50 0 L 95 70 L 50 100 L 5 70 Z' });
export const cases = [
  ...ALL_BUILTIN_SHAPES.map(shape => ({ shape, idPrefix: shape })),
  { shape: 'kite', idPrefix: 'registered' },
  { shape: '', idPrefix: 'empty' },
  { shape: 'unknown', seed: 0, idPrefix: 'unknown' },
  { svg: '<svg><path d="M0 0 H80 V60 L40 90 Z"/></svg>', idPrefix: 'inline' },
  { shape: 'm0 0 c10 -40 70 -40 80 0 q-40 120 -80 0 z', idPrefix: 'curves' }
];
