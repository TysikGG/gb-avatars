# Performance and package size

These are local measurements on an Apple M5, macOS, Node 22.23.3 and headless Chrome 159.0.8154.113. The baseline was commit `a384f2c`. Each column shows the median of three runs, alternating the baseline and the optimized build. Both used the same frame caps, 48 px avatars, working state and simulated pointer trajectory. See [the benchmark method](architecture.md#verification).

| Avatars | FPS before | FPS after | p95 ms before | p95 ms after | SVG updates/s before | SVG updates/s after |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 60.2 | 60.4 | 18.7 | 18.8 | 56.3 | 59.9 |
| 10 | 60.2 | 60.0 | 20.5 | 20.3 | 47.2 | 43.7 |
| 50 | 57.5 | 59.5 | 25.4 | 23.2 | 57.5 | 59.5 |
| 100 | 35.8 | 42.2 | 39.5 | 33.5 | 35.8 | 42.2 |

At 100 avatars the median frame rate improved by 18% and the p95 frame interval fell by 15%. Single-avatar performance stayed close to the display limit. The SVG counter observes the first avatar only. Unchanged attributes do not produce a mutation. At 10 avatars this counter fell even though the page stayed near 60 FPS.

Median JS heap snapshots in MiB for 1, 10, 50 and 100 avatars were 17.2, 28.0, 105.2 and 194.4 before, and 17.5, 42.6, 87.6 and 138.8 after. These short samples include transient allocations and cannot establish retained memory or a leak.

The preview workflow saves a benchmark JSON file with each artifact. Compare runs on the same hardware. Hosted runner results vary with contention. Package byte limits are checked separately in the package tests.

For the geometry optimization, the projected output was compared with the general polygon implementation over 36 gaze positions and 50 rotations per shape. All 3,440 comparisons matched exactly.

## Repeated server rendering

After building the library, run `npm run bench:ssr`. It renders all 40 built-in shapes as a list of 96 px idle SVGs with stable seeds and IDs. Each of nine rounds measures 60 renders after one warm-up per mode, alternating which mode goes first. The preview artifact includes the median time per list in `ssr.json`. This measures repeated requests for identical avatars. Cold cache misses, unique IDs and one-off renders have different costs.

## Package size

Run `npm run build:lib` followed by `npm run --silent size` to print the same report as the CI artifact's `size.json`. All values are bytes.

- `packed` measures the npm tarball. `unpacked` counts both module formats, TypeScript declarations, documentation and package metadata.
- Each entry in `imports` is a separate minified ES2020 browser build using esbuild with React and React DOM external. The gzip figures estimate transfer size. Application builds share code between imports, so these rows cannot be added together.
- Interactive and static components share geometry, eye interpolation and projection. The static sampler computes the initial pose independently. For server-only rendering, keep `generateSVG` or `StaticAvatar` in a server module. The client then receives markup without the engine.

The Lite measurements include the default Sparkle and Blob. Importing additional models increases the bundle. The bundle tests build isolated consumers with individual installers, ensure unused presets are dropped and compare every installed shape to its full-catalog counterpart. `generateAvatarCore` checks tree shaking through the existing core entry. Use `gb-avatars/seed` for direct Node imports that skip the renderer entirely.
