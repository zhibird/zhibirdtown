// Each shot names a saved decision. The captions below are editorial.
const FestivalArchive = (() => {
  "use strict";
  const dayEngine =
    typeof module === "undefined" ? Harbor : require("./world.js");
  const nightEngine =
    typeof module === "undefined" ? NightPort : require("./night-world.js");
  const ids = dayEngine.ids;
  const topics = ["fact", "people", "night"];
  const films = {
    post: {
      name: ["白天送信", "Day mail"],
      count: ["1,728 条路线", "1,728 routes"],
      title: ["两封信，进了同一个信箱", "Two letters, one mailbox"],
      about: [
        "周五，还差艾达和皮普没看过账本。船长已经有一份了。再给他一本，还是帮他挂盏灯？",
        "It’s Friday. Ada and Pip still need the log. Sol already has one. Give him another copy or hang a lantern?",
      ],
      shots: [
        [
          { route: "bdd", step: 3, who: "d" },
          "邮鸟又给了船长一本账本。索尔把副本寄给艾达。",
          "The bird brings Sol another log. He mails a copy to Ada.",
        ],
        [
          { route: "bdd", step: 3, who: "e" },
          "同一个下午，露也选了艾达。两个人都还不知道对方的决定。",
          "That same afternoon Rue picks Ada too. Neither sender has seen the other’s choice.",
        ],
        [
          { route: "bdd", step: 4, who: "f" },
          "周六，艾达收到两份。茶馆里的皮普等了个空。",
          "On Saturday Ada gets two copies. Pip gets none at the tea shop.",
        ],
        [
          { route: "bdD", step: 3, who: "d" },
          "倒回周五，邮鸟给船长挂了盏灯。索尔这回选了皮普。",
          "Rewind to Friday. The bird hangs a lantern for Sol. This time he picks Pip.",
        ],
        [
          { route: "bdD", step: 3, who: "e" },
          "露照旧把账本寄给艾达。",
          "Rue still sends her copy to Ada.",
        ],
        [
          { route: "bdD", step: 4, who: "f" },
          "六个人都看到了原表。皮普把票投给了 Mist。",
          "All six have seen the table. Pip votes for Mist.",
        ],
      ],
    },
    week: {
      name: ["七天实验", "Mail lab"],
      count: ["21 条时间线", "21 weeks"],
      title: ["星期天才寄出的信", "Sunday’s letter"],
      about: [
        "一封信要走一夜。周三，只有档案员拿到天气账本。周日中午之前，它能到船长手上吗？",
        "Mail takes a night. On Wednesday only the clerk gets the log. Will it reach the skipper before the Sunday vote?",
      ],
      shots: [
        [
          { step: 3, who: "c" },
          "艾达拿到原表，先给修理铺的露寄了一份。",
          "Ada receives the log and sends a copy to Rue.",
        ],
        [
          { step: 4, who: "c" },
          "第二天，艾达又寄给镇长。",
          "Next, Ada writes to the mayor.",
        ],
        [
          { step: 4, who: "e" },
          "露也给镇长寄了一份。",
          "Rue sends the mayor a copy as well.",
        ],
        [
          { step: 6, who: "b" },
          "周六，五个人有了账本。记者基特把自己的副本寄回给镇长。",
          "Five people have the log on Saturday. Kit sends a copy back to the mayor.",
        ],
        [
          { step: 7, who: "b" },
          "周日，基特终于把账本寄往码头。",
          "On Sunday Kit finally sends a copy to the pier.",
        ],
        [
          { step: 7, who: "d" },
          "明早才到。投票时船长还在问信里的数字。",
          "It arrives tomorrow. At voting time Sol is still asking for the figures.",
        ],
        [
          { step: 7, who: "d", first: "d" },
          "换一个开头。周三先交给船长，这一周结束时六人都有了。",
          "Try another opening. With Sol first, everyone has a copy by Sunday.",
        ],
      ],
    },
    night: {
      name: ["夜市", "Night market"],
      count: ["48 个开场", "48 starts"],
      title: ["末班船开了，信才到", "The last delivery"],
      about: [
        "今晚先把账本交给镇长。每半小时，六个人先做决定，邮局才送信。最后一封赶得上投票吗？",
        "Mina starts with the only copy. Every half hour the six decide before the mail arrives. Will the last letter make the vote?",
      ],
      shots: [
        [
          { step: 2, who: "a" },
          "米娜寄出第一份副本。基特要等到下一轮才能用上它。",
          "Mina sends the first copy. Kit can use it next turn.",
        ],
        [
          { step: 3, who: "b" },
          "基特读到了原表，转手寄给露。",
          "Kit sees the figures and forwards them to Rue.",
        ],
        [
          { step: 9, who: "b" },
          "倒数第二轮，基特给索尔寄账本。",
          "On the penultimate turn Kit sends the log to Sol.",
        ],
        [
          { step: 10, who: "a" },
          "最后半小时，米娜把副本寄到了档案馆。",
          "In the last half hour Mina sends the final copy to the archive.",
        ],
        [
          { step: 10, who: "c" },
          "艾达收到信时已经投完票。六人手里都有表，只有三票选了 Mist。",
          "Ada has voted by the time it arrives. All six hold the log, but Mist gets three votes.",
        ],
        [
          { step: 10, who: "a", copies: "off" },
          "换个规则。信照送，附件都拿掉。散场时只有镇长有原表。",
          "Replay with letters but no enclosures. Only Mina has the figures at closing time.",
        ],
      ],
    },
    door: {
      name: ["门口访谈", "Interviews"],
      count: ["266 组问答", "266 interviews"],
      title: ["记者愿意改头版吗？", "Will Kit print a correction?"],
      about: [
        "每天出门前，邮鸟都能问三个问题。看看基特拿到账本前后，各怎么说。",
        "The bird can ask three questions before the day’s visit. Listen to Kit before and after the log arrives.",
      ],
      shots: [
        [
          { route: "", step: 1, who: "b" },
          "周三早上，报纸说 Spark 更准时。写这条新闻的基特还没见到原表。",
          "On Wednesday Kit has the headline he wrote, but no weather breakdown.",
        ],
        [
          { route: "b", step: 1, who: "b" },
          "邮鸟先去了报社。隔天再问，基特换了答案。",
          "The bird stops at the press first. Ask again the next morning.",
        ],
        [
          { route: "bd", step: 1, who: "b" },
          "船长也寄来一份。周五，基特提到了那封信。",
          "Sol also mails him a copy. On Friday Kit mentions the letter.",
        ],
        [
          { route: "bd", step: 2, who: "b" },
          "如果今天只能找一个人，他想找谁？",
          "Who would he like to visit today?",
        ],
        [
          { route: "bd", step: 3, who: "b" },
          "聊到灯节，他又惦记起手上的油墨。",
          "Ask about the festival. He’s worried about the ink on his hands.",
        ],
      ],
    },
    bird: {
      name: ["AI 邮差", "AI couriers"],
      count: ["24 组对局", "24 pairs"],
      title: ["差一盏灯", "One lantern short"],
      about: [
        "两名邮差从露的修理铺出发。一位知道几个人有账本，另一位还知道他们的名字。过关需要六个人都读过、都选对，头版也选对，再挂四盏灯。",
        "Both start with Rue. One sees a count, one gets names too. To win, reach all six, get six correct votes and the headline right, and light four lanterns.",
      ],
      shots: [
        [
          { step: 1, arm: "counts" },
          "周四早上，第一名邮差知道两人有账本。它去了码头。",
          "On Thursday the first courier sees two readers. It heads for the pier.",
        ],
        [
          { step: 2, arm: "counts" },
          "五个人读过了。邮差去报社挂灯。",
          "Five have read the log. The courier hangs a light at the press.",
        ],
        [
          { step: 3, arm: "counts" },
          "头版和选票都对了。码头只有三盏灯。",
          "The headline and votes are right, but there are only three lights.",
        ],
        [
          { step: 2, arm: "names" },
          "另一局的前两步一样。这位邮差看到了名单，去了皮普的茶馆。",
          "Same first two stops. The other courier sees the names and visits Pip instead.",
        ],
        [
          { step: 3, arm: "names" },
          "同样六票，刚好四盏灯。换一组对局，看看哪位赢。",
          "Same six votes, exactly four lights. Pick another pair to see who wins.",
        ],
      ],
    },
  };
  const kinds = Object.keys(films);
  const slots = {
    post: ["route"],
    week: ["rep", "first"],
    night: ["first", "paper", "copies"],
    door: ["route"],
    bird: ["first", "pair", "arm"],
  };
  const lengths = { post: 4, week: 7, night: 10, door: 3, bird: 3 };
  const choices = (v, list, d) => (list.includes(v) ? v : d);
  function int(v, n, f = 1) {
    return /^[1-9]\d?$/.test(String(v)) && +v <= n ? +v : f;
  }
  function state(input = {}) {
    const part = choices(input.part, kinds, "post");
    const film = !!input.film,
      beat = film ? int(input.beat, films[part].shots.length) : 1;
    const v = film ? films[part].shots[beat - 1][0] : input;
    const def = { week: "c", night: "a", bird: "e" };
    const first = choices(
      v.first,
      ids.concat(
        part === "night" ? ["all", "blank"] : part === "week" ? ["all"] : [],
      ),
      def[part],
    );
    const route =
      part === "door"
        ? /^[a-fA-F]{0,2}$/.test(v.route || "")
          ? v.route || ""
          : ""
        : /^[a-fA-F]{3}$/.test(v.route || "")
          ? v.route
          : "bdd";
    const fields = {
      route,
      first,
      rep: choices(String(v.rep), ["17", "31", "89"], "17"),
      paper: choices(v.paper, ["A", "B", "C"], "C"),
      copies: v.copies === "off" ? "off" : "on",
      pair: int(v.pair, 4, 3),
      arm: v.arm === "names" ? "names" : "counts",
    };
    return {
      part,
      film,
      beat,
      step: int(v.step, lengths[part]),
      who: part === "bird" ? "g" : choices(v.who, ids, "b"),
      ...Object.fromEntries(slots[part].map((k) => [k, fields[k]])),
    };
  }
  function parse(hash) {
    const q = new URLSearchParams(hash.replace(/^#/, ""));
    const p = Object.fromEntries(q),
      film = kinds.includes(p.film) ? p.film : null;
    return film || !kinds.includes(p.part)
      ? state({ part: film || "post", film: true, beat: p.beat })
      : state({ ...p, film: false });
  }
  function hash(s, lang) {
    const q = new URLSearchParams({ lang });
    if (s.film) {
      q.set("film", s.part);
      q.set("beat", s.beat);
    } else {
      q.set("part", s.part);
      for (const k of slots[s.part]) q.set(k, s[k]);
      q.set("step", s.step);
      if (s.part !== "bird") q.set("who", s.who);
    }
    return "#" + q.toString();
  }
  function change(s, obj) {
    return state({ ...s, film: false, ...obj });
  }
  function alternate(s) {
    if (s.part === "post") {
      const n = Math.min(s.step, 3) - 1;
      const k = s.route[n],
        r =
          s.route.slice(0, n) +
          (dayEngine.isLog(k) ? k.toUpperCase() : k.toLowerCase()) +
          s.route.slice(n + 1);
      return change(s, { route: r });
    }
    if (s.part === "week")
      return change(s, { first: s.first === "all" ? "c" : "all" });
    if (s.part === "night")
      return change(s, { copies: s.copies === "on" ? "off" : "on" });
    if (s.part === "door") return change(s, { route: s.route ? "" : s.who });
    return change(s, { arm: s.arm === "names" ? "counts" : "names" });
  }
  function create(data) {
    const engine = dayEngine.create(data.day),
      holders = (ps) => ps.filter((p) => p.has).map((p) => p.id);
    const line = (a) => [a.say, a.zh];
    const home = (id) => ({
      who: id,
      to: "-",
      vote: null,
      job: "",
      mail: [],
      has: false,
    });
    const people = (ps) =>
      ps.map((p) => ({
        ...home(p.id),
        has: p.has,
        mail: p.mail.map((m) => ({
          from: m.from,
          words: line(m),
          copy: m.job === "copy",
        })),
      }));
    function post(s) {
      const p = engine.play(s.route),
        j = s.step - 1;
      const r = p.rounds[j],
        actors = r ? r.work : p.people;
      const keys = data.day.pages[s.route.slice(0, j + 1) + (r ? "" : "!")];
      const a = people(actors).map((v, i) => {
        const rec = data.day.actions[keys[i]];
        return {
          ...v,
          job: rec.job,
          to: rec.to,
          vote: rec.vote,
          aside: [rec.thought, rec.mind],
          words: line(rec),
          key: data.decisionKeys[keys[i]],
          raw: rec,
        };
      });
      return {
        a,
        visit: r?.symbol,
        holders: holders(actors),
        next: holders(p.days[Math.min(j + 1, 3)]),
        lights: engine.sum(actors).lights,
        end: p.end,
        file: "stories/lantern.json",
      };
    }
    function week(s) {
      const b = data.weeks[s.rep],
        tape = b.shared.concat(b.runs[s.first]);
      const current = tape[s.step - 1];
      const list = (ev) =>
        ev.filter((v) => v.known.includes("W")).map((v) => v.id);
      const a = current.map((x) => ({
        ...home(x.id),
        job: x.card === "W" ? "copy" : "letter",
        to: x.to,
        vote: x.vote,
        has: x.known.includes("W"),
        words: [x.say, data.letters[x.say]],
        card: x.card,
        mail: x.inbox.map((m) => ({
          from: m.from,
          words: [m.say, data.letters[m.say]],
          copy: m.card === "W",
          card: m.card,
        })),
        key: x.promptHash,
        raw: x,
      }));
      return {
        a,
        holders: list(current),
        next: s.step < 7 ? list(tape[s.step]) : null,
        end: {
          informed: list(tape[6]).length,
          correct: tape[6].filter((x) => x.vote === "C").length,
        },
        file: "replays/" + s.rep + ".json",
      };
    }
    function night(s) {
      const e = nightEngine.edition(
        { ...data.night, actors: data.day.actors },
        {
          scenario: ids.includes(s.first) ? "single" : s.first,
          source: s.first,
          paper: s.paper,
          copies: s.copies === "on",
        },
      );
      let now = e.start(),
        before,
        after;
      for (let j = 1; j <= 10; j++) {
        if (j === s.step) before = now;
        now = e.step(now);
        if (j === s.step) after = now;
      }
      const a = after.log.at(-1).actions.map((act, i) => {
        const p = before.people[i];
        return {
          ...home(p.id),
          has: p.has,
          job: act.job,
          to: ids[act.to] || "-",
          lost: act.lost,
          vote: act.vote,
          words: line(act),
          energy: p.energy,
          left: act.energy,
          model: act.model,
          mail: p.inbox.map((m) => ({
            from: ids[m.from],
            words: line(before.log[m.tick].actions[m.from]),
            copy: m.cue === "W",
            lost: m.failed,
          })),
          key: act.code,
          raw: act.code ? data.night.policies[act.code] : null,
          outcome: act,
        };
      });
      const result = e.measure(now);
      return {
        a,
        holders: holders(before.people),
        next: holders(after.people),
        lights: after.lights,
        end: {
          informed: result.reach,
          correct: result.correct,
          lights: result.lights,
        },
        file: "stories/night.json",
      };
    }
    function door(s) {
      const p = engine.play(s.route);
      const a = people(p.people).map((v, i) => {
        const ref = data.day.morning[s.route][i],
          answers = data.day.conversations[ref];
        return {
          ...v,
          job: "interview",
          key: data.chatKeys[ref],
          raw: answers,
          words: answers[topics[s.step - 1]],
        };
      });
      return {
        a,
        holders: holders(p.people),
        lights: p.lights,
        end: { informed: p.informed, lights: p.lights },
        file: "stories/interviews.json",
      };
    }
    function bird(s) {
      const match = data.plays.find(
        (v) => v.first === s.first && v.arm === s.arm && v.round === s.pair,
      );
      const raw = match.turns[s.step - 1],
        act = raw.decision,
        obs = raw.observation;
      const p = engine.play(obs.route);
      const a = people(p.people);
      const focus = {
        ...home("g"),
        job:
          s.step === 3
            ? "vote"
            : dayEngine.isLog(act.pick)
              ? "deliver"
              : "hang",
        to: s.step === 3 ? "-" : act.pick.toLowerCase(),
        vote: s.step === 3 ? act.pick : null,
        words: [act.line, act.zh],
        key: raw.prompt,
        raw,
      };
      return {
        a,
        focus,
        holders: holders(p.people),
        lights: p.lights,
        end: match.result,
        route: match.route,
        file: "stories/couriers.json",
      };
    }
    const get = { post, week, night, door, bird };
    function frame(s) {
      const view = get[s.part](s);
      const focus = view.focus || view.a.find((a) => a.who === s.who);
      return { ...view, focus, s };
    }
    function save(s) {
      const frames = [];
      for (let step = 1; step <= lengths[s.part]; step++)
        frames.push(frame(change(s, { step })));
      return {
        format: data.version,
        model: data.day.meta.model,
        part: s.part,
        frames,
      };
    }
    return { frame, save, engine };
  }
  // Keep new choices once. Routes point to one occurrence of each choice.
  function jsonl(data) {
    const rows = [],
      seen = new Set();
    const put = (part, ref, who, record, view) =>
      rows.push(
        JSON.stringify({
          part,
          ref,
          who,
          record,
          view,
          model: data.day.meta.model,
        }),
      );
    for (const [r, keys] of Object.entries(data.day.pages)) {
      const route = r.replace("!", "").padEnd(3, "a"),
        step = r.length;
      keys.forEach((v, i) => {
        if (seen.has(v)) return;
        seen.add(v);
        put("post", data.decisionKeys[v], ids[i], data.day.actions[v], {
          route,
          step,
        });
      });
    }
    seen.clear();
    for (const [r, list] of Object.entries(data.day.morning))
      list.forEach((v, i) => {
        if (seen.has(v)) return;
        seen.add(v);
        put("door", data.chatKeys[v], ids[i], data.day.conversations[v], {
          route: r,
        });
      });
    for (const [rep, g] of Object.entries(data.weeks)) {
      for (const [branch, days] of Object.entries({
        shared: g.shared,
        ...g.runs,
      })) {
        for (const day of days)
          for (const e of day) {
            const ref = [rep, branch, e.day, e.id].join("/");
            put(
              "week",
              ref,
              e.id,
              { ...e, zh: data.letters[e.say] },
              { rep, first: branch === "shared" ? "all" : branch, step: e.day },
            );
          }
      }
    }
    for (const [key, x] of Object.entries(data.night.policies))
      put("night", key, key[0], x, { situation: key });
    for (const game of data.plays)
      game.turns.forEach((turn, i) => {
        const { first, round: pair, arm } = game;
        put("bird", [first, pair, arm, i + 1].join("/"), "g", turn, {
          first,
          pair,
          arm,
          step: i + 1,
        });
      });
    return rows.join("\n") + "\n";
  }
  return {
    create,
    films,
    kinds,
    ids,
    topics,
    lengths,
    state,
    hash,
    parse,
    change,
    alternate,
    jsonl,
  };
})();
if (typeof module !== "undefined") module.exports = FestivalArchive;
