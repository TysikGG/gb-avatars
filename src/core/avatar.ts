import { normalizeExpression } from './expressions.js';
import { createMotion, type MotionOptions } from './motion/motion.js';
import { renderAvatarFrame } from './rasterizer/svg-renderer.js';
import { initialSteps, initialStepTime } from './still.js';
import { prepareAppearance } from './prepare.js';
import type { AvatarOptions } from './types.js';

export function prepareAvatar(options: AvatarOptions = {}) {
  const { body, seed, config, appearance, size, id, layout, ensure } = prepareAppearance(options);
  function create(callbacks: Pick<MotionOptions, 'onStateChange' | 'onReactionEnd' | 'onAnimationEnd' | 'isGazeAlways'> = {}) {
    const motion = createMotion({
      config: options.config ? config : undefined, body, seed, state: options.state,
      isGazeAlways: !!options.lookAt, ...callbacks
    });
    if (options.expression && options.expression !== 'auto') motion.setExpression(normalizeExpression(options.expression));
    if (options.lookAt) motion.setGaze(options.lookAt);
    for (let i = 0; i < initialSteps; i++) motion.advance(initialStepTime);
    return motion;
  }
  function frame(motion: ReturnType<typeof create>) {
    ensure();
    const snapshot = motion.frame();
    if (layout) snapshot.eyeLayout = layout;
    return snapshot;
  }
  function svg(motion = create()) {
    return renderAvatarFrame(frame(motion), appearance, size, id);
  }
  return { create, svg, frame, body, appearance, config };
}
