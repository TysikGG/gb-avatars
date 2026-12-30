/**
 * GB Avatars Software 3D Vector Rendering Engine
 *
 * Microkernel Architecture Facade connecting:
 * - Math: Vectors, Quaternions, Bezier Curves, Easing
 * - Physics: 120Hz Sub-stepped Spring Oscillators, Analytical Pokes, Pointer Gaze Tracking
 * - Geometry: 2D Silhouette Contours, 3D Mesh Extrusion & Beveling, Horizon Arc Projection
 * - Motion: Real-time Simulation Coordinator & Facial Expression State Machine
 * - Rasterizer: Analytical 3D Vector to SVG Serialization Engine
 */

import { installCatalog } from './shapes.js';
import { renderSvgString as renderFrame } from './rasterizer/svg-renderer.js';

export const renderSvgString: typeof renderFrame = (...args) => {
  installCatalog();
  return renderFrame(...args);
};

export { registerCustomShape } from './rasterizer/svg-renderer.js';
export { createMotion } from './motion/motion.js';
export { canonicalShape } from './geometry/shapes-table.js';
export { createAppearance } from './geometry/palette.js';
export { computeGaze } from './physics/gaze.js';
export { registerAnimation, getRegisteredAnimations } from './animations/registry.js';
export { OFFICIAL_SHAPES as officialShapes } from './shapes.js';
export {
  getEngineConfig,
  updateEngineConfig,
  resetEngineConfig,
  subscribeEngineConfig,
  getConfigDiff,
  DEFAULT_ENGINE_CONFIG,
  type EngineConfig,
  type DeepPartial
} from './config.js';
