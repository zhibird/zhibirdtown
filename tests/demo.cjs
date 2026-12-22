// All playback and export operations are deterministic and local.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, ".."),
  read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const { library, people } = require("../game/demo.js");
const html = read("demo.html");
const data = JSON.parse(html.split('id="archive">')[1].split("</script>")[0]);
const l = library(data),
  restored = {},
  saved = {},
  receipts = [];
const manifest = JSON.parse(read("stories/takes.json"));
const expectedRows = Object.values(manifest).reduce(
  (n, t) => n + t.n - t.fork,
  0,
);
assert.ok(html.includes("connect-src 'none'"));
assert.ok(!html.includes("api.openai.com"));
const rows = l
  .jsonl()
  .trim()
  .split("\n")
  .map((q) => JSON.parse(q));
assert.equal(rows.length, expectedRows);
assert.equal(
  new Set(rows.map((x) => [x.run, x.turn].join(":"))).size,
  rows.length,
);
for (const k of l.keys) {
  const m = manifest[k];
  const head = m.parent ? restored[m.parent].slice(0, m.fork) : [];
  const partial = rows.filter((r) => r.run === k);
  assert.ok(
    partial.every(
      (r) => r.fork === m.fork && r.parent === m.parent && r.model === m.model,
    ),
  );
  restored[k] = head.concat(
    partial.map(({ tick, choices, events, visitor }) => ({
      tick,
      choices,
      events,
      visitor,
    })),
  );
  saved[k] = l.save(k);
  assert.deepEqual(restored[k], saved[k].turns);
  assert.equal(restored[k].length, m.n);
  assert.equal(l.takes[k].summary.calls, partial.length * 6);
  let publicSource = 0;
  for (let n = 1; n <= m.n; n++) {
    const src = l.source(k, n);
    assert.ok(l.alternates(n).includes(src));
    if (k === src) publicSource++;
    assert.equal(l.runs[k][n].tick, n - 1);
    for (const who of people) {
      const h = { run: k, turn: n, who };
      const raw = l.footprint(h);
      assert.equal(raw.model, manifest[src].model);
      assert.equal(raw.event.who, who);
      assert.equal(raw.event.site, raw.after.site);
      assert.deepEqual(raw.choice, restored[k][n - 1].choices[who]);
      const st = l.parse(
        "#run=" + k + "&turn=" + n + "&who=" + who + "&lang=zh&panel=compare",
        false,
      );
      assert.deepEqual(l.parse(l.hash(st), false), st);
      receipts.push(raw);
    }
  }
  assert.equal(publicSource, m.n - m.fork);
}
for (const [k, c] of l.clips.entries()) {
  for (const [j, [n, who]] of c.beats.entries()) {
    const s = l.parse("#lang=en&clip=" + c.slug + "&beat=" + (j + 1), true);
    assert.equal(s.clip, k);
    assert.equal(s.who, who);
    assert.equal(s.turn, n);
    assert.equal(s.run, c.run);
    assert.equal(s.zh, false);
    assert.deepEqual(l.parse(l.hash(s), true), s);
    assert.ok(l.schedule[k][j] >= 3000);
    assert.ok(l.line(s.run, n, who).say || l.line(s.run, n, who).act);
    if (who === "v") assert.ok(l.line(s.run, n, who).en.length);
  }
}
assert.deepEqual(l.alternates(18), ["first"]);
assert.deepEqual(l.alternates(19), ["first", "note"]);
assert.deepEqual(l.alternates(30), ["first", "note", "lamp"]);
assert.deepEqual(l.alternates(67), ["first", "note", "lamp", "movie"]);
assert.deepEqual(l.inspect("first", 24, "b").audience, []);
assert.deepEqual(l.inspect("movie", 64, "v").audience, ["c"]);
assert.deepEqual(l.inspect("movie", 67, "c").frame.show[0].audience, [
  "b",
  "c",
]);
assert.equal(l.inspect("local", 93, "d").event.ok, false);
for (const junk of [
  "#run=toString",
  "#run=__proto__&turn=480",
  "#clip=unknown&beat=-42",
  "#clip=../movie&beat=0",
  "#run=lamp&turn=9999999&who=others",
]) {
  const s = l.parse(junk, true);
  assert.ok(l.runs[s.run][s.turn].choices[s.who]);
}
if (process.argv.includes("--probe")) {
  process.stdout.write(JSON.stringify({ saved, receipts, rows }));
} else {
  console.log(
    "OK:",
    l.clips.length,
    "scenes,",
    l.keys.length,
    "runs,",
    rows.length,
    "unique turns,",
    receipts.length,
    "restored actor views.",
  );
}
