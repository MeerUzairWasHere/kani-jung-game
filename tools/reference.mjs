import { writeFileSync, readFileSync } from "node:fs";
const map = JSON.parse(readFileSync("src/map.json", "utf8"));
const path = (p) => p.map(([x, y]) => [x, y].join(",")).join(" ");
const sites = [
  [0, 0, "S.R. Gunj Post Office", "Public point just beyond the north edge"],
  [0, 79.4, "Market junction", "Maharaj Ganj Road and adjoining lanes"],
  [-14, 124, "Maharaj Gunj Park", "Mapped outline, interpreted entrance"],
  [...map.tomb, "Budshah tomb", "Dome visible over the compound wall"],
  [-4, 23, "Residential courtyard", "Fictional inset off the northern lane"],
  [0.51, 89.21, "Yousuf Kandur", "Fictional bakery and neighbour dialogue"],
];
const marker = (x, y, i, r) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  (i > 3 ? "#d18342" : "#23595a") +
  '" stroke="#fff0cb" stroke-width="' +
  r * 0.09 +
  '"/><text text-anchor="middle" x="' +
  x +
  '" y="' +
  (y + r * 0.38) +
  '" font-size="' +
  r * 1.12 +
  '" font-weight="bold" fill="white">' +
  (i + 1) +
  "</text>";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1170" height="850" viewBox="0 0 1170 850" font-family="Arial,sans-serif">
<title>Kani Jung • Maharaj Gunj street study</title>
<rect width="1170" height="850" fill="#f1e8d4"/>
<rect x="673" width="497" height="850" fill="#192e2b"/>
<g transform="translate(235 78) scale(2.95)">
<path d="${map.blocks.map((b) => "M" + path(b) + "Z").join(" ")}" fill="white" stroke="#c9b89e" fill-rule="evenodd" stroke-width=".5"/>
<polygon points="${path(map.park)}" fill="#a3b480"/>
<polygon points="${path(map.court)}" fill="#e8c6a2" stroke="#ce7b35" stroke-width=".6" stroke-dasharray="1.5 1.2"/>
${map.roads.map((r, i) => '<polyline fill="none" points="' + path(r.p) + '" stroke="' + (i ? "#5c847f" : "#244f50") + '" stroke-width="' + (i ? 1.2 : 2.4) + '" stroke-linejoin="round"/>').join("")}
${sites.map(([x, y], i) => marker(x, y, i, 4.25)).join("")}
</g>
<path d="M58 83l8-25 8 25-8-6Z" fill="#244f50"/><text x="66" y="47" text-anchor="middle" fill="#244f50" font-size="14" font-weight="bold">N</text>
<path d="M49 759v8h147.5v-8" stroke-width="2" fill="none" stroke="#254d47"/>
<text x="49" y="750" fill="#254d47" font-size="14">50 m</text>
<text x="49" y="811" fill="#526460" font-size="14">Map data © OpenStreetMap contributors · ODbL 1.0 · openstreetmap.org/copyright</text>
<g transform="translate(719 76)" fill="#fff4dd">
<text font-weight="bold" font-size="15" letter-spacing="3" fill="#f0b475">KANI JUNG    /    FREE ROAM</text>
<text y="61" font-size="43" font-family="Georgia,serif">Maharaj Gunj</text>
<text y="99" font-size="18">Downtown Srinagar, Kashmir</text>
${sites.map(([, , name, detail], i) => '<g transform="translate(0 ' + (172 + 79 * i) + ')">' + marker(17, -4, i, 16) + '<text x="47" y="0" font-size="19" font-weight="bold">' + name + '</text><text x="47" y="25" font-size="14" fill="#c5d1bf">' + detail + "</text></g>").join("")}
<path d="M0 632H403" stroke="#6b7970"/>
<g font-size="15" fill="#e6d9c1"><text y="667">Teal lines follow present-day street data.</text><text y="692">White shows the playable space. Its widths, the</text><text y="715">orange sites and the 2010–2016 setting are fictional.</text></g></g></svg>`;
writeFileSync("reference/Maharaj-Gunj.svg", svg);
