import React, { useState, useRef, useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { Avatar, AvatarProvider, useAgentAvatar, type AvatarHandle } from 'gb-avatars';

const events: string[] = [];
function Fixture() {
  const agent = useAgentAvatar({ initialState: 'waking' });
  const ref = useRef<AvatarHandle>(null);
  const [size, setSize] = useState(120);
  const [count, setCount] = useState(0);
  useEffect(() => {
    Object.assign(window, {
      events, setCount, resize: () => setSize(150), avatar: ref,
      firstMotion: ref.current!.getMotion(), firstSVG: document.querySelector('svg')
    });
  }, []);
  if (count) return <>{Array.from({ length: count }, (_, i) =>
    <Avatar seed={i} size={48} key={i} state="working" isFollowingPointer pauseWhenOffscreen={false} />)}</>;
  return <AvatarProvider config={{ motion: { defaultZoom: 0.75 } }}>
    <Avatar ref={ref} {...agent.avatarProps} idPrefix="test" size={size} seed="alice"
      color={size === 120 ? 'red' : 'blue'} autoBlink={false} aria-label="Test avatar"
      onAnimationStart={type => events.push('start ' + type)}
      onAnimationEnd={type => events.push('end ' + type)} />
    <output>{agent.state}</output>
  </AvatarProvider>;
}
hydrateRoot(document.querySelector('main')!, <Fixture />, {
  onRecoverableError: error => console.error(error)
});
