import { useEffect, useRef, useState, type RefObject } from 'react';
import type { AvatarHandle, MotionInstance } from '../core';

const previews = {
  blinkDuration: 'Blink', blinkBounce: 'Blink reopen',
  morphDuration: 'Expression', lidMorphDuration: 'Lid morph',
  lookTransitionDuration: 'Look right', defaultZoom: 'Camera zoom'
};
export type TimingField = keyof typeof previews;

function trigger(motion: MotionInstance, field: TimingField) {
  if (field === 'lookTransitionDuration') motion.look?.('right');
  else if (field === 'morphDuration' || field === 'lidMorphDuration')
    motion.setExpression('surprised', { isThroughBlink: field === 'lidMorphDuration' });
  else if (field !== 'defaultZoom') motion.blink();
}

export function useTimingPreview(ref: RefObject<AvatarHandle | null>, enabled: boolean, frozen: boolean) {
  const [sample, setSample] = useState<{ field: TimingField; started: number }>();
  const last = useRef(0);
  function show(field?: TimingField) {
    const now = performance.now();
    const continuous = now - last.current < 180;
    last.current = now;
    setSample(prev => field ? { field, started: continuous && prev?.field === field ? prev.started : now } : undefined);
  }
  useEffect(() => { if (!enabled) setSample(undefined); }, [enabled]);
  useEffect(() => {
    const motion = ref.current?.getMotion();
    if (!enabled || !sample || frozen || !motion || sample.field === 'defaultZoom') return;
    // Each config change creates a fresh motion. Carry elapsed time across slider
    // events so repeated changes don't hold the demonstration on frame zero.
    const run = (elapsed: number) => {
      motion.setExpression('neutral');
      motion.rest?.();
      trigger(motion, sample.field);
      while (elapsed > 0) {
        motion.advance(Math.min(.05, elapsed));
        elapsed -= .05;
      }
    };
    const elapsed = (performance.now() - sample.started) / 1000;
    run(elapsed % 1.4);
    if (elapsed > .06) {
      const replay = window.setTimeout(() => run(0), 180);
      return () => clearTimeout(replay);
    }
  }, [sample, enabled, frozen, ref]);
  return { show, label: enabled && sample ? previews[sample.field] : undefined };
}
