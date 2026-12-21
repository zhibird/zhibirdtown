// No browser, model, network or third-party test runner needed. Node 18+.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const records = (file) =>
  JSON.parse(
    read(file)
      .split('id="records" type="application/json">')[1]
      .split("</script>")[0],
  );
const Harbor = require("../game/world.js");
const Night = require("../game/night-world.js");
const Scene = require("../game/scene.js");
const story = records("index.html"),
  night = records("night.html"),
  engine = Harbor.create(story);
const csv = read("stories/routes.csv").trim().split(/\r?\n/).slice(1);
const winnerCounts = story.goals.map(() => 0);
assert.equal(engine.winner, "C");
assert.ok(Math.abs(engine.rates[1].mix - engine.rates[0].mix - 0.085) < 1e-10);
assert.equal(csv.length, 1728);
assert.throws(() => engine.play("abc_"));
assert.throws(() => engine.play("AAz"));
assert.equal(engine.play("a").people.filter((p) => p.has).length, 2);
for (const line of csv) {
  const [r, held, correct, lamps, votes, ...goals] = line.split(",");
  const game = engine.play(r);
  assert.deepEqual(game.end, {
    informed: +held,
    correct: +correct,
    lights: +lamps,
    votes,
    route: r,
  });
  assert.equal(game.rounds.length, 3);
  assert.equal(game.days.length, 4);
  assert.equal(game.votes.length, 6);
  for (const turn of game.rounds) {
    turn.before.forEach((p, i) => {
      const direct = turn.target === i && turn.blue;
      const next = turn.after[i];
      assert.equal(turn.work[i].has, p.has || direct);
      assert.equal(
        next.has,
        p.has || direct || next.mail.some((letter) => letter.job === "copy"),
      );
      assert.equal(next.history.length, turn.day + 1);
      assert.equal(
        next.lights,
        p.lights +
          Number(turn.target === i && !turn.blue) +
          Number(turn.ballots[i].job === "light"),
      );
      for (const m of next.mail) {
        assert.equal(m.to, p.id);
        assert.ok(story.actors[m.from].links.includes(m.to));
      }
    });
  }
  for (const [i, target] of story.goals.entries()) {
    const ok = engine.test(game.end, "C", target).win;
    if (ok) winnerCounts[i]++;
    assert.equal(ok, goals[i] === "1");
    assert.equal(engine.test(game.end, "A", target).win, false);
    assert.equal(engine.test(game.end, "B", target).win, false);
  }
  const continuation = Night.edition(night, {
    scenario: "edition",
    route: r,
    paper: "C",
  }).start();
  assert.deepEqual(
    continuation.people.map((x) => x.has),
    game.people.map((x) => x.has),
  );
  assert.equal(continuation.lights, game.lights);
  assert.equal(continuation.people.map((p) => p.choice).join(""), votes);
  for (const day of [0, 1, 2]) {
    const candidates = engine.neighbors(r, day);
    assert.equal(candidates.length, 12);
    assert.equal(candidates.filter((x) => x.after.route === r).length, 1);
    for (const candidate of candidates) {
      for (let j = 0; j < 3; j++)
        if (j !== day) assert.equal(candidate.after.route[j], r[j]);
      assert.equal(
        candidate.correct,
        candidate.after.correct - candidate.before.correct,
      );
      assert.equal(
        candidate.switched.length,
        [...votes].filter((x, i) => x !== candidate.after.votes[i]).length,
      );
    }
  }
}
assert.deepEqual(winnerCounts, story.report.wins);
console.log(
  "Day OK:",
  csv.length,
  "routes, 62,208 single-visit comparisons, wins",
  winnerCounts,
);
for (let a = 0; a < Scene.waypoints.length; a++) {
  for (let b = 0; b < Scene.waypoints.length; b++) {
    const way = Scene.path(a, b);
    assert.equal(way.nodes[0], a);
    assert.equal(way.nodes.at(-1), b);
    assert.ok(Math.abs(way.length - Scene.path(b, a).length) < 1e-8);
    for (let n = 1; n < way.nodes.length; n++)
      assert.ok(
        Scene.roads.some(
          (edge) =>
            edge.includes(way.nodes[n - 1]) && edge.includes(way.nodes[n]),
        ),
      );
    for (let u = 0; u <= 10; u++) {
      const [x, y] = Scene.stroll(a, b, u / 10);
      assert.ok(x > 0 && x < 496 && y > 0 && y < 302);
    }
  }
}
console.log(
  "Paths OK:",
  Scene.waypoints.length ** 2,
  "origin/destination pairs.",
);
let ncases = 0;
for (const source of Night.ids)
  for (const paper of ["A", "B", "C"])
    for (const copies of [true, false])
      for (const scenario of ["single", "blank", "all"]) {
        const m = Night.edition(night, { scenario, source, paper, copies });
        const fresh = m.start();
        assert.throws(() => m.simulate(["Wb", "Ta", "Lc", "La"]));
        assert.throws(() => m.step(fresh, "not-an-order"));
        const seq = [...Array(Night.dayLength)].map((_, j) =>
          j === 0 ? "We" : j === 3 ? "Ta" : j === 6 ? "Lc" : "-",
        );
        let s = fresh;
        for (const [k, cmd] of seq.entries()) {
          const before = JSON.stringify(s),
            v = m.step(s, cmd);
          assert.equal(JSON.stringify(s), before);
          assert.deepEqual(m.simulate(seq.slice(0, k + 1)), v);
          assert.ok(m.measure(v).reach >= m.measure(s).reach);
          assert.equal(v.stamps, s.stamps - Number(cmd !== "-"));
          assert.ok(v.stamps >= 0);
          assert.equal(v.lights, s.lights + v.log[k].lamps);
          assert.equal(v.log[k].actions.length, 6);
          assert.equal(
            v.people.reduce((x, p) => x + p.inbox.length, 0),
            v.log[k].letters,
          );
          for (const [i, res] of v.people.entries()) {
            const a = v.log[k].actions[i];
            assert.equal(res.trail.length, k + 1);
            assert.ok(res.energy >= 0 && res.energy <= 4);
            assert.ok(a.to === -1 || a.to !== i);
            if (a.job === "copy") assert.ok(a.hadLog);
            if (!a.model) assert.equal(a.job, "tea");
            if (!copies) assert.ok(res.inbox.every((l) => l.cue !== "W"));
            assert.equal(
              res.has,
              a.hadLog || res.inbox.some((l) => l.cue === "W"),
            );
            assert.equal(res.choice, a.vote);
            assert.ok(res.trust.every((x) => x >= -2 && x <= 3));
          }
          s = v;
        }
        assert.throws(() => m.step(s));
        const passive = m.measure(m.simulate(Array(10).fill("-")));
        if (scenario === "blank") assert.equal(passive.reach, 0);
        if (scenario === "single" && !copies) assert.equal(passive.reach, 1);
        if (scenario === "all") assert.equal(passive.firstAll, 0);
        assert.deepEqual(fresh, m.start());
        ncases++;
      }
assert.equal(Object.keys(night.policies).length, 1440);
console.log(
  "Night OK:",
  ncases,
  "setups, intervention replay, mail and inventory checks.",
);

// Hints must be attainable, use the fewest edits, and leave the active route intact.
const everyRoute = csv.map((line) => line.split(",")[0]);
for (const goal of story.goals) {
  const solves = everyRoute.filter((r) => engine.goal(engine.summary(r), goal));
  for (const prefix of [
    "",
    "a",
    "bc",
    "AA",
    "bdE",
    "bdd",
    "aaa",
    "FDF",
    "bdD",
  ]) {
    const suggestion = engine.nearest(prefix, goal);
    const edits = (r) => [...prefix].filter((c, i) => c !== r[i]).length;
    assert.ok(solves.includes(suggestion.path.route));
    assert.equal(suggestion.edits.length, Math.min(...solves.map(edits)));
    assert.equal(
      suggestion.keep,
      solves.filter((r) => r.startsWith(prefix)).length,
    );
  }
}
console.log(
  "Hints OK: every tested prefix has a verified minimum-change continuation.",
);

const switches = engine.switches();
assert.equal(switches.surprises.length, 9);
assert.equal(switches.surprises.filter((x) => x.had).length, 8);
assert.equal(
  switches.byDay.reduce((v, r) => v + r.less + r.more + r.same, 0),
  2592,
);
assert.deepEqual(
  switches.byDay.map((r) => r.more),
  [1, 2, 6],
);
if (story.guests) {
  assert.equal(story.guests.plays.length, 48);
  for (const trial of story.guests.plays) {
    const path = engine.summary(trial.route);
    const trialScore = engine.test(path, trial.result.headline);
    assert.equal(trial.result.win, trialScore.win);
    assert.equal(path.votes, trial.result.votes);
    for (const event of trial.turns) {
      const simulation = engine.play(event.observation.route);
      assert.equal(simulation.informed, event.observation.seen);
      assert.equal(simulation.lights, event.observation.lights);
      assert.deepEqual(
        event.observation.readers,
        trial.arm === "counts"
          ? null
          : simulation.people.filter((p) => p.has).map((p) => p.id),
      );
    }
  }
  console.log("Verified all AI courier observations, moves and scores.");
}

{
  const search = require("../scripts/rescue.cjs");
  for (const [minimum, config] of Night.missions.entries()) {
    const test = Night.edition(night, config);
    assert.equal(Night.missionIndex(test.config), minimum);
    const par = search(config);
    assert.equal(par.visits, minimum);
    const parState = test.simulate(par.plan);
    assert.equal(parState.stamps, Night.postage - minimum);
    assert.equal(test.measure(parState).complete, true);
    const baseline = test.simulate(Array(10).fill("-"));
    assert.equal(test.measure(baseline).complete, minimum === 0);
    if (minimum === 1) {
      assert.deepEqual(
        baseline.people.map((p) => p.first),
        [0, 2, 10, 9, 3, 9],
      );
      assert.equal(test.measure(baseline).correct, 3);
      for (const index of [3, 5]) {
        assert.equal(baseline.people[index].trail.at(-1).model, false);
        assert.equal(baseline.people[index].choice, "B");
      }
    }
    if (minimum === 3) {
      assert.equal(baseline.lights, 15);
      assert.equal(test.measure(baseline).reach, 3);
      assert.equal(test.measure(parState).copies, 0);
    }
  }
  console.log("Missions OK: 0, 1, 2 and 3 minimum interventions.");
}
