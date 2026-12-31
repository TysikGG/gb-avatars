# GB Avatars API

[Quick start](../README.md) · [Studio](https://tysikgg.github.io/gb-avatars/) · [npm](https://www.npmjs.com/package/gb-avatars)

[Props](#avatar-props) · [Ref](#avatarhandle) · [Hooks](#hooks) · [Shapes](#shapes-and-seeds) · [Animations](#animations) · [Server rendering](#server-rendering) · [Imports](#imports)

## Avatar props

### Appearance

| Prop | Default | Use |
| --- | --- | --- |
| `shape` | `"sparkle"` | A [built-in name](#shapes-and-seeds), registered shape or SVG path |
| `seed` | unset | String or number for a stable appearance. Explicit appearance props take priority. |
| `svg` | `null` | Path, SVG markup or a browser `SVGElement`. Overrides `shape`. |
| `size` | `120` | Width and height in pixels |
| `color` | `"#00C972"` | Body color as a palette name, CSS color or `ColorDefinition` |
| `eyeColor` | `"#000000"` | Eye color |
| `scale` | engine default | Scale of an inline SVG contour |
| `eyeGap`, `eyeShiftY` | shape layout | Eye spacing and vertical offset |
| `config` | inherited | Local [engine settings](architecture.md) |
| `idPrefix` | React `useId` | Prefix for SVG IDs. Use a unique value for each instance. |

### Behavior

| Prop | Default | Use |
| --- | --- | --- |
| `state` | unset | Play an activity such as `"listening"`, `"thinking"` or `"working"`. |
| `stateRevision` | `0` | Increment to replay a state. `useAgentAvatar` handles this for you. |
| `expression` | `"auto"` | Set the face or return control to the active clip. |
| `isFollowingPointer` | `false` | Follow the pointer anywhere in the window. |
| `lookAt` | `null` | Override pointer gaze with `[x, y]` in −1…1. Right and up are positive. |
| `autoBlink` | `true` | Enable spontaneous blinks. |
| `interactive` | `true` | Play a movement on click. An explicit `onClick` still runs when false. |
| `pokeOnClick` | `"spin"` | Movement name, custom animation or `false` |
| `decorative` | `false` | Hide from assistive technology. Use for purely decorative avatars. |

The host accepts `className`, `style` and standard div attributes. Give clickable avatars an `aria-label` describing the action. Enter and Space activate a focused avatar. For a noninteractive portrait, use `interactive={false}` and describe it with `aria-label`.

### Playback

| Prop | Default | Use |
| --- | --- | --- |
| `performance` | `"auto"` | `auto` caps playback at 60 FPS and checks settled motion at up to 12 FPS. `balanced` caps at 30, `eco` at 15. `quality` follows the display. `static` freezes playback. |
| `fps` | unset | A positive number overrides the active frame cap. |
| `pauseWhenHidden` | `true` | Pause in hidden tabs. |
| `pauseWhenOffscreen` | `true` | Pause outside the viewport. |
| `reducedMotion` | `"system"` | Honor the OS preference, always reduce (`"always"`) or always allow motion (`"never"`). |
| `isStatic` | `false` | Freeze motion. For a long list, prefer [StaticAvatar](#server-rendering). |

### Events

| Callback | Arguments |
| --- | --- |
| `onReady` | Motion instance |
| `onStateChange` | Next and previous state |
| `onReactionEnd` | Reaction name |
| `onAnimationStart`, `onAnimationEnd`, `onPoke` | Movement name |
| `onBlink`, `onSettled` | None |
| `onClick` | React mouse event |

## AvatarHandle

```tsx
import { useRef } from 'react'
import { Avatar, type AvatarHandle } from 'gb-avatars'

export function Controls() {
  const ref = useRef<AvatarHandle>(null)
  return (
    <>
      <Avatar ref={ref} state="listening" interactive={false} />
      <button onClick={() => ref.current?.blink()}>Blink</button>
      <button onClick={() => ref.current?.poke('nod')}>Nod</button>
      <button onClick={() => ref.current?.react('approve')}>Approve</button>
    </>
  )
}
```

| Call on `ref.current` | Result |
| --- | --- |
| `getState()`, `setState('working')` | Read or change the activity. |
| `setExpression('happy')` | Hold a face. Pass `'auto'` to release it. |
| `setGaze([1, 0])`, `resetGaze()` | Look right or release the manual target. |
| `blink()` | Blink once. |
| `poke('wave')` | Add movement to the current activity. Also accepts a custom animation. |
| `react('success')` | Temporarily change pose and face. A new reaction replaces the active one. |
| `getMotion()` | Access the underlying motion instance. |
| `toSVG()` | Return the current frame as a string. |
| `toPNG({ size: 512 })` | Resolve to a Blob in the browser. Size defaults to the avatar size and must be 1–8192 px. |
| `download('avatar.png')` | Download PNG for a `.png` filename, otherwise SVG. The optional second argument accepts `{ size }` for PNG. |

### Names you can use

- **Activities** include `idle`, `listening`, `thinking`, `streaming`, `searching`, `reading`, `working`, `coding`, `waiting` and `sleeping`. For presentations try `showcase` and `turntable`.
- **Expressions** include `neutral`, `happy`, `surprised`, `inspecting`, `sad`, `sleepy`, `squinted`, `calm`, `confused`, `angry`, `suspicious`, `shy`, `scared` and `curious`.
- **Reactions** include `success`, `failure`, `celebrate`, `laugh`, `approve`, `reject`, `alert` and `excited`.
- **Movements** include `intro`, `spin`, `bounce`, `nod`, `shake`, `wiggle`, `hop`, `tilt`, `dizzy`, `pulse`, `wave`, `recoil`, `groove` and `celebrate`.

Build a picker from the exported catalogs. Some of the 53 state names share motion.

```ts
import { EXPRESSIONS, REACTIONS, RECIPES_STATES } from 'gb-avatars/core'
import { motionPresets } from 'gb-avatars/motions'

export const choices = {
  states: Object.keys(RECIPES_STATES),
  faces: EXPRESSIONS,
  reactions: Object.keys(REACTIONS),
  movements: motionPresets.map(({ id, name, family }) => ({ id, name, family }))
}
```

## Hooks

### useAgentAvatar

Spread `agent.avatarProps` on the avatar to synchronize automatic transitions. Calling `setState` with the same state replays it. A new request replaces any pending timer. Both `resetState()` and a timer return to `initialState`, which defaults to `idle`. A [reaction](#avatarhandle) instead resumes the underlying activity.

```tsx
import { Avatar, useAgentAvatar } from 'gb-avatars'

export function Search() {
  const agent = useAgentAvatar({
    initialState: 'listening',
    autoRevertDelay: 3000,
    onStateChange: (next, previous) => console.log(previous, next)
  })
  return (
    <>
      <Avatar {...agent.avatarProps} />
      <button onClick={() => agent.setState('searching')}>Search for 3s</button>
      <button onClick={() => agent.setState('reading', { revertAfterMs: 1000 })}>
        Read for 1s
      </button>
    </>
  )
}
```

### useAvatarGaze

Use a container as the tracking area. With `global: false`, the avatar releases its gaze when the pointer leaves. Defaults are `enabled: true`, `global: true` and `gazeScale: 0.5`.

```tsx
import { useRef } from 'react'
import { Avatar, useAvatarGaze } from 'gb-avatars'

export function Card() {
  const box = useRef<HTMLDivElement>(null)
  const gaze = useAvatarGaze(box, { global: false })
  return <div ref={box} style={{ padding: 48 }}><Avatar lookAt={gaze} /></div>
}
```

### useEngineConfig and AvatarProvider

Use `config` on an avatar for one instance or `AvatarProvider` for a group. Local values override the provider. Providers inherit from the nearest parent.

```tsx
import { Avatar, AvatarProvider } from 'gb-avatars'

export function Pair() {
  return (
    <AvatarProvider config={{ motion: { blinkDuration: 0.3 } }}>
      <Avatar shape="frog" />
      <Avatar shape="bat" config={{ motion: { blinkDuration: 0.15 } }} />
    </AvatarProvider>
  )
}
```

`useEngineConfig` reads and updates global settings. It also exposes `defaults` and `diff`. Use local configuration for request-specific changes on a server.

```tsx
import { useEngineConfig } from 'gb-avatars'

export function Timing() {
  const { config, updateConfig, resetConfig } = useEngineConfig()
  return (
    <>
      <button onClick={() => updateConfig({ motion: { blinkDuration: 0.4 } })}>
        Slow blinks (currently {config.motion.blinkDuration}s)
      </button>
      <button onClick={() => resetConfig('motion')}>Reset timing</button>
    </>
  )
}
```

Core exports `getEngineConfig`, `DEFAULT_ENGINE_CONFIG`, `getConfigDiff`, `updateEngineConfig`, `resetEngineConfig` and `subscribeEngineConfig`. See the [parameter tables](architecture.md) for units and defaults.

## Shapes and seeds

Without a seed, each avatar starts as the same green Sparkle with black eyes. String and numeric seeds select a repeatable appearance. Explicit shape, color, eye color and eye spacing take precedence. Seeds are for visual variety and can collide. The original seed palette stays fixed at 26 shapes so existing identities remain stable. Pick any of the 40 shapes explicitly using `ALL_BUILTIN_SHAPES`.

| Collection | Shape names |
| --- | --- |
| Original | `blob`, `cloud`, `square`, `sparkle`, `clover`, `heart`, `flower`, `teardrop`, `tablet`, `wedge`, `house`, `star`, `hex` |
| Extended | `pebble`, `bean`, `egg`, `squircle`, `capsule`, `cylinder`, `gem`, `crystal`, `shield`, `dome`, `arch`, `leaf`, `pumpkin` |
| Contours | `diamond`, `ghost`, `star8`, `kitty`, `bear`, `bunny`, `frog`, `bat`, `mushroom`, `tulip`, `crown`, `chat`, `plus`, `flame` |

Palette names are `white`, `brown`, `red`, `orange`, `yellow`, `green`, `cyan`, `blue`, `violet`, `magenta` and `gray`. Import `OFFICIAL_COLORS` from `gb-avatars/core` to build a color picker.

```ts
import { generateAvatar } from 'gb-avatars/seed'

export const appearance = generateAvatar('account-42')
```

### Register a reusable contour

```ts
import { generateSVG, registerCustomShape } from 'gb-avatars/core'

const path = 'M 50 0 L 95 70 L 50 100 L 5 70 Z'
registerCustomShape('kite', { path, scale: 1.1, eyeLayout: { gap: 0.45 } })
export const kite = generateSVG({ shape: 'kite' })
export const inline = generateSVG({ svg: path, eyeGap: 0.45 })
```

Use one closed silhouette. Simplify compound paths, transforms and arcs before export. Built-in shapes have deterministic sampling across Node and browsers. Single custom contours using M, L, H, V, C, Q and Z also share a sampler. Arcs, shorthand curves and compound paths may use native browser sampling. For reproducible custom contours, normalize once with `normalizeSvgPathToMotionLab(path, { deterministic: true })` and supply the resulting engine coordinates via a registered path function on both sides.

## Animations

### Presets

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

### Keyframes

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

### Drive the engine without React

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

## Server rendering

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

`StaticAvatar` returns a span containing SVG and is hidden from assistive technology unless labeled. For interactive React, see [current pose export](../README.md#save-svg-or-png).

## Imports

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

`GbAvatar` and `Gravatar` are aliases of `Avatar`. Use the same module format for registration and playback. CommonJS and ESM have separate registries.

### Selective imports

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

## [Studio](https://tysikgg.github.io/gb-avatars/)

| Tab | Workflow |
| --- | --- |
| Avatar | Filter the shape collection, pick a color, try a seed or load a custom SVG. |
| Behavior | Choose activity, expression or temporary reaction. Play a sequence or a presentation. |
| Motion | Preview the library or create your own animation in the keyframe editor. |
| Settings | Tune gaze, physics, timing, eyes and geometry. Reset a section or copy the configuration. |

The code panel selects the React Lite entry and imports the installer for the current shape, including one chosen by seed. Regenerate the snippet when changing the shape or seed. For arbitrary runtime seeds, use the full catalog. Static mode exports `StaticAvatar`. Static React and JavaScript snippets use the full still renderer when a state sets the pose. Library presets include a playback example.

In the keyframe editor, seek and adjust a slider to set a key. Drag markers or use Left and Right to move by 1%, holding Shift for 5%. Neighbors cannot cross. Use Clear face key to remove the face tracks at the cursor. The zoom buttons affect only the preview. The current draft is saved locally when storage is available.

Save JSON exports the editor project. Import JSON accepts this format with a name up to 48 characters, a duration of 0.2–10 seconds, whole percentage key times and values within the sliders' ranges. Files are limited to 128 KiB. Invalid imports leave the draft intact. Undo / redo restores the previous edit. Avatar presets, library settings and JavaScript functions are separate formats.
