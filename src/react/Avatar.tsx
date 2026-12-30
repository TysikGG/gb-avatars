import { installCatalog } from '../core/shapes.js';
import { AvatarBase } from './AvatarBase.js';

export { useReducedMotion } from './AvatarBase.js';
export type {
  AvatarHandle, GbAvatarHandle, GravatarHandle, MotionInstance, PokeType, Expression,
  AgentState, AvatarProps, GbAvatarProps, GravatarProps
} from './AvatarBase.js';

installCatalog();
export const Avatar = AvatarBase;
export const GbAvatar = Avatar;
export const Gravatar = Avatar;
