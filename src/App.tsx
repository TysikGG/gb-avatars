import React, { useState, useRef } from 'react';
import { Avatar, useReducedMotion } from './react/Avatar';
import { AvatarPicker } from './demo/AvatarPicker';
import { useAvatarGaze } from './react/useAvatarGaze';
import { BehaviorPanel } from './demo/BehaviorPanel';
import { MotionLibrary, useMotionLibrary } from './demo/MotionLibrary';
import { TelemetryHUD } from './demo/TelemetryHUD';
import { CustomShapeStudio } from './demo/CustomShapeStudio';
import { useTimingPreview } from './demo/useTimingPreview';
import { ConfigStudio } from './demo/ConfigStudio';
import { CodeSnippet } from './demo/CodeSnippet';
import { generateAvatar, updateEngineConfig, type PerformanceMode, type AvatarHandle, type Reaction } from './core';
import { useAgentAvatar, useEngineConfig } from './react';
import { AnimationBuilder, readAnimation } from './demo/AnimationBuilder';
import { Timeline } from './demo/Timeline';
import { readPreset } from './demo/preset';

const sections = [
  { title: 'Avatar', pages: { picker: 'Shapes & color', studio: 'Custom SVG' } },
  { title: 'Behavior', pages: { behavior: 'States & reactions', timeline: 'Sequence' } },
  { title: 'Motion', pages: { library: 'Library', animate: 'Keyframe editor' } },
  { title: 'Settings', pages: { config: 'Engine' } }
] as const;
type Page = 'picker' | 'studio' | 'behavior' | 'timeline' | 'library' | 'animate' | 'config';

function initialPage(): Page {
  const { hash, search } = window.location;
  if (hash === '#studio' || search.includes('studio')) return 'studio';
  if (hash === '#config' || search.includes('config')) return 'config';
  if (hash === '#animate') return 'animate';
  if (hash === '#indev' || hash === '#motion') return 'library';
  return 'picker';
}

const initial = readPreset();
if (initial.config) updateEngineConfig(initial.config);

export function App() {
  const [seed, setSeed] = useState(String(initial.seed ?? ''));
  const [selectedShape, setShape] = useState(initial.shape);
  const [selectedColor, setColor] = useState(initial.color as string | undefined);
  const generated = generateAvatar(seed || undefined);
  const shape = selectedShape ?? generated.shape;
  const color = selectedColor ?? generated.color;
  const [expression, setExpression] = useState(initial.expression ?? 'auto');
  const [reaction, setReaction] = useState<Reaction>();
  const { state: agentState, setState: setAgentState, avatarProps } = useAgentAvatar({ initialState: initial.state });
  const [mode, setMode] = useState<PerformanceMode>('auto');
  const [message, setMessage] = useState('');
  const { diff } = useEngineConfig();
  const reduced = useReducedMotion('system');
  const [allowMotion, setAllowMotion] = useState(false);
  const frozen = reduced && !allowMotion;
  const options = { seed: seed || undefined, shape: selectedShape, color: selectedColor, state: agentState,
    expression, size: 192, config: diff ?? undefined };

  async function share() {
    const hash = new URLSearchParams({ avatar: JSON.stringify(options) }).toString();
    location.hash = hash;
    try {
      await navigator.clipboard.writeText(location.href);
      setMessage(location.protocol === 'file:' ? 'Local link copied. Share the fragment after # with another copy of this build.' : 'Preset link copied');
    } catch { setMessage('Copy the preset link from your address bar.'); }
  }

  const [activeTab, setActiveTab] = useState<Page>(initialPage);
  const section = sections.find(group => activeTab in group.pages)!;
  const library = activeTab === 'library';
  const editing = activeTab === 'animate';
  const [previewHost, setPreviewHost] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState(readAnimation);
  const heroRef = useRef<AvatarHandle>(null);
  const timing = useTimingPreview(heroRef, activeTab === 'config', frozen || mode === 'static');
  const heroHostRef = useRef<HTMLDivElement>(null);

  // Track pointer gaze for telemetry
  const liveGaze = useAvatarGaze(heroHostRef, {
    enabled: activeTab === 'config',
    global: true,
    gazeScale: 0.5
  });

  const lab = useMotionLibrary(heroRef, library && !frozen);
  const selectState = React.useCallback((id: string) => {
    timing.show();
    const current = heroRef.current;
    if (current?.getState() === id) current.setState(id);
    else setAgentState(id);
  }, [setAgentState]);

  const heroOptions = library ? { ...options, state: undefined, size: 260, expression: expression === 'auto' ? lab.item.expression : expression }
    : timing.label ? { ...options, state: undefined, expression: 'neutral' as const }
    : { ...options, ...avatarProps };
  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <h1 className="title">GB Avatars</h1>
        <p className="subtitle">SVG avatar studio · React &amp; JavaScript</p>
      </header>

      <aside ref={setPreviewHost} className="preview-column">
      {!editing && <>
      <div className="stage-card">
        <div
          ref={heroHostRef}
          className="avatar-stage"
          title={library ? 'Replay movement' : 'Click to spin'}
        >
          <Avatar
            ref={heroRef}
            key={library ? 'library' : timing.label ?? 'studio'}
            autoBlink={!timing.label}
            {...heroOptions}
            performance={library ? lab.paused ? 'static' : 'auto' : mode}
            reducedMotion={allowMotion ? 'never' : 'system'}
            onAnimationEnd={lab.onEnd}
            onReady={() => { setReaction(undefined); if (library && !lab.paused && !lab.ended) lab.start(); }}
            onReactionEnd={() => setReaction(undefined)}
            aria-label={library ? 'Replay movement' : 'Spin avatar'}
            onClick={library && !frozen ? () => lab.play(lab.index) : undefined}
            isFollowingPointer={!library && !timing.label && !['turntable', 'showcase', 'sleeping'].includes(agentState)}
            interactive
            pokeOnClick={library ? false : 'spin'}
          />
        </div>

        <div className="tool-row">
          <span className="live-state" aria-live="polite">{library ? lab.item.name : timing.label ?? reaction ?? agentState}</span>
          {timing.label && <button className="chip-btn" onClick={() => timing.show()}>Exit preview</button>}
          {!library && <select aria-label="Performance" value={mode} onChange={e => setMode(e.target.value as PerformanceMode)}>
            {['auto', 'quality', 'balanced', 'eco', 'static'].map(value => <option key={value} value={value}>{value === 'auto' ? 'Auto FPS' : value.charAt(0).toUpperCase() + value.slice(1)}</option>)}
          </select>}
        </div>
        <div className="tool-row">
          <input aria-label="Seed" placeholder="Optional seed" value={seed} onChange={e => {
            setSeed(e.target.value); setShape(undefined); setColor(undefined); if (activeTab === 'studio') setActiveTab('picker');
          }} />
          <button className="chip-btn" onClick={() => {
            setSeed(''); setShape(undefined); setColor(undefined); if (activeTab === 'studio') setActiveTab('picker');
          }}>Reset look</button>
        </div>
        <div className="tool-row">
          {['SVG', 'PNG'].map(format => <button key={format} className="chip-btn"
            onClick={() => heroRef.current?.download('avatar.' + format.toLowerCase(), { size: 512 })
              .catch(() => setMessage('Could not export ' + format))}>Save {format}</button>)}
          {!library && <button className="chip-btn active" onClick={share}>Share</button>}
        </div>
        {reduced && <button className="chip-btn" onClick={() => setAllowMotion(!allowMotion)}>
          {allowMotion ? 'Restore reduced motion' : 'Enable motion in preview'}</button>}
        {message && <small role="status">{message}</small>}
      </div>
      {library ? <CodeSnippet key="motion" options={heroOptions}
        preset={{ id: lab.item.id, speed: lab.speed, intensity: lab.strength }} /> : <CodeSnippet options={options} still={mode === 'static'} />}
      </>}
      </aside>
      <main className="studio-column">
      <div className="stage-card">
        <nav className="tab-buttons" aria-label="Studio">
          {sections.map(group => <button key={group.title} className={`tab-btn ${group === section ? 'active' : ''}`}
            aria-pressed={group === section} onClick={() => {
              if (group !== section) setActiveTab(Object.keys(group.pages)[0] as Page);
            }}>{group.title}</button>)}
        </nav>
        {activeTab !== 'config' && <nav className="subnav" aria-label={section.title}>
          {Object.entries(section.pages).map(([id, label]) => <button key={id} aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id as Page)}>{label}</button>)}
        </nav>}
        {activeTab === 'behavior' && <BehaviorPanel state={agentState} selectState={selectState}
          expression={expression} setExpression={setExpression} reaction={reaction}
          react={type => { heroRef.current?.react(type); setReaction(type); }}
          blink={() => heroRef.current?.blink()} frozen={frozen || mode === 'static'} />}
        {editing && previewHost && <AnimationBuilder host={previewHost} options={options} draft={draft}
          change={setDraft} frozen={frozen} enable={() => setAllowMotion(true)} />}
        {library && (frozen ? <p className="subtitle">Your system has reduced motion enabled. Use the preview control to play movements.</p> : <MotionLibrary lab={lab} />)}
        {activeTab === 'timeline' && <Timeline onState={selectState} />}

        {activeTab === 'picker' && (
          <AvatarPicker
            shape={shape}
            color={color}
            onShapeChange={(newShape) => setShape(newShape)}
            onColorChange={(newColor) => setColor(newColor)}
          />
        )}

        {activeTab === 'studio' && (
          <CustomShapeStudio
            initialSvg={/^\s*(<|[Mm]\s*[\d.-])/.test(shape) ? shape : undefined}
            onSvgChange={setShape}
          />
        )}

        {activeTab === 'config' && <ConfigStudio preview={timing.show} />}
      </div>

      {activeTab === 'config' && <details className="controls-card diagnostics">
        <summary>Live diagnostics</summary>
        <TelemetryHUD gaze={liveGaze} shape={shape} color={color} expression={expression} />
      </details>}
      </main>
    </div>
  );
}
export default App;
