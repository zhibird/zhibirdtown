// Test the readable transcript against every delivery in the shipped replay.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { index, matches } = require("../game/live.js");
const page = fs.readFileSync(path.join(__dirname, "../live.html"), "utf8");
const data = JSON.parse(page.split('id="town">')[1].split("</script>")[0]);
const cuts = { first: data.frames };
for (const [scene, parent] of [
  ["note", "first"],
  ["movie", "note"],
  ["lamp", "note"],
]) {
  const { fork, tail } = data.cuts[scene];
  cuts[scene] = cuts[parent].slice(0, fork + 1).concat(tail);
}
const before = JSON.stringify(cuts);
const cast = [...Object.keys(data.cast), "visitor"];
const first = index(cuts.first);
assert.equal(first.length, 443);
assert.deepEqual(index([data.frames[0]]), []);
assert.deepEqual(
  matches(first, " 九点 ", "b", "d").map((x) => x.turn),
  [12, 13],
);
assert.deepEqual(
  matches(first, "弃牌", "e", "f").map((x) => x.turn),
  [84, 85],
);
assert.deepEqual(
  matches(first, "FOLDING", "f", "e").map((x) => x.turn),
  [84, 85],
);
assert.equal(matches(first, "没说过的这一句").length, 0);
assert.equal(matches(first, "", "visitor").length, 0);
assert.equal(
  matches(index(cuts.movie), "方便一起看", "visitor", "c")[0].turn,
  64,
);
assert.equal(
  matches(index(cuts.movie), "方便一起看", "visitor", "b").length,
  0,
);
for (const frames of Object.values(cuts)) {
  const lines = index(frames);
  for (const line of lines) {
    const f = frames[line.turn];
    if (line.speaker === "visitor") {
      assert.equal(f.visitor.text, line.zh);
      continue;
    }
    const proposal = f.choices[line.speaker];
    assert.equal(proposal.say, line.zh);
    assert.equal(proposal.en, line.en);
    assert.equal(line.focus, line.speaker);
  }
  for (const a of cast) {
    const single = matches(lines, "", a);
    assert.deepEqual(single, matches(lines, "", a, a));
    for (const b of cast) {
      if (a === b) continue;
      const observed = matches(lines, "", a, b);
      assert.deepEqual(observed, matches(lines, "", b, a));
      const expected = [];
      for (const f of frames.slice(1)) {
        if (
          f.visitor &&
          [a, b].includes("visitor") &&
          [a, b].includes(f.visitor.to)
        )
          expected.push(f.visitor.text);
        for (const e of f.events) {
          if (e.who !== a && e.who !== b) continue;
          const other = e.who === a ? b : a;
          const p = f.choices[e.who];
          if (
            other === "visitor" ? p.to === "visitor" : e.heard.includes(other)
          )
            expected.push(p.say);
        }
      }
      assert.deepEqual(
        observed.map((line) => line.zh),
        expected,
      );
    }
  }
}
assert.equal(JSON.stringify(cuts), before);
console.log(
  "Dialogue OK: 4 stories × 21 pairs, bilingual search and visitor notes.",
);
