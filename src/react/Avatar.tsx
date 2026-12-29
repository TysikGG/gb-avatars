import {
  forwardRef, useContext, useEffect, useId, useImperativeHandle,
  useMemo, useRef, useState, type HTMLAttributes
} from 'react';
import { mergeConfig } from '../core/config.js';
import { prepareAvatar } from '../core/avatar.js';
import { normalizeExpression } from '../core/expressions.js';
import { computeGaze } from '../core/physics/gaze.js';
import { renderSvgTree } from '../core/rasterizer/svg-renderer.js';
import type { AvatarHandle, AvatarProps as Options } from '../core/types.js';
import { AvatarContext } from './AvatarProvider.js';
import { useAvatarDrag } from './useAvatarDrag.js';
import { subscribe } from './scheduler.js';
import { patchSvg, saveBlob, toPNG } from './svg.js';

export type { AvatarHandle, GbAvatarHandle, GravatarHandle, MotionInstance, PokeType, Expression, AgentState } from '../core/types.js';

type HostProps = Omit<HTMLAttributes<HTMLDivElement>, keyof Options | 'children' | 'dangerouslySetInnerHTML'>;
export interface AvatarProps extends Omit<Options, 'style' | 'onClick'>, HostProps {
  style?: React.CSSProperties;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}
export type GbAvatarProps = AvatarProps;
export type GravatarProps = AvatarProps;

export function useReducedMotion(mode: AvatarProps['reducedMotion']) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (mode !== 'system' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, [mode]);
  return mode === 'always' || (mode === 'system' && reduced);
}

const limits = { quality: Infinity, balanced: 30, eco: 15, auto: 60, static: 0 };

export const Avatar = forwardRef<AvatarHandle, AvatarProps>(function Avatar(props, ref) {
  const {
    shape, svg, seed, scale, eyeGap, eyeShiftY, color, eyeColor, size = 120,
    state, expression = 'auto', effect, progress, isDraggable = false, onReactionEnd, isFollowingPointer = false, lookAt = null,
    isStatic, autoBlink = true, interactive = true, pokeOnClick = 'spin',
    onPoke, onStateChange, onReady, onAnimationStart, onAnimationEnd, onSettled, onBlink,
    config, idPrefix, performance = 'auto', fps, pauseWhenHidden = true,
    pauseWhenOffscreen = true, reducedMotion = 'system', decorative = false,
    className = '', style, onClick, onKeyDown, ...rest
  } = props;
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  useEffect(() => { latest.current = props; });
  const provider = useContext(AvatarContext);
  const local = provider ? mergeConfig(provider, config) : config;
  const configKey = JSON.stringify(local);
  const reduced = useReducedMotion(reducedMotion);
  const frozen = !!isStatic || reduced || performance === 'static';
  const uid = useId().replace(/:/g, '_');
  const id = idPrefix ?? 'gb-avatar-' + uid;
  const [x, y] = lookAt ?? [];
  const prepared = useMemo(() => prepareAvatar({
    shape, svg, seed, scale, eyeGap, eyeShiftY, color, eyeColor, size, state,
    expression, effect, progress, lookAt, config: local, idPrefix: id
  }), [shape, svg, seed, scale, eyeGap, eyeShiftY, color, eyeColor, size, state, expression, effect, progress, x, y, configKey, id]);

  // Keep the simulation alive during prop changes. Callbacks always read committed props.
  const motion = useMemo(() => prepared.create({
    isGazeAlways: isFollowingPointer || !!lookAt,
    onStateChange: (next, prev) => latest.current.onStateChange?.(next, prev),
    onReactionEnd: type => latest.current.onReactionEnd?.(type),
    onAnimationEnd: type => latest.current.onAnimationEnd?.(type)
  }), [seed, configKey]);
  const suppressClick = useAvatarDrag(host, motion, isDraggable && !frozen);
  const hasManualGaze = !!lookAt;
  const [initial] = useState(() => ({ __html: prepared.svg(motion) }));
  const previous = useRef({ motion, prepared, state, expression, x, y, isFollowingPointer });
  const settled = useRef(motion.isSettled);
  const draw = () => {
    if (!canvas.current) return;
    patchSvg(canvas.current, renderSvgTree(prepared.frame(motion), prepared.appearance, size, id));
  };

  // Continuous lookAt or color updates must not reset the frame clock or blink timer.
  const drawRef = useRef(draw);
  useEffect(() => { drawRef.current = draw; });

  useEffect(() => {
    const prev = previous.current;
    const same = prev.motion === motion;
    if (same && prev.prepared.body !== prepared.body) motion.setBody(prepared.body, { isInstant: true });
    motion.setEffect?.(effect, progress);
    if (same && prev.state !== state && state && motion.state !== state) motion.setState?.(state);
    if (same && prev.expression !== expression) motion.setExpression(expression === 'auto' ? 'auto' : normalizeExpression(expression));
    motion.setGazeAlways?.(isFollowingPointer || !!lookAt);
    if (same && (prev.x !== x || prev.y !== y || prev.isFollowingPointer !== isFollowingPointer)) {
      motion.setGaze(lookAt);
    }
    if (frozen && same && (prev.expression !== expression || prev.state !== state || prev.x !== x || prev.y !== y)) {
      for (let i = 0; i < 15; i++) motion.advance(0.016);
    }
    if (!same || prev.prepared !== prepared || prepared.body.startsWith('svg_')) draw();
    previous.current = { motion, prepared, state, expression, x, y, isFollowingPointer };
  }, [motion, prepared, isFollowingPointer, frozen]);

  useEffect(() => { latest.current.onReady?.(motion); }, [motion]);

  function blink() {
    if (frozen) return;
    motion.blink();
    latest.current.onBlink?.();
  }
  function poke(type = 'spin') {
    if (!frozen) {
      motion.poke(type);
      latest.current.onAnimationStart?.(type);
    }
    latest.current.onPoke?.(type);
  }

  useEffect(() => {
    if (frozen || !host.current) return;
    let last = 0;
    let untilBlink = 1500;
    const cap = fps && fps > 0 ? Math.max(fps, 1) : limits[performance];
    return subscribe({
      element: host.current, pauseHidden: pauseWhenHidden, pauseOffscreen: pauseWhenOffscreen,
      pointer: isFollowingPointer && !hasManualGaze ? event => {
        if (!host.current) return;
        motion.setGaze(event ? computeGaze(host.current.getBoundingClientRect(),
          { x: event.clientX, y: event.clientY }, prepared.config.gaze.defaultGazeScale) : null);
      } : undefined,
      frame(now, resumed) {
        if (resumed) last = now;
        const elapsed = now - last;
        const idle = motion.isSettled;
        const rate = performance === 'auto' && idle ? Math.min(cap, 12) : cap;
        if (elapsed + 0.5 < 1000 / rate) return;
        last = now;
        if (autoBlink && (untilBlink -= elapsed) <= 0) {
          blink();
          untilBlink = 2500 + Math.random() * 3000;
        }
        if (motion.isSettled && settled.current) return;
        let dt = Math.min(elapsed / 1000, Math.max(0.1, 1 / rate));
        do {
          const step = Math.min(dt, 0.1);
          motion.advance(step);
          dt -= step;
        } while (dt > 1e-6);
        drawRef.current();
        if (motion.isSettled) latest.current.onSettled?.();
        settled.current = motion.isSettled;
      }
    });
  }, [motion, frozen, autoBlink, fps, performance, pauseWhenHidden, pauseWhenOffscreen, isFollowingPointer, hasManualGaze, prepared.config.gaze.defaultGazeScale]);

  useImperativeHandle(ref, () => ({
    poke, blink,
    react: type => { if (!frozen) motion.react?.(type); },
    setExpression: expr => motion.setExpression(expr === 'auto' ? 'auto' : normalizeExpression(expr)),
    setState: next => motion.setState?.(next),
    getState: () => motion.state ?? 'idle',
    setGaze: gaze => motion.setGaze(gaze),
    resetGaze: () => motion.setGaze(null),
    getMotion: () => motion,
    toSVG: () => prepared.svg(motion),
    toPNG: options => toPNG(prepared.svg(motion), options?.size ?? size),
    async download(filename = 'avatar.svg', options) {
      const current = prepared.svg(motion);
      const data = /\.png$/i.test(filename)
        ? await toPNG(current, options?.size ?? size)
        : new Blob([current], { type: 'image/svg+xml' });
      saveBlob(data, filename);
    }
  }), [motion, prepared, frozen]);

  const clickable = !decorative && (!!onClick || (interactive && !!pokeOnClick && !frozen));
  return (
    <div ref={host} className={`avatar-host gb-avatar-host gravatar-host ${className}`}
      role={clickable ? 'button' : rest['aria-label'] ? 'img' : undefined}
      aria-label={clickable ? 'Avatar' : undefined} aria-hidden={decorative || undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={event => {
        if (suppressClick.current && event.detail > 0) {
          suppressClick.current = false;
          return;
        }
        if (interactive && pokeOnClick) poke(pokeOnClick);
        onClick?.(event);
      }}
      onKeyDown={event => {
        onKeyDown?.(event);
        if (clickable && !event.defaultPrevented && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          if (!event.repeat) event.currentTarget.click();
        }
      }}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: size, height: size, lineHeight: 0, position: 'relative',
        userSelect: 'none', WebkitUserSelect: 'none', cursor: isDraggable && !frozen ? 'grab' : clickable ? 'pointer' : 'default',
        touchAction: isDraggable && !frozen ? 'none' : undefined, ...style
      }} {...rest}>
      <div ref={canvas} className="avatar-canvas gb-avatar-canvas gravatar-canvas"
        aria-hidden="true" suppressHydrationWarning={!!svg || /^\s*(<|[Mm]\s*[\d.-])/.test(shape ?? '')}
        dangerouslySetInnerHTML={initial}
        style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center',
          justifyContent: 'center', pointerEvents: 'none' }} />
    </div>
  );
});

export const GbAvatar = Avatar;
export const Gravatar = Avatar;
