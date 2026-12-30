import { clearSVGCache } from './svg-cache.js';
import { canonicalShape as engineCanonicalShape } from './geometry/shapes-table.js';
import { hasShape, registerCustomShape as engineRegisterCustomShape } from './rasterizer/svg-renderer.js';
import { normalizeSvgPathToMotionLab, extractPathFromSvg } from './svg-normalizer.js';
import type { ContourShape, CustomShapeOptions } from './types.js';

export { normalizeSvgPathToMotionLab, extractPathFromSvg };

/** Use the same sampler in SSR and hydration for commands handled by the JS parser.
 * Preserve browser-native sampling for arcs, shorthand curves and compound paths. */
export function normalizeAvatarContour(source: string): string {
  const d = extractPathFromSvg(source);
  const supported = !/[ast]/i.test(d) && (d.match(/m/gi)?.length ?? 0) === 1;
  return normalizeSvgPathToMotionLab(d, { deterministic: supported });
}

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

  clearSVGCache();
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

export function installContour<T extends ContourShape>(preset: CustomShapeOptions & { name: T }): T {
  if (!hasShape(preset.name)) registerCustomShape(preset.name, { ...preset, isInternal: true });
  return preset.name;
}
