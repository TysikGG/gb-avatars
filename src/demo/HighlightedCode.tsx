import { memo, useState, type ReactNode } from 'react';

// Only tokenize the JS, JSX and JSON emitted by the studio. React escapes all text.
const tokens = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|\b(?:import|from|export|function|const|return|true|false|null)\b|[A-Za-z_$][\w$]*(?=\(|=|\s*\/?>)|[{}[\](),:;<>]/gi;

export const HighlightedCode = memo(function HighlightedCode({ code }: { code: string }) {
  const parts = [];
  let start = 0;
  for (const match of code.matchAll(tokens)) {
    const value = match[0];
    const index = match.index!;
    parts.push(code.slice(start, index));
    start = index + value.length;
    const type = code[start] === '=' ? 'key' : /^["']/.test(value) ? (code[start] === ':' ? 'key' : 'string')
      : /^[-\d]/.test(value) ? 'number'
      : /^\w/.test(value) ? (code[start] === '(' ? 'call' : 'keyword') : 'symbol';
    parts.push(<span key={index} className={'syntax-' + type}>{value}</span>);
  }
  return <pre className="snippet" tabIndex={0}><code>{parts}{code.slice(start)}</code></pre>;
});

export function CodePanel({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return <section className="controls-card code-panel">
    <button className="code-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      <span>{expanded ? 'Hide code' : 'Show code'}</span><span aria-hidden="true">{expanded ? '−' : '+'}</span>
    </button>
    {children}
  </section>;
}
