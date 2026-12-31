import { ALL_BUILTIN_SHAPES, generateAvatar, type AvatarOptions } from '../core';

export interface SnippetProps {
  options: AvatarOptions;
  preset?: { id: string; speed: number; intensity: number };
  still?: boolean;
}

export function supportsLite(format: string, { options, preset, still }: SnippetProps) {
  // Static Lite has no state poses. A JS preset only exports the playback function.
  return format === 'React' ? !still || !options.state : format === 'JavaScript' && !preset && !options.state;
}

function jsxProp(key: string, value: unknown) {
  if (typeof value === 'string' && !/["&\\\r\n<>]/.test(value)) return key + '=' + JSON.stringify(value);
  const literal = JSON.stringify(value, null, 2).replace(/\n/g, '\n      ');
  return `${key}={${literal}}`;
}

export function makeSnippet(format: string, props: SnippetProps, useLite = false) {
  const { options, preset, still } = props;
  const json = JSON.stringify(options, null, 2);
  const data = preset ? JSON.stringify({ avatar: options, motion: preset }, null, 2) : json;
  if (format === 'JSON') return { code: data, data };

  const react = format === 'React';
  const imports: string[] = [];
  const setup: string[] = [];
  const lite = useLite && supportsLite(format, props);
  const component = still ? 'StaticAvatar' : 'Avatar';
  const fields = Object.entries(options).filter(([, value]) => value !== undefined);
  const selected = options.shape ?? generateAvatar(options.seed).shape;
  const installer = lite && !options.svg && selected !== 'sparkle' && selected !== 'blob'
    ? ALL_BUILTIN_SHAPES.find(s => s === selected) : undefined;
  if (react || !preset) {
    const base = lite ? 'gb-avatars/lite' : 'gb-avatars';
    const entry = react
      ? (still ? base + '/static' : lite ? base + '/react' : base)
      : (lite ? base : base + '/svg');
    imports.push(`import { ${react ? component : 'generateSVG'} } from '${entry}';`);
    if (installer) {
      imports.push(`import { ${installer} } from 'gb-avatars/shapes';`);
      setup.push(`const shape = ${installer}();`);
    }
  }
  if (preset) {
    imports.push("import { createMotionPreset } from 'gb-avatars/motions';");
    setup.push(`const movement = createMotionPreset('${preset.id}', {
  speed: ${preset.speed},
  intensity: ${preset.intensity}
});`);
  }
  let example: string;
  if (react) {
    const attrs = installer ? ['shape={shape}'] : [];
    for (const [key, value] of fields) {
      if ((installer && key === 'shape') || (key === 'expression' && value === 'auto')) continue;
      attrs.push(jsxProp(key, value));
    }
    if (preset) attrs.push('pokeOnClick={movement}');
    else if (!still && !['sleeping', 'showcase', 'turntable'].includes(options.state ?? '')) {
      attrs.push('isFollowingPointer');
    }
    example = `export function MyBot() {
  return (
    <${component}
      ${attrs.join('\n      ')}
    />
  );
}`;
  } else if (preset) {
    example = `// Pass your avatar ref's current value or a Core motion instance.
export function play(avatar) {
  avatar.poke(movement);
}`;
  } else {
    const args = installer ? ['shape'] : [];
    for (const [key, value] of fields) {
      if (installer && key === 'shape') continue;
      args.push(`${key}: ${JSON.stringify(value, null, 2).replace(/\n/g, '\n  ')}`);
    }
    example = `const svg = generateSVG({\n  ${args.join(',\n  ')}\n});`;
  }
  return { code: [imports.join('\n'), ...setup, example].join('\n\n'), data };
}
