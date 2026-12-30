import type { BuiltinShape } from './types.js';

// Keep the v1 lookup order independent of additions to the public palettes.
const shapes: BuiltinShape[] = [
  'blob', 'cloud', 'square', 'sparkle', 'clover', 'heart', 'flower', 'teardrop',
  'tablet', 'wedge', 'house', 'star', 'hex', 'pebble', 'bean', 'egg', 'squircle',
  'capsule', 'cylinder', 'gem', 'crystal', 'shield', 'dome', 'arch', 'leaf', 'pumpkin'
];
const colors = ['#ffffff', '#936439', '#FF263C', '#FF6700', '#FF9800', '#00C972',
  '#00BCA6', '#1084FE', '#9159FE', '#FF309B', '#777777'];

export function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface GeneratedAvatar {
  shape: BuiltinShape;
  color: string;
  eyeColor: string;
  seed?: string | number;
}

export function generateAvatar(seed?: string | number): GeneratedAvatar {
  if (seed === undefined) return { shape: 'sparkle', color: '#00C972', eyeColor: '#000000' };
  const n = hash(String(seed));
  return {
    seed, shape: shapes[n % shapes.length], color: colors[(n >>> 8) % colors.length],
    eyeColor: ['#000000', '#10162D', '#24162C', '#092223'][n >>> 30]
  };
}
