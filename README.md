# GB Avatars 🤖

[![Five GB Avatars floating among stars — flower, bunny, sparkle, ghost and heart](https://raw.githubusercontent.com/TysikGG/gb-avatars/main/assets/banner.png)](https://tysikgg.github.io/gb-avatars/)

> **High-Performance Procedural 3D Avatar Engine & React Library**
>
> Bring your avatars to life with perspective-aware eye tracking, natural blinking, 14 facial expressions and 120 Hz spring physics. Start with one of 40 built-in shapes or turn your own SVG into an animated 3D character.
>
> **3D motion. Pure SVG rendering. No WebGL.**

👉 **[Live Demo](https://tysikgg.github.io/gb-avatars/)**

[![npm](https://img.shields.io/npm/v/gb-avatars?logo=npm)](https://www.npmjs.com/package/gb-avatars)
[![React 18 and 19](https://img.shields.io/badge/React-18%20%2F%2019-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-Strict-3178c6?logo=typescript&logoColor=white)](https://github.com/TysikGG/gb-avatars/blob/main/tsconfig.json)
[![MIT license](https://img.shields.io/badge/License-MIT-green)](https://github.com/TysikGG/gb-avatars/blob/main/LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/TysikGG/gb-avatars/publish.yml?branch=main&label=CI)](https://github.com/TysikGG/gb-avatars/actions/workflows/publish.yml)

---

## ✨ Key Features

- 📐 **Real-time 3D projection.** The CPU projects each frame into crisp SVG paths that scale from a profile icon to a full-screen character.
- 👁️ **Perspective eye tracking.** As the head turns, the eyes follow the surface and change size with distance from the camera.
- ⚡ **Spring physics.** Tune stiffness and damping to give each turn a gentle bounce or a quick, precise stop.
- 🎭 **Expressive AI agents.** Show an assistant listening, thinking or coding. Let it celebrate a result, then pick up where it left off.
- 🎬 **38 motion presets.** Try a wave, a barrel roll or a moonwalk. Build your own moves in the visual keyframe editor or in TypeScript.
- 🎨 **Seeded avatars.** Give each user a consistent look across sessions. Override the shape, colors or eye spacing independently.
- 🧩 **React and standalone JavaScript.** Mount an interactive component, render an SVG on the server or export the current pose as a PNG.

## Quick Start

```sh
npm install gb-avatars
```

```tsx
import { Avatar } from 'gb-avatars'

export function Assistant() {
  return (
    <Avatar
      shape="bunny"
      color="#45e2a8"
      size={128}
      isFollowingPointer
      pokeOnClick="wave"
      aria-label="Wave hello"
    />
  )
}
```

Move the pointer to guide the eyes. Click the bunny or focus it and press Enter or Space to wave.

React components use React and React DOM 18 or 19. For a plain SVG string, use `gb-avatars/svg` directly, even on the server.

```ts
import { generateSVG } from 'gb-avatars/svg'

export const svg = generateSVG({ shape: 'bunny', expression: 'happy', size: 128 })
```

[Shapes](#shapes-and-colors) · [Seeds](#avatars-by-seed) · [Agent states](#agent-states-and-reactions) · [Animations](#animations) · [Export](#save-svg-or-png) · [Lite](#smaller-bundles)

## Shapes and colors

Use the name under any shape as your `shape` prop. [Try the shapes in Studio](https://tysikgg.github.io/gb-avatars/) and copy the generated code.

![All 40 built-in avatar shapes with their prop names, from blob to flame](https://raw.githubusercontent.com/TysikGG/gb-avatars/main/assets/shapes.png)

```tsx
import { Avatar } from 'gb-avatars'

export function Team() {
  return (
    <>
      <Avatar shape="ghost" color="violet" expression="shy" />
      <Avatar shape="star" color="#ffbd5b" lookAt={[0.8, 0.3]} />
      <Avatar shape="frog" color="#45e2a8" eyeColor="#12352b" />
    </>
  )
}
```

`lookAt` takes `[x, y]` from −1 to 1. Positive values look right and up. Pass `null` to release the gaze.

**Bring your own shape** by passing a closed SVG path or SVG markup to `svg`.

```tsx
import { Avatar } from 'gb-avatars'

export function Kite() {
  return <Avatar svg="M50 0 L95 40 L50 100 L5 40 Z" eyeGap={0.45} isFollowingPointer />
}
```

## Avatars by seed

Use a stable ID to keep the same appearance across visits. Without a seed, the default is a green `sparkle`. Explicit props override the generated choices.

```tsx
import { Avatar } from 'gb-avatars'

export function Profile({ userId }: { userId: string }) {
  return <Avatar seed={userId} size={64} interactive={false} aria-label="Profile" />
}
```

For a list or a React Server Component, `StaticAvatar` renders a single frame without a playback loop. Give each copy a unique `idPrefix` when repeating the same avatar on a page.

```tsx
import { StaticAvatar } from 'gb-avatars/static'

export function Members() {
  return (
    <ul>
      {['alex', 'sam', 'kim'].map(id => (
        <li key={id}>
          <StaticAvatar seed={id} size={36} idPrefix={`member-${id}`} /> {id}
        </li>
      ))}
    </ul>
  )
}
```

## Agent states and reactions

| What you want | What to use | Example |
| --- | --- | --- |
| Show the current task | `state` | `"listening"`, `"thinking"`, `"coding"` |
| Change the face | `expression` | `"happy"`, `"curious"`, `"sleepy"` |
| Respond briefly, then resume | `ref.current?.react(...)` | `'success'`, `'failure'`, `'alert'` |
| Add a movement | `pokeOnClick` or `ref.current?.poke(...)` | `'wave'`, `'bounce'`, `'spin'` |

This assistant can switch tasks, celebrate a passing test, then resume the current task.

```tsx
import { useRef } from 'react'
import { Avatar, useAgentAvatar, type AvatarHandle } from 'gb-avatars'

export function CodingAssistant() {
  const agent = useAgentAvatar({ initialState: 'coding' })
  const ref = useRef<AvatarHandle>(null)

  return (
    <>
      <Avatar ref={ref} {...agent.avatarProps} shape="cloud" interactive={false} />
      <p>Current task: {agent.state}</p>
      <button onClick={() => agent.setState('searching')}>Search</button>
      <button onClick={() => ref.current?.react('success')}>Tests passed</button>
      <button onClick={agent.resetState}>Back to coding</button>
    </>
  )
}
```

Spread `agent.avatarProps` to keep the label in sync with playback. To search for two seconds and return to the **initial** state, use `agent.setState('searching', { revertAfterMs: 2000 })`.

## Animations

Pick one of the 38 presets in [Studio → Motion](https://tysikgg.github.io/gb-avatars/). Adjust `speed` and `intensity` independently. Both default to `1`.

```tsx
import { Avatar } from 'gb-avatars'
import { createMotionPreset } from 'gb-avatars/motions'

const flip = createMotionPreset('barrel-roll', { speed: 1.5, intensity: 0.8 })

export function Acrobat() {
  return <Avatar shape="star" pokeOnClick={flip} aria-label="Do a barrel roll" />
}
```

**Make your own hop.** Squash the avatar, lift it, then let it land. `duration` is in seconds and `at` is a fraction of the animation from `0` to `1`.

```tsx
import { Avatar, defineAnimation } from 'gb-avatars'

const hop = defineAnimation({
  name: 'spring-hop',
  duration: 0.8,
  keyframes: [
    { at: 0.2, lift: 0, squash: [1.2, 0.8] },
    { at: 0.5, lift: 0.4, squash: [0.9, 1.1], easing: 'easeOut' },
    { at: 0.8, lift: 0, squash: [1.1, 0.9], easing: 'easeIn' },
    { at: 1, squash: [1, 1] }
  ]
})

export function Jumper() {
  return <Avatar shape="frog" pokeOnClick={hop} aria-label="Jump" />
}
```

## Save SVG or PNG

Save the **current pose** from the React component. PNG export needs a browser. Use `ref.current?.toSVG()` for a string or `await ref.current?.toPNG()` for a Blob.

```tsx
import { useRef } from 'react'
import { Avatar, type AvatarHandle } from 'gb-avatars'

export function PhotoBooth() {
  const ref = useRef<AvatarHandle>(null)
  return (
    <>
      <Avatar ref={ref} shape="kitty" expression="happy" />
      <button onClick={() => ref.current?.download('pose.svg')}>Save SVG</button>
      <button onClick={() => ref.current?.download('pose.png', { size: 512 })}>
        Save PNG
      </button>
    </>
  )
}
```

## Smaller bundles

If you use just a few shapes, import only those installers and call them once. Lite includes `blob` and `sparkle`. Use the full catalog for arbitrary user seeds.

```tsx
import { Avatar } from 'gb-avatars/lite/react'
import { bunny } from 'gb-avatars/shapes'

const shape = bunny()

export function Listener() {
  return <Avatar shape={shape} state="listening" />
}
```

For portraits without a `state` pose, use `gb-avatars/lite` or `gb-avatars/lite/static`. For the appearance data alone, use `gb-avatars/seed`.

## Contributing

[Create a fork](https://github.com/TysikGG/gb-avatars/fork), then run these commands with Node.js 24 and npm. Replace `YOUR_USERNAME` with your GitHub username.

```sh
git clone https://github.com/YOUR_USERNAME/gb-avatars.git
cd gb-avatars
git switch -c my-change
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) to try your changes.

1. Run `npm test` and `npm run typecheck`.
2. Commit your changes and push the branch with `git push -u origin my-change`.
3. [Open a pull request](https://github.com/TysikGG/gb-avatars/compare) from your fork into `TysikGG/gb-avatars:main`. Briefly describe what changed and how you tested it.

---

[Props, hooks and examples](https://github.com/TysikGG/gb-avatars/blob/main/docs/api.md) · [Engine settings](https://github.com/TysikGG/gb-avatars/blob/main/docs/architecture.md) · [Performance](https://github.com/TysikGG/gb-avatars/blob/main/docs/performance.md) · [Report an issue](https://github.com/TysikGG/gb-avatars/issues)

[MIT](https://github.com/TysikGG/gb-avatars/blob/main/LICENSE) · Inspired by the procedural avatars in Grok Bot (x.ai).
