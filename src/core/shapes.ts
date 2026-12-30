import { canonicalShape as engineCanonicalShape } from './geometry/shapes-table.js';
import { registerCustomShape as engineRegisterCustomShape } from './engine.js';
import { normalizeSvgPathToMotionLab, extractPathFromSvg } from './svg-normalizer.js';
import type { OfficialShape, ExtendedShape, BuiltinShape, ContourShape, CustomShapeOptions } from './types.js';

export { normalizeSvgPathToMotionLab, extractPathFromSvg };

/** Use the same sampler in SSR and hydration for commands handled by the JS parser.
 * Preserve browser-native sampling for arcs, shorthand curves and compound paths. */
export function normalizeAvatarContour(source: string): string {
  const d = extractPathFromSvg(source);
  const supported = !/[ast]/i.test(d) && (d.match(/m/gi)?.length ?? 0) === 1;
  return normalizeSvgPathToMotionLab(d, { deterministic: supported });
}

/**
 * 13 Official primary UI shapes
 */
export const OFFICIAL_SHAPES: OfficialShape[] = [
  'blob',
  'cloud',
  'square',
  'sparkle',
  'clover',
  'heart',
  'flower',
  'teardrop',
  'tablet',
  'wedge',
  'house',
  'star',
  'hex'
];

/**
 * 13 Extended shapes built into the 3D engine
 */
export const EXTENDED_SHAPES: ExtendedShape[] = [
  'pebble',
  'bean',
  'egg',
  'squircle',
  'capsule',
  'cylinder',
  'gem',
  'crystal',
  'shield',
  'dome',
  'arch',
  'leaf',
  'pumpkin'
];

/**
 * Custom shapes registry & listener set
 */
const customShapesRegistry = new Map<string, CustomShapeOptions & { name: string; label: string }>();
const listeners = new Set<() => void>();

/**
 * Subscribe to custom shape registry updates
 * @param fn - Callback function
 * @returns Unsubscribe function
 */
export function subscribeCustomShapes(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notifyListeners(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.error('Error in custom shape listener:', e);
    }
  });
}

/**
 * Register a custom 2D contour or SVG icon to be rendered as a 3D animated avatar.
 * Automatically extracts and normalizes coordinates from raw SVG markup, icons, or paths!
 *
 * @param name - Unique identifier
 * @param options - Configuration options
 * @returns The registered shape name
 */
export function registerCustomShape(name: string, options: CustomShapeOptions): string {
  const rawPath = options.path;
  const normalizedPath =
    typeof rawPath === 'string'
      ? normalizeAvatarContour(rawPath)
      : rawPath;

  const shapeOptions: CustomShapeOptions = {
    ...options,
    path: normalizedPath
  };

  const shapeName = engineRegisterCustomShape(name, shapeOptions);

  if (!options.isInternal) {
    customShapesRegistry.set(shapeName, {
      name: shapeName,
      label: options.label || shapeName.charAt(0).toUpperCase() + shapeName.slice(1),
      ...shapeOptions
    });
    notifyListeners();
  }

  return shapeName;
}

/**
 * Get all currently registered custom shape descriptors
 */
export function getRegisteredCustomShapes(): (CustomShapeOptions & { name: string; label: string })[] {
  return Array.from(customShapesRegistry.values());
}

/**
 * Resolve shape to canonical engine name
 */
export function resolveShape(shape: string): string {
  if (customShapesRegistry.has(shape)) {
    return shape;
  }
  return engineCanonicalShape(shape);
}

/**
 * Built-in preset custom shapes to showcase engine extensibility out of the box
 */
const contours: (CustomShapeOptions & { name: ContourShape; label: string })[] = [
  {
    name: 'diamond',
    label: 'Diamond Gem',
    path: 'M 114.27 15 L 213.54 114.27 L 114.27 213.54 L 15 114.27 Z',
    scale: 1.25,
    eyeLayout: { width: 0.22, height: 0.45, gap: 0.48, shiftY: 0 }
  },
  {
    name: 'ghost',
    label: 'Spooky Ghost',
    path: 'M 35 114 C 35 55 70 25 114 25 C 158 25 193 55 193 114 C 193 170 193 200 193 200 L 160 185 L 130 200 L 98 185 L 68 200 L 35 185 Z',
    scale: 1.2,
    eyeLayout: { width: 0.22, height: 0.44, gap: 0.46, shiftY: 0.08 }
  },
  {
    name: 'star8',
    label: '8-Point Star',
    path: 'M 114.27 15 L 138 78 L 202 52 L 176 114.27 L 213.54 150 L 150 162 L 138 213.54 L 114.27 172 L 78 213.54 L 78 150 L 15 150 L 52 114.27 L 26 52 L 90 78 Z',
    scale: 1.3,
    eyeLayout: { width: 0.2, height: 0.42, gap: 0.44, shiftY: 0 }
  },
  {
    name: 'kitty',
    label: 'Kitty Cat',
    path: 'M 40 80 L 55 35 L 90 60 C 105 55 125 55 140 60 L 175 35 L 190 80 C 210 115 210 165 180 195 C 150 215 80 215 50 195 C 20 165 20 115 40 80 Z',
    scale: 1.15,
    eyeLayout: { width: 0.24, height: 0.46, gap: 0.52, shiftY: 0.05 }
  },
  {
    name: 'bear', label: 'Bear',
    path: 'M 50 18 C 65 18 76 25 81 36 C 94 32 106 32 119 36 C 124 25 135 18 150 18 C 184 18 195 58 174 76 C 210 145 161 182 100 182 C 39 182 -10 145 26 76 C 5 58 16 18 50 18 Z',
    scale: 1.18, eyeLayout: { width: .22, height: .45, gap: .54, shiftY: .09 }
  },
  {
    name: 'bunny', label: 'Bunny',
    path: 'M 52 85 C 10 -15 85 -30 91 73 L 109 73 C 115 -30 190 -15 148 85 C 204 130 170 196 100 196 C 30 196 -4 130 52 85 Z',
    scale: 1.27, eyeLayout: { width: .2, height: .4, gap: .46, shiftY: .31 }
  },
  {
    name: 'frog', label: 'Frog',
    path: 'M 20 86 C 10 24 72 8 88 52 L 112 52 C 128 8 190 24 180 86 C 222 148 173 173 100 173 C 27 173 -22 148 20 86 Z',
    scale: 1.2, eyeLayout: { width: .24, height: .45, gap: .84, shiftY: -.12 }
  },
  {
    name: 'bat', label: 'Bat',
    path: 'M 0 56 C 25 42 46 47 64 66 L 68 32 L 94 55 L 106 55 L 132 32 L 136 66 C 154 47 175 42 200 56 C 182 74 180 95 190 119 C 166 111 149 122 143 144 C 123 135 111 145 100 162 C 89 145 77 135 57 144 C 51 122 34 111 10 119 C 20 95 18 74 0 56 Z',
    scale: 1.31, eyeLayout: { width: .19, height: .38, gap: .4, shiftY: .01 }
  },
  {
    name: 'mushroom', label: 'Mushroom',
    path: 'M 100 8 C 183 8 223 122 161 122 L 140 122 C 162 188 130 192 100 192 C 70 192 38 188 60 122 L 39 122 C -23 122 17 8 100 8 Z',
    scale: 1.2, eyeLayout: { width: .2, height: .38, gap: .45, shiftY: -.16 }
  },
  {
    name: 'tulip', label: 'Tulip',
    path: 'M 18 48 C 17 12 33 8 62 52 C 89 -4 111 -4 138 52 C 167 8 183 12 182 48 L 182 99 C 182 211 18 211 18 99 Z',
    scale: 1.15, eyeLayout: { width: .22, height: .46, gap: .56, shiftY: .1 }
  },
  {
    name: 'crown', label: 'Crown',
    path: 'M 7 61 C 2 32 17 30 52 73 L 84 26 C 94 10 106 10 116 26 L 148 73 C 183 30 198 32 193 61 L 170 155 C 167 168 160 173 147 173 L 53 173 C 40 173 33 168 30 155 Z',
    scale: 1.22, eyeLayout: { width: .21, height: .41, gap: .52, shiftY: .19 }
  },
  {
    name: 'chat', label: 'Chat',
    path: 'M 58 14 L 142 14 C 207 14 207 149 142 149 L 104 149 L 59 185 C 50 192 44 185 47 171 L 51 148 C -7 142 -7 14 58 14 Z',
    scale: 1.17, eyeLayout: { width: .23, height: .46, gap: .55, shiftY: -.14 }
  },
  {
    name: 'plus', label: 'Plus',
    path: 'M 80 5 L 120 5 C 131 5 137 11 137 22 L 137 63 L 178 63 C 189 63 195 69 195 80 L 195 120 C 195 131 189 137 178 137 L 137 137 L 137 178 C 137 189 131 195 120 195 L 80 195 C 69 195 63 189 63 178 L 63 137 L 22 137 C 11 137 5 131 5 120 L 5 80 C 5 69 11 63 22 63 L 63 63 L 63 22 C 63 11 69 5 80 5 Z',
    scale: 1.16, eyeLayout: { width: .19, height: .36, gap: .43, shiftY: 0 }
  },
  {
    name: 'flame', label: 'Flame',
    path: 'M 91 4 C 129 20 150 57 142 88 C 155 82 164 70 164 59 C 216 163 134 194 99 194 C 23 194 1 124 42 71 C 41 85 48 94 57 99 C 48 53 90 53 91 4 Z',
    scale: 1.24, eyeLayout: { width: .21, height: .4, gap: .44, shiftY: .28 }
  }
];

export const PRESET_CUSTOM_SHAPES: (CustomShapeOptions & { name: string; label: string })[] = contours;

export const ALL_BUILTIN_SHAPES: BuiltinShape[] = [
  ...OFFICIAL_SHAPES, ...EXTENDED_SHAPES, ...contours.map(s => s.name)
];

// Initialize preset custom shapes internally
PRESET_CUSTOM_SHAPES.forEach((preset) =>
  registerCustomShape(preset.name, { ...preset, isInternal: true })
);
