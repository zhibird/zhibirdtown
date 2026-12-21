// The night desk. Browser and Node use exactly the same stepper and scoring rules.
const NightPort = (() => {
  "use strict";
  const ids = [..."abcdef"],
    dayLength = 10,
    cap = 4,
    postage = 3;
  const at = (k) => ids.indexOf(k),
    ok = (b, s) => {
      if (!b) throw Error(s);
    };
  const fresh = () => [0, 0, 0, 0, 0, 0];
  // The index is the fewest interventions needed. See scripts/rescue.cjs.
  const missions = [
    { scenario: "single", source: "c", paper: "A", copies: true },
    { scenario: "single", source: "a", paper: "C", copies: true },
    { scenario: "single", source: "e", paper: "B", copies: true },
    {
      scenario: "edition",
      source: "c",
      route: "bBa",
      paper: "C",
      copies: false,
    },
  ];
  const missionIndex = (cfg) =>
    missions.findIndex(
      (m) =>
        m.scenario === cfg.scenario &&
        m.paper === cfg.paper &&
        m.copies === cfg.copies &&
        (m.scenario === "single"
          ? m.source === cfg.source
          : m.route === cfg.route),
    );
  function edition(data, settings = {}) {
    const { policies, actors, starts } = data;
    let paper = ["A", "B", "C"].includes(settings.paper) ? settings.paper : "A";
    const scenario = ["single", "blank", "all", "edition"].includes(
      settings.scenario,
    )
      ? settings.scenario
      : "single";
    const inherited = scenario === "edition" ? starts[settings.route] : null;
    ok(
      scenario !== "edition" || Array.isArray(inherited),
      "Unknown front-page route",
    );
    const source = ids.includes(settings.source) ? settings.source : "c";
    const allowed = settings.copies !== false,
      seedLamps = inherited ? inherited[1] : 0;
    const goal = seedLamps + data.target;
    const seedMask = inherited
      ? inherited[0]
      : scenario === "all"
        ? 63
        : scenario === "blank"
          ? 0
          : 1 << at(source);
    const reuse = inherited ? settings.route : "";
    const config = { scenario, source, route: reuse, paper, copies: allowed };
    function start() {
      const people = ids.map((id, i) => {
        const links = [...actors[id].links].map(at);
        const trust = fresh(),
          last = fresh();
        const initial = !!(seedMask & (1 << i));
        return {
          id,
          links,
          has: initial,
          energy: cap,
          lamps: 0,
          where: i,
          trust,
          last,
          inbox: [],
          source: initial ? "start" : "",
          first: initial ? 0 : null,
          choice: inherited ? inherited[2][i] : "B",
          trail: [],
        };
      });
      return {
        tick: 0,
        people,
        lights: seedLamps,
        stamps: postage,
        plan: [],
        log: [],
      };
    }
    function chosen(p) {
      const priority = { W: 6, Q: 4, I: 2, A: 3, C: 3 };
      const inbox = p.inbox.slice();
      const rank = (m) => priority[m.cue] * 10 + p.trust[m.from];
      inbox.sort((a, b) => rank(b) - rank(a) || a.from - b.from);
      return inbox[0] || null;
    }
    function select(p, msg, how) {
      if (how === "reply" && msg) return msg.from;
      ok(how === "fresh" || how === "trust", "Missing correspondent");
      const pool = p.links.slice();
      const recent = (a, b) => p.last[a] - p.last[b],
        score = (a, b) => p.trust[b] - p.trust[a];
      pool.sort(
        (a, b) =>
          (how === "fresh"
            ? recent(a, b) || score(a, b)
            : score(a, b) || recent(a, b)) ||
          p.links.indexOf(a) - p.links.indexOf(b),
      );
      return pool[0];
    }
    function prepare(state, order) {
      ok(state.tick < dayLength, "Last boat already sailed");
      const i = order ? at(order[1]) : -1;
      ok(
        order === "-" || (/^[WTL][a-f]$/.test(order) && state.stamps > 0),
        "Invalid or spent intervention",
      );
      const gift = order !== "-";
      const lights = state.lights + Number(order[0] === "L");
      const ps = state.people.map((p, n) => {
        const q = {
          ...p,
          trust: p.trust.slice(),
          last: p.last.slice(),
          trail: p.trail.slice(),
        };
        if (gift && i === n) {
          if (order[0] === "W" && !q.has) {
            q.has = true;
            q.first = state.tick;
            q.source = "bird";
          }
          if (order[0] === "T") q.energy = cap;
        }
        return q;
      });
      return { people: ps, stamps: state.stamps - Number(gift), lights };
    }
    function decisions(before) {
      return before.people.map((p, i) => {
        const msg = chosen(p),
          cue = msg?.cue || "-",
          familiar = msg !== null && p.trust[msg.from] > 0;
        const key =
          p.id +
          paper +
          Number(p.has) +
          Number(before.lights < goal) +
          Number(p.energy === 1) +
          cue +
          Number(familiar);
        const model = p.energy > 0;
        const a = model
          ? policies[key]
          : {
              job: "tea",
              target: "-",
              vote: p.choice,
              mood: "busy",
              say: "A silent tea break. The kettle brings my strength back.",
              zh: "歇一会儿，喝杯热茶再出发。",
            };
        ok(a, "Unrecorded night view " + key);
        const rest = a.job === "tea",
          light = a.job === "light";
        const to = rest || light ? -1 : select(p, msg, a.target);
        const site = rest ? 5 : light ? (i % 2 ? 18 : 17) : to;
        const cost = rest ? 0 : light ? 2 : 1;
        ok(p.energy >= cost, "Tired resident cannot build");
        ok(a.job !== "copy" || p.has, "Cannot mail an unseen weather log");
        ok(to !== i, "Self-mail");
        const lost = !allowed && a.job === "copy";
        const signal =
          a.job === "ask"
            ? "Q"
            : a.job === "invite"
              ? "I"
              : a.job === "copy" && !lost
                ? "W"
                : a.job === "copy" || a.job === "tell"
                  ? a.vote === "B"
                    ? "Q"
                    : a.vote
                  : "-";
        return {
          ...a,
          from: i,
          to,
          site,
          model,
          code: model ? key : null,
          signal,
          energy: rest ? cap : p.energy - cost,
          noticed: msg,
          wasTrusted: familiar,
          lost,
          hadLog: p.has,
        };
      });
    }
    function step(state, order = "-") {
      const before = prepare(state, order),
        actions = decisions(before);
      // All proposals are settled before a single letter is opened.
      const inbox = ids.map(() => []);
      for (const a of actions) {
        if (a.to >= 0)
          inbox[a.to].push({
            from: a.from,
            cue: a.signal,
            code: a.code,
            tick: state.tick,
            failed: a.lost,
          });
      }
      const people = before.people.map((p, i) => {
        const a = actions[i],
          got = inbox[i],
          real = got.filter((n) => n.cue === "W");
        const freshLog = !p.has && real.length > 0;
        const truth = p.has || freshLog;
        const last = p.last.slice(),
          trust = p.trust.slice();
        if (a.to >= 0) last[a.to] = state.tick + 1;
        for (const m of got) {
          const change =
            m.cue === "W"
              ? 2
              : m.cue === "A" && truth
                ? -1
                : m.cue === "C" && truth
                  ? 1
                  : 0;
          trust[m.from] = Math.max(-2, Math.min(3, trust[m.from] + change));
        }
        const entry = {
          ...a,
          notice: p.inbox,
          order: order[1] === p.id ? order[0] : "-",
          wasAt: p.where,
        };
        return {
          ...p,
          choice: a.vote,
          where: a.site,
          trust,
          last,
          has: truth,
          inbox: got,
          energy: a.energy,
          lamps: p.lamps + Number(a.job === "light"),
          first: freshLog ? state.tick + 1 : p.first,
          source: freshLog ? ids[real[0].from] : p.source,
          trail: p.trail.concat([entry]),
        };
      });
      const log = {
        index: state.tick,
        order,
        actions,
        received: people
          .filter((p, i) => p.has && !state.people[i].has)
          .map((p) => p.id),
        holders: people.filter((p) => p.has).length,
        lamps:
          actions.filter((a) => a.job === "light").length +
          Number(order[0] === "L"),
        letters: actions.filter((a) => a.to >= 0).length,
        copies: actions.filter((a) => a.signal === "W").length,
        lost: actions.filter((a) => a.lost).length,
      };
      return {
        tick: state.tick + 1,
        stamps: before.stamps,
        lights: state.lights + log.lamps,
        people,
        plan: state.plan.concat(order),
        log: state.log.concat([log]),
      };
    }
    function simulate(plan) {
      ok(Array.isArray(plan) && plan.length <= dayLength, "Too many intervals");
      return plan.reduce((s, o) => step(s, o), start());
    }
    function measure(s) {
      const lights = s.lights,
        reach = s.people.filter((p) => p.has).length,
        correct = s.people.filter((p) => p.choice === "C").length;
      return {
        reach,
        lights,
        correct,
        goal,
        complete: reach === 6 && correct === 6 && lights >= goal,
        firstAll:
          seedMask === 63
            ? 0
            : s.log.find((r) => r.holders === 6)?.index + 1 || null,
        lost: s.log.reduce((total, x) => total + x.lost, 0),
        copies: s.log.reduce((total, x) => total + x.copies, 0),
      };
    }
    return { start, step, simulate, measure, goal, config };
  }
  return { edition, dayLength, ids, postage, cap, missions, missionIndex };
})();
if (typeof module !== "undefined") module.exports = NightPort;
