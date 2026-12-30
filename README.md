# GB Avatars (gb-avatars) 🤖

> **High-Performance Procedural 3D Vector Avatar Engine & React Library.**  
> Pure CPU mathematical SVG rasterization, dynamic perspective eye tracking, natural blinking, 14 facial expressions, 120Hz sub-stepped spring physics, dynamic runtime config, and extensible Custom Shape & Animation APIs.
> **SVG rendering without Canvas or WebGL.** Optional browser PNG export uses Canvas 2D.

**Preview branch** · The published npm package and [live demo](https://tysikgg.github.io/gb-avatars/) remain on the stable version. Download `avatar-preview` from the [latest successful preview run](https://github.com/TysikGG/gb-avatars/actions?query=branch%3Apreview%2Favatar-toolkit), unzip it and open `index.html`. To test the library in another project, install the included tarball with `npm install /path/to/gb-avatars-1.1.0.tgz`. Its version matches the stable package.

[Seed & SSR](#seed-and-server-rendering) · [Agent states](#agent-states) · [Rendering controls](#rendering-controls) · [Frame export](#frame-export) · [Development](#development-and-verification)

[![React](https://img.shields.io/badge/React-18%20%2F%2019-61dafb?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-100%25%20Strict-3178c6?logo=typescript&logoColor=white)](./src/core/types.ts)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Tests](https://img.shields.io/badge/Tests-2208%2B%20Passing-brightgreen)](./test/golden-master.test.ts)

---

## ✨ Key Features

- 📐 **Zero Canvas / Zero WebGL**: 100% pure SVG `<path>` rasterization computed analytically on the CPU. Ultra-crisp at any resolution (Retina, 4K, 8K), zero GPU context switching, instant DOM hydration, CSS-styleable, and inspectable.
- 👁️ **Dynamic Perspective Eye Dilation**: When the avatar rotates in 3D, the eye closer to the camera expands while the receding eye contracts according to a non-linear power-law ratio $(s/c)^l$.
- 🌐 **Geodesic Surface Projection & Horizon Clipping**: Eyes wrap smoothly along curved 3D surfaces in camera space and clip against the $Z \le 0$ horizon plane using great-circle arc clipping, preventing eyes from clipping backwards through the head.
- ⚡ **120Hz Sub-Stepped Spring Physics**: Head tilts, gaze recovery, and pokes integrate via damped harmonic oscillators numerically evaluated at $120\,\text{Hz}$ ($\Delta t = 8.33\,\text{ms}$) to guarantee energy conservation and prevent numerical divergence.
- 🎨 **40 Built-in 3D Shapes**:
  - **13 Official Shapes**: `blob`, `cloud`, `square`, `sparkle`, `clover`, `heart`, `flower`, `teardrop`, `tablet`, `wedge`, `house`, `star`, `hex`.
  - **13 Extended Shapes**: `pebble`, `bean`, `egg`, `squircle`, `capsule`, `cylinder`, `gem`, `crystal`, `shield`, `dome`, `arch`, `leaf`, `pumpkin`.
  - **14 Contour Shapes** include `diamond`, `ghost`, `star8`, `kitty`, `bear`, `bunny`, `frog`, `bat`, `mushroom`, `tulip`, `crown`, `chat`, `plus` and `flame`. Use any of the 40 IDs as `shape`. Seed generation keeps its original 26-shape order for compatibility.
- 🌈 **11 Curated Color Palettes**: `white`, `brown`, `red`, `orange`, `yellow`, `green`, `cyan`, `blue`, `violet`, `magenta`, and `gray`, plus arbitrary custom HEX/RGB/CSS colors with procedural dual-tone lighting.
- 🎭 **14 Facial Expressions**: `neutral`, `happy`, `surprised`, `inspecting`, `sad`, `sleepy`, `squinted`, `calm`, `confused`, `angry`, `suspicious`, `shy`, `scared`, and `curious`.
- 💫 **14 Interactive Poke Animations**: `spin`, `bounce`, `nod`, `shake`, `wiggle`, `hop`, `tilt`, `dizzy`, `pulse`, `wave`, `recoil`, `groove`, `celebrate`, and `intro`.
- 👁️‍🗨️ **Organic Spontaneous Blinking**: Periodic randomized eyelid closing with smoothstep easing, peak hold, and elastic bounce reopening.
- 🛠️ **Direct SVG & Custom Shape Extrusion**: Supply raw SVG strings, paths, or use `registerCustomShape` to extrude 2D vectors into full 3D beveled meshes with custom eye placement.
- ⚙️ **Reactive Dynamic Engine Config**: 38 behavioral, temporal, and geometric parameters tunable in real-time via `updateEngineConfig()`.
- 🧩 **Extensible Custom Animation Registry**: Register user-defined procedural 3D animations at runtime without altering engine internals.
- 🔄 **Backward Compatibility**: `GbAvatar` and `Gravatar` aliases are exported for seamless drop-in replacement.

---

## 🚀 Quick Start

### Stable installation

```bash
# Using npm
npm install gb-avatars

# Using pnpm
pnpm add gb-avatars

# Using yarn
yarn add gb-avatars
```

The component uses React 18 or 19. The preview Core entry works without React.

### Basic React Usage

```tsx
import React from 'react';
import { Avatar } from 'gb-avatars';

export function UserProfile() {
  return (
    <Avatar
      shape="sparkle"
      color="#00C972"
      size={140}
      isFollowingPointer
      interactive
    />
  );
}
```

> **Note**: For backward compatibility, `import { GbAvatar, Gravatar } from 'gb-avatars'` are exported as aliases for `Avatar`.

---

## Seed and server rendering

```ts
import { generateAvatar, generateSVG } from 'gb-avatars/core';

const options = generateAvatar('alex');
const svg = generateSVG({ ...options, size: 256, idPrefix: 'profile-alex' });
```

```tsx
import { StaticAvatar } from 'gb-avatars/static';

export function Profile() {
  return <StaticAvatar seed="alex" idPrefix="profile-alex" aria-label="Alex" />;
}
```

- Omit `seed` for the original green sparkle with black eyes. String and numeric seeds are converted to text, including zero. The v1 mapping uses fixed palettes and shape order. Different seeds may produce similar avatars.
- `<Avatar seed="alex" color="blue" />` overrides only the body color. Seeds also vary eye placement on supported extruded shapes and the state machine clip order. Blinks remain spontaneous.
- `Avatar` includes the first SVG in the server HTML and animates after hydration. The hook-free `gb-avatars/static` entry also works in a React Server Component. Use a unique `idPrefix` for repeated static images in one document. Interactive instances use React IDs.
- The server approximates custom paths mathematically. Native browser sampling may refine contours after hydration, especially arcs. Use built-in shapes for identical geometry across environments.
- All entries support ES modules and CommonJS. The root and `gb-avatars/react` include the React API. Use `gb-avatars/core` for Node or a framework-free app. Global registrations are shared within a module format.

## Agent states

```tsx
import { Avatar, useAgentAvatar } from 'gb-avatars';

export function Assistant() {
  const agent = useAgentAvatar({ initialState: 'idle' });
  return (
    <>
      <Avatar {...agent.avatarProps} aria-label="Assistant" />
      <output>{agent.state}</output>
      <button onClick={() => agent.setState('thinking')}>Think</button>
      <button onClick={() => agent.setState('finished')}>Finish</button>
      <button onClick={() => agent.setState('curious', { revertAfterMs: 1200 })}>React</button>
    </>
  );
}
```

For direct control, pass `state` or call `ref.current.setState()`. Spread both fields of `avatarProps` to keep React in sync with automatic transitions. `waking` returns to `idle` after 1.6 seconds of simulation, and `finished` and `failed` return after their clips. Pausing motion also pauses simulated time. Explicit hook timers use wall time.

The studio organizes the controls by purpose. Existing state names and all 53 recipes remain available through `RECIPES_STATES` and `LIFECYCLE_GROUPS`. For example, Speaking selects `streaming`, Demo Loop selects `showcase` and 360° Rotation selects `turntable`. Repeating an imperative `setState` replays the activity. The studio also supports a full clip window in Behavior → Sequence, based on the longest available clip or the total length of a fixed sequence.

### Combine activity, face and reaction

```tsx
import { useRef } from 'react';
import { Avatar, type AvatarHandle } from 'gb-avatars';

export function AssistantPreview() {
  const avatar = useRef<AvatarHandle>(null);
  return (
    <>
      <Avatar ref={avatar} state="coding" expression="auto" />
      <button onClick={() => avatar.current?.react('success')}>Success</button>
      <button onClick={() => avatar.current?.poke('intro')}>Play entrance</button>
    </>
  );
}
```

| Studio section | How it works |
|---|---|
| Agent Activity | Choose a persistent task. Reading scans lines, coding uses quick head movements and searching sweeps across the scene. |
| Expression | `auto` uses the state face or clip keyframes. A chosen expression, including `neutral`, persists across state changes. |
| Reactions | `react()` pauses the activity clock, overrides the face briefly and resumes the activity. A newer reaction replaces the previous one. `onReactionEnd(type)` fires on completion. |
| Motion | `poke()` adds motion. Custom animation definitions can return pitch, yaw, roll, lift, horizontal shift, relative zoom and squash. |
| Presentation | Select a looping demo or rotation. Exit presentation returns to idle. |

The eight temporary reactions are `success`, `failure`, `celebrate`, `laugh`, `approve`, `reject`, `alert` and `excited`. Legacy `state` recipes retain their own transition rules. The Core motion instance provides `react` and `cancelPokes`.

### Studio navigation

| Section | Purpose |
|---|---|
| Avatar | Browse shapes and colors or paste a custom SVG. |
| Behavior | Set the activity, expression and reactions. Sequence plays states in order. |
| Motion | Preview movements in Library or create an animation in Keyframe editor. |
| Settings | Tune engine profiles, gaze, physics, timing, eyes and geometry. Open Live diagnostics for telemetry. |

### Motion library

Motion → Library combines 14 classic movements and 24 additional movements. Choose Basics, Gestures, Flight, Elastic, Rhythm or Illusions. The preview supports Once, Loop and Shuffle. The code below the avatar exports a single movement at the selected speed and intensity.

```tsx
import { Avatar } from 'gb-avatars';
import { createMotionPreset } from 'gb-avatars/motions';

const shift = createMotionPreset('phase-shift', { speed: 2, intensity: 1.2 });

export function CuriousAvatar() {
  return <Avatar shape="bunny" expression="curious" pokeOnClick={shift} />;
}
```

The optional `gb-avatars/motions` entry also exports `motionPresets` with each ID, name, family, duration in seconds and suggested expression. Pass the object returned by `createMotionPreset` to `motion.poke()` or `ref.current?.poke()`. The existing string registry and seed mapping are unchanged.

## Rendering controls

```tsx
import { AvatarProvider, Avatar } from 'gb-avatars';

<AvatarProvider config={{ motion: { blinkDuration: 0.32 } }}>
  <Avatar seed="lee" performance="eco" decorative interactive={false} />
  <Avatar config={{ gaze: { gazeFactor: 0.8 } }} isFollowingPointer
    aria-label="Spin assistant" onAnimationEnd={type => console.log(type)} />
</AvatarProvider>
```

| Prop | Behavior |
|---|---|
| `performance` | `auto` caps active animation at 60 FPS and skips settled frames. `quality` follows display refresh. `balanced` and `eco` cap at 30 and 15. `static` freezes motion. |
| `fps` | Positive target overriding the active cap. Actual frame rate depends on the device. |
| `pauseWhenOffscreen`, `pauseWhenHidden` | Both default to true. Set false for background simulations. Browsers can still throttle background tabs. |
| `reducedMotion` | `system` by default, also accepts `always` or `never`. |
| `config` | Instance overrides provider, then global settings. Motion, gaze, spring and inline SVG defaults apply locally. Changing seed or local configuration restarts the simulation. |
| `decorative` | Hides the avatar from accessibility APIs. Use `interactive={false}` for passive images. Actionable avatars accept Enter and Space. |
| Events | `onReady(motion)`, `onBlink()`, `onAnimationStart(type)` and `onAnimationEnd(type)` for pokes, `onStateChange(next, previous)`, and `onSettled()` when motion comes to rest. Looping states remain active. |

## Frame export

```tsx
const svg = avatarRef.current?.toSVG();
const png = await avatarRef.current?.toPNG({ size: 512 }); // Blob
await avatarRef.current?.download('avatar.svg');
await avatarRef.current?.download('avatar.png', { size: 512 });
```

The handle captures the current pose. PNG and downloads require browser APIs. For standalone SVG on a server use `generateSVG()`.

## 📖 Component API

### `<Avatar />`

| Prop | Type | Default | Description |
|---|---|---|---|
| `shape` | `BuiltinShape \| string` | `'sparkle'` | 3D shape name, custom registered shape ID, or raw SVG markup/path. |
| `svg` | `string \| SVGElement` | `null` | Optional direct SVG icon markup to parse and extrude into a 3D avatar. |
| `scale` | `number` | `1.2` | 3D model scale factor for custom SVG shapes. |
| `eyeGap` | `number` | `0.48` | Distance between the left and right eyes. |
| `eyeShiftY` | `number` | `0` | Vertical offset of the eyes along the face surface. |
| `color` | `string` | `'#00C972'` | Primary body color (hex, rgb, or named CSS color). |
| `eyeColor` | `string` | `'#000000'` | Eye contour and pupil color. |
| `size` | `number` | `120` | SVG width and height in pixels. |
| `expression` | `Expression` or `auto` | `auto` | Follow the clip or choose a persistent expression. |
| `isFollowingPointer` | `boolean` | `false` | When true, avatar gaze dynamically tracks cursor movement across the window. |
| `lookAt` | `[number, number] \| null` | `null` | Explicit manual normalized gaze `[x, y]` in range `[-1, 1]` ($+y$ is up). |
| `isStatic` | `boolean` | `false` | When true, renders a single static resting frame without starting a `requestAnimationFrame` loop. Ideal for lists and avatar thumbnails. |
| `autoBlink` | `boolean` | `true` | Enables spontaneous natural eyelid blinking. |
| `interactive` | `boolean` | `true` | When true, clicking triggers poke animations. |
| `pokeOnClick` | `PokeType \| string \| CustomAnimation \| false` | `'spin'` | Animation triggered on click (`spin`, `bounce`, `nod`, `shake`, etc., or `false` to disable). |
| `onPoke` | `(type: string) => void` | `undefined` | Callback fired when a poke animation starts. |
| `className` | `string` | `''` | CSS class name applied to container element. |
| `style` | `React.CSSProperties` | `{}` | Inline CSS styling applied to container element. |

---

### Imperative Ref Handle (`AvatarHandle`)

Control avatar state, trigger animations, or query the motion engine imperatively:

```tsx
import React, { useRef } from 'react';
import { Avatar, type AvatarHandle } from 'gb-avatars';

export function InteractiveBot() {
  const avatarRef = useRef<AvatarHandle>(null);

  return (
    <div>
      <Avatar ref={avatarRef} shape="clover" color="#1084FE" size={160} />

      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
        <button onClick={() => avatarRef.current?.poke('spin')}>💫 Spin</button>
        <button onClick={() => avatarRef.current?.poke('bounce')}>🏀 Bounce</button>
        <button onClick={() => avatarRef.current?.poke('nod')}>👇 Nod</button>
        <button onClick={() => avatarRef.current?.blink()}>👁️ Blink</button>
        <button onClick={() => avatarRef.current?.setExpression('happy')}>😊 Happy</button>
        <button onClick={() => avatarRef.current?.setGaze([0.7, -0.3])}>👀 Look</button>
        <button onClick={() => avatarRef.current?.resetGaze()}>🔄 Reset Gaze</button>
      </div>
    </div>
  );
}
```

---

## 🪝 React Hooks

### `useAvatarGaze`

Allows any component or UI element to compute normalized avatar gaze coordinates from window mouse or touch events:

```tsx
import { useAvatarGaze } from 'gb-avatars';

function CustomGazeTracker() {
  const { gaze, containerRef } = useAvatarGaze({
    invertY: true,
    smooth: true,
    decayBase: 0.86
  });

  return (
    <div ref={containerRef}>
      <p>Current Gaze: X={gaze[0].toFixed(2)}, Y={gaze[1].toFixed(2)}</p>
    </div>
  );
}
```

### `useEngineConfig`

Subscribes to live engine configuration changes for dynamic UI studio controls:

```tsx
import { useEngineConfig, updateEngineConfig } from 'gb-avatars';

function GazeRangeControl() {
  const config = useEngineConfig();

  return (
    <div>
      <label>Yaw Limit: {config.gaze.maxYawDeg}°</label>
      <input
        type="range"
        min="10"
        max="45"
        value={config.gaze.maxYawDeg}
        onChange={(e) => updateEngineConfig({
          gaze: { maxYawDeg: Number(e.target.value) }
        })}
      />
    </div>
  );
}
```

---

## 🛠️ Custom Shapes & Direct SVG Extrusion

### 1. Direct SVG String or Element

Pass raw SVG markup directly into `<Avatar shape={...} />`:

```tsx
<Avatar
  shape={`<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`}
  color="#FF263C"
  size={140}
/>
```

### 2. Registering Named 3D Extruded Shapes

Register a custom vector silhouette once with custom scale and eye layout:

```typescript
import { registerCustomShape, Avatar } from 'gb-avatars';

// Register a 3D Diamond Gem
registerCustomShape('diamond', {
  path: 'M 114.27 15 L 213.54 114.27 L 114.27 213.54 L 15 114.27 Z',
  scale: 1.25,
  eyeLayout: {
    width: 0.22,
    height: 0.45,
    gap: 0.50,
    shiftY: 0.05
  }
});

// Now use it anywhere by name:
<Avatar shape="diamond" color="#9159FE" />
```

---

## Custom animations

### Animation builder

Open **Motion → Keyframe editor** in the studio (or append `#animate` to the preview URL). The preview uses the shape, color and expression selected in Avatar and Behavior. Start with Spring hop or choose **New**. The browser keeps one local draft when storage is available.

1. Move the playhead to a percentage of the total duration. Adjust a pose slider to create a keyframe on that channel, or use **+ Keyframe** to capture the whole pose.
2. Drag a diamond to retime it, or focus it and use the arrow keys (hold Shift for 5% steps). Select a diamond to edit its incoming easing. Missing start and end values return to neutral automatically.
3. Rewind and play the result. Toggle **Loop** to check the ending. **Undo / redo** switches between the last two edits.
4. Choose **Copy code** and pass the exported object to `<Avatar pokeOnClick={animation} />`. **Save JSON** downloads the options for `defineAnimation()`. SVG and PNG save the current pose.

Use `defineAnimation` to build a reusable movement. Pass it directly to a component, a ref or Core. Two avatars can use different animations with the same name.

```tsx
import { Avatar, defineAnimation } from 'gb-avatars';

const jump = defineAnimation({
  name: 'jump',
  duration: 0.8,
  keyframes: [
    { at: 0.18, lift: 0, squash: [1.15, 0.8] },
    { at: 0.32, squash: [0.9, 1.1] },
    { at: 0.5, lift: 0.55, roll: 12, easing: 'easeOut' },
    { at: 0.82, lift: 0, squash: [1.12, 0.85], easing: 'easeIn' }
  ]
});

export function JumpingAvatar() {
  return <Avatar pokeOnClick={jump} />;
}
```

- Call `ref.current?.poke(jump)` from React or `motion.poke(jump)` on a Core motion instance. Import `defineAnimation` from `gb-avatars/core` for React-free projects.
- Set `duration` in seconds. Use strictly increasing `at` values between 0 and 1. Each property interpolates independently. Missing endpoints default to rest, so a single middle keyframe works.
- Set `pitch`, `yaw` and `roll` in degrees, `shift` and `lift` in model units, and `zoom` and `squash: [x, y]` as positive scale factors.
- Set `easing` on the animation or on the destination keyframe. Choose `easeInOut` (default), `linear`, `easeIn`, `easeOut` or `step`.
- Concurrent calls combine offsets and multiply scales. React callbacks receive the animation name. Playback ends by removing the movement, so finish at rest or a full turn for a smooth return.

For procedural motion, supply a function of normalized progress.

```ts
import { defineAnimation } from 'gb-avatars/core';

const sway = defineAnimation({
  name: 'sway',
  duration: 1.5,
  evaluate: p => ({ roll: 15 * Math.sin(2 * Math.PI * p) })
});
```

### Global animation registry

Use `registerAnimation` when you want to trigger an animation by string across the whole app. You can also register a compiled animation with `registerAnimation(jump.name, jump)`.

```typescript
import { registerAnimation, Avatar } from 'gb-avatars';

// Register a 3D Backflip animation
registerAnimation('backflip', {
  duration: 0.85,
  label: 'Backflip',
  evaluate: (progress: number) => ({
    pitch: -360 * progress,
    lift: Math.sin(Math.PI * progress) * 0.5,
    squash: [
      1 - 0.25 * Math.sin(Math.PI * progress),
      1 + 0.25 * Math.sin(Math.PI * progress)
    ]
  })
});

// Trigger via click prop or imperative ref:
<Avatar pokeOnClick="backflip" />
```

---

## ⚙️ Dynamic Engine Configuration Reference

Every constant in the engine (except fundamental mathematical invariants like $\pi$) is fully reactive and configurable at runtime without re-mounting or restarting the avatar.

### Complete Parameters Reference Table

The configuration is organized into 5 categories: `physics`, `gaze`, `motion`, `eyes`, and `mesh`.

#### 1. `physics` (`PhysicsConfig`)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `springSubStepDt` | `number` | `0.008333` (`1/120`) | Substep delta time (in seconds) for numerical spring oscillator integration ($120\,\text{Hz}$). Prevents energy divergence. |
| `decayBase` | `number` | `0.86` | Exponential decay base $\beta$ for frame-rate independent pointer gaze smoothing. |
| `referenceDt` | `number` | `0.016667` (`1/60`) | Timestep reference denominator (in seconds) for exponential smoothing curves ($60\,\text{Hz}$). |
| `bodyBlendSpeed` | `number` | `10` | Angular stiffness frequency ($\text{rad/s}$) for morph transitions between 3D shapes. |
| `bodyBlendDamping` | `number` | `1.0` | Damping ratio $\zeta$ for body blend transitions ($1.0$ = critically damped, zero overshoot). |

#### 2. `gaze` (`GazeConfig`)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `gazeFactor` | `number` | `0.55` | Global weight factor controlling head orientation reaction to normalized pointer coordinates. |
| `defaultGazeScale` | `number` | `0.5` | Divisor factor applied to container bounding box radius when normalizing pointer coordinates. |
| `maxPitchDeg` | `number` | `19` | Maximum vertical pitch tilt angle (degrees) for extruded and non-sphere bodies. |
| `maxYawDeg` | `number` | `26` | Maximum horizontal yaw turn angle (degrees) for extruded and non-sphere bodies. |
| `maxPitchDegSphere` | `number` | `14` | Maximum vertical pitch tilt angle (degrees) for spherical bodies. |
| `maxYawDegSphere` | `number` | `18` | Maximum horizontal yaw turn angle (degrees) for spherical bodies. |
| `shiftX` | `number` | `0.07` | Horizontal head center translation offset factor during yaw turns (non-sphere). |
| `shiftY` | `number` | `0.055` | Vertical head center translation offset factor during pitch tilts (non-sphere). |
| `shiftXSphere` | `number` | `0.03` | Horizontal head center translation offset factor during yaw turns (sphere). |
| `shiftYSphere` | `number` | `0.024` | Vertical head center translation offset factor during pitch tilts (sphere). |

#### 3. `motion` (`MotionConfig`)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `defaultZoom` | `number` | `0.6` | Default baseline camera perspective zoom scale factor. |
| `minZoom` | `number` | `0.25` | Minimum allowable camera zoom boundary. |
| `maxZoom` | `number` | `2.5` | Maximum allowable camera zoom boundary. |
| `maxStepDt` | `number` | `0.1` | Maximum simulation timestep (in seconds) clamped per frame to prevent simulation runaway on lag spikes. |
| `blinkDuration` | `number` | `0.26` | Total eyelid blink duration in seconds (closing, holding, reopening). |
| `blinkBounce` | `number` | `1.06` | Elastic overshoot bounce multiplier when eyelids snap open. |
| `morphDuration` | `number` | `0.28` | Duration in seconds of facial expression morph transitions. |
| `lidMorphDuration` | `number` | `0.35` | Duration in seconds for expression transitions crossing through an eyelid blink. |
| `bridgeDuration` | `number` | `0.35` | Duration in seconds for animation clip cross-fade interpolation. |
| `lookTransitionDuration` | `number` | `0.5` | Duration in seconds for interpolating to new lookAt target coordinates. |
| `settleEpsilon` | `number` | `0.001` | Velocity magnitude threshold under which avatar motion state enters idle/settled resting mode. |

#### 4. `eyes` (`EyesConfig`)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `baseEyeGap` | `number` | `0.64` | Baseline horizontal separation distance between left and right eyes. |
| `eyeShiftY` | `number` | `0.0` | Baseline vertical shift offset for eye placement across the face surface ($+y$ moves eyes down). |
| `baseEyeWidth` | `number` | `0.22` | Baseline width radius of an individual eye oval contour. |
| `baseEyeHeight` | `number` | `0.48` | Baseline height radius of an individual eye oval contour. |
| `eyeLoopPoints` | `number` | `64` | Discretization resolution point count for generating analytical eye perimeter loops. |

#### 5. `mesh` (`MeshConfig`)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `defaultScale` | `number` | `1.2` | Baseline 3D model scale factor for custom extruded SVG silhouettes. |
| `defaultHalfDepth` | `number` | `0.36` | Half-depth thickness along $Z$-axis for 3D extruded bodies. |
| `defaultBevel` | `number` | `0.22` | Bevel curvature radius along extruded boundary edges. |
| `bevelSteps` | `number` | `4` | Number of subdivision steps for generating smooth curved bevel transitions. |
| `revolutionSegments` | `number` | `64` | Angular polygon segment count for revolving symmetrical 3D bodies. |
| `loftPower` | `number` | `0.72` | Non-linear heightfield interpolation exponent for front/back dome lofting. |
| `projectedRadiusFactor` | `number` | `0.30508` | Screen radius projection multiplier factor ($0.36 / 1.18$). |

---

### Custom Config Examples

#### 1. Applying a Custom Configuration (`updateEngineConfig`)

Pass any subset of nested keys to update the engine in real-time. Unspecified keys remain at their current or default values:

```typescript
import { updateEngineConfig } from 'gb-avatars';

// Apply custom physics, wider gaze range, and chunky 3D bevels
updateEngineConfig({
  physics: {
    decayBase: 0.92,          // Silky, extra-smooth pointer following
    springSubStepDt: 1 / 240  // Ultra-fine 240Hz physics integration
  },
  gaze: {
    maxYawDeg: 35,            // Wider horizontal turn angle
    maxPitchDeg: 24           // Wider vertical nod angle
  },
  eyes: {
    baseEyeGap: 0.52,         // Bring eyes closer together
    eyeShiftY: 0.04           // Slightly lower eye placement
  },
  mesh: {
    defaultBevel: 0.30        // Chunky rounded 3D bevel
  }
});
```

#### 2. Reading Current Config & Inspecting Delta Diffs

```typescript
import { getEngineConfig, getConfigDiff } from 'gb-avatars';

// Read current active configuration:
const current = getEngineConfig();
console.log('Current eye gap:', current.eyes.baseEyeGap);

// Get only the keys that differ from factory defaults (clean delta):
const diff = getConfigDiff();
console.log('Modified settings:', diff);
```

#### 3. Resetting Configuration (`resetEngineConfig`)

```typescript
import { resetEngineConfig } from 'gb-avatars';

// Reset only the gaze category back to factory defaults:
resetEngineConfig('gaze');

// Reset the entire engine configuration to factory defaults:
resetEngineConfig();
```

---

## Development and verification

[Rendering architecture and mathematics](docs/architecture.md) covers projection, extrusion, gaze and spring physics.

Use Node 22 and Chrome for the preview checks.

```sh
npm ci
npm test
npm run verify:preview
npm run bench
```

The preview command builds declarations and both module formats, installs the tarball in a temporary directory without React, checks SSR, then tests hydration, interaction, downloads and mobile layout in Chrome. The benchmark reports browser frames, SVG updates, p95 frame time and JS heap for 1, 10, 50 and 100 active avatars. Compare runs on the same machine and browser.

Use `npm run dev` for the interactive studio. The preview accepts an optional seed. Editing it resets manual shape and color overrides. Try the SVG editor, tune motion, or play a sequence of states in Behavior → Sequence. Share stores the current avatar settings in the URL fragment. It includes the seed and custom SVG, so avoid private identifiers. For offline builds, transfer the fragment to another copy of the same HTML file. Presets describe the avatar, excluding the timeline and transient animation frames.

---

## 🧭 Origin & Attribution

This engine was created through clean-room reverse engineering and mathematical reconstruction of the procedural vector avatar system featured in **Grok Bot** (`x.ai`). 

By decompiling, formalizing, and generalizing its underlying geometric projection principles, **GB Avatars** extracts the proprietary vector rasterization techniques into an independent, modular, open-source microkernel architecture. It expands the original foundation with:
- Fully decoupled, zero-dependency mathematical sub-modules.
- 120Hz sub-stepped mass-spring-damper physics with exponential smoothing.
- QuickHull 3D convex hull extrusion from arbitrary 2D vector contours.
- Dynamic runtime configuration system with real-time parameter hot-reloading.
- Pluggable Custom Shape & Procedural Animation registries.
- First-class React 18/19 `<Avatar />` component, hooks, and interactive studio playground.

---

## 📜 License

MIT License. Open-source and free for personal and commercial projects.
