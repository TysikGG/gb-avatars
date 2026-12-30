import { prepareAppearance } from './prepare.js';
import { renderStill } from './rasterizer/svg-renderer.js';
import { normalizeExpression } from './expressions.js';
import { ExpressionState, applyBlinkDeformation } from './motion/sampling.js';
import { computeGazeOrientation } from './physics/gaze.js';
import { computeBlend } from './physics/spring.js';
import { quatFromEuler, DEG2RAD } from './math/quat.js';
import { clamp } from './math/easing.js';
import { cachedSVG, type StaticOptions } from './svg-cache.js';

// Match the initial interactive frame. Only face transitions and gaze smoothing
// need the warm-up interval. Geometry and numeric tracks are evaluated once.
export const initialSteps = 15;
export const initialStepTime = 0.016;

export function stillContext(options: StaticOptions) {
  const appearance = prepareAppearance(options);
  const { config } = appearance;
  const dt = Math.min(initialStepTime, config.motion.maxStepDt);
  const face = new ExpressionState(() => config);
  return { ...appearance, options, dt, face };
}

export interface StillPose {
  rotation?: number[];
  position?: number[];
  squash?: number[];
  zoom?: number;
  lids?: number;
}

export function paintStill(context: ReturnType<typeof stillContext>, pose?: StillPose): string {
  const { body, config, appearance, size, id, layout, face, options, dt } = context;
  const [pitch, yaw, roll] = pose?.rotation ?? [0, 0, 0];
  const [x, y] = pose?.position ?? [0, 0];
  const [gx, gy] = options.lookAt ?? [0, 0];
  const gaze = computeGazeOrientation(body, clamp(gx || 0, -1, 1), clamp(gy || 0, -1, 1), config.gaze);
  let hold = 0;
  if (options.lookAt) {
    const blend = computeBlend(dt, undefined, config.physics);
    for (let i = 0; i < initialSteps; i++) {
      hold += (1 - hold) * blend;
      if (Math.abs(1 - hold) < config.motion.settleEpsilon) hold = 1;
    }
    if (pose) hold *= config.gaze.gazeFactor;
  }
  const eyes = face.eyes();
  const lids = pose?.lids ?? 0;
  return renderStill({
    body, renderConfig: config, eyeLayout: layout, glow: null,
    eyes: lids ? eyes.map(eye => applyBlinkDeformation(eye, lids)) : eyes,
    quat: quatFromEuler((pitch + gaze.rx * hold) * DEG2RAD, (yaw + gaze.ry * hold) * DEG2RAD, roll * DEG2RAD),
    zoom: pose?.zoom ?? config.motion.defaultZoom,
    offset: [x + gaze.px * hold, y + gaze.py * hold],
    squash: pose?.squash ?? [1, 1], squashAnchor: 0, inspectWeight: face.inspectWeight()
  }, appearance, size, id);
}

export function renderPortrait(options: Omit<StaticOptions, 'state'> = {}) {
  // Plain JS callers may pass a state to Lite. Keep portrait and clip keys separate.
  return cachedSVG(stillContext({ ...options, state: undefined }), paintPortrait);
}

function paintPortrait(context: ReturnType<typeof stillContext>) {
  const { options } = context;
  if (options.expression && options.expression !== 'auto') {
    context.face.morph(normalizeExpression(options.expression));
    for (let i = 0; i < initialSteps; i++) context.face.step(context.dt);
  }
  return paintStill(context);
}
