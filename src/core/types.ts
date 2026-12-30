import type { Reaction } from './motion/behavior.js';
import type { DeepPartial, EngineConfig } from './config.js';
import type {
  AgentState,
  AgentLifecycleState,
  AgentReactionState,
  AgentMorphState,
  AgentProductState,
  AgentBrandState,
  LifecycleGroup,
  StateRecipe,
  ClipRecipe,
  AgentStateMachine,
  AgentStateMachineOptions
} from './states/types.js';

export type {
  AgentState,
  AgentLifecycleState,
  AgentReactionState,
  AgentMorphState,
  AgentProductState,
  AgentBrandState,
  LifecycleGroup,
  StateRecipe,
  ClipRecipe,
  AgentStateMachine,
  AgentStateMachineOptions
};

export type OfficialShape =
  | 'blob'
  | 'cloud'
  | 'square'
  | 'sparkle'
  | 'clover'
  | 'heart'
  | 'flower'
  | 'teardrop'
  | 'tablet'
  | 'wedge'
  | 'house'
  | 'star'
  | 'hex';

export type ExtendedShape =
  | 'pebble'
  | 'bean'
  | 'egg'
  | 'squircle'
  | 'capsule'
  | 'cylinder'
  | 'gem'
  | 'crystal'
  | 'shield'
  | 'dome'
  | 'arch'
  | 'leaf'
  | 'pumpkin';

export type ContourShape = 'diamond' | 'ghost' | 'star8' | 'kitty' | 'bear' | 'bunny' | 'frog'
  | 'bat' | 'mushroom' | 'tulip' | 'crown' | 'chat' | 'plus' | 'flame';

export type BuiltinShape = OfficialShape | ExtendedShape | ContourShape;

export type Expression =
  | 'neutral'
  | 'happy'
  | 'surprised'
  | 'inspecting'
  | 'sad'
  | 'sleepy'
  | 'squinted'
  | 'calm'
  | 'confused' | 'angry' | 'suspicious' | 'shy' | 'scared' | 'curious';

export type PokeType =
  | 'intro'
  | 'spin'
  | 'bounce'
  | 'nod'
  | 'shake'
  | 'wiggle'
  | 'hop'
  | 'tilt'
  | 'dizzy'
  | 'pulse'
  | 'wave'
  | 'recoil'
  | 'groove'
  | 'celebrate'
  | (string & {});

export interface AnimationResult {
  expression?: Expression | 'auto';
  gaze?: [number, number];
  lids?: number;
  shift?: number; // Horizontal offset in model units
  zoom?: number; // Relative scale
  pitch?: number; // Euler X angle in degrees
  yaw?: number;   // Euler Y angle in degrees
  roll?: number;  // Euler Z angle in degrees
  lift?: number;  // Vertical offset units
  squash?: [number, number]; // [scaleX, scaleY] multipliers
}

export type AnimationInput = PokeType | string | import('./animations/define.js').CustomAnimation;

export interface AnimationDefinition {
  duration: number | ((turns: number) => number);
  evaluate: (progress: number, turns?: number) => AnimationResult;
  label?: string;
}

export interface EyeLayout {
  width?: number;
  height?: number;
  gap?: number;
  shiftY?: number;
}

export interface CustomShapeOptions {
  path: string | (() => string);
  scale?: number;
  eyeLayout?: EyeLayout;
  label?: string;
  isInternal?: boolean;
}

export interface Appearance {
  ink: [number, number, number];
  spot: [number, number, number];
  cutout: boolean;
  inkPaint: string;
  spotPaint?: string;
}

export interface ColorDefinition {
  id: string;
  label: string;
  hex: string;
  eyeHex: string;
}

export interface MotionInstance {
  readonly isPlaying: boolean;
  readonly time: number;
  readonly duration: number;
  readonly loopCount: number;
  readonly face: string;
  readonly isSettled: boolean;
  advance(dt: number): void;
  frame(): any;
  setBody(body: string, options?: { isInstant?: boolean }): void;
  setExpression(expr: string, options?: { isThroughBlink?: boolean }): void;
  setGaze(gaze: [number, number] | null): void;
  setGazeAlways?(always: boolean): void;
  look?(target: string): void;
  poke(type: AnimationInput, options?: { turns?: number }): void;
  blink(): void;
  play?(): void;
  pause?(): void;
  stop?(): void;
  rest?(): void;
  seek?(time: number): void;
  load?(clipData: any, options?: any): void;
  holdFace?(expr: string | null): void;
  setMorph?(options?: any): void;
  setInspect?(options?: any): void;
  setGlow?(glow: any): void;
  lookAtCoords?(coords: [number, number], options?: any): void;
  cancelLookAt?(): void;
  setZoom?(zoom: number): void;
  react?(type: Reaction): void;
  cancelPokes?(): void;
  readonly state?: AgentState;
  setState?(state: AgentState): void;
}

export interface AvatarHandle {
  react(type: Reaction): void;
  poke(type?: AnimationInput): void;
  blink(): void;
  setExpression(expression: Expression | string): void;
  setState(state: AgentState): void;
  getState(): AgentState;
  setGaze(gaze: [number, number] | null): void;
  resetGaze(): void;
  getMotion(): MotionInstance | null;
  toSVG(): string;
  toPNG(options?: { size?: number }): Promise<Blob>;
  download(filename?: string, options?: { size?: number }): Promise<void>;
}

export type GbAvatarHandle = AvatarHandle;
export type GravatarHandle = AvatarHandle;

export type PerformanceMode = 'quality' | 'balanced' | 'eco' | 'auto' | 'static';
export type AvatarConfig = DeepPartial<EngineConfig>;

export interface AvatarOptions {
  seed?: string | number;
  config?: AvatarConfig;
  idPrefix?: string;
  shape?: BuiltinShape | string;
  svg?: string | SVGElement | null;
  scale?: number;
  eyeGap?: number;
  eyeShiftY?: number;
  color?: string | ColorDefinition;
  eyeColor?: string | ColorDefinition;
  size?: number;
  state?: AgentState;
  expression?: Expression | string;
  lookAt?: [number, number] | null;
}

export interface AvatarProps extends AvatarOptions {
  /** Increment to restart the current state. */
  stateRevision?: number;
  isFollowingPointer?: boolean;
  onReactionEnd?: (type: Reaction) => void;
  performance?: PerformanceMode;
  fps?: number;
  pauseWhenHidden?: boolean;
  pauseWhenOffscreen?: boolean;
  reducedMotion?: 'system' | 'always' | 'never';
  decorative?: boolean;
  onReady?: (motion: MotionInstance) => void;
  onBlink?: () => void;
  onAnimationStart?: (type: string) => void;
  onAnimationEnd?: (type: string) => void;
  onSettled?: () => void;
  isStatic?: boolean;
  autoBlink?: boolean;
  interactive?: boolean;
  pokeOnClick?: AnimationInput | false;
  onPoke?: (type: PokeType | string) => void;
  onStateChange?: (state: AgentState, prevState: AgentState) => void;
  className?: string;
  style?: object;
  onClick?: (event: any) => void;
}

export type GbAvatarProps = AvatarProps;
export type GravatarProps = AvatarProps;
