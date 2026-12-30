import { CodePanel, HighlightedCode } from './HighlightedCode';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { defineAnimation, EXPRESSIONS, type AnimationKeyframe, type AvatarOptions } from '../core';
import { prepareAvatar } from '../core/avatar';
import { renderSvgTree } from '../core/rasterizer/svg-renderer';
import { patchSvg, saveBlob, toPNG } from '../react/svg';

type Draft = { name: string; duration: number; keyframes: AnimationKeyframe[] };
const example: Draft = { name: 'Spring hop', duration: 1.2, keyframes: [
  { at: .18, lift: 0, squash: [1.18, .8], roll: -8 },
  { at: .32, squash: [.91, 1.1] },
  { at: .5, lift: .58, roll: 14, easing: 'easeOut' },
  { at: .8, lift: 0, squash: [1.12, .87], roll: -4, easing: 'easeIn' }
] };
const storage = 'gb-avatars.animation.v1';
export function readAnimation(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(storage) ?? 'null');
    if (saved && typeof saved.name === 'string') {
      return validateDraft(saved);
    }
  } catch { /* Storage may be disabled in offline previews. */ }
  return example;
}

const controls = [
  ['shift', 'Shift', -1, 1, .01], ['lift', 'Lift', -1, 1, .01],
  ['pitch', 'Pitch', -360, 360, 1], ['yaw', 'Yaw', -360, 360, 1],
  ['roll', 'Roll', -360, 360, 1], ['zoom', 'Zoom', .1, 2, .01],
  ['width', 'Width', .1, 2, .01], ['height', 'Height', .1, 2, .01]
] as const;
// The editor uses a 1% timeline. Reject lossy imports instead of rounding or dropping tracks.
function validateDraft(value: Draft): Draft {
  if (!value || typeof value.name !== 'string' || value.name.length > 48 || value.duration < .2 ||
      value.duration > 10 || !Array.isArray(value.keyframes) || value.keyframes.length > 101 ||
      Object.keys(value).some(k => !['name', 'duration', 'keyframes'].includes(k)))
    throw new Error('Expected an editor project with name, duration (0.2–10 s) and keyframes.');
  defineAnimation(value);
  for (const f of value.keyframes) {
    if (percent(f) / 100 !== f.at) throw new Error('Use whole percentages for keyframe times.');
    for (const key of Object.keys(f)) {
      if (['at', 'easing', 'expression', 'lids', 'gaze'].includes(key)) continue;
      if (key === 'squash' && f.squash?.every(v => v >= .1 && v <= 2)) continue;
      const control = controls.find(([id]) => id === key && id !== 'width' && id !== 'height');
      const n = f[key as keyof AnimationKeyframe];
      if (!control || typeof n !== 'number' || n < control[2] || n > control[3])
        throw new Error('Unsupported track or value for ' + key);
    }
    if (!Object.keys(f).some(k => k !== 'at' && k !== 'easing')) throw new Error('Empty keyframe.');
  }
  return value;
}
const percent = (f: AnimationKeyframe) => Math.round(f.at * 100);
const round = (n: number) => Math.round(n * 100) / 100;

export function AnimationBuilder({ host, options, frozen, enable, draft, change }: {
  host: HTMLElement; enable: () => void; options: AvatarOptions; frozen: boolean; draft: Draft; change: (next: Draft) => void;
}) {
  const [stageZoom, setStageZoom] = useState(100);
  const [time, setTime] = useState(() => percent(draft.keyframes[Math.floor(draft.keyframes.length / 2)]));
  const [playing, play] = useState(false);
  const [loop, setLoop] = useState(true);
  const [saved, setSaved] = useState(true);
  const [feedback, setFeedback] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');
  async function load(project: File) {
    try {
      if (project.size > 128 * 1024) throw new Error('File exceeds 128 KB.');
      const next = validateDraft(JSON.parse(await project.text()));
      update(next, percent(next.keyframes[0]));
      setImportError('');
    } catch (error) {
      setImportError('Cannot import JSON. ' + (error instanceof Error ? error.message : 'Check your file.'));
    }
  }
  const [previous, setPrevious] = useState<Draft>();
  const gesture = useRef<Draft | undefined>(undefined);
  const canvas = useRef<HTMLDivElement>(null);
  const { duration, keyframes } = draft;
  const name = draft.name.trim() || 'My animation';
  const animation = useMemo(() => defineAnimation({ name, duration, keyframes }), [name, duration, keyframes]);
  const preview = useMemo(() => {
    const avatar = prepareAvatar({ ...options, state: undefined, size: 248, idPrefix: 'pose' });
    const motion = avatar.create();
    // Sample the same motion layer as poke(), keeping idle motion fixed while seeking.
    let progress = 0;
    motion.poke({ ...animation, evaluate: () => animation.evaluate(progress) });
    return {
      draw(el: HTMLElement, p: number) {
        progress = p;
        patchSvg(el, renderSvgTree(avatar.frame(motion), avatar.appearance, 248, 'pose'));
      },
      svg: () => avatar.svg(motion)
    };
  }, [animation, options]);
  useEffect(() => { if (canvas.current) preview.draw(canvas.current, time / 100); }, [preview, time]);
  useEffect(() => {
    try { localStorage.setItem(storage, JSON.stringify({ ...draft, name })); setSaved(true); }
    catch { setSaved(false); }
    setFeedback('');
  }, [draft]);
  useEffect(() => {
    if (frozen) play(false);
    if (!playing || frozen) return;
    let id: number;
    let last = performance.now();
    let position = time;
    function tick(now: number) {
      position += Math.min(100, now - last) / (duration * 10);
      last = now;
      if (position >= 100 && !loop) { setTime(100); play(false); return; }
      position %= 100;
      setTime(position);
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, frozen, loop, duration]);

  const cursor = Math.round(time);
  const frame = keyframes.find(f => percent(f) === cursor);
  const pose = animation.evaluate(cursor / 100);
  const squash = pose.squash ?? [1, 1];
  function seek(t: number) { play(false); setTime(Math.round(t)); }
  function update(next: Draft, t = cursor) {
    seek(t);
    setPrevious(gesture.current ?? draft);
    change(next);
  }
  function put(patch: Partial<AnimationKeyframe>) {
    const next = { ...frame, at: cursor / 100, ...patch };
    const frames = [...keyframes.filter(f => f !== frame), next].sort((a, b) => a.at - b.at);
    update({ ...draft, keyframes: frames }, percent(next));
  }
  // Keep the captured button mounted and leave at least one tick between neighbours.
  function moveFrame(index: number, target: number) {
    const min = index ? percent(keyframes[index - 1]) + 1 : 0;
    const max = index + 1 < keyframes.length ? percent(keyframes[index + 1]) - 1 : 100;
    const t = Math.max(min, Math.min(max, Math.round(target)));
    if (t === percent(keyframes[index])) return;
    const frames = keyframes.slice();
    frames[index] = { ...frames[index], at: t / 100 };
    update({ ...draft, keyframes: frames }, t);
  }
  function capture() {
    put({ ...pose, shift: round(pose.shift ?? 0), lift: round(pose.lift ?? 0), pitch: round(pose.pitch ?? 0),
      yaw: round(pose.yaw ?? 0), roll: round(pose.roll ?? 0), zoom: round(pose.zoom ?? 1),
      squash: [round(squash[0]), round(squash[1])] });
  }
  const json = JSON.stringify({ name, duration, keyframes }, null, 2);
  const code = "import { defineAnimation } from 'gb-avatars/core';\n\nexport const animation = defineAnimation(" + json + ");";
  async function copy() {
    try { await navigator.clipboard.writeText(code); setFeedback('Code copied'); }
    catch { setFeedback('Select the code below to copy it.'); }
  }
  async function download(png: boolean) {
    try {
      const svg = preview.svg();
      saveBlob(png ? await toPNG(svg, 512) : new Blob([svg], { type: 'image/svg+xml' }), png ? 'pose.png' : 'pose.svg');
    } catch { setFeedback('Could not export this pose.'); }
  }
  return <section className="lab animator"
    onPointerDown={event => {
      if (event.target instanceof HTMLInputElement && event.target.type === 'range') gesture.current = draft;
    }}
    onPointerUp={() => { gesture.current = undefined; }}
    onPointerCancel={() => { gesture.current = undefined; }}
    onBlur={() => { gesture.current = undefined; }}>
    {createPortal(<><div className="stage-card">
      <div className="avatar-stage pose-stage">
        <div ref={canvas} className="avatar-host" role="img" aria-label="Animation preview"
          style={{ transform: `scale(${stageZoom / 100})` }} />
      </div>
      <div className="stage-zoom" role="group" aria-label="Preview zoom">
        <button aria-label="Zoom out" disabled={stageZoom === 10} onClick={() => setStageZoom(stageZoom - 10)}>−</button>
        <button aria-label="Reset preview zoom" title="Reset to 100%" onClick={() => setStageZoom(100)}>{stageZoom}%</button>
        <button aria-label="Zoom in" disabled={stageZoom === 200} onClick={() => setStageZoom(stageZoom + 10)}>+</button>
      </div>
      <div className="tool-row"><span className="live-state">{name}</span>
        <output>{(time * duration / 100).toFixed(2)} / {duration.toFixed(2)} s</output></div>
      <div className="tool-row">
        <button className="chip-btn" onClick={() => download(false)}>Save SVG</button>
        <button className="chip-btn" onClick={() => download(true)}>Save PNG</button>
      </div>
    </div>
    <CodePanel>
    <div className="tool-row">
      <strong>Animation code</strong>
      <button className="chip-btn" onClick={() => saveBlob(new Blob([json], { type: 'application/json' }), 'animation.json')}>Save JSON</button>
      <button className="chip-btn active" onClick={copy}>Copy code</button>
    </div>
    {feedback && <small role="status">{feedback}</small>}
    <HighlightedCode code={code} />
    </CodePanel></>, host)}
    <div className="section-head"><h2>Animation builder</h2><span>{saved ? 'Saved locally' : 'Session only'}</span></div>
    {importError && <small role="alert">{importError}</small>}
    <div className="tool-row">
      <input hidden ref={file} type="file" accept=".json,application/json" onChange={event => {
        const project = event.target.files?.[0];
        event.target.value = '';
        if (project) void load(project);
      }} />
      <button className="chip-btn" onClick={() => file.current?.click()}>Import JSON</button>
      <input aria-label="Animation name" maxLength={48} value={draft.name} placeholder="My animation"
        onChange={e => update({ ...draft, name: e.target.value })} />
      <button className="chip-btn" onClick={() => update(example, 50)}>Load example</button>
      <button className="chip-btn" disabled={!previous} onClick={() => previous && update(previous)}>Undo / redo</button>
      <button className="chip-btn" onClick={() => update({ name: 'My animation', duration: 1, keyframes: [{ at: .5, lift: 0 }] }, 50)}>New</button>
    </div>
    <div className="lab-player">
      <div className="tool-row">
        <button className="chip-btn active" disabled={frozen} onClick={() => {
          if (playing) seek(time);
          else { if (time >= 100) setTime(0); play(true); }
        }}>{playing ? 'Pause' : 'Play'}</button>
        <button className="chip-btn" onClick={() => seek(0)}>Rewind</button>
        <button className="chip-btn" aria-pressed={loop} onClick={() => setLoop(!loop)}>Loop</button>
      </div>
      {frozen && <button className="chip-btn" onClick={enable}>Enable motion in preview</button>}
      <label>Duration<input type="range" min=".2" max="10" step=".1" value={duration}
        onChange={e => update({ ...draft, duration: +e.target.value })}/><output>{duration.toFixed(1)} s</output></label>
      <div className="section-head"><strong>Keyframes · {keyframes.length}</strong><span>{cursor}%</span></div>
      <div className="keyline">
        {keyframes.map((f, index) => <button key={index} aria-label={'Keyframe ' + percent(f) + '%'}
          title={percent(f) + '% · Drag or use arrow keys'}
          aria-pressed={frame === f} style={{ left: percent(f) + '%' }}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.focus();
            gesture.current = draft;
            event.currentTarget.setPointerCapture(event.pointerId);
            seek(percent(f));
          }}
          onPointerMove={event => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const rect = event.currentTarget.parentElement!.getBoundingClientRect();
            moveFrame(index, (event.clientX - rect.left) * 100 / rect.width);
          }}
          onLostPointerCapture={() => { gesture.current = undefined; }}
          onKeyDown={event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            moveFrame(index, percent(f) + (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 5 : 1));
          }}
          onClick={() => seek(percent(f))}/>)}
        <input aria-label="Playhead" type="range" min="0" max="100" value={cursor} onChange={e => seek(+e.target.value)} />
      </div>
      <div className="tool-row">
        <button className="chip-btn" disabled={!!frame} onClick={capture}>+ Keyframe</button>
        <button className="chip-btn" disabled={!frame || keyframes.length === 1}
          onClick={() => update({ ...draft, keyframes: keyframes.filter(f => f !== frame) })}>Remove</button>
        <select aria-label="Easing" disabled={!frame} value={frame?.easing ?? 'easeInOut'}
          onChange={e => put({ easing: e.target.value as AnimationKeyframe['easing'] })}>
          {['easeInOut', 'easeIn', 'easeOut', 'linear', 'step'].map(v => <option key={v}>{v}</option>)}
        </select>
      </div>
    </div>
    <label>Frame time<input disabled={!frame || playing} type="range" min="0" max="100" value={cursor} onChange={e => {
      const t = +e.target.value;
      if (!keyframes.some(f => percent(f) === t)) put({ at: t / 100 });
    }}/><output>{cursor}%</output></label>
    <div className="section-head"><strong>Pose</strong><span>Editing a slider sets a keyframe</span></div>
    {controls.map(([key, title, min, max, step]) => {
      const value = key === 'width' ? squash[0] : key === 'height' ? squash[1] : pose[key] ?? (key === 'zoom' ? 1 : 0);
      return <label key={key}>{title}<input type="range" min={min} max={max} step={step} value={round(value)}
        onChange={e => {
          const v = +e.target.value;
          if (key === 'width') put({ squash: [v, round(squash[1])] });
          else if (key === 'height') put({ squash: [round(squash[0]), v] });
          else put({ [key]: v });
        }}/><output>{step === 1 ? Math.round(value) + '°' : value.toFixed(2)}</output></label>;
    })}
    <div className="section-head"><strong>Face</strong><span>Expression holds until the next change</span></div>
    <div className="tool-row">
      <span>Expression</span>
      <select aria-label="Frame expression" value={frame?.expression ?? ''}
        onChange={event => put({ expression: event.target.value as AnimationKeyframe['expression'] })}>
        <option value="" disabled>Inherited ({pose.expression ?? 'auto'})</option>
        {['auto', ...EXPRESSIONS].map(name => <option key={name}>{name}</option>)}
      </select>
    </div>
    {(['Gaze X', 'Gaze Y', 'Lids'] as const).map((title, axis) => {
      const value = axis === 2 ? pose.lids ?? 0 : pose.gaze?.[axis] ?? 0;
      return <label key={title}>{title}<input type="range" min={axis === 2 ? 0 : -1} max="1" step=".01"
        value={round(value)} onChange={event => {
          const n = +event.target.value;
          if (axis === 2) put({ lids: n });
          else {
            const gaze: [number, number] = [...(pose.gaze ?? [0, 0])];
            gaze[axis] = n;
            put({ gaze });
          }
        }}/><output>{value.toFixed(2)}</output></label>;
    })}
    <button className="chip-btn" disabled={!frame || !(frame.expression || frame.gaze || frame.lids !== undefined)}
      onClick={() => {
        if (!frame) return;
        const { expression, gaze, lids, ...body } = frame;
        if (Object.keys(body).some(k => k !== 'at' && k !== 'easing')) put({ expression: undefined, gaze: undefined, lids: undefined });
        else if (keyframes.length > 1) update({ ...draft, keyframes: keyframes.filter(f => f !== frame) });
        else update({ ...draft, keyframes: [{ at: frame.at, lift: 0 }] });
      }}>Clear face key</button>
  </section>;
}
