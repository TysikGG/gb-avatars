import { ALL_BUILTIN_SHAPES, generateAvatar, type AvatarOptions } from '../core';

export interface SnippetProps {
  options: AvatarOptions;
  preset?: { id: string; speed: number; intensity: number };
  still?: boolean;
}

export function makeSnippet(format: string, { options, preset, still }: SnippetProps) {
  const json = JSON.stringify(options, null, 2);
  const data = preset ? JSON.stringify({ avatar: options, motion: preset }, null, 2) : json;
  if (format === 'JSON') return { code: data, data };

  const react = format === 'React';
  const imports: string[] = [];
  const setup: string[] = [];
  if (react || !preset) {
    // The portrait-only entries omit clip poses, including the seeded idle pose.
    const lite = (react && !still) || !options.state;
    const entry = react ? (still ? 'static' : 'react') : (lite ? '' : 'svg');
    const path = ['gb-avatars', lite && 'lite', entry].filter(Boolean).join('/');
    const name = react ? (still ? 'StaticAvatar' : 'Avatar') : 'generateSVG';
    imports.push(`import { ${name} } from '${path}';`);
    const selected = options.shape ?? generateAvatar(options.seed).shape;
    const shape = ALL_BUILTIN_SHAPES.find(s => s === selected);
    if (lite && !options.svg && shape && shape !== 'sparkle' && shape !== 'blob') {
      imports.push(`import { ${shape} } from 'gb-avatars/shapes';`);
      setup.push(`${shape}();`);
    }
  }
  if (preset) {
    imports.push("import { createMotionPreset } from 'gb-avatars/motions';");
    setup.push(`const movement = createMotionPreset('${preset.id}', {
  speed: ${preset.speed},
  intensity: ${preset.intensity}
});`);
  }
  const pointer = ['sleeping', 'showcase', 'turntable'].includes(options.state ?? '') ? '' : ' isFollowingPointer';
  const component = still ? 'StaticAvatar' : preset ? 'Avatar pokeOnClick={movement}' : 'Avatar' + pointer;
  const example = react ? `export function MyBot() {
  return <${component} {...${json}} />;
}` : preset ? `// Pass your avatar ref's current value or a Core motion instance.
export function play(avatar) {
  avatar.poke(movement);
}` : `const svg = generateSVG(${json});`;
  return { code: [imports.join('\n'), ...setup, example].join('\n\n'), data };
}
