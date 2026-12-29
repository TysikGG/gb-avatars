import React, { useState, useRef } from 'react';
import { Avatar } from './react/Avatar';
import { AvatarPicker } from './demo/AvatarPicker';
import { useAvatarGaze } from './react/useAvatarGaze';
import { EXPRESSIONS } from './core/expressions';
import { TelemetryHUD } from './demo/TelemetryHUD';
import { CustomShapeStudio } from './demo/CustomShapeStudio';
import { ConfigStudio } from './demo/ConfigStudio';
import { CodeSnippet } from './demo/CodeSnippet';
import { AvatarHandle, PokeType, Expression, AgentState } from './core/types';
import { LIFECYCLE_GROUPS } from './core/index';

import { generateAvatar, updateEngineConfig, type PerformanceMode } from './core';
import { useAgentAvatar, useEngineConfig } from './react';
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
  const [expression, setExpression] = useState<Expression>((initial.expression ?? 'neutral') as Expression);
  const { state: agentState, setState: setAgentState, avatarProps } = useAgentAvatar({ initialState: initial.state });
  const [mode, setMode] = useState<PerformanceMode>('auto');
  const [message, setMessage] = useState('');
  const { diff, updateConfig } = useEngineConfig();
  const options = { seed: seed || undefined, shape: selectedShape, color: selectedColor, state: agentState,
    expression, size: 160, config: diff ?? undefined };

  async function share() {
    const hash = new URLSearchParams({ avatar: JSON.stringify(options) }).toString();
    location.hash = hash;
    try {
      await navigator.clipboard.writeText(location.href);
      setMessage(location.protocol === 'file:' ? 'Local link copied. Share the fragment after # with another copy of this build.' : 'Preset link copied');
    } catch { setMessage('Copy the preset link from your address bar.'); }
  }

  const [activeGroupIndex, setActiveGroupIndex] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'picker' | 'studio' | 'config' | 'timeline'>(() =>
    typeof window !== 'undefined' &&
    (window.location.hash === '#studio' || window.location.search.includes('studio'))
      ? 'studio'
      : typeof window !== 'undefined' &&
        (window.location.hash === '#config' || window.location.search.includes('config'))
        ? 'config'
        : 'picker'
  );

  const heroRef = useRef<AvatarHandle>(null);
  const heroHostRef = useRef<HTMLDivElement>(null);

  // Track pointer gaze for telemetry
  const liveGaze = useAvatarGaze(heroHostRef, {
    enabled: true,
    global: true,
    gazeScale: 0.5
  });

  const handlePoke = (type: PokeType) => {
    if (heroRef.current) {
      heroRef.current.poke(type);
    }
  };

  const handleBlink = () => {
    if (heroRef.current) {
      heroRef.current.blink();
    }
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <h1 className="title">GB Avatars</h1>
        <p className="subtitle">SVG avatar studio · React &amp; JavaScript</p>
      </header>

      <aside className="preview-column">
      <div className="stage-card">
        <div
          ref={heroHostRef}
          className="avatar-stage"
          title="Click to spin the bot!"
        >
          <Avatar
            ref={heroRef}
            {...options}
            {...avatarProps}
            performance={mode}
            aria-label="Spin avatar"
            isFollowingPointer
            interactive
            pokeOnClick="spin"
          />
        </div>

        <div className="tool-row">
          <span className="live-state">{agentState}</span>
          <select aria-label="Performance" value={mode} onChange={e => setMode(e.target.value as PerformanceMode)}>
            {['auto', 'quality', 'balanced', 'eco', 'static'].map(value => <option key={value}>{value}</option>)}
          </select>
        </div>
        <div className="tool-row">
          <input aria-label="Seed" placeholder="Optional seed" value={seed} onChange={e => {
            setSeed(e.target.value); setShape(undefined); setColor(undefined); setActiveTab('picker');
          }} />
          <button className="chip-btn" onClick={() => {
            setSeed(''); setShape(undefined); setColor(undefined); setActiveTab('picker');
          }}>Reset look</button>
        </div>
        <div className="tool-row">
          {['SVG', 'PNG'].map(format => <button key={format} className="chip-btn"
            onClick={() => heroRef.current?.download('avatar.' + format.toLowerCase(), { size: 512 })
              .catch(() => setMessage('Could not export ' + format))}>Save {format}</button>)}
          <button className="chip-btn active" onClick={share}>Share</button>
        </div>
        {message && <small role="status">{message}</small>}
      </div>
      <CodeSnippet options={options} />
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
          <button className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`}
            onClick={() => setActiveTab('timeline')}>Timeline</button>
        </div>
        {activeTab === 'timeline' && <Timeline onState={setAgentState} />}

        {/* Tab 1: Shape & Color Picker */}
        {activeTab === 'picker' && (
          <AvatarPicker
            shape={shape}
            color={color}
            onShapeChange={(newShape) => setShape(newShape)}
            onColorChange={(newColor) => setColor(newColor)}
          />
        )}

        {/* Tab 2: Custom Shape Studio (Screenshots 2 & 3 removed) */}
        {activeTab === 'studio' && (
          <CustomShapeStudio
            onSvgChange={(svgStr) => {
              setShape(svgStr);
            }}
          />
        )}

        {/* Tab 3: Dynamic Engine Config Studio */}
        {activeTab === 'config' && <ConfigStudio />}
      </div>

      {/* Expressions & Poke Actions */}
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
        {/* Agent Lifecycle States (53 States in 5 Groups) */}
        <div>
          <div className="section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Agent states</span>
            <span style={{ fontSize: '0.8rem', opacity: 0.7, fontWeight: 400 }}>
              Active: <strong>{agentState}</strong>
            </span>
          </div>

          {/* Group category tabs */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
            {LIFECYCLE_GROUPS.map((grp, idx) => (
              <button
                key={grp.label}
                type="button"
                onClick={() => setActiveGroupIndex(idx)}
                style={{
                  background: activeGroupIndex === idx ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  color: activeGroupIndex === idx ? '#fff' : '#9aa0a6',
                  border: activeGroupIndex === idx ? '1px solid rgba(255, 255, 255, 0.3)' : '1px solid transparent',
                  borderRadius: '8px',
                  padding: '4px 10px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {grp.label} ({grp.states.length})
              </button>
            ))}
          </div>

          {activeGroupIndex === 2 && <p className="subtitle">Morph states play their base clips. Shape effects are pending.</p>}
          {/* State chips */}
          <div className="chips-group" style={{ maxHeight: '160px', overflowY: 'auto', padding: '2px' }}>
            {LIFECYCLE_GROUPS[activeGroupIndex]?.states.map((st) => (
              <button
                key={st}
                type="button"
                className={`chip-btn ${agentState === st ? 'active' : ''}`}
                onClick={() => setAgentState(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Expressions */}
        <div>
          <div className="section-title">Facial Expressions Override (9 Expressions)</div>
          <div className="chips-group">
            {EXPRESSIONS.map((expr) => (
              <button
                key={expr}
                type="button"
                className={`chip-btn ${expression === expr ? 'active' : ''}`}
                onClick={() => setExpression(expr)}
              >
                {expr.charAt(0).toUpperCase() + expr.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Poke Triggers */}
        <div>
          <div className="section-title">Animations & Triggers (13 3D Physics Animations)</div>
          <div className="chips-group">
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('spin')}
            >
              💫 Spin
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('bounce')}
            >
              🏀 Bounce
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('nod')}
            >
              👇 Nod
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('wave')}
            >
              👋 Wave
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('hop')}
            >
              🐰 Hop
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('wiggle')}
            >
              🍮 Wiggle
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('shake')}
            >
              🙅 Shake
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('tilt')}
            >
              🤔 Tilt
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('pulse')}
            >
              💓 Pulse
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('groove')}
            >
              🎶 Groove
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('dizzy')}
            >
              🌀 Dizzy
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('recoil')}
            >
              ⚡ Recoil
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={() => handlePoke('celebrate')}
            >
              🎉 Celebrate
            </button>
            <button
              type="button"
              className="chip-btn action"
              onClick={handleBlink}
            >
              👁️ Blink
            </button>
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

      </main>
    </div>
  );
}
export default App;
