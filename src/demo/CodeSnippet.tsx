import { CodePanel, HighlightedCode } from './HighlightedCode';
import { useState } from 'react';
import { saveBlob } from '../react/svg';
import { makeSnippet, type SnippetProps } from './snippet';

export function CodeSnippet(props: SnippetProps) {
  const { preset } = props;
  const [format, setFormat] = useState('React');
  const [message, setMessage] = useState('Copy');
  const { code, data } = makeSnippet(format, props);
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
