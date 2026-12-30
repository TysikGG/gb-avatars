import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Avatar, generateSVG, ALL_BUILTIN_SHAPES } from 'gb-avatars';

window.results = Object.fromEntries(ALL_BUILTIN_SHAPES.map(shape => [shape, generateSVG({ shape, idPrefix: shape })]));
function Shapes() {
  React.useEffect(() => { window.hydrated = true; }, []);
  return ALL_BUILTIN_SHAPES.map(shape => <Avatar key={shape} isStatic idPrefix={shape} shape={shape} />);
}
hydrateRoot(document.querySelector('main'), <Shapes />, { onRecoverableError: error => console.error(error) });

const ref = React.createRef();
const root = createRoot(document.querySelector('aside'));
window.renderAvatar = state => root.render(<Avatar isStatic ref={ref} state={state} />);
window.avatarState = () => ref.current?.getState();
