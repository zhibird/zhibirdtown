// node examples/export_festival.cjs > festival.jsonl
const fs = require("node:fs");
const path = require("node:path");
const archive = require("../game/archive.js");

function readFestival() {
  const html = fs.readFileSync(
    path.join(__dirname, "..", "archive.html"),
    "utf8",
  );
  const encoded = html
    .split('<script id="festival" type="application/json">')[1]
    .split("</script>")[0];
  return JSON.parse(encoded);
}
if (require.main === module)
  process.stdout.write(archive.jsonl(readFestival()));
module.exports = readFestival;
