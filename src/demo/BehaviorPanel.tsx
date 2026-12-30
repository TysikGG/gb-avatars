import { REACTIONS, type Reaction } from '../core';
import { activities, emotions, presentation, title } from './catalog';

interface Props {
  state: string;
  selectState: (id: string) => void;
  expression: string;
  setExpression: (id: string) => void;
  reaction?: Reaction;
  react: (type: Reaction) => void;
  blink: () => void;
  frozen: boolean;
}

export function BehaviorPanel(props: Props) {
  const { state, expression, reaction, frozen } = props;
  return <section className="behavior">
    <div>
      <h2>Agent Activity</h2>
      <p>Choose what the avatar is doing. Select again to restart.</p>
      <div className="chips-group">
        {Object.entries(activities).map(([id, label]) => <button key={id} className="chip-btn"
          aria-pressed={state === id} onClick={() => props.selectState(id)}>{label}</button>)}
      </div>
    </div>
    <div>
      <div className="section-head"><h2>Expression</h2><button className="chip-btn" disabled={frozen} onClick={props.blink}>Blink</button></div>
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
      <h2>Presentation</h2>
      <p>Switch to a looping display.</p>
      <div className="chips-group">
        {Object.entries(presentation).map(([id, label]) => <button key={id} className="chip-btn" disabled={frozen}
          aria-pressed={state === id} onClick={() => props.selectState(id)}>{label}</button>)}
        {presentation[state] && <button className="chip-btn" onClick={() => props.selectState('idle')}>Exit presentation</button>}
      </div>
    </div>
  </section>;
}
