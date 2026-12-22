// Export the same six questions as the browser, with a separate answer key.
// Node 18+. Reads only the bundled demo. Neither output includes a model prompt.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { library } = require("../game/demo.js");
const guess = require("../game/guess.js");

function exercise(data, seed) {
  const lib = library(data);
  function words(run, n, who) {
    const { say, en } = lib.line(run, n, who);
    return { zh: say, en };
  }
  const name = (who) => ({ zh: data.cast[who][0], en: data.cast[who][1] });
  const questions = [],
    answers = [];
  for (const q of guess.deck(lib, seed)) {
    const { run, n, who, from } = q;
    const id = seed + "." + (questions.length + 1);
    const before = lib.runs[run][n - 1];
    questions.push({
      id,
      day: before.day,
      time: before.time,
      speaker: name(from),
      line: words(run, n - 1, from),
      next: name(who),
      A: words(run, q.turns[0], who),
      B: words(run, q.turns[1], who),
    });
    const origin = (turn, actor) => {
      const hit = lib.inspect(run, turn, actor);
      return {
        run,
        turn,
        who: actor,
        heard: hit.event.heard,
        model: lib.takes[hit.source].model,
        replay:
          "https://zhibird.github.io/zhibirdtown/demo.html" +
          lib.hash({
            full: true,
            run,
            turn,
            who: actor,
            panel: "trace",
            zh: false,
          }),
      };
    };
    answers.push({
      id,
      correct: q.right ? "B" : "A",
      line: origin(n - 1, from),
      A: origin(q.turns[0], who),
      B: origin(q.turns[1], who),
    });
  }
  return { questions, answers };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (
    args.length > 2 ||
    (args.length && !/^[1-9][0-9]{0,3}$/.test(args[0])) ||
    (args.length === 2 && args[1] !== "--answers")
  )
    throw Error("Try node examples/next_line.cjs 1 [--answers]");
  const html = fs.readFileSync(path.join(__dirname, "../demo.html"), "utf8");
  const data = JSON.parse(html.split('id="archive">')[1].split("</script>")[0]);
  const set = exercise(data, Number(args[0] || 1));
  for (const row of args[1] ? set.answers : set.questions)
    console.log(JSON.stringify(row));
}
module.exports = { exercise };
