# KANI JUNG — The Streets of Kashmir

A single-player, third-person Free Roam prototype in Maharaj Gunj, Downtown Srinagar. You play a local resident in a fictional autumn inspired by 2010–2016.

## Start playing

Open **[Kani-Jung.html](Kani-Jung.html)** in a desktop browser with WebGL 2. Choose **Enter Free Roam**. The file contains the game, fonts, audio and map. It works offline. For a local server, see the development instructions below.

Walk past the junction towards the gold dot on the small map. Look for the projecting wooden balcony and **Yousuf Kandur** sign on the right. Press **E** when you see the prompt. After a reply, speak again to hear the exchange about girda. Use **G** to find the park, courtyard, northern post office frontage and the view of Budshah tomb.

| Action | Keyboard or mouse |
| --- | --- |
| Walk and run | W A S D, hold Shift to run |
| Look around | Mouse or arrow keys. Drag if the browser denies pointer lock |
| Jump | Space |
| Speak nearby | E |
| Join a chant | C |
| Collect stones from a marked pile | R |
| Throw a stone | F, or left click while the browser has locked the mouse |
| Neighbourhood map | G to open or return |
| Small map | Tab |
| Sound | M |
| Pause and settings | Esc |
| Controls | H |

**Roadside stones.** Your pockets start empty. Walk to the side of the road and look for a small gold stone icon. From the starting view, hold D for about two seconds to reach the first pile on your right. Press R to collect up to three stones. The upper-right count shows how many you have out of six. Small white diamonds on the minimap mark piles. Leftovers stay on the ground. Empty piles stay empty for the rest of your session.

**Health.** Your health begins at 100. Nearby characters have overhead bars. Officers flinch at near misses, raise shields and retreat on impact. A frontal shield block reduces damage. During a chase an officer can wind up and throw back. A gold chevron around the reticle points towards the thrower. A hit takes 20 health. You recover gradually after escaping. At zero you are briefly detained and released with full health. Other characters rest at zero and then recover.

**The crowd has its own chases.** When a gathering turns into a disturbance, up to four nearby locals may collect and carry one stone each from the same piles you use. The rest of the crowd can scatter. A local who throws at an officer runs into the lanes. That officer follows the thrower, searches where they were last seen and briefly detains them if caught. The labels above locals show who is picking up, throwing, being pursued or detained. Their actions never spend the stones in your pocket.

**Only your throw starts your own pursuit.** Picking up stones and trying to throw with empty pockets are safe. Watching, chanting, running, an NPC throw and returning to the scene are neutral. A small eye, closer footsteps and heavier breathing signal pursuit. The eye disappears after about five seconds out of view. A catch leads to a 4.2-second detention and release nearby. The street keeps changing during detention and while you explore other lanes. There is no injury score, death mechanic or progression tied to violence.

The menu lets you change weather, graphics, mouse sensitivity, subtitles, speech and street volume. The game pauses on focus loss. Resume from the menu. If mouse capture is unavailable, drag or use arrows to look and press F to throw. Returning to the title resets the session.

## Scope and authenticity

The map covers one neighbourhood. The [reference map](reference/Maharaj-Gunj.svg) distinguishes public geometry from artistic choices. See [sources, licences and asset notes](reference/README.md). Buildings, widths, props, incidents and people are designed for play. The art uses stylised 3D models and procedural movement. This build has no historical reenactment, playable police role, story mode or multiplayer. The two synthetic Kashmiri voices are temporary.

## Development

The project uses TypeScript, Vite, Three.js, Canvas and Web Audio. Node 25.2.1 and npm 11 were used for the build. The portable HTML needs neither.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. The default is [127.0.0.1:5173](http://127.0.0.1:5173/). The development server binds to loopback. A production build generates both the offline HTML in the project root and the dist directory for a site root.

```sh
npm run build
npm test
npm run check:browser
npm run benchmark
```

The browser checks use installed Chrome by default. Set ENGINE to msedge for installed Edge or webkit for Playwright WebKit. Run `npx playwright install webkit` first for that engine. On PowerShell, set `$env:ENGINE = 'msedge'` before the browser commands. On macOS, use `ENGINE=webkit npm run check:browser`. The integration script starts and stops its own Vite instance and also launches the standalone file offline. The benchmark runs for one minute on the portable build by default. You can pass a different URL to `node tools/benchmark.mjs`.

| Code | Purpose |
| --- | --- |
| src/main.ts and hud.ts | Rendering, input, focus, camera, map and conversations |
| src/sim.ts | Street, chase, search, detention, navigation and collision rules |
| src/encounter.ts and markers.ts | Roadside piles, stone flight, reactions, counterthrows and overhead bars |
| src/crowd.ts | Shared roadside pickups, individual throws, officer assignments and independent detentions |
| src/market.ts | Residents, pedestrians, patrols, shutters, van, smoke and impacts |
| src/art.ts, world.ts, textures.ts and sky.ts | Geometry, batching, generated textures, lighting and weather |
| src/people.ts | Jointed figures, clothes, shields, dogs and vehicles |
| src/audio.ts and public/audio | Spatial mix, cues, recordings and subtitles timing |
| tools/portable.mjs | Inlines production assets and third-party notices |
| tools/map.py and reference.mjs | Optional regeneration of the map data and reference diagram |

[Verification and remaining work](TESTING.md) includes the measured browser results and a repeatable manual playtest. The [approved roadmap](https://chatgpt.com/space/page_8b9f281a65b881919450930c0cf255cb) covers the wider project.

