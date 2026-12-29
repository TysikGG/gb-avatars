import { useEffect, useState } from 'react';
import { LIFECYCLE_GROUPS, RECIPES_STATES, type AgentState } from '../core';

const example = ['listening', 'thinking', 'searching', 'streaming', 'finished'];

export function Timeline({ onState }: { onState: (state: AgentState) => void }) {
  const [steps, setSteps] = useState(example);
  const [step, setStep] = useState(-1);
  const [delay, setDelay] = useState(1500);
  useEffect(() => {
    if (step < 0) return;
    onState(steps[step]);
    const timer = setTimeout(() => setStep(step + 1 < steps.length ? step + 1 : -1), delay);
    return () => clearTimeout(timer);
  }, [steps, step, delay, onState]);
  return <section className="timeline">
    <h2>Agent simulator</h2>
    <p>Build a conversation from states. Each step sends one state to the avatar.</p>
    {steps.map((state, index) => <div key={index} className={'tool-row' + (index === step ? ' current' : '')}>
      <span>{String(index + 1).padStart(2, '0')}</span>
      <select aria-label={'Step ' + (index + 1)} value={state} onChange={event =>
        setSteps(steps.map((item, i) => index === i ? event.target.value : item))}>
        {LIFECYCLE_GROUPS.map(group => <optgroup key={group.label} label={group.label}>
          {group.states.map(item => <option key={item}>{item}</option>)}
        </optgroup>)}
      </select>
      <button className="chip-btn" disabled={steps.length === 1} aria-label={'Remove step ' + (index + 1)}
        onClick={() => { setStep(-1); setSteps(steps.filter((_, i) => i !== index)); }}>−</button>
    </div>)}
    <div className="tool-row">
      <button className="chip-btn" onClick={() => setSteps([...steps, 'idle'])}>+ Step</button>
      <select aria-label="Time per step" value={delay} onChange={e => setDelay(Number(e.target.value))}>
        {[750, 1500, 3000, 5000].map(ms => <option key={ms} value={ms}>{ms / 1000}s each</option>)}
      </select>
      <button className="chip-btn active" onClick={() => setStep(step < 0 ? 0 : -1)}>
        {step < 0 ? 'Play sequence' : 'Stop'}
      </button>
    </div>
    <p aria-live="polite">{step < 0 ? 'Ready' : 'Playing ' + steps[step] + ' · ' + RECIPES_STATES[steps[step]].clips.join(', ')}</p>
  </section>;
}
