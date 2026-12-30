import { useEffect, useRef, useState, type RefObject } from 'react';
import type { AvatarHandle } from '../core';
import { motionPresets, createMotionPreset, type Family } from '../core/animations/motions';

const families = ['Basics', 'Gestures', 'Flight', 'Elastic', 'Rhythm', 'Illusions'] as const;

export function useMotionLibrary(ref: RefObject<AvatarHandle | null>, enabled: boolean) {
  const [index, setIndex] = useState(motionPresets.findIndex(m => m.id === 'bounce'));
  const [speed, setSpeed] = useState(1);
  const [strength, setStrength] = useState(1);
  const [playback, setPlayback] = useState('Once');
  const [take, setTake] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [family, setFamily] = useState<Family>('Basics');
  const item = motionPresets[index];
  function play(next: number) {
    setIndex(next);
    setFamily(motionPresets[next].family);
    setPaused(false);
    setEnded(false);
    setTake(t => t + 1);
  }
  function random() {
    play((index + 1 + Math.floor(Math.random() * (motionPresets.length - 1))) % motionPresets.length);
  }
  const animation = createMotionPreset(item.id, { speed, intensity: strength });
  function onEnd(type: string) {
    if (type !== item.id || !enabled) return;
    if (playback === 'Shuffle') random();
    else if (playback === 'Loop') ref.current?.poke(animation);
    else setEnded(true);
  }
  const start = () => {
    if (!enabled || !ref.current) return;
    ref.current.getMotion()?.cancelPokes?.();
    ref.current.poke(animation);
  };
  const lastTake = useRef(-1);
  useEffect(() => {
    if (!enabled) {
      setPaused(false);
      setEnded(false);
      lastTake.current = -1;
      return;
    }
    if (!paused && lastTake.current !== take) {
      lastTake.current = take;
      start();
    }
  }, [enabled, take, paused]);
  return { item, index, play, random, onEnd, start, family, setFamily, speed, strength, paused, ended, playback, setPlayback,
    pause: () => ended ? play(index) : setPaused(!paused),
    tempo: (v: number) => { setSpeed(v); play(index); },
    power: (v: number) => { setStrength(v); play(index); } };
}

function Trace({ item }: { item: typeof motionPresets[number] }) {
  const animation = createMotionPreset(item.id);
  const points = Array.from({ length: 49 }, (_, i) => {
    const pose = animation.evaluate(i / 48);
    const y = 16 - 12 * Math.tanh((pose.lift ?? 0) * 2 + (pose.shift ?? 0) + (pose.squash![0] - 1) * 2
      + Math.sin(((pose.roll ?? 0) + (pose.yaw ?? 0) + (pose.pitch ?? 0)) * Math.PI / 180));
    return i * 2 + ',' + y.toFixed(1);
  });
  return <svg viewBox="0 0 96 32" aria-hidden="true">
    <path d="M0 16H96" stroke="currentColor" opacity=".18" strokeDasharray="2 3"/>
    <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>;
}

export function MotionLibrary({ lab }: { lab: ReturnType<typeof useMotionLibrary> }) {
  return <section className="lab">

    <div className="lab-player">
      <div className="section-head"><strong>{lab.item.name}</strong>
        <span>{(lab.item.duration / lab.speed).toFixed(2)} s</span></div>
      <div className="tool-row">
        <button className="chip-btn active" onClick={lab.pause}>{lab.ended ? 'Play' : lab.paused ? 'Resume' : 'Pause'}</button>
        {!lab.ended && <button className="chip-btn" onClick={() => lab.play(lab.index)}>Replay</button>}
        <button className="chip-btn" onClick={lab.random}>Random</button>
        <select aria-label="Playback" value={lab.playback} onChange={e => { lab.setPlayback(e.target.value); if (lab.ended) lab.play(lab.index); }}>
          <option>Loop</option><option>Once</option><option>Shuffle</option>
        </select>
      </div>
      <label>Speed<input type="range" min=".25" max="2" step=".05" value={lab.speed} onChange={e => lab.tempo(+e.target.value)} />
        <output>{lab.speed.toFixed(2)}×</output></label>
      <label>Intensity<input type="range" min=".4" max="1.2" step=".05" value={lab.strength} onChange={e => lab.power(+e.target.value)} />
        <output>{Math.round(lab.strength * 100)}%</output></label>
    </div>
    <div className="section-head"><h2>Movements</h2><span>{motionPresets.length} presets</span></div>
    <div className="chips-group">{families.map(f =>
      <button key={f} aria-pressed={lab.family === f} className="chip-btn" onClick={() => lab.setFamily(f)}>{f}</button>
    )}</div>
    <div className="lab-grid">{motionPresets.map((item, i) => item.family === lab.family &&
      <button key={item.name} aria-label={item.name} aria-pressed={lab.index === i} onClick={() => lab.play(i)}>
        <Trace item={item}/><span>{item.name}</span><small>{item.duration}s</small>
      </button>)}</div>
  </section>;
}
