import assert from 'node:assert/strict';
import {
  createMotion, EXPRESSIONS, generateSVG, getAvatarAppearance, REACTIONS, RECIPES_STATES,
  renderSvgString, type MotionInstance, type Reaction
} from '../src/core/index';
import { motionPresets, createMotionPreset } from '../src/core/animations/motions';

function advance(m: MotionInstance, seconds: number) {
  for (let i = 0; i < Math.round(60 * seconds); i++) m.advance(1 / 60);
}

const track = createMotion();
track.load!({ duration: 2, tracks: {
  expression: [{ t: .1, v: 'happy' }, { t: .8, v: 'inspect' }],
  scale: [{ t: 0, v: [.6] }, { t: .4, v: [.4] }],
  lids: [{ t: 0, v: [0] }, { t: .4, v: [1] }, { t: .6, v: [0] }]
} });
advance(track, .4);
assert.equal(track.face, 'happy');
assert.equal(track.frame().zoom, .4);
assert.ok(track.frame().eyes[0].lidY < .1);
advance(track, .5);
assert.equal(track.face, 'inspecting');
assert.equal(track.frame().eyes[0].lidY, 1);
track.setExpression('angry');
advance(track, 2);
assert.equal(track.face, 'angry');
track.setExpression('auto');
assert.equal(track.face, 'inspecting');

const ended: Reaction[] = [];
const avatar = createMotion({ state: 'working', onReactionEnd: id => ended.push(id) });
avatar.setExpression('shy');
avatar.setState!('coding');
advance(avatar, .6);
assert.equal(avatar.face, 'shy');
avatar.setState!('coding');
assert.equal(avatar.time, 0);
for (const type of Object.keys(REACTIONS) as Reaction[]) {
  const pos = avatar.time;
  avatar.react!(type);
  advance(avatar, .3);
  assert.equal(avatar.time, pos);
  assert.equal(avatar.face, REACTIONS[type].face);
  avatar.react!(type);
  advance(avatar, REACTIONS[type].duration + .1);
  assert.equal(avatar.state, 'coding');
  assert.equal(avatar.face, 'shy');
}
assert.deepEqual(ended, Object.keys(REACTIONS));
avatar.setState!('sleeping');
avatar.setExpression('auto');
assert.equal(avatar.face, 'sleepy');
avatar.setState!('waking');
advance(avatar, 1.65);
assert.equal(avatar.state, 'idle');
assert.equal(avatar.face, 'neutral');
assert.equal(new Set(EXPRESSIONS.map(expression => generateSVG({ expression, idPrefix: 'x' }))).size, EXPRESSIONS.length);

// Use the same ID so duplicate labels cannot hide identical artwork.
const sequences = new Map<string, string>();
const paint = getAvatarAppearance();
for (const state of Object.keys(RECIPES_STATES)) {
  const m = createMotion({ state, body: 'sparkle' });
  const sequence: string[] = [];
  for (let i = 0; i < 24; i++) {
    advance(m, .5);
    const svg = renderSvgString(m.frame(), paint, 160, 'x');
    assert.doesNotMatch(svg, /NaN|Infinity|undefined|data-effect/);
    sequence.push(svg);
  }
  assert.ok(new Set(sequence).size > 1, state + ' is static');
  const key = sequence.join('');
  assert.ok(!sequences.has(key), state + ' duplicates ' + sequences.get(key));
  sequences.set(key, state);
}
const takes = new Set<string>();
for (const item of motionPresets) {
  const animation = createMotionPreset(item.id);
  const poses = Array.from({ length: 61 }, (_, i) => animation.evaluate(i / 60));
  for (const pose of poses) {
    assert.ok(Object.values(pose).flat().every(Number.isFinite));
    assert.ok(pose.zoom! > 0 && pose.squash!.every(v => v > 0));
  }
  takes.add(JSON.stringify(poses));
}
assert.equal(takes.size, 38);
console.log('Verified clip tracks, reaction priority, replay, 53 state sequences and 38 motion presets.');
