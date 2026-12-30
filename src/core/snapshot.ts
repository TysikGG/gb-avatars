import { installCatalog } from './shapes.js';
import { initialSteps, paintStill, renderPortrait, stillContext } from './still.js';
import { normalizeExpression } from './expressions.js';
import { activityPose } from './motion/behavior.js';
import { sampleTrack } from './motion/sampling.js';
import { createPRNG, shuffleClips } from './states/sequence.js';
import { RECIPES_CLIPS, RECIPES_STATES } from './states/recipes.js';
import { clamp } from './math/easing.js';
import { cachedSVG, type StaticOptions } from './svg-cache.js';

/** Sample the initial pose without constructing a player, timers or a state machine. */
export function generateSVG(options: StaticOptions = {}): string {
  installCatalog();
  return options.state ? cachedSVG(stillContext(options), paintState) : renderPortrait(options);
}

function paintState(context: ReturnType<typeof stillContext>) {
  const { options } = context;
  const state = options.state!;
  const { config, dt, seed, face } = context;
  const recipe = RECIPES_STATES[state] ?? RECIPES_STATES.idle;
  const random = createPRNG(seed);
  const fixed = recipe.next != null && recipe.holdSeconds == null;
  let queue = fixed ? recipe.clips : shuffleClips(recipe.clips, random, null);
  let clip = RECIPES_CLIPS[queue[0]];
  let time = state === 'idle' ? random() * clip.duration : 0;
  let elapsed = 0;
  const override = options.expression && options.expression !== 'auto' ? normalizeExpression(options.expression) : null;

  function updateFace(previous?: number, manual?: string | null) {
    let name = 'neutral';
    let blink = false;
    for (const key of clip.tracks.expression ?? []) {
      if (key.t > time) break;
      if (key.v === 'blink') blink ||= previous !== undefined && key.t > previous;
      else name = normalizeExpression(key.v);
    }
    const next = manual ?? recipe.face ?? name;
    if (face.name !== next) face.morph(next);
    else if (blink) face.blink();
  }
  updateFace();
  if (override) updateFace(undefined, override);
  // Only idle can start close enough to a clip boundary to cross it during warm-up.
  let wrapped = false;
  let index = 0;
  for (let i = 0; i < initialSteps; i++) {
    if (wrapped) {
      if (++index >= queue.length) {
        queue = shuffleClips(recipe.clips, random, clip.name);
        index = 0;
      }
      if (queue[index] !== clip.name) {
        clip = RECIPES_CLIPS[queue[index]];
        time = random() * clip.duration;
        updateFace(undefined, override);
      }
    }
    const previous = time;
    time += dt;
    elapsed += dt;
    wrapped = time >= clip.duration;
    if (wrapped) time %= clip.duration;
    updateFace(wrapped ? -1 : previous, override);
    face.step(dt);
  }
  const tracks = clip.tracks;
  const [pitch, yaw, roll] = sampleTrack(tracks.rotation ?? [], time) ?? [0, 0, 0];
  const [x, y] = sampleTrack(tracks.position ?? [], time) ?? [0, 0];
  const [sx, sy] = sampleTrack(tracks.squash ?? [], time) ?? [1, 1];
  const zoom = sampleTrack(tracks.zoom ?? tracks.scale ?? [], time)?.[0];
  const { defaultZoom, minZoom, maxZoom } = config.motion;
  const layer = activityPose(state, elapsed);
  return paintStill(context, {
    rotation: [pitch + (layer.pitch ?? 0), yaw + (layer.yaw ?? 0), roll + (layer.roll ?? 0)],
    position: [x + (layer.shift ?? 0), y + (layer.lift ?? 0)],
    squash: [sx * (layer.squash?.[0] ?? 1), sy * (layer.squash?.[1] ?? 1)],
    zoom: (zoom === undefined ? defaultZoom : clamp(zoom, minZoom, maxZoom)) * (layer.zoom ?? 1),
    lids: clamp(sampleTrack(tracks.lids ?? [], time)?.[0] ?? 0, 0, 1)
  });
}
