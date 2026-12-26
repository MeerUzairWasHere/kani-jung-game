# Building Maharaj Gunj

![Playable boundary and public sources](Maharaj-Gunj.svg)

This is a stylised street study of one mohalla, set in a fictional autumn inspired by 2010–2016. The two loops off the market and the southern connecting lane follow a present-day public street extract. Widths, views, traffic and interiors visible through shopfronts are artistic decisions. Street names, access and the shape of historic lanes still need review by someone who knows Maharaj Gunj. The events and characters are invented.

## Street evidence and edits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived street database in [map.json](../src/map.json) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The two builds include the same data, in the offline HTML as map-data and in dist/map.json for hosting. Please retain attribution and the linked data licence when distributing.

| Feature | Source | Representation |
| --- | --- | --- |
| Maharaj Ganj Road | [Way 55667569](https://www.openstreetmap.org/way/55667569) | Central section only, with a wider market junction |
| Northern and eastern lanes | [55964273](https://www.openstreetmap.org/way/55964273) and [55964274](https://www.openstreetmap.org/way/55964274) | Lanes by the market, one cut at the map boundary |
| Western and southern connections | [541803928](https://www.openstreetmap.org/way/541803928), [541803927](https://www.openstreetmap.org/way/541803927), [541803926](https://www.openstreetmap.org/way/541803926) | Turns and junctions anchor the western and southern loops |
| Maharaj Gunj Park | [Way 1466795090](https://www.openstreetmap.org/way/1466795090) | Approximate garden and a designed entrance from the lane |
| Budshah tomb | [Node 14041517201](https://www.openstreetmap.org/node/14041517201) | Dome at the public point, outside the playable wall. No interiors |
| S.R. Gunj Post Office | [Node 10538741055](https://www.openstreetmap.org/node/10538741055) | Public point a few metres beyond the northern boundary. The sign and postbox sit on the closest frontage |
| Yousuf Kandur and court | Original | Invented shop at the market and a recessed courtyard in the northern block |

For the layout, the [public API extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=74.8026,34.0948,74.8077,34.0988) was converted to local metres centred at 34.097011 N, 74.805086 E. Positive x goes east and positive z south. The converter uses 92,265 and 110,930 metres per degree respectively, rounds points to decimetres and buffers lines by 3.3–6.9 metres. It simplifies frontage edges by 1.35 metres. These offsets allow camera and crowd clearance. No individual house footprint or real patrol position is used.

The checked-in file is the authoritative snapshot for this game. For a deliberate map update, save the extract locally, install Shapely 2 in a Python environment and run `python tools/map.py path/to/extract.json`, followed by `node tools/reference.mjs`. Check the winding and indexing in world.ts, routes, actor starts, landmarks, the bakery pin and tests afterwards. Newer extracts can change way IDs and point order.

## Design references

- [MERC Times, 2010, page 4](https://www.kashmiruniversity.net/merc/1008.pdf#page=4) and [Kashmir Life, 2014](https://kashmirlife.net/back-to-roots-2-66212/) informed the lane scale and mix of traders. The latter describes exceptional post-flood conditions.
- [Shehr-e-Khaas](https://www.sahapedia.org/shehr-e-khaas) and [a 2013 photo walk](https://sajadrafeeq.wordpress.com/2013/10/10/a-walk-through-the-old-srinagar-city/) informed timber windows, projecting balconies and trade signs. [Restoration coverage](https://www.youngintach.org/public/heritage-alerts-oct2023) relates to a later period. No reference photography is bundled.
- [Greeting notes](https://learnkashmiri.com/blog/kashmiri-greetings) and [Koshur language material](https://koshur.org/ciil/prog25.html) were starting points. The Kashmiri text, Urdu signage, pronunciation, joke timing and translations have not had fluent local review.

## Assets and credits

All game geometry, joint animation, signs, textures, sky, foliage, effects, menus and icons were built in code for Kani Jung. The four original Sound-generated MP3s are a street bed, a crowd bed and two temporary voices. The two authorised profiles remain saved in the private Sound workspace. Only rendered clips are packaged. Conversations in src/hud.ts pair six speech cues with English subtitles. Clip offsets live in src/audio.ts. The shopper lines are text only. Web Audio provides the procedural steps, radio cues, breathing, shutter and impact sounds. There is no soundtrack.

Three.js uses the MIT licence. Oswald, IBM Plex Sans and Noto Nastaliq Urdu ship via Fontsource under SIL OFL. The build copies the licence texts to dist/credits.txt and embeds them in the standalone file. TypeScript, Vite, Node, Playwright, Prettier and Shapely are development tools.

