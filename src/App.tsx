import React, { useState, useRef } from 'react';
import { Avatar, useReducedMotion } from './react/Avatar';
import { AvatarPicker } from './demo/AvatarPicker';
import { useAvatarGaze } from './react/useAvatarGaze';
import { BehaviorPanel } from './demo/BehaviorPanel';
import { InDev, useExperiments } from './demo/InDev';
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
  const { diff, updateConfig } = useEngineConfig();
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

  const [activeTab, setActiveTab] = useState<'picker' | 'studio' | 'config' | 'animate' | 'timeline' | 'indev'>(() =>
    typeof window !== 'undefined' &&
    (window.location.hash === '#studio' || window.location.search.includes('studio'))
      ? 'studio'
      : typeof window !== 'undefined' &&
        (window.location.hash === '#config' || window.location.search.includes('config'))
        ? 'config'
        : location.hash === '#animate' ? 'animate' : location.hash === '#indev' ? 'indev' : 'picker'
  );

  const editing = activeTab === 'animate';
  const [previewHost, setPreviewHost] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState(readAnimation);
  const heroRef = useRef<AvatarHandle>(null);
  const timing = useTimingPreview(heroRef, activeTab === 'config', frozen || mode === 'static');
  const heroHostRef = useRef<HTMLDivElement>(null);

  // Track pointer gaze for telemetry
  const liveGaze = useAvatarGaze(heroHostRef, {
    enabled: !editing && activeTab !== 'indev',
    global: true,
    gazeScale: 0.5
  });

  const inDev = activeTab === 'indev';
  const lab = useExperiments(heroRef, inDev && !frozen);
  const selectState = React.useCallback((id: string) => {
    timing.show();
    const current = heroRef.current;
    if (current?.getState() === id) current.setState(id);
    else setAgentState(id);
  }, [setAgentState]);

  const heroOptions = inDev ? { ...options, state: undefined, size: 260, expression: lab.item.expression }
    : timing.label ? { ...options, state: undefined, expression: 'neutral' as const }
    : { ...options, ...avatarProps };
  const poke = (name: string) => {
    const avatar = heroRef.current;
    if (name === 'blink') return avatar?.blink();
    avatar?.getMotion()?.cancelPokes?.();
    avatar?.poke(name);
  };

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
          title="Click to spin"
        >
          <Avatar
            ref={heroRef}
            key={inDev ? 'lab' : timing.label ?? 'studio'}
            autoBlink={!timing.label}
            {...heroOptions}
            performance={inDev ? lab.paused ? 'static' : 'auto' : mode}
            reducedMotion={allowMotion ? 'never' : 'system'}
            onAnimationEnd={lab.onEnd}
            onReady={() => { setReaction(undefined); if (inDev && !lab.paused && !lab.ended) lab.start(); }}
            onReactionEnd={() => setReaction(undefined)}
            aria-label="Spin avatar"
            isFollowingPointer={!inDev && !timing.label && !['turntable', 'showcase', 'sleeping'].includes(agentState)}
            interactive
            pokeOnClick="spin"
          />
        </div>

        <div className="tool-row">
          <span className="live-state" aria-live="polite">{inDev ? lab.item.name : timing.label ?? reaction ?? agentState}</span>
          {timing.label && <button className="chip-btn" onClick={() => timing.show()}>Exit preview</button>}
          {!inDev && <select aria-label="Performance" value={mode} onChange={e => setMode(e.target.value as PerformanceMode)}>
            {['auto', 'quality', 'balanced', 'eco', 'static'].map(value => <option key={value}>{value}</option>)}
          </select>}
        </div>
        <div className="tool-row">
          <input aria-label="Seed" placeholder="Optional seed" value={seed} onChange={e => {
            setSeed(e.target.value); setShape(undefined); setColor(undefined); if (!inDev) setActiveTab('picker');
          }} />
          <button className="chip-btn" onClick={() => {
            setSeed(''); setShape(undefined); setColor(undefined); if (!inDev) setActiveTab('picker');
          }}>Reset look</button>
        </div>
        <div className="tool-row">
          {['SVG', 'PNG'].map(format => <button key={format} className="chip-btn"
            onClick={() => heroRef.current?.download('avatar.' + format.toLowerCase(), { size: 512 })
              .catch(() => setMessage('Could not export ' + format))}>Save {format}</button>)}
          {!inDev && <button className="chip-btn active" onClick={share}>Share</button>}
        </div>
        {reduced && <button className="chip-btn" onClick={() => setAllowMotion(!allowMotion)}>
          {allowMotion ? 'Restore reduced motion' : 'Enable motion in preview'}</button>}
        {message && <small role="status">{message}</small>}
      </div>
      {!inDev && <CodeSnippet options={options} />}
      </>}
      </aside>
      <main className="studio-column">
      <div className="stage-card">
        <div className="tab-buttons">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'picker' ? 'active' : ''}`}
            onClick={() => setActiveTab('picker')}
          >
            Builder
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'studio' ? 'active' : ''}`}
            onClick={() => setActiveTab('studio')}
          >
            SVG editor
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'config' ? 'active' : ''}`}
            onClick={() => setActiveTab('config')}
          >
            Engine
          </button>
          <button className={`tab-btn ${editing ? 'active' : ''}`}
            onClick={() => setActiveTab('animate')}>Animate</button>
          <button className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`}
            onClick={() => setActiveTab('timeline')}>Timeline</button>
          <button className={`tab-btn lab-tab ${inDev ? 'active' : ''}`}
            onClick={() => setActiveTab('indev')}>InDev</button>
        </div>
        {editing && previewHost && <AnimationBuilder host={previewHost} options={options} draft={draft}
          change={setDraft} frozen={frozen} enable={() => setAllowMotion(true)} />}
        {inDev && (frozen ? <p className="subtitle">Your system has reduced motion enabled. Use the preview control to play experiments.</p> : <InDev lab={lab} />)}
        {activeTab === 'timeline' && <Timeline onState={selectState} />}

        {/* Tab 1: Shape & Color Picker */}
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
            onSvgChange={(svgStr) => {
              setShape(svgStr);
            }}
          />
        )}

        {/* Tab 3: Dynamic Engine Config Studio */}
        {activeTab === 'config' && <ConfigStudio preview={timing.show} />}
      </div>

      {!inDev && !editing && <>
      <BehaviorPanel state={agentState} selectState={selectState} expression={expression}
        setExpression={setExpression} reaction={reaction} react={type => {
          heroRef.current?.react(type);
          setReaction(type);
        }} poke={poke} frozen={frozen || mode === 'static'} />
      <div className="controls-card">
        <div>
          <div className="section-title">Motion presets</div>
          <div className="chips-group">
            {(['Calm', 'Default', 'Lively'] as const).map((label, index) =>
              <button key={label} className="chip-btn" onClick={() => updateConfig({
                motion: { blinkDuration: [0.42, 0.26, 0.16][index], morphDuration: [0.48, 0.28, 0.14][index] },
                gaze: { gazeFactor: [0.26, 0.55, 0.82][index] }
              })}>{label}</button>)}
          </div>
        </div>
      </div>
      {/* Live Telemetry HUD */}
      <TelemetryHUD
        gaze={liveGaze}
        shape={shape}
        color={color}
        expression={expression}
      />

      </>}
      </main>
    </div>
  );
}
export default App;
