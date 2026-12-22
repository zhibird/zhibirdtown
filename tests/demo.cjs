// All playback and export operations are deterministic and local.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, ".."),
  read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const { library, people } = require("../game/demo.js");
const { calendar } = require("../game/days.js");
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
  const diary = calendar(l.runs[k]);
  assert.deepEqual(
    diary.flatMap((d) => d.turns),
    Array.from({ length: m.n }, (_, j) => j + 1),
  );
  for (const [j, d] of diary.entries()) {
    assert.equal(d.day, j + 1);
    assert.equal(l.runs[k][d.turns[0]].time, j ? "07:00" : "16:00");
    if (j < diary.length - 1)
      assert.equal(l.runs[k][d.turns.at(-1)].time, "03:00");
    const peopleHere = d.turns.filter(
      (n) =>
        new Set(Object.values(l.runs[k][n].people).map((p) => p.site)).size ===
        1,
    );
    assert.deepEqual(peopleHere, d.gatherings);
    for (const [n, i] of d.misses) {
      assert.equal(l.runs[k][n].choices[i].to, "here");
      assert.deepEqual(l.inspect(k, n, i).audience, []);
    }
    for (const [n, i] of d.props) assert.ok(l.inspect(k, n, i).event.ok);
    for (const [n, i] of d.screenings)
      assert.equal(l.runs[k][n].show[0].operator, i);
    const hash =
      "#run=" +
      k +
      "&turn=" +
      d.turns[0] +
      "&who=b&view=day&panel=props&item=cards";
    const selected = l.parse(hash, true);
    assert.equal(selected.calendar, true);
    assert.deepEqual(l.parse(l.hash(selected), false), selected);
  }
  let publicSource = 0;
  for (let n = 1; n <= m.n; n++) {
    const src = l.source(k, n);
    assert.ok(l.alternates(n).includes(src));
    if (k === src) publicSource++;
    assert.equal(l.runs[k][n].tick, n - 1);
    const frame = l.runs[k][n];
    for (const item of Object.keys(data.items)) {
      const state = l.locate(frame, item);
      const early = (n < 18 && item === "kite") || (n < 54 && item === "tape");
      assert.equal(state === null, early, k + n + item);
      if (!state) continue;
      const id = state.installed ? "machine" : item;
      assert.equal(state.installed, frame.fitted && item === "bulb");
      if (state.who) {
        assert.ok(frame.people[state.who].bag.includes(id));
        assert.equal(frame.people[state.who].site, state.site);
      } else assert.ok(frame.ground[state.site].includes(id));
    }
    for (const who of people) {
      const h = { run: k, turn: n, who };
      const raw = l.footprint(h);
      assert.equal(raw.model, manifest[src].model);
      assert.equal(raw.event.who, who);
      if (raw.event.job === "show") {
        assert.deepEqual(l.gear(frame, who).sort(), raw.event.missing || []);
      }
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
assert.ok(calendar(l.runs.morning)[3].gatherings.includes(99));
assert.deepEqual(l.inspect("morning", 165, "d").audience, ["a", "b"]);
assert.ok(l.inspect("morning", 166, "b").mail.some((m) => m.speaker === "d"));
assert.deepEqual(l.inspect("morning", 317, "d").audience, ["c"]);
assert.deepEqual(l.inspect("morning", 329, "d").audience, ["b"]);
assert.deepEqual(l.inspect("morning", 329, "b").audience, ["d"]);
assert.deepEqual(l.locate(l.runs.morning[329], "tape"), {
  who: "b",
  site: "b",
  installed: false,
});
assert.equal(l.runs.morning.length, 507);
assert.equal(l.runs.morning.at(-1).day, 15);
assert.equal(l.runs.morning.at(-1).time, "16:30");
assert.deepEqual(l.inspect("morning", 494, "b").audience, ["e"]);
assert.deepEqual(l.inspect("morning", 496, "e").audience, []);
assert.deepEqual(l.inspect("morning", 506, "e").audience, ["b"]);
assert.deepEqual(l.inspect("morning", 506, "b").audience, ["e"]);
assert.deepEqual(l.locate(l.runs.morning[506], "kite"), {
  who: null,
  site: "d",
  installed: false,
});
assert.deepEqual(l.alternates(18), ["first"]);
assert.deepEqual(l.alternates(19), ["first", "note"]);
assert.deepEqual(l.alternates(30), ["first", "note", "lamp"]);
assert.deepEqual(l.alternates(67), ["first", "note", "lamp", "movie"]);
assert.deepEqual(l.inspect("first", 24, "b").audience, []);
assert.deepEqual(l.inspect("morning", 98, "d").audience, []);
assert.deepEqual(l.inspect("morning", 98, "b").audience, []);
assert.deepEqual(l.alternates(93), ["local", "morning"]);
assert.equal(
  l.footprint({ run: "morning", turn: 93, who: "d" }).model,
  "gpt-6.1-terra",
);
assert.equal(
  l.footprint({ run: "morning", turn: 24, who: "d" }).model,
  "gpt-6.3-astra",
);
assert.deepEqual(l.inspect("movie", 64, "v").audience, ["c"]);
assert.deepEqual(l.inspect("movie", 67, "c").frame.show[0].audience, [
  "b",
  "c",
]);
assert.equal(l.inspect("local", 93, "d").event.ok, false);
// A noticeboard post reaches five neighbors even at a one-person screening.
const solo = l.inspect("local", 177, "a");
assert.equal(solo.act.diary, "首映顺利，大家好像挺喜欢。");
assert.equal(solo.act.to, "town");
assert.deepEqual(solo.audience, ["b", "c", "d", "e", "f"]);
assert.deepEqual(
  calendar(l.runs.local)[5].screenings.map(([n]) => n),
  [176, 177, 193],
);
for (const n of [176, 177, 193]) {
  assert.deepEqual(l.runs.local[n].show[0].audience, ["a"]);
  assert.equal(l.runs.local[n].show[0].site, "c");
}
assert.deepEqual(l.inspect("local", 193, "a").company, ["c"]);
assert.deepEqual(l.inspect("local", 193, "a").same, []);
assert.deepEqual(l.inspect("local", 193, "a").audience, []);
assert.equal(l.runs.local[193].people.c.site, "d");
for (const before of ["#clip=pockets&beat=8", "#run=local&turn=111&who=f"]) {
  for (const item of Object.keys(data.items)) {
    const s = l.parse(before + "&lang=zh&panel=props&item=" + item, false);
    assert.equal(s.item, item);
    assert.equal(s.panel, "props");
    assert.equal(s.turn, 111);
    assert.equal(s.who, "f");
    assert.deepEqual(l.parse(l.hash(s), false), s);
  }
}
assert.equal(l.parse("#panel=props&item=__proto__", true).item, "film");
assert.equal(l.parse("#panel=props&item=constructor", true).item, "film");
const teashop = l.runs.local[111];
assert.deepEqual(l.gear(teashop, "e"), ["film"]);
assert.deepEqual(l.gear(teashop, "f"), ["film", "machine"]);
assert.deepEqual(l.locate(teashop, "film"), {
  who: "c",
  site: "d",
  installed: false,
});
assert.deepEqual(l.locate(teashop, "machine"), {
  who: "e",
  site: "f",
  installed: false,
});
assert.deepEqual(l.locate(teashop, "bulb"), {
  who: "e",
  site: "f",
  installed: true,
});
assert.deepEqual(l.locate(l.runs.local[93], "bulb"), {
  who: null,
  site: "f",
  installed: false,
});
const route = (run, n, item) =>
  l.trail(run, n, item).map((e) => [e.n, e.job, e.who]);
assert.deepEqual(route("local", 111, "bulb"), [
  [0, "start", "f"],
  [91, "put", "f"],
  [98, "fit", "e"],
]);
assert.deepEqual(route("local", 97, "bulb"), [
  [0, "start", "f"],
  [91, "put", "f"],
]);
assert.deepEqual(route("local", 111, "box"), [[0, "start", "f"]]);
assert.deepEqual(route("first", 19, "kite"), [
  [19, "arrive", null],
  [19, "take", "d"],
]);
assert.deepEqual(route("first", 54, "tape"), []);
assert.deepEqual(route("first", 55, "tape"), [
  [55, "arrive", null],
  [55, "take", "b"],
]);
assert.deepEqual(route("movie", 67, "machine"), [
  [0, "start", "e"],
  [35, "give", "e"],
  [36, "put", "c"],
  [65, "fit", "c"],
]);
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
