import { HighlightedCode } from './HighlightedCode';
import { useState } from 'react';
import { saveBlob } from '../react/svg';
import type { AvatarOptions } from '../core';

export function CodeSnippet({ options }: { options: AvatarOptions }) {
  const [format, setFormat] = useState('React');
  const [message, setMessage] = useState('Copy');
  const json = JSON.stringify(options, null, 2);
  const props = ['sleeping', 'showcase', 'turntable'].includes(options.state ?? '') ? '' : ' isFollowingPointer';
  const code = format === 'React'
    ? "import { Avatar } from 'gb-avatars';\n\nexport function MyBot() {\n  return <Avatar" + props + " {..." + json + "} />;\n}"
    : format === 'JavaScript'
      ? "import { generateSVG } from 'gb-avatars/core';\n\nconst svg = generateSVG(" + json + ");"
      : json;
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Copied');
    } catch { setMessage('Select text to copy'); }
    setTimeout(() => setMessage('Copy'), 1800);
  }
  return <section className="controls-card">
    <div className="tool-row">
      <select aria-label="Export format" value={format} onChange={e => setFormat(e.target.value)}>
        <option>React</option><option>JavaScript</option><option>JSON</option>
      </select>
      <button className="chip-btn" onClick={() => saveBlob(new Blob([json], { type: 'application/json' }), 'avatar.json')}>Save JSON</button>
      <button className="chip-btn" onClick={copy}>{message}</button>
    </div>
    <HighlightedCode code={code} />
  </section>;
}
