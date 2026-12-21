// A deterministic interpreter of the recorded policies. Requires no DOM or account.
const Harbor = (() => {
  "use strict";
  const ids = "abcdef".split(""),
    symbols = "abcdefABCDEF".split("");
  const index = (i) => ids.indexOf(i.toLowerCase());
  const isLog = (i) => i.toLowerCase() === i;
  const valid = (s) => typeof s === "string" && /^[a-fA-F]{0,3}$/.test(s);
  const ruleOK = (s) => typeof s === "string" && /^[cn][oib][2-6][fr]$/.test(s);
  // The courier only gets this morning's public observation. No mailbox,
  // other votes, full game object or future data are provided to the rule.
  function coachPick(code, order, { route, readers, seen, lights }, actors) {
    const [view, priority, threshold, tie] = [...code];
    const queue = tie === "f" ? [...order] : [...order].reverse();
    if (seen >= Number(threshold) && lights < 4) return queue[0].toUpperCase();
    const known = new Set(view === "c" ? [...route].filter(isLog) : readers);
    const options = queue.filter((i) => !known.has(i));
    const rank = (i) => {
      if (priority === "i")
        return -[...known].filter((k) => actors[k].links.includes(i)).length;
      if (priority === "b")
        return [...actors[i].links].filter((k) => !known.has(k)).length;
      return 0;
    };
    return options.sort((i, j) => rank(j) - rank(i))[0] || queue[0];
  }
  function invariant(ok, message) {
    if (!ok) throw Error(message);
  }
  function initial() {
    return ids.map((id) => ({
      id,
      has: false,
      lights: 0,
      mail: [],
      history: [],
      arrivals: [],
      visits: [],
    }));
  }
  function create(data) {
    const { actors, actions, pages, goals, ledger } = data;
    const rates = ledger.map(({ name, calm, rough }) => ({
      name,
      calm,
      rough,
      pooled: (calm[0] + rough[0]) / (calm[1] + rough[1]),
      mix: (calm[0] / calm[1] + rough[0] / rough[1]) / 2,
    }));
    const winner =
      rates[0].mix > rates[1].mix
        ? "A"
        : rates[0].mix < rates[1].mix
          ? "C"
          : "B";
    function act(path) {
      const keys = pages[path];
      invariant(keys && keys.length === 6, "That shift is absent.");
      return keys.map((k) => actions[k]);
    }
    function play(route) {
      invariant(valid(route), "Incorrect route");
      const days = [initial()],
        rounds = [];
      for (let d = 0; d < route.length; d++) {
        const symbol = route[d],
          target = index(symbol),
          blue = isLog(symbol);
        const before = days[d],
          ballots = act(route.slice(0, d + 1));
        const work = before.map((p, i) => {
          const has = p.has || (target === i && blue);
          const gift = target === i ? (blue ? "log" : "lamp") : null;
          const a = ballots[i];
          invariant(
            a && ["copy", "ask", "tell", "light"].includes(a.job),
            "Invalid job",
          );
          invariant(a.job !== "copy" || has, "Missing log");
          invariant(
            a.job === "light"
              ? a.to === "-"
              : actors[p.id].links.includes(a.to),
            "Unknown friend",
          );
          const lights =
            p.lights + Number(gift === "lamp") + Number(a.job === "light");
          return {
            ...p,
            has,
            lights,
            history: p.history.concat([a]),
            visits: gift ? [...p.visits, { gift, day: d }] : p.visits,
            arrivals:
              !p.has && has
                ? [...p.arrivals, { day: d, from: "player" }]
                : p.arrivals,
          };
        });
        const mail = ids.map(() => []);
        ballots.forEach((a, i) => {
          if (a.to !== "-")
            mail[index(a.to)].push({ from: ids[i], day: d, ...a });
        });
        const after = work.map((p, i) => {
          const copies = mail[i].filter((m) => m.job === "copy");
          return {
            ...p,
            mail: mail[i],
            has: p.has || !!copies.length,
            arrivals:
              p.has || !copies.length
                ? p.arrivals
                : copies.map((m) => ({ day: d + 1, from: m.from })),
          };
        });
        rounds.push({
          before,
          work,
          after,
          mail,
          ballots,
          symbol,
          target,
          blue,
          day: d,
        });
        days.push(after);
      }
      const people = days[route.length],
        votes = route.length === 3 ? act(route + "!") : null;
      if (votes)
        invariant(
          votes.every((v) => v.job === "vote" && v.to === "-"),
          "Invalid verdict",
        );
      const totals = sum(people);
      const correct = votes ? votes.filter((v) => v.vote === winner).length : 0;
      const end = votes
        ? {
            ...totals,
            correct,
            votes: votes.map((v) => v.vote).join(""),
            route,
          }
        : null;
      return { route, people, rounds, days, votes, end, ...totals };
    }
    function sum(people) {
      return {
        informed: people.filter((p) => p.has).length,
        lights: people.reduce((n, p) => n + p.lights, 0),
      };
    }
    const memo = new Map();
    function summary(path) {
      if (!memo.has(path)) memo.set(path, play(path).end);
      return memo.get(path);
    }
    function compare(route, other) {
      const r = summary(route),
        o = summary(other);
      return {
        before: r,
        after: o,
        switched: ids.filter((id, i) => r.votes[i] !== o.votes[i]),
        informed: o.informed - r.informed,
        correct: o.correct - r.correct,
        lights: o.lights - r.lights,
      };
    }
    function neighbors(route, position) {
      invariant(
        valid(route) && route.length === 3 && [0, 1, 2].includes(position),
        "Three stops needed.",
      );
      return symbols.map((c) =>
        compare(
          route,
          route.slice(0, position) + c + route.slice(position + 1),
        ),
      );
    }
    function goal(r, target = goals[0]) {
      return (
        r.informed >= target.read &&
        r.lights >= target.lights &&
        r.correct >= target.votes
      );
    }
    // A complete search over local records. Match as many existing visits as
    // possible and, on ties, preserve the longest uninterrupted opening.
    function nearest(prefix, target = goals[0]) {
      invariant(valid(prefix), "Unknown visit");
      let best = null,
        count = 0,
        keep = 0;
      for (const r of Object.keys(pages)) {
        if (r.length !== 3 || !valid(r)) continue;
        const path = summary(r);
        if (!goal(path, target)) continue;
        const edits = [...prefix].flatMap((s, j) => (s === r[j] ? [] : [j]));
        const first = edits[0] ?? prefix.length;
        if (!edits.length) keep++;
        if (!best || edits.length < best.edits.length) {
          best = { path, edits, first };
          count = 1;
        } else if (edits.length === best.edits.length) {
          count++;
          if (
            first > best.first ||
            (first === best.first && path.lights > best.path.lights)
          ) {
            best = { path, edits, first };
          }
        }
      }
      return best && { ...best, count, keep };
    }
    function coach(code) {
      invariant(ruleOK(code), "Unknown courier rule");
      const runs = [];
      for (let n = 0; n < 4; n++)
        for (const first of ids) {
          const offset = (index(first) + n) % ids.length;
          const order = ids.slice(offset).concat(ids.slice(0, offset));
          let route = first;
          for (let shift = 1; shift <= 2; shift++) {
            const morning = play(route);
            const obs = {
              route,
              readers:
                code[0] === "n"
                  ? morning.people.filter((p) => p.has).map((p) => p.id)
                  : null,
              seen: morning.informed,
              lights: morning.lights,
            };
            route += coachPick(code, order, obs, actors);
          }
          const end = summary(route);
          runs.push({
            ...end,
            first,
            pair: n + 1,
            paper: winner,
            win: test(end, winner).win,
          });
        }
      return runs;
    }
    function switches() {
      const byDay = Array.from({ length: 3 }, () => ({
        more: 0,
        same: 0,
        less: 0,
      }));
      const surprises = [];
      for (const route of Object.keys(pages).sort()) {
        if (route.length !== 3 || !valid(route)) continue;
        for (let i = 0; i < 3; i++) {
          if (!isLog(route[i])) continue;
          const other =
            route.slice(0, i) + route[i].toUpperCase() + route.slice(i + 1);
          const difference = compare(route, other);
          byDay[i][
            difference.informed > 0
              ? "more"
              : difference.informed < 0
                ? "less"
                : "same"
          ]++;
          if (difference.informed > 0) {
            const previous = play(route).days[i][index(route[i])];
            surprises.push({ route, other, i, had: previous.has, difference });
          }
        }
      }
      return { byDay, surprises };
    }
    function test(r, headline, target = goals[0]) {
      return {
        win: goal(r, target) && headline === winner,
        badges: [
          headline === winner,
          r.informed >= target.read,
          r.correct >= target.votes,
          r.lights >= target.lights,
        ],
      };
    }
    return {
      play,
      summary,
      compare,
      neighbors,
      nearest,
      coach,
      switches,
      sum,
      goal,
      test,
      rates,
      winner,
    };
  }
  return { create, index, isLog, ids, valid, symbols, ruleOK };
})();
if (typeof module !== "undefined") module.exports = Harbor;
