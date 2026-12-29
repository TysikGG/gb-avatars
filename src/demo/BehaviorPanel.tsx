import { POKE_TYPES, REACTIONS, type AvatarEffect, type Reaction } from '../core';
import { activities, effects, emotions, presentation, title } from './catalog';

interface Props {
  state: string;
  selectState: (id: string) => void;
  expression: string;
  setExpression: (id: string) => void;
  reaction?: Reaction;
  react: (type: Reaction) => void;
  poke: (name: string) => void;
  effect?: AvatarEffect;
  setEffect: (value: AvatarEffect | undefined) => void;
  progress: number;
  setProgress: (value: number) => void;
  frozen: boolean;
}

export function BehaviorPanel(props: Props) {
  const { state, expression, reaction, effect, progress, frozen } = props;
  return <section className="controls-card behavior">
    <div>
      <h2>Agent Activity</h2>
      <p>Choose what the avatar is doing. Select again to restart.</p>
      <div className="chips-group">
        {Object.entries(activities).map(([id, label]) => <button key={id} className="chip-btn"
          aria-pressed={state === id} onClick={() => props.selectState(id)}>{label}</button>)}
      </div>
    </div>
    <div>
      <h2>Emotions</h2>
      <p>Auto follows the activity. A chosen face stays until you change it.</p>
      <div className="chips-group">
        {emotions.map(id => <button key={id} className="chip-btn" aria-pressed={expression === id}
          onClick={() => props.setExpression(id)}>{title(id)}</button>)}
      </div>
    </div>
    <div>
      <h2>Reactions</h2>
      <p>{frozen ? 'Motion is paused.' : 'Play once, then return to the current activity.'}</p>
      <div className="chips-group">
        {(Object.keys(REACTIONS) as Reaction[]).map(id => <button key={id} className="chip-btn" disabled={frozen}
          aria-pressed={reaction === id} onClick={() => props.react(id)}>{title(id)}</button>)}
      </div>
    </div>
    <div>
      <h2>Animations</h2>
      <p>Add movement without changing the face.</p>
      <div className="chips-group">
        {[...POKE_TYPES.filter(name => name !== 'celebrate'), 'blink'].map(id =>
          <button key={id} className="chip-btn action" disabled={frozen} onClick={() => props.poke(id)}>{title(id)}</button>)}
      </div>
    </div>
    <div>
      <h2>Effects</h2>
      <p>{effect === 'audio-wave' ? 'Simulated waveform. No microphone required.' : 'Auto follows the activity. Off removes its effect.'}</p>
      <div className="chips-group">
        <button className="chip-btn" aria-pressed={!effect} onClick={() => props.setEffect(undefined)}>Auto</button>
        {(Object.keys(effects) as AvatarEffect[]).map(id => <button key={id} className="chip-btn"
          aria-pressed={effect === id} onClick={() => props.setEffect(id)}>{effects[id]}</button>)}
      </div>
      {effect === 'progress' && <label>Progress<input type="range" min="0" max="100" value={Math.round(progress * 100)}
        onChange={e => props.setProgress(+e.target.value / 100)}/><output>{Math.round(progress * 100)}%</output></label>}
    </div>
    <div>
      <h2>Presentation</h2>
      <p>Play an entrance or switch to a rotating display.</p>
      <div className="chips-group">
        <button className="chip-btn action" disabled={frozen} onClick={() => props.poke('intro')}>Intro</button>
        {Object.entries(presentation).map(([id, label]) => <button key={id} className="chip-btn" disabled={frozen}
          aria-pressed={state === id} onClick={() => props.selectState(id)}>{label}</button>)}
        {presentation[state] && <button className="chip-btn" onClick={() => props.selectState('idle')}>Exit presentation</button>}
      </div>
    </div>
  </section>;
}
