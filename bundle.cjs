const fs = require("node:fs"),
  path = require("node:path");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const cover = fs.readFileSync(path.join(__dirname, "orbitals-720.webp")).toString("base64");
const html = read("index.html")
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => "<style>" + read("style.css") + "</style>",
  )
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, file) => "<script>" + read(file) + "</script>",
  )
  .replace(/src="orbitals-720.webp" srcset="[^"]+" sizes="[^"]+"/, () => `src="data:image/webp;base64,${cover}"`);
fs.writeFileSync(path.join(__dirname, "Orbitals.html"), html);
