// Paired no-intervention runs. No model or browser involved.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const Harbor = require("../game/night-world.js");
const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "night.html"), "utf8");
const data = JSON.parse(
  source
    .split('id="records" type="application/json">')[1]
    .split("</script>")[0],
);
function run(source, paper, copies) {
  const engine = Harbor.edition(data, {
    source,
    paper,
    copies,
    scenario: source.length === 1 ? "single" : source,
  });
  let current = engine.start();
  const trace = [engine.measure(current)];
  while (current.tick < Harbor.dayLength) {
    current = engine.step(current);
    trace.push(engine.measure(current));
  }
  const final = trace.at(-1);
  return { source, paper, copies, trace, final };
}
const heads = [
  "initial_readers",
  "headline",
  "attachments",
  "holders_end",
  "correct_end",
  "lights_end",
  "copies_delivered",
  "copies_lost",
  "first_all",
  "goal_met",
  ...Array.from({ length: 11 }, (_, i) => "holders_" + i),
];
const rows = [heads.join(",")],
  examples = [];
for (const origin of [...Harbor.ids, "all", "blank"]) {
  for (const paper of ["A", "B", "C"]) {
    const yes = run(origin, paper, true),
      no = run(origin, paper, false);
    if (origin.length === 1) {
      assert.equal(no.final.reach, 1);
      examples.push([yes.final, no.final]);
    }
    if (origin === "blank") {
      assert.equal(yes.final.reach, 0);
      assert.equal(no.final.reach, 0);
    }
    if (origin === "all") {
      assert.equal(yes.final.firstAll, 0);
      assert.equal(no.final.firstAll, 0);
    }
    for (let r of [yes, no]) {
      const x = r.final;
      rows.push(
        [
          origin,
          paper,
          r.copies ? "on" : "off",
          x.reach,
          x.correct,
          x.lights,
          x.copies,
          x.lost,
          x.firstAll ?? "",
          Number(x.complete),
          ...r.trace.map((t) => t.reach),
        ].join(","),
      );
    }
  }
}
const out = rows.join("\n") + "\n";
if (process.argv.includes("--check")) {
  assert.equal(
    out,
    fs.readFileSync(path.join(root, "stories", "controls.csv"), "utf8"),
  );
  console.log(
    "Night controls OK: 48 recorded conditions, all 528 holder counts match.",
  );
  for (const [flag, index] of [
    ["with mail", 0],
    ["words only", 1],
  ]) {
    const finals = examples.map((p) => p[index]);
    for (const [j, headline] of ["A", "B", "C"].entries()) {
      const arm = finals.filter((_, k) => k % 3 === j);
      console.log(
        flag,
        headline,
        "reach",
        arm.filter((x) => x.reach === 6).length,
        "complete",
        arm.filter((x) => x.complete).length,
        "correct",
        arm.reduce((v, x) => v + x.correct, 0),
      );
    }
    console.log(
      flag,
      "single-inbox games",
      finals.length,
      "full reach",
      finals.filter((x) => x.reach === 6).length,
      "correct votes",
      finals.reduce((n, x) => n + x.correct, 0),
      "of",
      6 * finals.length,
      "total lights",
      finals.reduce((n, x) => n + x.lights, 0),
      "copies delivered",
      finals.reduce((n, x) => n + x.copies, 0),
      "new readers",
      finals.reduce((n, x) => n + x.reach - 1, 0),
    );
  }
} else process.stdout.write(out);
