# GB Avatars

Create expressive, animated SVG avatars in React or generate an SVG string in JavaScript. The renderer projects 3D geometry on the CPU. Only PNG export needs a browser canvas.

## Install

```sh
npm install gb-avatars@^2
```

React components require React and React DOM 18 or 19. The core and motion catalog work independently of React. All entry points provide ESM, CommonJS and TypeScript declarations.

| Import | Use |
| --- | --- |
| `gb-avatars` or `gb-avatars/react` | Interactive Avatar, hooks, provider, static component and core exports |
| `gb-avatars/core` | SVG generation, motion, animation definitions, state recipes and geometry |
| `gb-avatars/static` | Hook-free StaticAvatar for React Server Components |
| `gb-avatars/motions` | Optional catalog of 38 movements and createMotionPreset |
| `gb-avatars/seed` | Generate a deterministic appearance without React or the renderer |
| `gb-avatars/svg` | Render one SVG with all shapes and initial state poses, without a player |
| `gb-avatars/shapes` | Named installers for selective builds |
| `gb-avatars/lite` | Render a portrait without state clips, register custom shapes |
| `gb-avatars/lite/static` | StaticAvatar with selected shapes, expressions and gaze |
| `gb-avatars/lite/react` | Interactive Avatar with selected shapes and the complete player |

## First avatar

```tsx
import { Avatar } from 'gb-avatars'

export function Assistant() {
  return <Avatar seed="assistant-42" size={128} state="listening"
    isFollowingPointer pokeOnClick="wave" aria-label="Wave hello" />
}
```

Without a seed, each avatar starts as the same green Sparkle with black eyes. String and numeric seeds select a repeatable appearance. Explicit shape, color, eye color and eye spacing take precedence. Seeds are for visual variety and can collide. The original seed palette stays fixed at 26 shapes so existing identities remain stable. Pick any of the 40 shapes explicitly using `ALL_BUILTIN_SHAPES`.

## Smaller bundles

Existing imports keep the full shape catalog. For just a stable appearance, import the generator directly.

```ts
import { generateAvatar } from 'gb-avatars/seed'

export const appearance = generateAvatar('account-42')
```

For a limited palette, call a named installer once at module scope. Each installer returns its public shape name and can be called repeatedly. Use the same imports on the server and client.

```tsx
import { Avatar } from 'gb-avatars/lite/react'
import { bunny } from 'gb-avatars/shapes'

const shape = bunny()
export function Listener() {
  return <Avatar shape={shape} state="listening" size={96} />
}
```

```ts
import { generateSVG } from 'gb-avatars/lite'
import { heart } from 'gb-avatars/shapes'

export const badge = generateSVG({ shape: heart(), expression: 'happy', size: 96 })
```

Lite includes Blob and Sparkle. An unavailable name falls back to the seeded shape when installed, otherwise to Sparkle. Set an explicit installed shape when using a seed for colors and eye spacing. Registration is shared within a module format. Importing the full catalog in the same application can make more shapes available.

The two lightweight portrait renderers (`lite` and `lite/static`) accept the usual appearance, expression, configuration and gaze options. To include a `state` pose use `gb-avatars/svg` or `gb-avatars/static`. The interactive Lite component supports states and animations. Use named ESM imports with a tree-shaking bundler for smaller downloads. Native imports and CommonJS can load additional definitions.

## Server rendering and export

```ts
import { generateAvatar } from 'gb-avatars/seed'
import { generateSVG } from 'gb-avatars/svg'

const options = generateAvatar('assistant-42')
export const svg = generateSVG({ ...options, size: 256, idPrefix: 'profile-42' })
```

`generateAvatar` returns the input seed when supplied, shape, color and eyeColor. `generateSVG` returns a complete SVG string. Use distinct, stable ID prefixes if identical inline SVGs share a document. The interactive component uses React's useId by default. Pass the same initial props and configuration on server and client.

```tsx
import { StaticAvatar } from 'gb-avatars/static'

export function Badge() {
  return <StaticAvatar shape="bunny" size={48} idPrefix="account-badge" aria-label="Account" />
}
```

On the server, `generateSVG` and `StaticAvatar` reuse identical SVGs across renders. The cache holds up to 256 entries per module instance. Inline SVG paths bypass it. Use `cache: false` or `<StaticAvatar cache={false} />` for one-off renders or when you want to avoid retaining output between requests. Browser caching is opt-in with `cache: true`. Call `clearSVGCache()` from `gb-avatars/svg` or `gb-avatars/lite` to empty the shared cache.

StaticAvatar wraps an SVG in a span. It is hidden from assistive technology unless labeled. For interactive React, call the ref to save the **current pose**.

```tsx
import { useRef } from 'react'
import { Avatar, type AvatarHandle } from 'gb-avatars'

export function Exportable() {
  const ref = useRef<AvatarHandle>(null)
  return <>
    <Avatar ref={ref} shape="cloud" />
    <button onClick={() => ref.current?.download('pose.svg')}>Save SVG</button>
    <button onClick={() => ref.current?.download('pose.png', { size: 512 })}>Save PNG</button>
  </>
}
```

`toSVG()` returns a string. `toPNG({ size })` resolves to a Blob, defaulting to the avatar size. PNG dimensions must be 1–8192 pixels. `download(filename, options)` selects PNG by extension and otherwise saves SVG. Export uses the avatar frame without studio controls, background or preview magnification.

## Activity, expression and reaction

Use **state** for an ongoing task, **expression** for a face and **react** for a short response. For example, an assistant can keep coding with a curious face, celebrate a successful test, then resume coding.

```tsx
import { useRef } from 'react'
import { Avatar, useAgentAvatar, type AvatarHandle } from 'gb-avatars'

export function Agent() {
  const agent = useAgentAvatar({ initialState: 'coding' })
  const ref = useRef<AvatarHandle>(null)
  return <>
    <Avatar {...agent.avatarProps} ref={ref} expression="curious" />
    <button onClick={() => agent.setState('searching', { revertAfterMs: 2000 })}>
      Search
    </button>
    <button onClick={() => ref.current?.react('success')}>Tests passed</button>
  </>
}
```

Spread `avatarProps` to synchronize automatic state changes and replay repeated requests. `setState` restarts a repeated state, `resetState()` returns to initialState (default idle). The hook accepts `autoRevertDelay` in milliseconds and `onStateChange(next, previous)`. A new request replaces the outstanding timer. A timed state returns to initialState. A reaction returns to the underlying activity and face.

- Common states include idle, listening, thinking, searching, reading, working, coding, streaming, waiting and sleeping. Use showcase and turntable for presentation. `RECIPES_STATES` lists all 53 compatible identifiers. Some legacy recipes share motion.
- Use `expression="auto"` to release a manual face. `EXPRESSIONS` contains 14 faces, including neutral, happy, curious and sleepy.
- `react()` accepts success, failure, celebrate, laugh, approve, reject, alert or excited. A new reaction supersedes the active one.
- `poke()` layers movement over the activity. The built-ins are intro, spin, bounce, nod, shake, wiggle, hop, tilt, dizzy, pulse, wave, recoil, groove and celebrate. A celebrate poke is a movement. A celebrate reaction also changes the face.

## Motion presets and custom animations

```tsx
import { Avatar } from 'gb-avatars'
import { createMotionPreset, motionPresets } from 'gb-avatars/motions'

const move = createMotionPreset('phase-shift', { speed: 1.5, intensity: 0.9 })
export const choices = motionPresets.map(({ id, name, family }) => ({ id, name, family }))
export function Performer() {
  return <Avatar shape="frog" pokeOnClick={move} />
}
```

Speed must be positive and intensity nonnegative. Both default to 1. Each catalog entry includes its original duration in seconds and a suggested expression. Pass the resulting object directly to poke or pokeOnClick.

```ts
import { defineAnimation, createMotion, registerAnimation } from 'gb-avatars/core'

export const glance = defineAnimation({
  name: 'glance',
  duration: 1.2,
  keyframes: [
    { at: 0.25, expression: 'curious', gaze: [0.8, 0.2], roll: 9 },
    { at: 0.45, lids: 0 },
    { at: 0.5, lids: 1, lift: 0.15, easing: 'easeOut' },
    { at: 0.6, lids: 0 },
    { at: 0.9, expression: 'auto' }
  ]
})
const motion = createMotion({ body: 'sparkle' })
motion.poke(glance)
registerAnimation('shared-glance', glance)
```

`defineAnimation` creates an independent animation. Register only when other callers should look it up by name. Durations use seconds. Use strictly increasing `at` fractions from 0 to 1. Numeric tracks interpolate independently and return to rest at missing endpoints. Easing applies into each keyframe and supports linear, easeIn, easeOut, easeInOut (default) and step.

| Track | Meaning |
| --- | --- |
| shift, lift | Model units, positive right and up |
| pitch, yaw, roll | Rotation in degrees |
| zoom, squash | Positive multiplier and [width, height] multipliers |
| gaze | [x, y] from −1 to 1, positive right and up |
| lids | 0 open through 1 closed |
| expression | Face held until the next expression, auto or playback end |

During overlapping movements, translations and angles add, scales multiply and the latest supplied face track wins. Temporary reactions take precedence over custom face tracks. Supply an evaluate function instead of keyframes for procedural motion.

```ts
import { createMotion, defineAnimation, getAvatarAppearance, renderSvgString } from 'gb-avatars/core'

const hop = defineAnimation({
  name: 'hop-once', duration: 0.8,
  evaluate: p => ({ lift: 0.4 * Math.sin(Math.PI * p) })
})
const motion = createMotion({ body: 'sparkle', state: 'working' })
motion.poke(hop)
motion.advance(1 / 60)
export const frame = renderSvgString(motion.frame(), getAvatarAppearance('green'), 160, 'work')
```

For manual playback, advance by elapsed seconds in small steps and render each frame. Use `resolveShape` to map public shape names to engine body IDs. The motion instance also supports setBody, setGaze, setExpression, blink and cancelPokes.

## Avatar reference

| Props | Defaults and behavior |
| --- | --- |
| shape, svg, seed | Shape name, SVG text, path or browser SVGElement. Explicit svg wins. |
| size, color, eyeColor | 120 px, #00C972, #000000 without a seed. Body colors accept palette IDs or CSS colors. |
| scale, eyeGap, eyeShiftY | Custom SVG scale and per-avatar eye placement |
| state, stateRevision, expression | Optional activity, replay counter (0), auto face |
| isFollowingPointer, lookAt | Pointer following off. A manual [x, y] target takes priority. Pass null to release it. |
| autoBlink, interactive, pokeOnClick | true, true, spin. Pass false to pokeOnClick to disable the default action. |
| performance, fps | auto. A positive fps overrides the active frame cap. |
| pauseWhenHidden, pauseWhenOffscreen | Both true. Resuming skips time spent paused. |
| reducedMotion, isStatic | system respects the OS. Use always or never to override. isStatic defaults to false. |
| decorative, aria-label | Decorative avatars are hidden. Give interactive avatars an action label. Enter and Space activate them. |
| config, idPrefix, className, style | Local engine settings, SVG IDs and host styling. Standard div attributes are forwarded. |

Callbacks include onReady(motion), onStateChange(next, previous), onReactionEnd(type), onAnimationStart(name), onAnimationEnd(name), onPoke(name), onBlink(), onSettled() and onClick(event). The ref also exposes blink, poke, react, getState, setState, setExpression, setGaze, resetGaze and getMotion. In frozen mode prefer changing props for a new still frame.

### Pointer tracking and configuration

```tsx
import { useRef } from 'react'
import { Avatar, AvatarProvider, useAvatarGaze, useEngineConfig } from 'gb-avatars'

export function Card() {
  const box = useRef<HTMLDivElement>(null)
  const gaze = useAvatarGaze(box, { global: false })
  const { config, updateConfig, resetConfig } = useEngineConfig()
  return <div ref={box}>
    <AvatarProvider config={{ motion: { defaultZoom: 0.7 } }}>
      <Avatar lookAt={gaze} config={{ eyes: { baseEyeGap: 0.56 } }} />
    </AvatarProvider>
    <button onClick={() => updateConfig({ motion: { blinkDuration: 0.4 } })}>
      Blink duration {config.motion.blinkDuration}s
    </button>
    <button onClick={() => resetConfig('motion')}>Reset timing</button>
  </div>
}
```

`useAvatarGaze(ref, options)` returns a pair or null. Options default to enabled, global pointer tracking and gazeScale 0.5. For a single avatar, isFollowingPointer is usually enough.

The hook returns config, defaults, diff, updateConfig and resetConfig. Core equivalents include getEngineConfig, DEFAULT_ENGINE_CONFIG, getConfigDiff, updateEngineConfig, resetEngineConfig and subscribeEngineConfig. Global settings and registries are shared within a module instance. Use local config for request-specific server rendering. Local overrides take precedence over nested providers and global defaults.

### Custom contours

```ts
import { generateSVG, registerCustomShape } from 'gb-avatars/core'

const path = 'M 50 0 L 95 70 L 50 100 L 5 70 Z'
registerCustomShape('kite', { path, scale: 1.1, eyeLayout: { gap: 0.45 } })
export const kite = generateSVG({ shape: 'kite' })
export const inline = generateSVG({ svg: path, eyeGap: 0.45 })
```

Use one closed silhouette. Simplify compound paths, transforms and arcs before export. Built-in shapes have deterministic sampling across Node and browsers. Single custom contours using M, L, H, V, C, Q and Z also share a sampler. Arcs, shorthand curves and compound paths may use native browser sampling. For reproducible custom contours, normalize once with `normalizeSvgPathToMotionLab(path, { deterministic: true })` and supply the resulting engine coordinates via a registered path function on both sides.

## Studio

| Tab | Workflow |
| --- | --- |
| Avatar | Filter the shape collection, pick a color, try a seed or load a custom SVG. |
| Behavior | Choose activity, expression or temporary reaction. Play a sequence or a presentation. |
| Motion | Preview the library or create your own animation in the keyframe editor. |
| Settings | Tune gaze, physics, timing, eyes and geometry. Reset a section or copy the configuration. |

The code panel selects the React Lite entry and imports the installer for the current shape, including one chosen by seed. Regenerate the snippet when changing the shape or seed. For arbitrary runtime seeds, use the full catalog. Static mode exports `StaticAvatar`. Static React and JavaScript snippets use the full still renderer when a state sets the pose. Library presets include a playback example.

In the keyframe editor, seek and adjust a slider to set a key. Drag markers or use Left and Right to move by 1%, holding Shift for 5%. Neighbors cannot cross. Use Clear face key to remove the face tracks at the cursor. The zoom buttons affect only the preview. The current draft is saved locally when storage is available.

Save JSON exports the editor project. Import JSON accepts this format with a name up to 48 characters, a duration of 0.2–10 seconds, whole percentage key times and values within the sliders' ranges. Files are limited to 128 KiB. Invalid imports leave the draft intact. Undo / redo restores the previous edit. Avatar presets, library settings and JavaScript functions are separate formats.

## Upgrading from 1.1

Existing imports of Avatar, GbAvatar and Gravatar from gb-avatars or gb-avatars/react remain available, including their prop and handle aliases. If a JavaScript project relied on React exports from gb-avatars/core in 1.1, move those imports to gb-avatars/react. The core entry now loads without React. Use the same module format for registration and playback because ESM and CommonJS have separate registries. Keep using named pokes and registered shapes. To upgrade to 2.0 incrementally, try a static SVG first, then add activity, face or custom movement as needed. Legacy state identifiers remain available for compatibility. The studio offers a smaller set of distinct actions.

The auto mode caps active playback at 60 FPS and checks settled motion at up to 12 FPS. Quality uses the display cadence. Balanced and eco cap at 30 and 15 FPS. Static disables animation. For long lists, prefer StaticAvatar or pause offscreen items.

## Development

```sh
npm ci
npm run dev
npm test
npm run verify:preview
npm run size
npx playwright install chromium firefox webkit
npm run test:matrix
npm run bench
npm run bench:ssr
```

Verification builds the package and standalone studio, checks package exports, runs the README examples through TypeScript, checks 110 visual samples and exercises the UI in Chrome. The matrix compares built-in shapes, a custom contour and fallback shapes to Node and tests React hydration. Run `npm run size` after building the library to measure the npm archive and minified browser imports with React excluded. Run benchmarks on an idle machine after building. See [rendering and engine settings](docs/architecture.md) for units, defaults and measurement details.

## Attribution and license

The original project credits the procedural avatar system in Grok Bot (x.ai) as the reference for its geometry and animation research. See the [MIT license](LICENSE).
