import { installContour } from './core/shape-registry.js';
import * as presets from './core/contour-presets.js';

export {
  blob, cloud, square, sparkle, clover, heart, flower,
  teardrop, tablet, wedge, house, star, hex, pebble,
  bean, egg, squircle, capsule, cylinder, gem, crystal,
  shield, dome, arch, leaf, pumpkin
} from './core/rasterizer/svg-renderer.js';

export function diamond() { return installContour(presets.diamond); }
export function ghost() { return installContour(presets.ghost); }
export function star8() { return installContour(presets.star8); }
export function kitty() { return installContour(presets.kitty); }
export function bear() { return installContour(presets.bear); }
export function bunny() { return installContour(presets.bunny); }
export function frog() { return installContour(presets.frog); }
export function bat() { return installContour(presets.bat); }
export function mushroom() { return installContour(presets.mushroom); }
export function tulip() { return installContour(presets.tulip); }
export function crown() { return installContour(presets.crown); }
export function chat() { return installContour(presets.chat); }
export function plus() { return installContour(presets.plus); }
export function flame() { return installContour(presets.flame); }
