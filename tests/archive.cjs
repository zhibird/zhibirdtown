// Exercise each reachable route and each stored decision without a model.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const A = require("../game/archive.js");
const data = require("../examples/export_festival.cjs")();
const lib = A.create(data);
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const json = (p) => JSON.parse(read(p));
function csv(p, n) {
  const [header, ...rows] = read(p)
    .trim()
    .split(/\r?\n/)
    .map((s) => s.split(","));
  assert.equal(rows.length, n);
  return rows.map((row) =>
    Object.fromEntries(header.map((h, i) => [h, row[i]])),
  );
}
const play = (part, p) => lib.frame(A.state({ part, ...p }));
const day = json("stories/lantern.json");
assert.deepEqual(data.day.actions, day.actions);
assert.deepEqual(data.decisionKeys, day.keys);
assert.deepEqual(data.night.policies, json("stories/night.json").policies);
assert.deepEqual(data.plays, json("stories/couriers.json").plays);
const interviews = json("stories/interviews.json").lines;
const rows = A.jsonl(data)
  .trim()
  .split("\n")
  .map((x) => JSON.parse(x));
assert.equal(new Set(rows.map((x) => x.part + "/" + x.ref)).size, 5749);
const counts = {};
for (const { part, ref, who, record, view } of rows) {
  counts[part] = (counts[part] || 0) + 1;
  if (part === "night") {
    assert.equal(view.situation, ref);
    assert.deepEqual(record, data.night.policies[ref]);
    assert.equal(who, ref[0]);
    continue;
  }
  const s = A.state({ part, who, ...view });
  const x = lib.frame(s).focus;
  assert.deepEqual(A.parse(A.hash(s, "zh")), s);
  if (part === "week") assert.deepEqual({ ...x.raw, zh: x.words[1] }, record);
  else assert.deepEqual(x.raw, record);
  if (part === "post" || part === "door") assert.equal(x.key, ref);
  if (part === "door") {
    assert.deepEqual(record, interviews[ref]);
    for (const [j, topic] of A.topics.entries())
      assert.deepEqual(
        play(part, { ...view, who, step: j + 1 }).focus.words,
        record[topic],
      );
  }
}
assert.deepEqual(counts, {
  week: 666,
  night: 1440,
  post: 3233,
  bird: 144,
  door: 266,
});
for (const r of csv("stories/routes.csv", 1728)) {
  const route = r.route;
  const { frames } = lib.save(A.state({ part: "post", route }));
  assert.equal(frames.length, 4);
  for (const [i, f] of frames.entries()) {
    const k = data.day.pages[route.slice(0, i + 1) + (i === 3 ? "!" : "")];
    assert.deepEqual(
      f.a.map((x) => x.raw),
      k.map((n) => day.actions[n]),
    );
    assert.equal(f.end.correct, +r.mist_votes);
    assert.equal(f.end.informed, +r.informed);
    assert.equal(f.end.lights, +r.lanterns);
  }
  assert.equal(frames[3].a.map((x) => x.vote).join(""), r.ballots_a_to_f);
}
const ids = Object.fromEntries(A.ids.map((i) => [data.day.actors[i].name, i]));
ids.Everyone = "all";
for (const r of csv("replays/outcomes.csv", 147)) {
  const rep = r.replicate,
    first = ids[r.first],
    step = +r.day;
  const b = json("replays/" + rep + ".json");
  const tape =
    first === "all" ? b.open : b.open.slice(0, 2).concat(b.tails[first].tail);
  const f = play("week", { rep, first, step });
  assert.deepEqual(
    f.a.map((x) => x.raw),
    tape[step - 1],
  );
  assert.equal(f.holders.length, +r.log_holders);
  assert.equal(f.a.filter((x) => x.vote === "C").length, +r.mist_votes);
  assert.equal(f.a.filter((x) => x.job === "copy").length, +r.log_copies_sent);
}
let rests = 0;
for (const r of csv("stories/controls.csv", 48)) {
  for (let step = 1; step <= 10; step++) {
    const f = play("night", {
      first: r.initial_readers,
      paper: r.headline,
      copies: r.attachments,
      step,
    });
    assert.equal(f.holders.length, +r["holders_" + (step - 1)]);
    assert.equal(f.next.length, +r["holders_" + step]);
    assert.deepEqual(f.end, {
      informed: +r.holders_end,
      correct: +r.correct_end,
      lights: +r.lights_end,
    });
    for (const x of f.a) {
      if (x.energy === 0) {
        rests++;
        assert.equal(x.raw, null);
        assert.equal(x.job, "tea");
        assert.equal(x.model, false);
      } else {
        assert.equal(x.model, true);
        assert.deepEqual(x.raw, data.night.policies[x.key]);
        assert.equal(x.raw.say, x.words[0]);
      }
    }
  }
}
assert(rests > 0);
for (const match of data.plays) {
  for (let step = 1; step <= 3; step++) {
    const f = play("bird", {
      first: match.first,
      arm: match.arm,
      pair: match.round,
      step,
    });
    assert.deepEqual(f.end, match.result);
    assert.deepEqual(f.focus.raw, match.turns[step - 1]);
    assert.equal(f.holders.length, f.focus.raw.observation.seen);
    assert.equal(f.lights, f.focus.raw.observation.lights);
    if (match.arm === "names")
      assert.deepEqual(f.holders, f.focus.raw.observation.readers);
  }
}
let beats = 0;
for (const part of A.kinds) {
  for (let beat = 1; beat <= A.films[part].shots.length; beat++) {
    const s = A.state({ part, film: true, beat });
    assert.deepEqual(A.parse(A.hash(s, "en")), s);
    for (const q of [s, A.alternate(s)])
      assert(lib.frame(q).focus.words.every(Boolean));
    beats++;
  }
}
assert.equal(beats, 29);
assert.equal(lib.frame(A.parse("#film=post&beat=1")).focus.to, "c");
assert.equal(lib.frame(A.parse("#film=post&beat=4")).focus.to, "f");
assert.equal(lib.frame(A.parse("#film=night&beat=5")).next.length, 6);
assert.equal(A.parse("#part=post&route=__proto__&step=42").step, 1);
assert.equal(A.parse("#part=week&first=bogus").first, "c");
assert.equal(A.parse("#film=constructor").part, "post");
console.log(
  "Festival · 29 scenes, 5,749 saved choices and interviews, 1,728 routes, 21 weeks, 48 markets and 24 courier pairs verified",
);
