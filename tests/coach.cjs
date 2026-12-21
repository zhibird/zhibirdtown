// Compare the browser interpreter with the independent Python evaluator.
const { readFileSync } = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const Harbor = require("../game/world.js");
const page = readFileSync(path.resolve(__dirname, "../index.html"), "utf8");
const edition = JSON.parse(
  page.split('id="records" type="application/json">')[1].split("</script>")[0],
);
const game = Harbor.create(edition);
for (const code of [
  undefined,
  123,
  "",
  "no4fX",
  "no4F",
  "ni0f",
  "ni4r&",
  ["ni4r"],
])
  assert.throws(() => game.coach(code));
const results = {};
for (const view of "cn")
  for (const priority of "oib")
    for (const threshold of "23456")
      for (const tie of "fr") {
        const code = view + priority + threshold + tie;
        const rows = game.coach(code);
        assert.equal(rows.length, 24);
        results[code] = rows.map(
          ({ first, pair, route, paper, informed, lights, correct, win }) => ({
            first,
            pair,
            route,
            paper,
            informed,
            lights,
            correct,
            win,
          }),
        );
      }
assert.equal(Object.keys(results).length, 60);
if (process.argv.includes("--json"))
  process.stdout.write(JSON.stringify(results));
else console.log("Offline coaching panel OK: 60 rules × 24 games.");
