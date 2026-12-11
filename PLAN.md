# Airplane Game — Plan

Goal: turn the flying demo into a silly "one more go" browser game. The tech is fine; what's missing is a game loop, plus some feel (weight, crashing).

## Decisions

1. **Art direction (decided 2026-12-11):** keep the current P-51 and push the world as far as three.js allows: sky, lighting, fog, water, terrain detail. If the gap between the plane and the world ends up too big, pivot to low-poly later. Targets and props are built in Blender via the MCP, in a style that sits next to the P-51 (simple, clean, lightly stylised).
2. **Core mode (decided 2026-12-11):** hybrid score attack. Rings add time; static or slow targets (balloons, blimps, ground targets) are shot for points. No dogfight AI for now.
3. **Name (decided 2026-12-11):** plain "Airplane Game" is fine; it is a free, silly game.
4. **Audio provenance:** the music and engine sound came from a free online source, details unknown. Only matters if publishing more widely; replace then.

## Working rules

- Blender: save the .blend often, and check Cycles is on GPU before any render.
- Git: Claude snapshots each chunk as a tree and writes its message; Kieran runs the commit script (the hook blocks Claude from touching the index), then pushes.
- Visual work: Claude may take headless browser screenshots of the dev server (approved 2026-12-11).

## Play-test round 1 (2026-12-11)

Feedback: brakes slow, too fast overall (especially turbo), shooting fun, rings and ring guidance weak, needs a pause/settings/about menu, props good, environment poor (dull sky, blurry terrain, fake sea, flat light, empty).

- [x] Slower and more arcade: cruise 48 m/s, turbo 85, stall 22; X is an airbrake that bites immediately; speed above cruise bleeds off faster.
- [x] Rings: bigger, pulsing, inner shimmer, a light beam above the active ring, a dim preview of the next ring, gold burst on clearing.
- [x] Ring marker: a HUD diamond over the active ring with its distance; it sticks to the screen edge with an arrow when the ring is off-screen or behind (replaces the 3D arrow over the nose).
- [x] Menus: pause (Esc/P, or the corner button; switching tabs auto-pauses), settings (music, sound, invert pitch, motion blur; saved to localStorage), about with CC BY credits. Results and pause screens can go back to the title.
- [x] Environment overhaul, iterated with headless screenshots (`?shot=start|island|low|coast|sun|bergs` in dev hides the overlay and parks the plane at a fixed view):
  - coastline: the square tile's edges are pulled below sea level along a wobbly rounded outline (`world/coastline.ts`)
  - terrain shaded procedurally (`terrainMaterial.ts`): snow on gentle slopes, layered rock on steep ones, multi-scale world-space noise, detail bump; the blurry 4k texture is no longer used
  - baked at load from the heightmap into a 512² texture (`world/terrainBake.ts`, ~0.5 s): mountain shadows, valley occlusion and smooth normals (the mesh's own normals are faceted by its big triangles)
  - sea (`seaMaterial.ts`): ten warped directional waves plus ripples in world space (no tiling), depth-coloured shallows from a baked depth map, shoreline foam; doesn't receive the plane's shadow
  - sky (`skyMaterial.ts`): gradient dome with sun disc and glow and drifting procedural clouds, also rendered into the environment map; haze matches the horizon colour
  - scenery: 7 distant islands (re-used island mesh) on the horizon, 26 low cloud clusters to fly through (one instanced draw, no textures), 16 Blender icebergs around the coast that count as ground for crashes

## Phase 1: Fixes and quick wins

- [x] Convert to TypeScript on the current dependency versions (no behaviour change). All new code is TS.
- [x] **Turbo ramp.** `controls.js:31` resets `turbo = 0` every frame, so the decay and easing never run and the motion blur snaps on and off. Stop the per-frame reset.
- [x] **Frame-rate independence.** Pass `delta` from `useFrame` into the update. Scale movement, rotation damping and the camera slerp by it. Today 144 Hz flies about 2.4× faster than 60 Hz.
- [x] **Stop per-frame re-renders.** `useGameStore.setState` runs every frame, and four components subscribe to the whole store. Use selectors, and only `setState` on change. Keep flight state out of React.
- [x] **Per-frame allocations.** Hoist the `Matrix4`/`Quaternion`/`Vector3` temporaries in `Airplane` and `Targets` to module scope.
- [x] **Ring geometry.** Dispose the old geometry on rebuild, or switch to one mesh per ring.
- [x] **R reset** also clears `yawVelocity`.
- [x] **Audio.** Use one `AudioListener`. Music becomes a plain `<Audio>`, not positional.
- [x] **HUD speed** shows real airspeed (100 = cruise), not hardcoded 50/100/200.
- [x] Rings use a swept hit test (previous to current position), so speed or a slow frame cannot skip a ring.
- [x] Turbo now ramps to 3x cruise with a +15° FOV kick; motion blur scales with it. Needs a feel check.

## Phase 2: Flight feel and collision

- [x] Split `controls` into input, flight model and camera modules.
- [x] Arcade flight model, not a physics engine (`flight/flightModel.ts`):
  - airspeed as state: diving gains speed, climbing loses it, throttle sets the target; cruise thrust < g, so vertical climbs stall
  - lift ∝ speed²; below stall the plane sinks, the nose drops and controls go soft
  - bank-to-turn coupling; gentle auto-level when A/D are released
- [x] Terrain collision via a heightmap built from the terrain mesh at load (`world/heightField.ts`), not a raycast/BVH: O(1) per query, no dependency, and reused for camera clearance and ring spawning.
- [x] Crash: tumble and bounce to a stop, then a "Crashed!" menu. Still to do: break into parts, explosion/splash, one-key restart.
- [x] Play-area boundary that turns the player back, with a "Turn back!" warning.
- [x] Rescaled the world to metres: island ~3 km across, peaks ~430 m, sea level at the terrain's base, plane ~11 m wingspan.
- [ ] Feel check by Kieran: cruise 70 m/s, turbo 150 m/s, stall 38 m/s, rates and auto-level are all constants at the top of `flightModel.ts`.

## Phase 3: Game loop

Chosen core: **hybrid score attack** (decision 2).

- [x] Countdown timer (60 s start, 99 s cap). One ring at a time: +6 s and points, the next spawns 450-800 m ahead over the island; a guide arrow over the nose points at it.
- [x] Shootable targets for points, respawning 8 s after destruction (at least 600 m from the plane): 14 bobbing balloons (1 hit, 50, flying through pops them), 6 cardboard tanks on flat land (3 hits, 150), 2 orbiting blimps (8 hits, 600, flying into one is a crash).
- [x] Guns on Space: alternating wing cannons, 12 rounds/s, tracers with bloom, swept hit tests with +2 m aim assist, crosshair 250 m ahead. Hit feedback: white flash, debris burst, synthesised sound (WebAudio, no files), screen shake.
- [x] Combo multiplier: each score within 5 s of the last raises it (max x8).
- [x] Best score in `localStorage`; results screen (score, best, new best) with R to go again; Enter starts from the menu; R restarts mid-run.
- [x] Seeded layout: today's date by default, `?seed=` in the URL overrides it; shown on the menu.
- [ ] Play-test by Kieran: target counts, points, timings and aim assist are constants at the top of `game/targets.ts`, `game/bullets.ts`, `game/rings.ts` and `game/session.ts`.
- [ ] Later: lead indicator for the blimps; ghost replay of the best run; targets that shoot back; a parcel-drop mode; a "share your score" link with the seed.

## Phase 4: World, art and assets

- [x] World first (decision 1), in three.js: physical sky shader with a low sun (also baked into the environment map), matching sun light with a plane-following shadow box, hemisphere fill, distance haze, a sea with a procedural normal map, glowing rings with bloom. Removed the 4.2 MB HDR and the 4k JPG (build 11 MB -> 6.2 MB).
- [ ] Look check by Kieran after the overhaul: rock colour (still a bit blue-grey and blobby), haze strength, wave scale, cloud density, the blue look when flying low towards the sun.
- [ ] Strip the now-unused textures from `icy4k.glb` (most of its 1.8 MB).
- [ ] Performance check on a weaker GPU: terrain, sea, sky and clouds all use per-pixel noise. Add a quality setting if needed.
- [x] Clouds: sky-shader cloud layer plus 3D puffs (procedural, no CDN texture).
- [x] Larger play area: island scaled to ~3 km, sea all around, boundary at 2.6 km. Revisit after play-testing.
- [x] Target props in Blender via the MCP: balloon, blimp, cardboard decoy tank (source `art/props.blend`, GLBs in `public/models/props/`). Pop fragments are runtime debris instead of modelled pieces.
- [ ] Compress GLBs (`gltf-transform optimize`) and re-encode audio. Target: under 3 MB total.
- [ ] Licensing: find the source and licence for `outer-space.mp3` and `propeller.mp3`, or replace them (sky textures and key icons are gone: shader sky, CSS keycaps). Add an in-game credits screen for any CC-BY assets kept.
- [ ] If the plane/world gap is too big: pivot to low-poly (new plane in Blender, procedural flat-shaded terrain from the seed).

## Phase 5: Platform and polish

- [ ] Upgrade three / R3F 9 / React 19 / drei 10 / postprocessing. Needs a visual check: the custom MotionBlur effect is the likely breakage.
- [ ] Mobile: tilt or virtual-stick controls. Remove the mobile block.
- [ ] Gamepad support (cheap, and it suits flying).
