# Free Roam verification

## Independent crowd pursuits

Five rules tests cover reaching a pile, the player taking the last stone mid-pickup, two different chases ending independently, maintaining an officer for the player and withholding a throw without a clear sight line. The browser test checks the pickup animation state, supply accounting and the officer and local paired by each chase. It verifies a player can remain an observer, start a separate pursuit and escape without changing the identity of an existing pair on joining. The performance figures further down predate this update.

## Stone and health update

The Chrome and Playwright WebKit suites passed with roadside pickup, a six-stone limit and police counterthrows enabled. Both suites walked up to a pile and collected it, checked that an empty throw caused no chase and verified that a spent pile could not be reused. They also tested the offline HTML starting from zero, collecting three and throwing one.

An isolated development scenario held the crowd away from the encounter and placed one officer opposite the player. The test confirmed that the officer moved away, lost health and returned a stone. The player health display fell to 80. Observer, escape, release and camera checks also passed. The rules tests cover partial piles, recovery and health-based detention.

## Results on the development Mac

Build, TypeScript, all 13 Node tests and both automated browser runs passed. The machine reported an Apple M2, 8 GiB of RAM and macOS 27.2.1. Both engines used headless Playwright sessions at 1280 × 720 with device scale 1, default High graphics and changing weather.

The [updated Chrome run](reference/chrome-stones-macos.json) started with a pickup, spent all three stones and recorded 3,568 frames in one minute. The 95th percentile was 16.8 ms and 99.9% of intervals met the 33.3 ms target. Ready time was 0.87 seconds and the reported JavaScript heap was 54 MiB at both samples.

The following timing runs are the baseline from before the stone and health update.

| One-minute run | Ready | Frames | Median | 95th percentile | ≤33.3 ms | JS heap, start and end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome 159.0.8154.113, local production preview | 1.45 s | 3,576 | 16.7 ms | 16.7 ms | 99.9% | 61 and 69 MiB |
| Playwright WebKit 27.2, standalone file | 0.83 s | 3,579 | 17 ms | 18 ms | 99.8% | Unavailable |
| Chrome 159.0.8154.113, [original standalone run](reference/chrome-macos.json) | 0.94 s | 3,601 | 16.7 ms | 16.7 ms | 100% | 65 and 65 MiB |

The walk repeats three 20-second sequences with movement, a throw request, a return and a chant. The street chooses its own timing. Ready time ends when Enter Free Roam becomes available. Interval measurements use requestAnimationFrame and include the encounter and pauses in player motion. These figures describe single runs on this computer. They exclude audio decoding after entry, and heap samples exclude GPU and most audio memory. The project target is at least 95% of intervals at or below 33.3 ms. The first two measurements preceded the final map menu and post office details. Both browser suites were rerun after those changes.

## What was exercised

- Rules tests use different random seeds for peaceful and disruptive gatherings. They check staying neutral, breaking contact, reacquisition, return, detention, release, rain, street connectivity and contact with boundaries.
- Browser tests exercise movement and jumping, a simulated focus loss and safe resume click, neighbourhood map, two subtitle cues, four decoded audio files, civilian throws, chanting, shutters while away, muted escape and return, an officer actually reaching the player, detention, release and rain. Tests also sweep the camera around points on the lanes, in the garden and inside the court.
- The integration test accelerates selected intervals and relocates the avatar in the development build to isolate street persistence and line of sight. The separate offline test disables networking and uses the production HTML to check starting, all four audio decodes and the pursuit indicator. The production build omits the development hooks.
- Visual checks covered the title, market, bakery conversation, map, smoke, rain, detention, garden, courtyard, post office and the tomb view. Audio cue boundaries were checked against silent intervals.

## Remaining verification

- Native Safari and Windows Chrome and Edge have not been exercised. Playwright WebKit is a separate test browser. Real pointer capture, physical tab switching and headphone balance still need hands-on testing on the target machines.
- A fluent Kashmiri speaker should review words, delivery and timing. The two voice profiles and six rendered lines are temporary. Shopper banter uses text. A resident should also check landmarks and the period feel before claiming historical or architectural accuracy.
- The scene is a stylised prototype. Facades and clothing repeat. The camera blocks against the street boundary and major props, with some possible clipping under awnings or among pedestrians. Crowd steering can bunch up near narrow corners. For a throw far from a visible patrol, the simulation can reposition an outlying officer into the area. This is a game rule. Events, traffic patterns and positions of people are fictional.

## Manual playtest

1. Walk to the bakery and speak twice. Turn the camera while moving under the awning. Check the sign and wooden balcony after its shutter closes.
2. Wait through more than one gathering. Watch a local collect a stone, throw it and run. Follow the officer and check they chase the same local. Try arriving at a marked pile first. Try chanting, crossing the crowd and observing another throw. Confirm that the pursuit eye stays off.
3. Pick up a roadside pile with R. Check for three stones and a neutral police response. Try the same spot again. Visit the park and return. Watch the same disturbance carry on. Use G to locate the northern loop, then try returning from the courtyard without the map.
4. Throw once. Check that the counter drops to two. Look for a raised shield and a step back, then watch for an incoming chevron. Check the eye, footsteps and breathing. After escaping, return and check that the eye stays off. Repeat with sound muted.
5. Throw again and stay nearby. Check the short detention shot, release and continued street action.
6. Switch tabs mid-walk. Check that movement stops and the first resume click cannot throw. Test keyboard-only camera movement, drag fallback, low graphics, rain and each audio slider.

