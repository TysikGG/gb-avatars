import { useEffect, useRef, type RefObject } from 'react';
import type { MotionInstance } from '../core/types.js';

// A damped spring with the measured release velocity, sampled for the compositor.
function springFrames(dx: number, dy: number, vx: number, vy: number) {
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const axis = (x: number, velocity: number) => i === 40 ? 0 : Math.exp(-6 * t) *
      (x * Math.cos(12 * t) + (.5 * x + velocity * .68 / 12) * Math.sin(12 * t));
    return { translate: axis(dx, vx) + 'px ' + axis(dy, vy) + 'px' };
  });
}

export function useAvatarDrag(host: RefObject<HTMLDivElement | null>, motion: MotionInstance, enabled: boolean) {
  const suppressClick = useRef(false);
  useEffect(() => {
    const el = host.current;
    if (!el || !enabled) return;
    let start: PointerEvent | undefined;
    let animation: Animation | undefined;
    let dx = 0, dy = 0, vx = 0, vy = 0, previousTime = 0, scale = 1;
    const original = el.style.translate;
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || !el) return;
      animation?.cancel();
      start = e;
      previousTime = e.timeStamp;
      scale = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth || 1 : 1;
      dx = dy = vx = vy = 0;
      suppressClick.current = false;
      el.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      if (!el || !start || start.pointerId !== e.pointerId) return;
      const x = (e.clientX - start.clientX) / scale;
      const y = (e.clientY - start.clientY) / scale;
      const speed = 1000 / Math.max(8, e.timeStamp - previousTime);
      vx = Math.max(-1200, Math.min(1200, (x - dx) * speed));
      vy = Math.max(-1200, Math.min(1200, (y - dy) * speed));
      previousTime = e.timeStamp;
      dx = x;
      dy = y;
      if (!suppressClick.current && Math.hypot(dx, dy) < 4) return;
      suppressClick.current = true;
      el.style.translate = dx + 'px ' + dy + 'px';
      el.dataset.dragging = 'true';
      motion.setDrag?.([Math.tanh(dx / 75), Math.tanh(dy / 75)]);
    }
    function up(e: PointerEvent) {
      if (!start || start.pointerId !== e.pointerId || !el) return;
      start = undefined;
      if (!suppressClick.current) return;
      motion.setDrag?.(null);
      delete el.dataset.dragging;
      el.style.translate = original;
      if (e.timeStamp - previousTime > 80) vx = vy = 0;
      animation = el.animate?.(springFrames(dx, dy, vx, vy), 680);
    }
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('lostpointercapture', up);
    return () => {
      animation?.cancel();
      if (start && el.hasPointerCapture(start.pointerId)) el.releasePointerCapture(start.pointerId);
      motion.setDrag?.(null);
      if (el.dataset.dragging) el.style.translate = original;
      delete el.dataset.dragging;
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('lostpointercapture', up);
      suppressClick.current = false;
    };
  }, [enabled, motion, host]);
  return suppressClick;
}
