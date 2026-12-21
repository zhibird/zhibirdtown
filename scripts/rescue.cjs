// Search the night sandbox for a short winning intervention sequence.
// Reads only the public night page. No network and no inference.
const path = require("node:path"),
  fs = require("node:fs");
const Night = require("../game/night-world.js");
const source = fs.readFileSync(
  path.resolve(__dirname, "..", "night.html"),
  "utf8",
);
const data = JSON.parse(
  source
    .split('id="records" type="application/json">')[1]
    .split("</script>")[0],
);
const moves = (state) => {
  const out = [];
  for (const i of ["e", "a", "d", "f", "b", "c"]) {
    const person = state.people[Night.ids.indexOf(i)];
    if (!person.has) out.push("W" + i);
    if (person.energy < 4) out.push("T" + i);
  }
  // This is a global counter. All lamp interventions are equivalent at night.
  out.push("Le");
  return out;
};
function search(config = {}, budget = 3) {
  const game = Night.edition(data, config);
  let checks = 0;
  function prospect(state, remaining) {
    // An intercepted copy cannot inform anyone. Even perfect play can
    // add at most one log holder per remaining intervention in this arm.
    if (
      !game.config.copies &&
      state.people.filter((p) => !p.has).length > remaining
    )
      return null;
    if (state.tick === Night.dayLength) {
      checks++;
      const m = game.measure(state);
      return m.complete ? { plan: state.plan, final: m } : null;
    }
    if (remaining > Night.dayLength - state.tick) return null;
    if (!remaining) {
      while (state.tick < Night.dayLength) state = game.step(state);
      return prospect(state, 0);
    }
    for (const action of moves(state)) {
      const result = prospect(game.step(state, action), remaining - 1);
      if (result) return result;
    }
    return prospect(game.step(state), remaining);
  }
  for (let count = 0; count <= budget; count++) {
    const solution = prospect(game.start(), count);
    if (solution) return { ...solution, visits: count, checks };
  }
  return { visits: null, checks };
}
if (require.main === module && process.argv[2] === "--missions") {
  Night.missions.forEach((config, i) => {
    const r = search(config);
    if (r.visits !== i) throw Error("Unexpected minimum for mission " + i);
    console.log(
      "Night",
      i,
      "minimum visits",
      r.visits,
      "plan",
      r.plan.join("."),
      "first full reach",
      r.final.firstAll,
    );
  });
} else if (require.main === module) {
  const query = process.argv[2] || "c";
  if (!Night.ids.includes(query))
    throw Error("Expected one initial reader a..f");
  const result = search({ source: query });
  console.log(result);
  if (!result.plan) process.exitCode = 1;
}
module.exports = search;
