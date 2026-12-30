# Rendering and engine settings

## From input to SVG

1. The avatar prepares its shape, color, eye layout, size and local configuration. The optional seed selects a stable appearance from the original palette. Explicit props override generated values.
2. During interactive playback a motion instance advances clip time, state transitions, gaze, blinks and active movements. A temporary reaction takes priority over an animation's face tracks. Afterward the active animation, manual expression or underlying clip supplies the face.
3. The engine converts Euler angles to a quaternion. During a transition it blends the previous pose into the target pose along the shorter rotation. Translation and scale are blended separately.
4. The renderer projects a sphere analytically. Other shapes use extrusions, lofted rings, surfaces of revolution or specialized geometry. The projection clips eye contours against the visible surface. Pumpkin uses its own body and stem.
5. The same SVG tree feeds serialization and DOM updates. Interactive playback patches attributes and existing children. PNG export decodes a serialized frame into an offscreen canvas on demand.

For static rendering the library samples numeric tracks once at the initial frame. It reproduces the player's 15 warm-up steps of up to 16 ms for expression and gaze timing. This path shares track interpolation and geometry with interactive playback. It creates no motion instance, reaction queue or scheduler. The lightweight portrait entry also excludes the state recipes.

Built-in clips use tuples of time, value, easing index and optional cut flag. Key times stay at their original precision. Values and easing handles are rounded to six decimal places. The public clip records expose independent easing arrays. The renderer stores normalized heart coordinates with six decimal places and the two star paths with four. Sparkle uses integer coordinate differences, decoded on first use.

The normalized pointer range is −1 to 1. Positive x points right and positive y points up. The horizontal normalization radius is the element width multiplied by defaultGazeScale. Manual lookAt coordinates take priority over pointer input.

## Configuration reference

All times below are in seconds. Use partial settings with Avatar, AvatarProvider or updateEngineConfig. Low-level createMotion accepts a complete EngineConfig. For server workloads keep overrides local to the request. Global configuration and name registries persist across requests in the same process.

| Physics | Default | Meaning |
| --- | --- | --- |
| springSubStepDt | 1/120 | Maximum spring integration step |
| decayBase | 0.86 | Retention per reference interval |
| referenceDt | 1/60 | Reference interval for decay |
| bodyBlendSpeed | 10 | Shape transition spring speed |
| bodyBlendDamping | 1 | Shape transition damping ratio |

| Gaze | Default | Meaning |
| --- | --- | --- |
| gazeFactor | 0.55 | Weight of gaze during playback |
| defaultGazeScale | 0.5 | Normalization radius relative to width |
| maxPitchDeg, maxYawDeg | 19, 26 | Vertical and horizontal angle limits in degrees |
| maxPitchDegSphere, maxYawDegSphere | 14, 18 | Angle limits for Blob |
| shiftX, shiftY | 0.07, 0.055 | Gaze displacement in model units |
| shiftXSphere, shiftYSphere | 0.03, 0.024 | Displacement for Blob |

| Motion | Default | Meaning |
| --- | --- | --- |
| defaultZoom | 0.6 | Base camera zoom |
| minZoom, maxZoom | 0.25, 2.5 | Bounds on clip zoom |
| maxStepDt | 0.1 | Upper bound on one simulation advance |
| blinkDuration | 0.26 | Close and reopen time |
| blinkBounce | 1.06 | Reopening overshoot |
| morphDuration | 0.28 | Expression interpolation time |
| lidMorphDuration | 0.35 | Time for an expression change through a blink |
| bridgeDuration | 0.35 | Transition from the previous pose |
| lookTransitionDuration | 0.5 | Travel time for a directed look |
| settleEpsilon | 0.001 | Threshold for settling motion |

| Eyes | Default | Meaning |
| --- | --- | --- |
| baseEyeGap | 0.64 | Baseline spacing, adjusted to the shape |
| eyeShiftY | 0 | Vertical placement offset |
| baseEyeWidth, baseEyeHeight | 0.22, 0.48 | Baseline dimensions |
| eyeLoopPoints | 64 | Eye curve sampling density. Blob uses adaptive precision. |

| Mesh | Default | Where to test |
| --- | --- | --- |
| defaultScale | 1.2 | Inline SVGs without an explicit scale |
| defaultHalfDepth | 0.36 | Thickness on either side of an extruded contour |
| defaultBevel | 0.22 | Edge radius, bounded by the available depth |
| bevelSteps | 4 | Subdivisions around rounded extrusion edges |
| revolutionSegments | 64 | Angular resolution of Egg, Cylinder and similar solids |
| loftPower | 0.72 | Cross-section profile on Heart and Cloud |
| projectedRadiusFactor | 0.36 / 1.18 | Projected scale of mesh-based shapes |

To compare depth or bevels, turn Sparkle or Square away from a front view. Some shapes use dedicated dimensions. Changing loftPower will leave a cylinder unchanged. Per-shape eye layouts preserve their proportions at the defaults. eyeGap and eyeShiftY props override their corresponding baseline settings.

## Playback and resource use

Animated React instances share an animation frame loop, pointer listeners and intersection observer. Hidden and offscreen avatars can leave the active set. On resume the clock restarts from the current timestamp. The simulation consumes elapsed time in bounded increments. StaticAvatar renders a single SVG without installing hooks.

The mesh cache keeps up to four configuration variants per shape. Projected body paths use a character budget. Stable eye contours and projected eyes use separate bounded caches. Replacing a registered shape assigns its model a new identity. The inline SVG cache holds up to 64 names and rebuilds evicted geometry if a mounted avatar needs it again.

Static rendering caches completed SVG strings in a least-recently-used map shared by the full and Lite entry points within each module format. Keys cover resolved appearance, shape, layout, configuration, seed, ID, state, face and gaze. Registering a contour clears the cache. It retains at most 256 entries and 1,048,576 UTF-16 code units including keys. Entries over 65,536 units and inline contours bypass it. This cache is enabled by default when `window` is absent.

For convex projections, points strictly inside the polygon formed by the four extrema can be discarded before hull sorting. For nonconvex extrusions, adjacent rings share edges. The renderer removes opposing interior edges before outline construction. Folded faces fall back to the general polygon path. These optimizations do not change the animation clock.

## Verification

- `npm test` exercises geometry, motion, state sequences, presets, configuration isolation and expression tracks.
- `npm run verify:preview` builds ESM, CJS and declarations, packs the archive, checks the React-free entry point in a temporary project, compiles all typed README samples and runs the standalone studio tests in Chrome.
- `npm run test:visual` compares initial SVG poses from the built package against a PNG reference in Chrome. It covers the 40 shapes, 53 states, 14 faces, a seed, gaze and a custom contour. Each 128 px tile allows up to 0.25% of pixels with a channel difference above 24. Inspect actual and diff images in `test-results/visual` after failures. For intentional changes run `npm run test:visual -- --update` locally and review the new reference before committing.
- `npm run test:matrix` compares Node SVG strings with browser output for every built-in shape and checks hydration in development mode. Run after building the library and installing the Playwright engines. The preview workflow covers React 18 and 19 separately.
- `npm run bench` uses headless Chrome with 1, 10, 50 and 100 working avatars at 48 px, pointer input and offscreen pausing disabled. After a 350 ms warm-up each sample runs for about two seconds. FPS counts animation frames. SVG updates per second count mutation batches on the first avatar. p95 measures the 95th percentile frame interval. Heap is a point-in-time reading and varies with garbage collection. Compare repeated runs under the same conditions.
