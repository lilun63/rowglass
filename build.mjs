// Build one self-contained HTML file. Node is only needed when changing the source.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("./", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");
const names = ["stock-before.csv", "stock-after.csv"];
const samples = await Promise.all(names.map(async name => [name, await read("examples/" + name)]));
const parts = {
  STYLE: await read("src/style.css"),
  STRINGS: await read("src/strings.js"),
  CORE: await read("src/core.js"),
  EXAMPLES: "const EXAMPLES = " + JSON.stringify(samples).replaceAll("<", "\\u003c") + ";",
  APP: await read("src/app.js")
};
const html = (await read("src/page.html")).replace(/\/\*__(\w+)__\*\//g, (_, key) => parts[key]);
const dest = new URL("dist/index.html", root);
await mkdir(new URL("dist/", root), {recursive: true});
await writeFile(dest, html);
console.log(fileURLToPath(dest));
