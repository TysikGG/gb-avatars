import { useState } from 'react';
import { Avatar } from '../react/Avatar.js';
import { ALL_BUILTIN_SHAPES } from '../core/shapes.js';
import { OFFICIAL_COLORS, resolveColorHex } from '../core/colors.js';
import type { BuiltinShape, ColorDefinition } from '../core/types.js';

interface AvatarPickerProps {
  shape: string;
  color: string | ColorDefinition;
  onShapeChange: (shape: string) => void;
  onColorChange: (color: string) => void;
}

const collections: Record<string, BuiltinShape[]> = {
  All: ALL_BUILTIN_SHAPES,
  Characters: ['kitty', 'bear', 'bunny', 'frog', 'ghost', 'bat'],
  Nature: ['cloud', 'clover', 'flower', 'teardrop', 'pebble', 'bean', 'egg', 'leaf', 'pumpkin', 'mushroom', 'tulip', 'flame'],
  Symbols: ['sparkle', 'heart', 'house', 'star', 'gem', 'crystal', 'shield', 'diamond', 'star8', 'crown', 'chat', 'plus'],
  Geometry: ['blob', 'square', 'tablet', 'wedge', 'hex', 'squircle', 'capsule', 'cylinder', 'dome', 'arch']
};

export function AvatarPicker({ shape, color, onShapeChange, onColorChange }: AvatarPickerProps) {
  const [filter, setFilter] = useState('All');
  const hex = resolveColorHex(color);
  const items = collections[filter];
  return <section className="gb-avatar-picker">
    <div className="section-head"><h2>Shape <small>{items.length}</small></h2>
      <span>{ALL_BUILTIN_SHAPES.includes(shape as BuiltinShape) ? shape : 'Custom SVG'}</span></div>
    <div className="chips-group filters">{Object.keys(collections).map(group =>
      <button key={group} className="chip-btn" aria-pressed={filter === group} onClick={() => setFilter(group)}>{group}</button>
    )}</div>
    <div className="shape-grid">{items.map(id =>
      <button key={id} title={id} aria-label={id} aria-pressed={shape === id}
        onClick={() => onShapeChange(id)}>
        <Avatar shape={id} color={hex} size={48} isStatic interactive={false} decorative />
      </button>
    )}</div>
    <div className="section-head"><h2>Color</h2><span>{hex.toUpperCase()}</span></div>
    <div className="color-grid">
      {OFFICIAL_COLORS.map(c => <button key={c.id} title={c.label} aria-label={c.label}
        style={{ background: c.hex }} aria-pressed={hex.toLowerCase() === c.hex.toLowerCase()}
        onClick={() => onColorChange(c.hex)} />)}
      <label title="Custom color"><input type="color" aria-label="Custom color" value={hex}
        onChange={e => onColorChange(e.target.value)} /></label>
    </div>
  </section>;
}
