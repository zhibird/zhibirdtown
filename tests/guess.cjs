// The cue must reach the next speaker. Both options are from that same resident.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { library } = require("../game/demo.js");
const { exercise } = require("../examples/next_line.cjs");
const quiz = require("../game/guess.js");
const html = fs.readFileSync(path.join(__dirname, "../demo.html"), "utf8");
const data = JSON.parse(html.split('id="archive">')[1].split("</script>")[0]);
const lib = library(data);
for (const v of [
  "0",
  "-1",
  "1.0",
  "1e1",
  "true",
  "__proto__",
  "2/",
  "99999",
  "1%22%3E",
  "",
]) {
  assert.equal(quiz.series("#guess=" + v), null);
}
for (const x of ["2", 0, 1.2, -1, 1e4, Infinity, null])
  assert.throws(() => quiz.deck(lib, x));
const play = quiz.game(lib, 1);
assert.deepEqual(
  play.questions.map((q) => q.run).sort(),
  lib.keys.slice().sort(),
);
assert.equal(play.score, 0);
for (const [j, q] of play.questions.entries()) {
  assert.equal(play.next(j), false);
  assert.equal(play.answer(j, 2), false);
  assert.equal(play.answer(j + 1, 1), false);
  assert.ok(play.answer(j, j % 2 ? q.right : 1 - q.right));
  assert.equal(play.answer(j, q.right), false);
  assert.equal(play.index, j);
  assert.ok(play.next(j));
  assert.equal(play.next(j), false);
}
assert.equal(play.score, 3);
assert.equal(play.index, 6);
assert.equal(play.answer(6, 0), false);
assert.ok(lib.line("first", 85, "c").say.includes("打呼噜"));
assert.ok(lib.line("first", 85, "e").say.includes("打呼噜"));
assert.deepEqual(lib.runs.movie[67].show[0].audience.slice().sort(), [
  "b",
  "c",
]);
assert.deepEqual(lib.inspect("local", 128, "f").event.missing, ["film"]);
assert.deepEqual(lib.inspect("morning", 488, "b").audience, []);
assert.deepEqual(lib.inspect("morning", 506, "b").audience, ["e"]);
const seen = new Set();
let prev = [];
for (let seed = 1; seed <= 9999; seed++) {
  const qs = quiz.deck(lib, seed);
  assert.equal(quiz.series(quiz.link(true, seed)), seed);
  assert.equal(quiz.series(quiz.link(false, seed)), seed);
  assert.deepEqual(qs.map((q) => q.who).sort(), [..."abcdef"]);
  if (seed > 1) {
    assert.equal(new Set(qs.flatMap((q) => [q.n - 1, q.n, q.other])).size, 18);
    const identity = qs.map((q) => q.n).join(".");
    assert.ok(!seen.has(identity));
    seen.add(identity);
  }
  for (const [j, q] of qs.entries()) {
    const { run, n, from, who, turns, right, other } = q;
    const a = lib.line(run, n, who);
    const b = lib.line(run, other, who);
    assert.equal(turns[right], n);
    assert.equal(turns[1 - right], other);
    assert.notEqual(n, other);
    for (const key of ["say", "en"]) {
      assert.ok(a[key] && b[key] && lib.line(run, n - 1, from)[key]);
      assert.notEqual(a[key], b[key]);
    }
    const cue = lib.inspect(run, n - 1, from);
    const result = lib.inspect(run, n, who);
    assert.ok(cue.audience.includes(who));
    assert.ok(
      result.mail.some((x) => x.speaker === from && !x.item && x.n === n - 1),
    );
    assert.ok(result.audience.includes(from));
    if (seed > 1) {
      assert.equal(run, "morning");
      assert.equal(cue.audience.length, 1);
      assert.equal(result.audience.length, 1);
      assert.deepEqual(lib.inspect(run, other, who).audience, [from]);
      if (seed > 2) assert.notEqual(prev[j].n, n);
    }
  }
  prev = qs;
}
for (const n of [1, 2, 37, 9999]) {
  const set = exercise(data, n);
  assert.equal(set.questions.length, 6);
  assert.equal(set.answers.length, 6);
  assert.deepEqual(set, exercise(data, n));
  for (const [j, q] of set.questions.entries()) {
    const a = set.answers[j];
    assert.equal(q.id, a.id);
    assert.equal(a[a.correct].turn, a.line.turn + 1);
    assert.ok(!("correct" in q) && !("run" in q));
    for (const key of ["line", "A", "B"]) {
      const orig = a[key],
        hit = lib.parse(orig.replay.split("#")[1], true);
      assert.equal(hit.run, orig.run);
      assert.equal(hit.turn, orig.turn);
      assert.equal(hit.who, orig.who);
      assert.equal(q[key].zh, lib.line(hit.run, hit.turn, hit.who).say);
      assert.equal(q[key].en, lib.line(hit.run, hit.turn, hit.who).en);
    }
  }
}
console.log(
  "Next line: checked all 9,999 shared sets, their sources, scoring and exports.",
);
