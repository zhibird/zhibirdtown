// Same ZIP as the download in demo.html. Run with Node.js 18 or newer.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { library } = require("../game/demo.js");
const calendar = require("../game/days.js");
const cuts = require("../game/cuts.js");
const archive = require("../game/pack.js");
function bundle() {
  const page = fs.readFileSync(path.join(__dirname, "../demo.html"), "utf8");
  const data = JSON.parse(page.split('id="archive">')[1].split("</script>")[0]);
  return archive.pack(data, library(data), calendar, cuts);
}
if (require.main === module) {
  const filename = process.argv[2] || "town-recordings.zip";
  if (!filename.endsWith(".zip") || process.argv.length > 3)
    throw Error("Supply one new .zip filename.");
  fs.writeFileSync(filename, bundle(), { flag: "wx" });
  console.log("Wrote", filename);
}
module.exports = { bundle };
