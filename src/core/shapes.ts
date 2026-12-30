import { SHAPE_EYE_LAYOUTS as layouts } from './geometry/shapes-table.js';
import * as presets from './contour-presets.js';
import { installContour } from './shape-registry.js';
import {
  blob, cloud, square, sparkle, clover, heart, flower, teardrop, tablet, wedge, house, star, hex,
  pebble, bean, egg, squircle, capsule, cylinder, gem, crystal, shield, dome, arch, leaf, pumpkin
} from '../shapes.js';
import type { OfficialShape, ExtendedShape, BuiltinShape, CustomShapeOptions } from './types.js';
export * from './shape-registry.js';

const official = {
  blob, cloud, square, sparkle, clover, heart, flower, teardrop, tablet, wedge, house, star, hex
};
const extended = {
  pebble, bean, egg, squircle, capsule, cylinder, gem, crystal, shield, dome, arch, leaf, pumpkin
};

export const OFFICIAL_SHAPES = Object.keys(official) as OfficialShape[];
export const EXTENDED_SHAPES = Object.keys(extended) as ExtendedShape[];

const contours = [
  presets.diamond, presets.ghost, presets.star8, presets.kitty, presets.bear, presets.bunny, presets.frog,
  presets.bat, presets.mushroom, presets.tulip, presets.crown, presets.chat, presets.plus, presets.flame
];

export const PRESET_CUSTOM_SHAPES: (CustomShapeOptions & { name: string; label: string })[] = contours;

export const ALL_BUILTIN_SHAPES: BuiltinShape[] = [
  ...OFFICIAL_SHAPES, ...EXTENDED_SHAPES, ...contours.map(s => s.name)
];

let installed = false;
export function installCatalog() {
  if (installed) return;
  for (const install of Object.values(official)) install();
  for (const install of Object.values(extended)) install();
  for (const preset of contours) installContour(preset);
  installed = true;
}

// Keep the public layout table complete even before the first render.
for (const preset of contours) layouts[preset.name] ??= { ...preset.eyeLayout };
export const SHAPE_EYE_LAYOUTS = layouts;
