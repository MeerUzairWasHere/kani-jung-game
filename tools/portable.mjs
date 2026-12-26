import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync(path, "utf8");
const uri = (path, type) =>
  "data:" + type + ";base64," + readFileSync(path).toString("base64");
const base = read("dist/index.html");
let html = base
  .replace(/<link [^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/, (_, path) => {
    const css = read("dist" + path).replace(
      /url\(["']?(\/assets\/[^"'()]+\.woff2)["']?\)/g,
      (_, font) => "url(" + uri("dist" + font, "font/woff2") + ")",
    );
    return "<style>" + css + "</style>";
  })
  .replace(
    /<script [^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read("dist" + path).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
if (
  html === base ||
  html.includes('src="/assets/') ||
  html.includes('href="/assets/')
)
  throw Error("Unresolved browser assets");
const embed = (name, content) =>
  '<script id="' + name + '" type="text/plain">' + content + "</script>";
const audio = ["street", "crowd", "baker", "neighbour"]
  .map((k) => embed("clip-" + k, uri("dist/audio/" + k + ".mp3", "audio/mpeg")))
  .join("\n");
const licenses = [
  "three",
  "@fontsource/oswald",
  "@fontsource/noto-nastaliq-urdu",
  "@fontsource/ibm-plex-sans",
]
  .map((s) => s + "\n" + read("node_modules/" + s + "/LICENSE"))
  .join("\n\n");
const credits =
  "© OpenStreetMap contributors. Derived map data under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/\n\n" +
  licenses;
writeFileSync("dist/credits.txt", credits);
writeFileSync("dist/map.json", read("src/map.json"));
html = html.replace(
  "</body>",
  () =>
    audio +
    embed("map-data", read("src/map.json")) +
    embed("credits", credits) +
    "</body>",
);
writeFileSync("Kani-Jung.html", html);
console.log(
  "Kani-Jung.html • " + (Buffer.byteLength(html) / 1048576).toFixed(2) + " MiB",
);
