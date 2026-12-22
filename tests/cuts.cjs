// Valid share links round-trip only public recording coordinates and known panels.
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const { library } = require("../game/demo.js"),
  tools = require("../game/cuts.js");
const html = fs.readFileSync(path.join(__dirname, "../demo.html"), "utf8");
const data = JSON.parse(html.split('id="archive">')[1].split("</script>")[0]);
const original = JSON.stringify(data);
const portrait = require("../game/portrait.js");
const { getClip } = require("../examples/render_short.cjs");
assert.deepEqual(getClip({ mix: "first.23d.24b" }).clip.beats, [
  [23, "d"],
  [24, "b"],
]);
assert.deepEqual(
  getClip({ clip: "song" }).clip,
  data.clips.find((c) => c.slug === "song"),
);
assert.throws(() => getClip({ mix: "first.23v.24b" }));
assert.throws(() => getClip({ clip: "../../unlisted" }));
const first = library(data),
  second = library(data);
function millis(str) {
  const [hours, minutes, seconds, ms] = str.split(/[:,]/).map(Number);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms;
}
function inspect(record) {
  const { run, beats } = record;
  const movie = portrait.timeline(record, first);
  assert.equal(movie.shots.length, beats.length);
  assert.equal(movie.shots[0].start, 0);
  for (let k = 0; k < beats.length; k++) {
    const shot = movie.shots[k];
    assert.deepEqual([shot.n, shot.i], beats[k]);
    assert.equal(shot.duration, first.duration(run, shot.n, shot.i));
    assert.equal(
      movie.shots[k + 1]?.start ?? movie.ms,
      shot.start + shot.duration,
    );
    assert.equal(shot.duration % 50, 0);
  }
  const hash = tools.encode(run, beats);
  const decoded = tools.decode(hash, first.runs);
  assert.deepEqual(decoded, { run, beats });
  const custom = first.edit(hash);
  assert.equal(custom, data.clips.length);
  const c = first.clips[custom];
  assert.equal(c.slug, "custom");
  assert.match(c.pair, /^[a-f]{2}$/);
  for (const zh of [true, false]) {
    const text = tools.srt(record, data, first, zh);
    const subtitles = text.trimEnd().split("\r\n\r\n");
    let now = 0;
    assert.equal(subtitles.length, beats.length);
    for (let j = 0; j < beats.length; j++) {
      const [n, who] = beats[j],
        a = first.line(run, n, who);
      const [id, time, caption] = subtitles[j].split("\r\n");
      assert.equal(+id, j + 1);
      assert.ok(
        caption.endsWith(
          zh ? a.say || "(" + a.act + ")" : a.en || "(" + a.action + ")",
        ),
      );
      const [start, end] = time.split(" --> ").map(millis);
      assert.equal(start, now);
      now += first.schedule[custom][j];
      assert.equal(end, now);
      const panel = j % 2 ? "props" : "trace";
      const state = first.parse(
        "#mix=" + hash + "&beat=" + (j + 1) + "&panel=" + panel + "&item=bulb",
        zh,
      );
      assert.equal(state.run, run);
      assert.equal(state.who, who);
      assert.equal(state.turn, n);
      const wire = first.hash(state);
      assert.ok(wire.length <= 200 && !wire.includes("custom"));
      assert.deepEqual(second.parse(wire, !zh), state);
      assert.deepEqual(second.clips[custom], c);
    }
  }
}
for (const record of data.clips) inspect(record);
inspect({
  run: "local",
  beats: [
    [23, "d"],
    [24, "b"],
    [111, "f"],
    [111, "e"],
  ],
});
inspect({
  run: "movie",
  beats: [
    [19, "v"],
    [64, "v"],
  ],
});
inspect({
  run: "first",
  beats: Array.from({ length: 20 }, (_, j) => [1 + j, "b"]),
});
for (const text of [
  "first.1a.1a",
  "local.2a",
  "first.0f.1d",
  "first.5a.4a",
  "first.1v.3d",
  "local.2f.271b",
  "lamp.29e.30v",
  "first.1a.2g",
  "local.1x.2f",
  "first.01b.3e",
  "constructor.1b.2d",
  "__proto__.1b.1b",
  "first.1b.2d\n",
  "first.1a.2a<script>",
  "first.1a.2a." + "a".repeat(2048),
  Array.from({ length: 21 }, (_, i) => "" + (i + 1) + "d").reduce(
    (k, x) => k + "." + x,
    "first",
  ),
]) {
  assert.equal(tools.decode(text, first.runs), null);
  assert.equal(first.parse("#mix=" + encodeURIComponent(text), true).clip, 0);
}
assert.equal(first.parse("#clip=custom", true).clip, 0);
assert.equal(first.parse("#run=first&mix=movie.64v.65c", true).run, "first");
let indexed = 0;
for (const key of first.keys) {
  const rows = tools.index(key, data, first);
  const find = (term = "", actor = "", type = "") =>
    tools.find(rows, actor, term, type);
  assert.equal(
    rows.length,
    first.takes[key].n * 6 + first.takes[key].summary.visitors,
  );
  indexed += rows.length;
  for (let n = 1; n <= first.takes[key].n; n++) {
    const page = find("#" + n);
    assert.equal(page.length, 6 + (first.runs[key][n].visitor ? 1 : 0));
    assert.deepEqual(
      find("#" + n, "d").map((r) => r.uid),
      [n + "d"],
    );
  }
  assert.equal(
    find("", "v", "letter").length,
    first.takes[key].summary.visitors,
  );
  assert.ok(find("", "", "miss").every((r) => !r.event.heard.length));
  assert.ok(find("", "", "handoff").every((r) => r.event.ok));
  if (key === "movie")
    assert.ok(find("", "c", "show").some((r) => r.event.ok && r.uid === "67c"));
  if (key === "local") {
    assert.ok(find("", "f", "missedGift").some((r) => r.uid === "106f"));
    assert.ok(!find("", "f", "handoff").some((r) => r.uid === "106f"));
  }
  if (key === "first") {
    assert.ok(find("PIER", "b", "miss").some((r) => r.uid === "24b"));
    assert.ok(find("这么拐", "b").some((r) => r.uid === "24b"));
    assert.ok(find("＃２４", "b").some((r) => r.uid === "24b"));
  }
}
assert.equal(original, JSON.stringify(data));
console.log(
  "Clip editor OK:",
  indexed,
  "searchable moments. Links and subtitles checked in two languages.",
);
