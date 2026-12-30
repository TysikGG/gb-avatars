import { CodePanel, HighlightedCode } from './HighlightedCode';
import { useState } from 'react';
import { saveBlob } from '../react/svg';
import type { AvatarOptions } from '../core';

interface SnippetProps {
  options: AvatarOptions;
  preset?: { id: string; speed: number; intensity: number };
}

export function CodeSnippet({ options, preset }: SnippetProps) {
  const [format, setFormat] = useState('React');
  const [message, setMessage] = useState('Copy');
  const json = JSON.stringify(options, null, 2);
  const props = ['sleeping', 'showcase', 'turntable'].includes(options.state ?? '') ? '' : ' isFollowingPointer';
  const data = preset ? JSON.stringify({ avatar: options, motion: preset }, null, 2) : json;
  const motion = preset ? `import { createMotionPreset } from 'gb-avatars/motions';

const movement = createMotionPreset('${preset.id}', {
  speed: ${preset.speed},
  intensity: ${preset.intensity}
});` : '';
  let code = data;
  if (format === 'React') {
    const trigger = preset ? ' pokeOnClick={movement}' : props;
    code = `import { Avatar } from 'gb-avatars';
${motion ? motion + '\n' : ''}
export function MyBot() {
  return <Avatar${trigger} {...${json}} />;
}`;
  } else if (format === 'JavaScript') {
    code = preset ? `${motion}

// Pass your avatar ref's current value or a Core motion instance.
export function play(avatar) {
  avatar.poke(movement);
}` : `import { generateSVG } from 'gb-avatars/core';

const svg = generateSVG(${json});`;
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Copied');
    } catch { setMessage('Select text to copy'); }
    setTimeout(() => setMessage('Copy'), 1800);
  }
  return <CodePanel>
    <div className="tool-row">
      <select aria-label="Export format" value={format} onChange={e => setFormat(e.target.value)}>
        <option>React</option><option>JavaScript</option><option>JSON</option>
      </select>
      <button className="chip-btn" onClick={() => saveBlob(new Blob([data], { type: 'application/json' }), preset ? 'motion.json' : 'avatar.json')}>Save JSON</button>
      <button className="chip-btn" onClick={copy}>{message}</button>
    </div>
    <HighlightedCode code={code} />
  </CodePanel>;
}
