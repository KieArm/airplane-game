# Airplane Game

A small arcade flying game in the browser. Fly a P-51 around a snowy island: thread the hologram rings for extra time, shoot down hot-air balloons and blimps for points, and chain them into a combo before the clock runs out. Everyone flies the same course each day.

[Play it](https://kierana.dev/airplane-game/)

Built with React, Three.js, React Three Fiber, Material UI and Zustand.

## Controls

| | Keyboard | Controller | Touch |
|---|---|---|---|
| Pitch and roll | W S / A D | Left stick | Stick (left) |
| Yaw | Q E | Right stick | Banking turns the plane |
| Fire | Space | A / Cross | FIRE |
| Turbo | Shift | RT / R2 | TURBO |
| Brake | X | LT / L2 | BRAKE |
| Restart | R | View / Create | |
| Pause | Esc | Menu / Options | Pause button |

A controller also drives the menus (D-pad or left stick, A to select, B to go back). On a phone, play in landscape.

## Development

```sh
npm install
npm run dev          # dev server with hot reload
npm run build        # type-check and build to dist/
npm run preview      # serve dist/ locally
npm run lint
npm run mobile       # dev server on your phone over Tailscale (HTTPS); Ctrl+C stops it
npm run mobile:stop  # turn the Tailscale serve off if the window was closed instead
```

The build uses relative paths (`base: './'`), so `dist/` can be served from any folder, such as `/airplane-game/`.

## How it's put together

- `src/world/`: the island (generated in code, see `islandShape.ts`), terrain, forest, sea depth. The heavy terrain work runs in a Web Worker (`islandBuild.worker.ts`).
- `src/flight/`: the flight model, the plane's state and crash checks.
- `src/game/`: rings, targets, bullets, scoring and the session clock.
- `src/input/`: keyboard, touch and controller, merged into one set of controls.
- `src/components/`: the 3D scene (React Three Fiber) and, in `hud/`, the HUD and menus.
- `art/props.blend`: the Blender source for the balloons, blimps and icebergs in `public/models/props/`.

## Credits

- **Airplane: P-51 Mustang** by [UlissesVinicios](https://sketchfab.com/UlissesVinicios), [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). [Source](https://sketchfab.com/3d-models/p-51-mustang-36f0f3e71d2a4c18b479db1ae8f9e7a7)
- **Music: The Arplands** by LordZintick, CC0. [Source](https://opengameart.org/content/the-arplands)
- **Engine sound: Airplane prop loop** by AntumDeluge, from a recording by jakobthiesen, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). [Source](https://opengameart.org/content/airplane-prop-loop)
