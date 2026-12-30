import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Avatar, generateSVG } from 'gb-avatars';
import { cases } from './matrix-cases.mjs';

window.results = Object.fromEntries(cases.map(props => [props.idPrefix, generateSVG(props)]));
function Shapes() {
  React.useEffect(() => { window.hydrated = true; }, []);
  return cases.map(props => <Avatar key={props.idPrefix} isStatic {...props} />);
}
hydrateRoot(document.querySelector('main'), <Shapes />, { onRecoverableError: error => console.error(error) });

const ref = React.createRef();
const root = createRoot(document.querySelector('aside'));
window.renderAvatar = state => root.render(<Avatar isStatic ref={ref} state={state} />);
window.avatarState = () => ref.current?.getState();
