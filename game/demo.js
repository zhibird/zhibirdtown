// The projectionist reads clips and full sessions from the same frames.
const TownReplays = (() => {
  "use strict";
  const codec = typeof module !== "undefined" ? require("./cuts.js") : TownCuts;
  const people = [..."abcdef"];
  function library(data) {
    const { takes } = data,
      clips = data.clips.slice();
    const builtIn = clips.length;
    const keys = Object.keys(takes);
    const runs = Object.create(null);
    function restore(key) {
      if (runs[key]) return runs[key];
      const m = takes[key];
      const tape = m.parent
        ? restore(m.parent)
            .slice(0, m.fork + 1)
            .concat(m.frames)
        : m.frames;
      if (tape.length !== m.n + 1) throw Error("Invalid recording.");
      runs[key] = tape;
      return tape;
    }
    keys.forEach(restore);
    function source(key, n) {
      while (takes[key].parent && n <= takes[key].fork) key = takes[key].parent;
      return key;
    }
    function alternates(n) {
      return [
        ...new Set(
          keys.filter((k) => runs[k].length > n).map((k) => source(k, n)),
        ),
      ];
    }
    function line(key, n, who) {
      const frame = runs[key][n];
      if (who === "v")
        return {
          say: frame.visitor.text,
          en: data.notes[frame.visitor.text],
          act: "",
          action: "",
          to: frame.visitor.to,
          job: "letter",
        };
      return frame.choices[who];
    }
    function duration(key, n, who) {
      const a = line(key, n, who);
      const cn = (a.say || a.act).length,
        words = (a.en || a.action).split(/\s+/).length;
      return Math.min(
        11000,
        Math.max(
          3900,
          Math.round((1.25 + Math.max(cn / 6.1, words / 3.6)) * 10) * 100,
        ),
      );
    }
    const schedule = clips.map((c) =>
      c.beats.map(([n, i]) => duration(c.run, n, i)),
    );
    function inspect(key, n, i) {
      const before = runs[key][n - 1],
        now = runs[key][n];
      const who = i === "v" ? now.visitor.to : i;
      const from = before.people[who],
        to = now.people[who];
      const mail = [];
      // Gifts and messages are delivered before the NEXT decision.
      const ordered = before.events
        .slice(before.tick % 6)
        .concat(before.events.slice(0, before.tick % 6));
      for (const e of ordered) {
        if (e.job === "give" && e.ok && e.target === who)
          mail.push({ speaker: e.who, item: e.item, n: n - 1 });
      }
      for (const e of ordered) {
        if (e.heard.includes(who)) mail.push({ speaker: e.who, n: n - 1 });
      }
      if (now.visitor?.to === who) mail.push({ speaker: "v", n });
      const act = line(key, n, i);
      const event = now.events[people.indexOf(who)];
      return {
        who,
        from,
        to,
        mail,
        act,
        event,
        source: source(key, n),
        frame: now,
        company: people.filter(
          (j) => j !== who && before.people[j].site === from.site,
        ),
        same: people.filter((j) => j !== who && now.people[j].site === to.site),
        audience:
          i === "v" ? [who] : act.to === "visitor" ? ["v"] : event.heard,
      };
    }
    function save(key) {
      const m = takes[key],
        original = takes.first.model;
      return {
        version: data.version,
        scenario: "harbor",
        model:
          m.model === original
            ? m.model
            : original +
              " (1–" +
              m.fork +
              ") / " +
              m.model +
              " (" +
              (m.fork + 1) +
              "–" +
              m.n +
              ")",
        turns: runs[key].slice(1).map(({ tick, choices, events, visitor }) => ({
          tick,
          choices,
          events,
          visitor,
        })),
      };
    }
    function footprint(s) {
      const p = inspect(s.run, s.turn, s.who),
        f = runs[s.run][s.turn],
        before = runs[s.run][s.turn - 1],
        i = p.who;
      return {
        run: s.run,
        turn: s.turn,
        source: p.source,
        model: takes[p.source].model,
        resident: i,
        name: data.cast[i].slice(0, 2),
        before: {
          where: p.from.site,
          with_me: p.company,
          carrying: p.from.bag,
          here_on_ground: before.ground[p.from.site],
          inbox: p.mail.map((m) => {
            if (m.item)
              return {
                from: m.speaker,
                text: data.items[m.item][0],
                kind: "gift",
              };
            const x = line(s.run, m.n, m.speaker);
            return {
              from: m.speaker === "v" ? "visitor" : m.speaker,
              kind: people.includes(x.to) ? "private" : x.to,
              text: x.say,
            };
          }),
          energy: p.from.energy,
        },
        choice: f.choices[i],
        event: p.event,
        after: { site: p.to.site, bag: p.to.bag, energy: p.to.energy },
        screenings: f.show,
      };
    }

    function jsonl() {
      const chunks = [];
      for (const key of keys) {
        const m = takes[key];
        for (const f of runs[key].slice(m.fork + 1)) {
          const { tick, visitor, choices, events, day, time } = f;
          chunks.push(
            JSON.stringify({
              version: data.version,
              run: key,
              parent: m.parent,
              fork: m.fork,
              turn: tick + 1,
              tick,
              day,
              time,
              model: m.model,
              visitor,
              choices,
              events,
            }),
          );
        }
      }
      return chunks.join("\n") + "\n";
    }
    function locate(f, item) {
      const installed = item === "bulb" && f.fitted;
      const key = installed ? "machine" : item;
      for (const who of people) {
        const p = f.people[who];
        if (p.bag.includes(key)) return { site: p.site, who, installed };
        if (f.ground[who].includes(key))
          return { site: who, who: null, installed };
      }
      return null;
    }
    // Shots are checked after transfers and fittings. A second person's
    // pocket is never part of the operator's inventory, even in the same shop.
    function gear(f, i) {
      const p = f.people[i];
      return ["film", "machine", "bulb"].filter(
        (k) =>
          !(k === "bulb" && f.fitted) &&
          !p.bag.includes(k) &&
          !f.ground[p.site].includes(k),
      );
    }
    function trail(run, n, item) {
      const tape = runs[run],
        events = [];
      const origin = locate(tape[0], item);
      if (origin) events.push({ n: 0, job: "start", ...origin });
      for (let j = 1; j <= n; j++) {
        const frame = tape[j],
          prev = tape[j - 1];
        // Morning deliveries appear on the ground before the first 07:00
        // decision. Show the arrival before a pickup on that same turn.
        if (j > 1 && frame.time === "07:00" && !locate(tape[j - 2], item)) {
          const found = locate(prev, item);
          if (found) events.push({ n: j, job: "arrive", ...found });
        }
        const follows = item === "bulb" && prev.fitted;
        const key = follows ? "machine" : item;
        for (const e of frame.events) {
          if (e.ok && e.item === key && ["take", "give", "put"].includes(e.job))
            events.push({
              n: j,
              job: e.job,
              who: e.who,
              target: e.target,
              site: e.site,
              installed: follows,
            });
        }
        if (
          (item === "machine" || item === "bulb") &&
          frame.fitted &&
          !prev.fitted
        ) {
          const e = frame.events.find((v) => v.job === "fit" && v.ok);
          events.push({ n: j, job: "fit", who: e.who, site: e.site });
        }
      }
      return events;
    }
    function edit(value) {
      const decoded = codec.decode(value, runs);
      if (!decoded) return -1;
      const cut = codec.metadata(decoded, data, runs);
      clips[builtIn] = cut;
      schedule[builtIn] = cut.beats.map(([n, i]) => duration(cut.run, n, i));
      return builtIn;
    }
    function parse(hash, defaultZh) {
      const q = new URLSearchParams(hash.replace(/^#/, ""));
      const full = keys.includes(q.get("run"));
      const custom = !full && q.has("mix") ? edit(q.get("mix")) : -1;
      const clip =
        custom >= 0
          ? custom
          : Math.max(
              0,
              data.clips.findIndex((c) => c.slug === q.get("clip")),
            );
      const c = clips[clip];
      const pick = (arg, max) =>
        /^[1-9]\d{0,5}$/.test(q.get(arg) || "")
          ? Math.min(Number(q.get(arg)), max)
          : 1;
      const beat = pick("beat", c.beats.length) - 1;
      const run = full ? q.get("run") : c.run;
      const turn = full ? pick("turn", takes[run].n) : c.beats[beat][0];
      const who = full
        ? people.includes(q.get("who"))
          ? q.get("who")
          : "b"
        : c.beats[beat][1];
      const panel =
        q.get("panel") === "props"
          ? "props"
          : q.get("panel") === "compare"
            ? "compare"
            : q.get("panel") === "trace" || (full && q.get("panel") !== "list")
              ? "trace"
              : "list";
      return {
        full,
        run,
        clip,
        beat,
        turn,
        who,
        panel,
        calendar: q.get("view") === "day",
        item:
          panel === "props" && Object.hasOwn(data.items, q.get("item"))
            ? q.get("item")
            : "film",
        zh: q.has("lang") ? q.get("lang") === "zh" : defaultZh,
      };
    }
    function hash(s) {
      const q = new URLSearchParams({ lang: s.zh ? "zh" : "en" });
      if (s.full) {
        q.set("run", s.run);
        q.set("turn", s.turn);
        q.set("who", s.who);
        if (s.panel !== "trace") q.set("panel", s.panel);
      } else {
        const scene = clips[s.clip];
        if (s.clip === builtIn)
          q.set("mix", codec.encode(scene.run, scene.beats));
        else q.set("clip", scene.slug);
        q.set("beat", s.beat + 1);
        if (s.panel !== "list") q.set("panel", s.panel);
      }
      if (s.panel === "props") q.set("item", s.item || "film");
      if (s.calendar) q.set("view", "day");
      return "#" + q.toString();
    }
    return {
      takes,
      clips,
      keys,
      runs,
      source,
      alternates,
      line,
      inspect,
      duration,
      schedule,
      edit,
      locate,
      gear,
      trail,
      parse,
      hash,
      save,
      footprint,
      jsonl,
    };
  }
  return { library, people };
})();
if (typeof module !== "undefined") module.exports = TownReplays;

function mountDemo() {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const data = JSON.parse($("archive").textContent);
  const lib = TownReplays.library(data),
    ids = TownReplays.people;
  const { clips, takes, runs, schedule } = lib;
  const autoZh = navigator.language.startsWith("zh");
  let s = lib.parse(location.hash, autoZh);
  const t = (cn, en) => (s.zh ? cn : en),
    loc = (pair) => pair[+!s.zh],
    idx = (i) => ids.indexOf(i);
  const name = (i) => (i === "v" ? t("访客", "Visitor") : data.cast[i][+!s.zh]);
  const place = (i) => data.cast[i][4 + Number(!s.zh)];
  const role = (i) => data.cast[i][2 + Number(!s.zh)];
  const prop = (k) => loc(data.items[k]);
  const names = (sequence) => sequence.map(name).join(t("、", ", "));
  const list = (bag) =>
    bag.map(prop).join(t("、", ", ")) || t("空手", "Nothing");
  const lineText = (a) => (s.zh ? a.say : a.en);
  const actionText = (a) => (s.zh ? a.act : a.action);
  const active = () => runs[s.run][s.turn];
  const pack = () => lib.inspect(s.run, s.turn, s.who);
  const day = (f) =>
    ["00:00", "03:00"].includes(f.time)
      ? t("第 " + f.day + " 晚", "Night " + f.day)
      : t("第 " + f.day + " 天", "Day " + f.day);
  const stamp = (f) => day(f) + " · " + f.time;
  const format = (n) => n.toLocaleString("en-US");
  const digits = (n) => String(n).padStart(2, "0");
  const clock = (ms) => {
    const z = Math.ceil(ms / 1000);
    return Math.floor(z / 60) + ":" + digits(z % 60);
  };
  const total = (a) => a.reduce((x, y) => x + y, 0);
  const language = () => (s.zh ? "zh" : "en");
  const escapes = {
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&#39;",
    '"': "&quot;",
  };
  const esc = (str) => String(str ?? "").replace(/[<>&'"]/g, (v) => escapes[v]);
  const press = (b) => 'aria-pressed="' + !!b + '"';
  const btn = (cmd, content, cls = "", extra = "") =>
    '<button type="button" class="' +
    cls +
    '" data-do="' +
    esc(cmd) +
    '" ' +
    extra +
    ">" +
    content +
    "</button>";
  const art = (i, size = "") =>
    '<canvas class="mini ' +
    size +
    '" width="28" height="34" data-actor="' +
    i +
    '" aria-hidden="true"></canvas>';
  const link = (url, label) =>
    '<a href="' + esc(url) + '">' + esc(label) + "</a>";
  const repo = "https://github.com/zhibird/zhibirdtown";
  const demo = "https://zhibird.github.io/zhibirdtown/demo.html";

  const paths = {
    play: "M7 4.5 20 12 7 19.5Z",
    pause: "M8 5v14M16 5v14",
    previous: "M17 5 9 12l8 7M5 5v14",
    next: "M7 5l8 7-8 7M19 5v14",
    link: "M9 15l6-6M10 6l2-2a5.65 5.65 0 018 8l-2 2M14 18l-2 2a5.65 5.65 0 01-8-8l2-2",
    arrow: "M4 12h16m-7-7 7 7-7 7",
    reply:
      "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4.5 5a2.5 2.5 0 1 1 4.2 1.8L12 12v.5m0 2h.1",
    download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    rewind: "M5 5v6h6M5 11a8 8 0 118 9",
    film: "M19 12a8 8 0 1 0-8 8h10M11 7v1m0 8v1M6 12h1m8 0h1m-5 0h.1",
    machine:
      "M3 10h13v9H3zM16 13l5-2v7l-5-2M9 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm7 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 21v-2m7 2v-2",
    bulb: "M9 16c-.2-3-4-3.2-3-8a6 6 0 0 1 12 0c1 4.8-2.8 5-3 8Zm0 3h6m-5 3h4",
    calendar: "M4 6h16v15H4zM8 3v5m8-5v5M4 11h16m-11 4h2m3 0h2",
    cut: "M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 8l12 11M8 16 20 5",
    pin: "M12 22c-4-5-8-9-8-13a8 8 0 1 1 16 0c0 4-4 8-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    eye: "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 11-6 0 3 3 0 116 0",
  };
  const icon = (k) =>
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="' +
    (k === "play" ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="' +
    (k === "pause" ? 3 : 2) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[k] +
    '"/></svg>';
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let playing = false,
    elapsed = 0,
    rate = 1,
    last = 0,
    changedAt = -1,
    walking = false,
    drawAt = 0;
  let lastClip = { clip: s.clip, beat: s.beat },
    continuous = false;
  const currentIndex = () => (s.full ? s.turn - 1 : s.beat);
  const length = () => (s.full ? takes[s.run].n : clips[s.clip].beats.length);
  const duration = () =>
    s.full ? lib.duration(s.run, s.turn, s.who) : schedule[s.clip][s.beat];
  const atEnd = () => currentIndex() === length() - 1 && elapsed >= duration();
  function remember() {
    try {
      history.replaceState(null, "", lib.hash(s));
    } catch {}
  }
  function face(canvas, i) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 28, 34);
    if (i === "v") HarborScene.mail(ctx, 13, 17, 1.35, false);
    else TownArt.actor(ctx, idx(i), 14, 30);
  }
  function faces(root) {
    root
      .querySelectorAll("[data-actor]")
      .forEach((x) => face(x, x.dataset.actor));
  }
  function direct(r, n, i) {
    return {
      full: true,
      run: r,
      turn: n,
      who: i === "v" ? runs[r][n].visitor.to : i,
      panel: "trace",
      calendar: s.calendar,
      item: s.item,
      zh: s.zh,
      clip: 0,
      beat: 0,
    };
  }
  function delivery(hit) {
    const { act: a, audience } = hit;
    if (s.who === "v") return t("写给", "to ") + name(a.to);
    if (a.to === "town") return t("写在公告板上", "Noticeboard");
    if (a.to === "visitor") return t("回复访客", "To the visitor");
    if (ids.includes(a.to)) return t("写给", "To ") + name(a.to);
    if (a.to === "here")
      return audience.length
        ? t("对" + names(audience) + "说", "To " + names(audience))
        : t("说了句没人听见的话", "Nobody heard this");
    return t("没说话", "Silent");
  }
  function outcome(hit, actor = false) {
    const e = hit.event,
      at = place(hit.to.site);
    if (!actor && s.who === "v")
      return t(
        "只有" + name(hit.who) + "收到了这张纸条。",
        "Only " + name(hit.who) + " received the note.",
      );
    if (!e.ok) {
      const reason = {
        miss: () =>
          t(
            "没碰到" + name(e.target) + "，" + prop(e.item) + "还在手里。",
            "Missed " +
              name(e.target) +
              ". Still carrying the " +
              prop(e.item) +
              ".",
          ),
        gone: () =>
          t(
            at + "没有可捡的" + prop(e.item) + "。",
            "No " +
              prop(e.item) +
              " to pick up at the " +
              at.toLowerCase() +
              ".",
          ),
        no_machine: () => t("这里没有放映机。", "No projector here."),
        no_bulb: () => t("少了灯泡。", "No bulb here."),
        already: () => t("灯泡已经装好了。", "A bulb was already fitted."),
        missing: () =>
          t(
            "还缺" + e.missing.map(prop).join("、") + "，电影没放成。",
            "Still missing: " + e.missing.map(prop).join(", ") + ".",
          ),
        rain: () => t("露天下雨，没法放电影。", "Rain stopped the screening."),
        running: () => t("这里已经在放片了。", "The film was already on."),
      };
      return reason[e.reason]?.() || t("没办成。", "Didn’t work out.");
    }
    if (e.job === "show" && hit.frame.show[0].audience.length === 1)
      return t(
        "电影开场了。" + at + "里只有" + name(e.who) + "一个人。",
        "The film started. " +
          name(e.who) +
          " was alone at the " +
          at.toLowerCase() +
          ".",
      );
    if (e.job === "show")
      return t(
        "开场了。在场的有" + names(hit.frame.show[0].audience) + "。",
        "Screening at the " +
          at.toLowerCase() +
          " with " +
          names(hit.frame.show[0].audience) +
          ".",
      );
    if (e.job === "fit")
      return t("灯泡拧进去了。", "The bulb is now in the projector.");
    if (e.job === "give")
      return t(
        name(e.target) + "收到了" + prop(e.item) + "。",
        name(e.target) + " received the " + prop(e.item) + ".",
      );
    if (e.job === "take")
      return t(
        "拿到了" + prop(e.item) + "。",
        "Picked up the " + prop(e.item) + ".",
      );
    if (e.job === "put")
      return t(
        prop(e.item) + "留在了" + at + "。",
        "Left the " + prop(e.item) + " at the " + at.toLowerCase() + ".",
      );
    if (hit.act.to === "here" && !hit.audience.length)
      return t("话说出口时，身边已经没人了。", "Nobody was there to hear it.");
    if (hit.act.to === "-" && e.job === "rest")
      return t(
        "体力回到了 " + hit.to.energy + "/6。",
        "Energy is back to " + hit.to.energy + "/6.",
      );
    return "";
  }
  function transcript(hit) {
    const a = hit.act;
    $("byline").innerHTML =
      "<b>" + name(s.who) + "</b> <span>" + esc(delivery(hit)) + "</span>";
    $("speech").textContent = lineText(a) || actionText(a);
    $("gesture").textContent = lineText(a) ? actionText(a) : "";
    face($("portrait"), s.who);
    const f = active(),
      meta = takes[hit.source];
    $("clock").textContent = stamp(f);
    const jump =
      !s.full && s.beat ? f.tick + 1 - clips[s.clip].beats[s.beat - 1][0] : 1;
    $("jumpBadge").hidden = jump === 1;
    $("jumpBadge").textContent =
      jump === 0
        ? t("同一轮", "Same turn")
        : t("跳过 " + (jump - 1) + " 轮", jump + " turns later");
    const card = outcome(hit);
    const showEffect =
      s.who !== "v" &&
      (!hit.event.ok ||
        hit.event.job === "show" ||
        (hit.act.to === "here" && !hit.audience.length));
    $("effect").hidden = !showEffect;
    $("effect").textContent = showEffect ? card : "";
    $("effect").classList.toggle(
      "worked",
      hit.event.ok && hit.event.job === "show",
    );
    const detail =
      (!showEffect && card) ||
      t(
        "第 " + s.turn + " 轮 · " + name(hit.who) + "在" + place(hit.to.site),
        "Turn " +
          s.turn +
          " · " +
          name(hit.who) +
          " at the " +
          place(hit.to.site).toLowerCase(),
      );
    $("annotation").innerHTML =
      "<b>" +
      esc(meta.engine + " · " + meta.model) +
      "</b>" +
      "<span>" +
      esc(detail) +
      "</span>";
    $("cutOpen").innerHTML = icon("cut") + t("剪一段", "Make a clip");
    $("check").innerHTML = icon("eye") + t("看这一轮", "Inspect turn");
  }

  function reelList() {
    return (
      '<div id="episodes">' +
      clips
        .map((c, j) => {
          const meta = takes[c.run],
            selected = !s.full && j === s.clip;
          const badge =
            c.slug === "custom"
              ? t("自选", "Your cut")
              : meta.engine === "MLX"
                ? t("本机", "Local")
                : meta.summary.visitors
                  ? t(
                      meta.summary.visitors + " 张纸条",
                      meta.summary.visitors === 1 ? "One note" : "Two notes",
                    )
                  : t("无人插话", "No visitor");
          return btn(
            "clip:" + j,
            '<span class="serial">' +
              (c.slug === "custom" ? icon("cut") : digits(j + 1)) +
              '</span><span class="couple">' +
              art(c.pair[0]) +
              art(c.pair[1]) +
              '</span><span class="itemTitle">' +
              "<b>" +
              esc(loc(c.name)) +
              "</b><small>" +
              badge +
              "<i> / </i>" +
              clock(total(schedule[j])) +
              "</small></span>" +
              (selected
                ? '<span class="wave" aria-hidden="true"><i></i><i></i><i></i></span>'
                : ""),
            "episode",
            press(selected),
          );
        })
        .join("") +
      '</div><label class="autoplay"><input type="checkbox" id="continuous" ' +
      (continuous ? "checked" : "") +
      ">" +
      t("播完自动放下一段", "Play the next scene automatically") +
      "</label>"
    );
  }
  function quote(r, n, i, prefix) {
    const frame = runs[r][n],
      a = lib.line(r, n, i);
    return btn(
      "visit:" + r + ":" + n + ":" + i,
      "<small>" +
        esc(prefix) +
        " · " +
        name(i) +
        " · " +
        frame.time +
        " " +
        icon("arrow") +
        "</small><span>" +
        esc(lineText(a) || actionText(a)) +
        "</span>",
      "quote",
    );
  }
  function trace(h) {
    const n = s.turn,
      r = s.run,
      prev = runs[r][n - 1],
      w = h.who,
      act = active().choices[w],
      evt = h.event;
    const job = {
      do: t("日常活动", "Everyday activity"),
      eat: t("吃东西", "Eat"),
      rest: t("歇一会儿", "Rest"),
      give: t("交出", "Give"),
      take: t("捡起", "Pick up"),
      put: t("留下", "Put down"),
      fit: t("装灯泡", "Fit the bulb"),
      show: t("放电影", "Show the film"),
    }[evt.job];
    const row = (key, val) =>
      '<div class="row"><small>' +
      esc(key) +
      "</small><span>" +
      esc(val) +
      "</span></div>";
    const liveStep =
      s.who === "v"
        ? {
            ...h,
            act,
            event: evt,
            audience: act.to === "visitor" ? ["v"] : evt.heard,
          }
        : h;
    const effective = outcome(liveStep, true);
    const hasMail = h.mail
      .map((m) => {
        if (m.item)
          return (
            '<div class="enclosure">' +
            name(m.speaker) +
            t("送来", " gave " + name(w) + " the ") +
            prop(m.item) +
            "</div>"
          );
        return quote(
          r,
          m.n,
          m.speaker,
          m.speaker === "v"
            ? t("这轮的纸条", "Visitor note")
            : t("上轮收到", "Received"),
        );
      })
      .join("");
    const others = ids
      .map((i) =>
        btn(
          "face:" + i,
          art(i) + "<span>" + name(i) + "</span>",
          "who",
          press(i === w),
        ),
      )
      .join("");
    const lastAt = place(h.from.site),
      nowAt = place(h.to.site);
    const decision = job + (evt.item !== "-" ? " · " + prop(evt.item) : "");
    const heading = (k, str) => "<h3><i>" + k + "</i>" + str + "</h3>";
    let follow = "";
    if (
      n < takes[r].n &&
      s.who !== "v" &&
      h.audience.some((i) => ids.includes(i))
    ) {
      follow =
        heading("4", t("听见以后", "On the next turn")) +
        h.audience
          .filter((i) => ids.includes(i))
          .map((i) => quote(r, n + 1, i, t("下一轮", "Next turn")))
          .join("");
    }
    return (
      '<div class="people">' +
      others +
      '</div><div class="analysis">' +
      "<strong>" +
      name(w) +
      " · " +
      role(w) +
      "</strong><small>" +
      stamp(h.frame) +
      " · " +
      t("第 " + n + " 轮", "Turn " + n) +
      "</small>" +
      heading("1", t("做决定之前", "Before the move")) +
      row(t("人在", "At"), lastAt) +
      row(
        t("身边有", "With"),
        names(h.company) || t("没有别人", "Nobody else"),
      ) +
      row(t("手里有", "Carrying"), list(h.from.bag)) +
      (prev.ground[h.from.site].length
        ? row(t("在地上", "On the ground"), list(prev.ground[h.from.site]))
        : "") +
      (hasMail ||
        '<p class="quiet">' +
          t("没收到新消息。", "No new messages.") +
          "</p>") +
      heading("2", t("自己选了什么", "What they chose")) +
      row(t("去哪里", "Destination"), nowAt) +
      row(t("做什么", "Action"), decision) +
      (evt.job === "give"
        ? row(t("东西递给谁", "Gift for"), name(evt.target))
        : "") +
      (ids.includes(act.to)
        ? row(t("纸条写给谁", "Note for"), name(act.to))
        : "") +
      "<p>" +
      esc(actionText(act)) +
      "</p>" +
      (s.who === "v" && lineText(act)
        ? "<p>“" + esc(lineText(act)) + "”</p>"
        : "") +
      '<div class="journal" lang="zh-CN"><small lang="' +
      language() +
      '">' +
      esc(
        t(
          name(w) + "在动身前写的日记",
          name(w) + "’s diary before moving · Chinese",
        ),
      ) +
      "</small>" +
      esc(act.diary) +
      "</div>" +
      heading("3", t("走完这一轮", "After everyone moved")) +
      row(
        t("在场的其他人", "Also there"),
        names(h.same) || t("没有别人", "Nobody else"),
      ) +
      row(t("手里有", "Carrying"), list(h.to.bag)) +
      row(t("体力", "Energy"), h.from.energy + " → " + h.to.energy) +
      (lineText(act)
        ? row(
            ids.includes(act.to)
              ? t("收到了纸条", "Note delivered to")
              : t("谁收到了", "Reached"),
            names(liveStep.audience) || t("没有人", "Nobody"),
          )
        : "") +
      (effective ? '<p class="receipt">' + esc(effective) + "</p>" : "") +
      (["give", "put", "take", "fit", "show"].includes(evt.job)
        ? btn(
            "item:" +
              (evt.item !== "-"
                ? evt.item
                : evt.job === "fit"
                  ? "bulb"
                  : evt.missing?.[0] || "machine"),
            t("查道具在哪儿", "Find the props") + icon("arrow"),
            "propLookup",
          )
        : "") +
      follow +
      '<div class="sourceRow">' +
      btn("raw", t("看原始记录", "View JSON")) +
      btn("download:" + r, t("下载这局", "Download run")) +
      "</div>" +
      "</div>"
    );
  }
  function beside(h) {
    const focus = h.who;
    const order = [
      h.source,
      ...(h.source === "note" ? ["movie", "lamp"] : [takes[h.source].parent]),
      ...lib.keys,
    ];
    const cards = lib
      .alternates(s.turn)
      .sort((x, y) => order.indexOf(x) - order.indexOf(y));
    const picks = [
      ["lamp", 30, "e", t("露在哪儿装灯泡？", "Where did Rue fit the bulb?")],
      [
        "movie",
        67,
        "c",
        t("下午一点，游泳还是放电影？", "At one, a swim or a screening?"),
      ],
    ];
    if (takes.morning && takes.local)
      picks.unshift([
        "morning",
        93,
        "d",
        t("第四天早上，船长在做什么？", "What did Sol do on day four?"),
      ]);
    const options =
      '<div class="pairJumps">' +
      picks
        .map(([r, n, i, title]) =>
          btn("match:" + r + ":" + n + ":" + i, title + icon("arrow")),
        )
        .join("") +
      "</div>";
    const faces = ids
      .map((i) =>
        btn(
          "match:" + s.run + ":" + s.turn + ":" + i,
          art(i) + "<span>" + name(i) + "</span>",
          "who",
          press(i === focus),
        ),
      )
      .join("");
    let body = "";
    if (cards.length < 2) {
      body =
        '<p class="quiet">' +
        (s.turn <= 18
          ? t(
              "第一晚的记录只跑了一次。从第二天早上七点开始，他们有了不同的选择。",
              "The first evening is shared. The stories diverge at seven the next morning.",
            )
          : t(
              "这一刻只有一份记录。可以回到下面两个时刻对照。",
              "Only one recording covers this turn. Try an earlier moment below.",
            )) +
        "</p>";
    } else {
      const note = t(
        "点一张，去看那一局。",
        "Choose a card to switch recordings.",
      );
      body =
        '<p class="quiet">' +
        note +
        "</p>" +
        cards
          .map((k) => {
            const z = lib.inspect(k, s.turn, focus),
              m = takes[k],
              a = z.act;
            const result = outcome(z, true),
              action = actionText(a);
            const use = k === h.source;
            return btn(
              "match:" + k + ":" + s.turn + ":" + focus,
              '<div class="row"><b>' +
                esc(loc(m.name)) +
                "</b><small>" +
                place(z.to.site) +
                "</small></div>" +
                "<p>" +
                esc(lineText(a) || action) +
                "</p>" +
                (lineText(a)
                  ? '<div class="detail">' + esc(action) + "</div>"
                  : "") +
                (result
                  ? '<div class="outcome">' + esc(result) + "</div>"
                  : "") +
                '<div class="detail">' +
                t("手里 · ", "Carrying · ") +
                esc(list(z.to.bag)) +
                "</div>",
              "compareCard",
              press(use),
            );
          })
          .join("");
    }
    return (
      '<div class="people">' +
      faces +
      '</div><div class="analysis"><strong>' +
      name(focus) +
      " · " +
      stamp(active()) +
      "</strong>" +
      body +
      options +
      '<p class="quiet">' +
      t(
        "共用的开局只显示一次。每次重跑都会重新问模型，灯泡那局还加了安装动作。",
        "A shared turn appears once. Each continuation asks the model afresh. The workshop run also added a bulb-fitting action.",
      ) +
      "</p></div>"
    );
  }

  function props(h) {
    const f = h.frame,
      w = h.who,
      item = s.item,
      located = lib.locate(f, item);
    const gear = ["film", "machine", "bulb"];
    const what = (a) =>
      s.zh
        ? a.map(prop).join("、")
        : new Intl.ListFormat("en").format(a.map((k) => "the " + prop(k)));
    const missing = lib.gear(f, w);
    const owner = (info) =>
      !info
        ? t("还没出现", "Not in town yet")
        : info.who
          ? t(name(info.who) + "拿着", "With " + name(info.who))
          : t(
              "在" + place(info.site) + "地上",
              "At the " + place(info.site).toLowerCase(),
            );
    const chips = gear
      .map((k) => {
        const info = lib.locate(f, k);
        const note =
          k === "bulb" && info.installed
            ? t("已经装好", "Fitted")
            : owner(info);
        return btn(
          "item:" + k,
          icon(k) +
            "<b>" +
            esc(prop(k)) +
            "</b><small>" +
            esc(note) +
            "</small>",
          "gear",
          press(item === k),
        );
      })
      .join("");
    const chooser =
      '<label class="propSelect">' +
      t("找道具", "Find a prop") +
      '<select id="propList">' +
      Object.keys(data.items)
        .map(
          (k) =>
            '<option value="' +
            k +
            '"' +
            (item === k ? " selected" : "") +
            ">" +
            esc(prop(k)) +
            "</option>",
        )
        .join("") +
      "</select></label>";
    const card = located
      ? '<div class="holder">' +
        (located.who ? art(located.who) : icon("pin")) +
        "<div><b>" +
        esc(prop(item)) +
        " · " +
        esc(owner(located)) +
        "</b><small>" +
        esc(place(located.site) + " · " + stamp(f)) +
        "</small></div></div>"
      : "";
    let note = "";
    if (located && located.installed)
      note = t("灯泡装在放映机里。", "The bulb travels inside the projector.");
    if (
      located &&
      located.who &&
      located.who !== w &&
      located.site === h.to.site &&
      !located.installed
    )
      note = t(
        name(w) +
          "和" +
          name(located.who) +
          "都在" +
          place(h.to.site) +
          "。要用这件东西，" +
          name(w) +
          "得等" +
          name(located.who) +
          "递过来，或放在地上。",
        name(w) +
          " is here too. " +
          name(located.who) +
          " would need to hand over the " +
          prop(item) +
          " or put it down for " +
          name(w) +
          " to use it.",
      );
    const text = (e) => {
      const person = e.who ? name(e.who) : "";
      const thing = prop(e.installed ? "machine" : item);
      if (e.job === "start")
        return t(
          person + "带着" + thing + "。",
          person + " had the " + thing + ".",
        );
      if (e.job === "arrive")
        return t(
          place(e.site) + "多了" + thing + "。",
          "The " + thing + " appeared here.",
        );
      if (e.job === "fit")
        return t(person + "把灯泡拧进放映机。", person + " fitted the bulb.");
      if (e.job === "give")
        return t(
          person + "把" + thing + "递给了" + name(e.target) + "。",
          person + " handed the " + thing + " to " + name(e.target) + ".",
        );
      if (e.job === "put")
        return t(
          person + "放下了" + thing + "。",
          person + " put the " + thing + " down.",
        );
      return t(
        person + "拿起了" + thing + "。",
        person + " picked up the " + thing + ".",
      );
    };
    const line = (e) => {
      const marker = e.n ? stamp(runs[s.run][e.n]) : t("开场", "At the start");
      const details =
        "<small>" +
        esc(marker + " · " + place(e.site)) +
        (e.who && e.n ? icon("arrow") : "") +
        "</small><span>" +
        esc(text(e)) +
        "</span>";
      return e.who && e.n
        ? btn("path:" + s.run + ":" + e.n + ":" + e.who, details, "quote")
        : '<div class="quote origin">' + details + "</div>";
    };
    const events = lib.trail(s.run, s.turn, item);
    const result = missing.length
      ? t(
          name(w) + "要是现在放电影，还缺" + what(missing) + "。",
          name(w) + " still needs " + what(missing) + " to show the film.",
        )
      : t(
          name(w) + "放电影的东西都齐了。",
          name(w) + " has all three items for a screening.",
        );
    const short = !located
      ? t(
          prop(item) + "还没出现。",
          "The " + prop(item) + " hasn’t appeared yet.",
        )
      : t("天亮时送到。", "Arrives at daybreak.");
    return (
      '<div class="props"><div class="gears">' +
      chips +
      '</div><div class="analysis">' +
      (gear.includes(item)
        ? '<p class="receipt">' + esc(result) + "</p>"
        : "") +
      chooser +
      card +
      (note ? "<p>" + esc(note) + "</p>" : "") +
      "<h3>" +
      esc(t("到这一轮为止", "So far")) +
      "</h3>" +
      (events.length
        ? events.reverse().map(line).join("")
        : "<p>" + esc(short) + "</p>") +
      "</div></div>"
    );
  }

  function renderDrawer() {
    const item = $("drawer");
    $("tabs").innerHTML =
      btn("list", t("选集", "Scenes"), "", press(s.panel === "list")) +
      btn("trace", t("这一轮", "Turn"), "", press(s.panel === "trace")) +
      btn("compare", t("同一刻", "Compare"), "", press(s.panel === "compare")) +
      btn("props", t("道具", "Props"), "", press(s.panel === "props"));
    item.innerHTML =
      s.panel === "list"
        ? reelList()
        : s.panel === "compare"
          ? beside(pack())
          : s.panel === "props"
            ? props(pack())
            : trace(pack());
    item.scrollTop = 0;
    if ($("propList"))
      $("propList").onchange = (e) => {
        cmd("item:" + e.target.value);
        $("propList").focus({ preventScroll: true });
      };
    if ($("continuous"))
      $("continuous").onchange = (e) => (continuous = e.target.checked);
    faces(item);
    if (!s.full && s.panel === "list") {
      const curr = item.querySelector('[aria-pressed="true"]');
      if (curr)
        item.scrollTop = Math.max(
          0,
          curr.getBoundingClientRect().bottom -
            item.getBoundingClientRect().bottom +
            15,
        );
    }
  }
  const renderDays = HarborDays.renderer({
    data,
    lib,
    t,
    loc,
    art,
    faces,
    stamp,
    name,
    place,
    esc,
    btn,
    press,
    icon,
  });
  function chooseMoment(run, n, i) {
    pause();
    s = { ...direct(run, n, i), calendar: true };
    elapsed = 0;
    walking = false;
    program();
  }
  function program() {
    const m = takes[s.run],
      c = clips[s.clip],
      hit = pack();
    document.documentElement.lang = t("zh-CN", "en");
    document.title =
      (s.full ? loc(m.name) : loc(c.name)) +
      t(" · 知鸟镇实机演示", " · zhibirdtown replays");
    $("meta").textContent = s.full
      ? t(
          "整局回放 · " + s.turn + " / " + m.n + " 轮",
          "Full run · Turn " + s.turn + " of " + m.n,
        )
      : c.slug === "custom"
        ? t("自选片段", "Custom cut") + " · " + loc(m.name)
        : t("片段 ", "Scene ") +
          digits(s.clip + 1) +
          " / " +
          digits(data.clips.length) +
          "    ·    " +
          loc(m.name);
    $("title").textContent = s.full ? loc(m.name) : loc(c.name);
    $("deck").textContent = s.full
      ? t(
          "点地图上的名字换人。拖动时间条，看看这一局里他们各自去了哪儿。",
          "Pick a name on the map. Drag the timeline to follow that person through the town.",
        )
      : loc(c.blurb);
    $("edition").textContent = t("灯节回放 ↗", "Festival replays ↗");
    $("edition").href = "archive.html#lang=" + language() + "&film=post";
    $("dataLink").textContent = t("对局记录", "Recordings");
    $("doc").textContent = t("读懂游戏记录 ↗", "Read the data guide ↗");
    $("openTown").textContent = t("自己开局", "Play live");
    $("lang").textContent = t("EN", "中文");
    $("brand").href = "index.html#lang=" + language();
    $("share").innerHTML = icon("link") + t("分享这一幕", "Share scene");
    $("harbor").setAttribute(
      "aria-label",
      t(
        "花楸港。点名字跟着一个人。",
        "Port Rowan. Select a name to follow a resident.",
      ),
    );
    $("labels").innerHTML = ids
      .map((i) =>
        btn(
          "face:" + i,
          name(i),
          "marker",
          press(i === hit.who) +
            ' aria-label="' +
            esc(
              t("跟着", "Follow ") +
                name(i) +
                " · " +
                place(active().people[i].site),
            ) +
            '"',
        ),
      )
      .join("");
    transcript(hit);
    guessing.button();
    renderDrawer();
    controls();
    renderDays(s, chooseMoment);
    remember();
    draw(performance.now());
  }
  const takeIntro = (k) => {
    const m = takes[k];
    if (!m.parent)
      return t(
        "开场是第一天下午四点。",
        "Starts at four on the first afternoon.",
      );
    const next = runs[k][m.fork + 1];
    return (
      t(
        "从「" + loc(takes[m.parent].name) + "」第 " + m.fork + " 轮继续。",
        "Continues after turn " +
          m.fork +
          " of “" +
          loc(takes[m.parent].name) +
          "”.",
      ) +
      " " +
      stamp(next)
    );
  };
  function shelf() {
    const liveCount = lib.keys
      .filter((k) => takes[k].engine === "OpenAI API")
      .reduce((n, k) => n + takes[k].summary.calls, 0);
    const localCount = lib.keys
      .filter((k) => takes[k].engine === "MLX")
      .reduce((n, k) => n + takes[k].summary.calls, 0);
    $("shelfTop").innerHTML =
      '<div><div class="overline">' +
      t("原始存档", "Recordings") +
      "</div><h2>" +
      t("从任意一轮看起", "Pick a recording") +
      "</h2></div><p>" +
      t(
        "六个人一轮各选一次。共 " +
          format(liveCount) +
          " 次 API 决策" +
          (localCount ? "，另有 " + format(localCount) + " 次本机决策" : "") +
          "。相同的开局只算一次。",
        "Six choices per turn. " +
          format(liveCount) +
          " API choices" +
          (localCount ? " and " + format(localCount) + " local choices" : "") +
          ". Shared openings count once.",
      ) +
      "</p>";
    $("takes").innerHTML = lib.keys
      .map((k, j) => {
        const m = takes[k],
          stats = m.summary,
          begin = m.fork + 1,
          v = stats.visitors;
        const keyActor = clips.find((c) => c.run === k)?.pair[0] || "b";
        return (
          '<article class="take"><div class="recordName"><small>' +
          digits(j + 1) +
          "</small><div><h3>" +
          esc(loc(m.name)) +
          "</h3><p>" +
          esc(takeIntro(k)) +
          "</p></div></div>" +
          '<div class="recordData"><b>' +
          esc(m.model) +
          "</b><p>" +
          t(
            "新增 " +
              (m.n - m.fork) +
              " 轮 · " +
              (v ? v + " 张访客纸条" : "无人插话"),
            m.n -
              m.fork +
              " new turns · " +
              v +
              " visitor note" +
              (v === 1 ? "" : "s"),
          ) +
          "</p></div>" +
          '<div class="actions">' +
          btn(
            "visit:" + k + ":" + begin + ":" + keyActor,
            icon("play") + t("从这里看", "Watch"),
            "playTake",
          ) +
          btn("receipt:" + k, t("数据", "Data"), "smallBtn") +
          btn(
            "download:" + k,
            icon("download") + "JSON",
            "smallBtn",
            'aria-label="' +
              esc(t("下载", "Download ") + loc(m.name) + " JSON") +
              '"',
          ) +
          "</div></article>"
        );
      })
      .join("");
    $("bundle").innerHTML =
      "<p>" +
      t(
        "回放免费。ZIP 里有整局存档、每天的统计表、片单、字幕和一个 Python 示例。要统计所有对局，JSONL 里已经去掉了重复的开局。",
        "Replay for free. The ZIP has full saves, daily counts, cut lists, subtitles and a Python example. The JSONL counts each shared turn once.",
      ) +
      "</p>" +
      btn("kit", icon("download") + t("对局素材 · ZIP", "Replay kit · ZIP")) +
      btn(
        "collection",
        icon("download") + t("全部对局 · JSONL", "All turns · JSONL"),
      ) +
      link(
        repo +
          "/blob/main/docs/FIFTEEN-DAYS.md" +
          (s.zh ? "" : "#fifteen-days-at-the-harbor"),
        t("第十五天的故事 ↗", "Through day 15 ↗"),
      ) +
      link(
        "archive.html#lang=" + language() + "&film=post",
        t("灯节前的五份记录 ↗", "Letters before the festival ↗"),
      ) +
      link("docs/song.mp4", t("49 秒竖屏 ↗", "49s portrait film ↗")) +
      link("docs/premiere.mp4", t("46 秒放映日记 ↗", "46s movie diary ↗")) +
      link("docs/harbor.mp4", t("87 秒横屏 ↗", "87s film ↗")) +
      link(repo + "/blob/main/docs/DEMO.md", t("数据说明 ↗", "Data guide ↗"));
    const other = [
      [
        "index.html#lang=" + language() + "&r=bdd&paper=C&level=2&flip=2",
        t("寄重的两封信", "Two letters to the same door"),
        t(
          "周五帮船长挂灯，为什么反而多一个人拿到表？",
          "How did hanging a lantern get a weather log to Pip?",
        ),
        "a",
      ],
      [
        "night.html#lang=" + language() + "&view=missions",
        t("夜市的末班船", "Last ferry"),
        t(
          "投完票才收信。只帮一次，能让六个人都赶上吗？",
          "Mail arrives after voting. Can a single visit save the night?",
        ),
        "f",
      ],
      [
        "index.html#lang=" + language() + "&view=couriers&first=e&pair=3",
        t("两名 AI 邮差", "Two AI couriers"),
        t(
          "四十八局里，一位看得见收件人名单，一位只能看人数。",
          "48 games. One player can see names. The other only gets a count.",
        ),
        "e",
      ],
      [
        "lab.html#lang=" + language() + "&page=compare&first=c&rep=17&day=7",
        t("七天实验室", "Seven-day mail lab"),
        t(
          "同一周过了 21 次。换掉第一位收件人，谁还在等信？",
          "TinyTroupe ran the week 21 times. Change the first reader. Who gets left out?",
        ),
        "d",
      ],
    ];
    $("others").innerHTML =
      "<h2>" +
      t("港口的其他故事", "More from the harbor") +
      "</h2><div>" +
      other
        .map(
          ([to, h, d, i]) =>
            '<a href="' +
            esc(to) +
            '">' +
            art(i) +
            "<b>" +
            esc(h) +
            " ↗</b><p>" +
            esc(d) +
            "</p></a>",
        )
        .join("") +
      "</div>";
    faces($("others"));
  }
  function controlState() {
    const play = $("play");
    play.innerHTML =
      (playing ? icon("pause") : atEnd() ? icon("rewind") : icon("play")) +
      (playing
        ? t("暂停", "Pause")
        : atEnd()
          ? t("重播", "Replay")
          : t("播放", "Play"));
    $("prev").disabled = currentIndex() === 0;
    $("next").disabled = currentIndex() === length() - 1;
    $("rate").textContent = rate + "×";
    document.body.classList.toggle("playing", playing);
    $("finish").hidden = !atEnd();
    if (atEnd()) {
      const next = (s.clip + 1) % clips.length;
      $("finish").innerHTML = s.full
        ? btn("scenes", t("返回选集", "Back to scenes"))
        : btn(
            "again:" + next,
            t("接着看 · ", "Up next · ") +
              esc(loc(clips[next].name)) +
              icon("arrow"),
          );
    }
  }
  function controls() {
    $("prev").innerHTML = icon("previous");
    $("next").innerHTML = icon("next");
    $("prev").setAttribute("aria-label", t("上一步", "Previous"));
    $("next").setAttribute("aria-label", t("下一步", "Next"));
    $("rate").setAttribute("aria-label", t("播放速度", "Playback speed"));
    $("mode").textContent = s.full
      ? t("回到片段", "Back to clips")
      : t("看整局", "Full run");
    const p = $("progress");
    if (s.full) {
      if (!$("timeline"))
        p.innerHTML =
          '<input id="timeline" type="range" min="1" max="' +
          length() +
          '" value="' +
          s.turn +
          '" aria-label="' +
          t("回到哪一轮", "Turn number") +
          '">';
      $("timeline").max = length();
      $("timeline").value = s.turn;
      $("timeline").setAttribute("aria-label", t("回到哪一轮", "Turn number"));
      $("timeline").oninput = function () {
        pause();
        s.turn = Number(this.value);
        elapsed = 0;
        walking = false;
        program();
      };
    } else {
      p.innerHTML = clips[s.clip].beats
        .map(([n, i], j) =>
          btn(
            "beat:" + j,
            "<i></i>",
            "segment",
            'style="flex:' +
              schedule[s.clip][j] +
              '" title="' +
              esc(stamp(runs[s.run][n]) + " · " + name(i)) +
              '" aria-label="' +
              esc(
                t("第 " + (j + 1) + " 句", "Line " + (j + 1)) +
                  " · " +
                  stamp(runs[s.run][n]) +
                  " · " +
                  name(i),
              ) +
              '" ' +
              press(j === s.beat),
          ),
        )
        .join("");
    }
    controlState();
    progress();
  }
  function progress() {
    if (s.full) {
      $("elapsed").textContent = s.turn + " / " + length();
      return;
    }
    const spans = $("progress").querySelectorAll("i");
    for (let j = 0; j < spans.length; j++)
      spans[j].style.transform =
        "scaleX(" +
        (j < s.beat
          ? 1
          : j > s.beat
            ? 0
            : Math.max(0.025, elapsed / duration())) +
        ")";
    const groups = schedule[s.clip];
    const time =
      clock(total(groups.slice(0, s.beat)) + elapsed) +
      " / " +
      clock(total(groups));
    if (time !== $("elapsed").textContent) $("elapsed").textContent = time;
  }
  function pause() {
    playing = false;
    last = 0;
    controlState();
  }
  function openScene(clip, beat = 0, start = false) {
    const c = clips[clip];
    if (!c || !c.beats[beat]) return;
    const [n, i] = c.beats[beat];
    const follows = !s.full && s.clip === clip && s.turn + 1 === n;
    s = {
      full: false,
      clip,
      beat,
      turn: n,
      who: i,
      run: c.run,
      panel: "list",
      calendar: s.calendar,
      item: s.item,
      zh: s.zh,
    };
    lastClip = { clip, beat };
    elapsed = 0;
    playing = start;
    last = 0;
    walking = follows;
    changedAt = performance.now();
    program();
  }
  function viewTurn(run, n, i, goTop = false) {
    if (!lib.keys.includes(run) || !runs[run][n] || n < 1) return;
    const keepProps = !goTop && s.panel === "props";
    s = direct(run, n, i);
    if (keepProps) s.panel = "props";
    playing = false;
    last = 0;
    elapsed = 0;
    walking = false;
    program();
    if (goTop) $("billboard").scrollIntoView({ block: "start" });
  }
  function advance(delta, keep = false) {
    const next = currentIndex() + delta;
    if (next < 0 || next >= length()) return;
    const old = s.turn;
    if (!s.full) {
      const [n, i] = clips[s.clip].beats[next];
      s.beat = next;
      s.turn = n;
      s.who = i;
      lastClip = { clip: s.clip, beat: next };
    } else s.turn = next + 1;
    elapsed = 0;
    playing = keep;
    last = 0;
    walking = s.turn === old + 1;
    changedAt = performance.now();
    program();
  }
  function toggle() {
    if (playing) {
      pause();
      return;
    }
    if (atEnd()) {
      if (s.full) viewTurn(s.run, 1, s.who);
      else openScene(s.clip);
    }
    playing = true;
    last = performance.now();
    controlState();
  }

  const bg = document.createElement("canvas");
  bg.width = 496;
  bg.height = 302;
  TownArt.paint(bg.getContext("2d"));
  const g = $("harbor").getContext("2d");
  const limit = (v, a, b) => Math.max(a, Math.min(v, b));
  function draw(now) {
    const f = active(),
      previous = runs[s.run][s.turn - 1],
      paused = reduce.matches || !walking;
    const z = paused ? 1 : limit((now - changedAt) / 1200, 0, 1);
    const t0 = reduce.matches ? 0.35 : now / 1000;
    const main = s.who === "v" ? f.visitor.to : s.who,
      line = lib.line(s.run, s.turn, s.who);
    const points = HarborScene.paint(g, bg, {
      t: t0,
      day: f.night ? 3 : 0,
      night: f.night,
      lights: f.night ? 7 : 2,
      focus: idx(main),
      positions: HarborReel.walk(previous, f, z),
      quiet: true,
      win: f.show.length > 0,
    });
    if (z >= 0.8) {
      if (f.show.length) HarborReel.screening(g, f.show[0], t0);
      const u = reduce.matches ? 0.65 : (t0 % 5.7) / 2.7;
      if (u < 1 && s.who === "v")
        HarborScene.arc(g, [105, 179], points[idx(main)], u, false);
      else if (s.who !== "v" && u < 1 && ids.includes(line.to))
        HarborScene.arc(g, points[idx(main)], points[idx(line.to)], u, false);
      const event = f.events[idx(main)];
      if (event.job === "fit" && event.ok) {
        const [x, y] = points[idx(main)];
        HarborScene.bulb(g, x + 16, y - 20, true, t0);
      }
      if (event.job === "give" && event.ok && u < 1) {
        const [x, y] = points[idx(main)],
          [tx, ty] = points[idx(event.target)];
        const px = x + (tx - x) * u,
          py = y + (ty - y) * u - 24 - 11 * Math.sin(u * Math.PI);
        if (event.item === "bulb") HarborScene.bulb(g, px, py, true, t0);
        else HarborScene.sparkle(g, px, py, "#fffcaf", 3);
      }
      if (line.to === "here") {
        const [x, y] = points[idx(main)];
        g.save();
        g.fillStyle = "#fff4bf";
        for (let j = 0; j < 3; j++)
          g.fillRect(
            x + 12 + 4 * j,
            Math.round(
              y - 26 + (reduce.matches ? 0 : 2 * Math.sin(5 * t0 - j)),
            ),
            2,
            2,
          );
        g.restore();
      }
    }
    $("labels").childNodes.forEach((el, j) => {
      const [x, y] = points[j];
      const seating = HarborReel.seat(f, ids[j]);
      const dx =
        $("harbor").clientWidth < 365 && z === 1 ? seating[0] * 0.14 : 0;
      el.style.left = limit(x + dx, 26, 470) / 4.96 + "%";
      el.style.top = limit(y + 4, 23, 276) / 3.02 + "%";
      el.classList.toggle(
        "heard",
        s.who !== "v" &&
          line.to === "here" &&
          f.events[idx(main)].heard.includes(ids[j]),
      );
      if (f.choices[ids[j]].job === "rest") {
        g.fillStyle = "#fffadc";
        g.font = "bold 10px Menlo";
        g.fillText("z", x + 8, y - 20);
      }
    });
  }
  function raf(now) {
    if (!document.hidden && !$("overlay").open) {
      if (playing) {
        const dt = last ? now - last : 0;
        last = now;
        elapsed = Math.min(duration(), elapsed + Math.min(dt, 250) * rate);
        if (elapsed >= duration()) {
          if (currentIndex() < length() - 1) advance(1, true);
          else if (!s.full && continuous && s.clip + 1 < clips.length)
            openScene(s.clip + 1, 0, true);
          else pause();
        }
        progress();
      }
      if (now - drawAt > 65 && !reduce.matches) {
        draw(now);
        drawAt = now;
      }
    }
    requestAnimationFrame(raf);
  }
  function show(heading, html) {
    pause();
    $("topic").textContent = heading;
    $("body").innerHTML = html;
    $("dismiss").setAttribute("aria-label", t("关闭", "Close"));
    if (!$("overlay").open) $("overlay").showModal();
    $("overlay").scrollTop = 0;
  }
  function download(name, body, format = "application/json") {
    const el = document.createElement("a");
    el.href = URL.createObjectURL(
      new Blob([body], { type: format + ";charset=utf-8" }),
    );
    el.download = name;
    document.body.appendChild(el);
    el.click();
    el.remove();
    setTimeout(() => URL.revokeObjectURL(el.href), 15000);
  }
  function receipt(k) {
    const m = takes[k],
      a = m.summary;
    const row = (x, y) =>
      '<div class="row"><small>' +
      esc(x) +
      "</small><b>" +
      esc(y) +
      "</b></div>";
    const where = t(
      "第 " + (m.fork + 1) + " 到 " + m.n + " 轮",
      "Turns " + (m.fork + 1) + "–" + m.n,
    );
    show(
      loc(m.name),
      "<p>" +
        esc(takeIntro(k)) +
        '</p><div class="facts">' +
        row(t("模型", "Model"), m.model) +
        row(t("运行方式", "Engine"), m.engine) +
        row(t("新跑的部分", "New segment"), where) +
        row(t("六人做的决定", "Recorded decisions"), format(a.calls)) +
        row(t("当面说话", "Spoken lines"), format(a.spoken)) +
        row(t("说话时身边没人", "Spoken alone"), format(a.missed)) +
        row(t("居民之间的纸条", "Private notes"), format(a.mail)) +
        row(t("公告板", "Public posts"), format(a.board)) +
        row(t("整局里的访客纸条", "Visitor notes in full run"), a.visitors) +
        row(t("整局放映次数", "Screenings in full run"), a.shows) +
        row(t("返回的回答", "Model replies"), format(m.requests)) +
        row(
          t("输入 / 输出 tokens", "Input / output tokens"),
          format(m.input) + " / " + format(m.output),
        ) +
        "</div><p>" +
        t(
          "决策与用量只算新跑的部分。收到无法执行的回答时，程序会请模型重新选。",
          "Choices and tokens count only new turns. A reply that fails validation can require another response.",
        ) +
        "</p>" +
        (k === "morning"
          ? "<p>" +
            t(
              "从「没人插话」的第三晚接着过。前 90 轮用 GPT-6.3 Astra，第四天早上起换成 GPT-6.1 Terra，全程没有访客留言。",
              "This picks up the visitor-free town after three nights. GPT-6.3 Astra made the first 90 turns. GPT-6.1 Terra took over on day four. No visitor wrote in.",
            ) +
            "</p>"
          : k === "local"
            ? "<p>" +
              t(
                "这份存档的前三天来自 API。第四天起，由本机 Qwen 在原有记忆和物品的基础上接着演。",
                "The first three days came from the API. From day four Qwen runs locally, starting with the same inventory and memories.",
              ) +
              "</p>"
            : "") +
        '<small>SHA-256</small><code class="digest">' +
        esc(m.digest) +
        "</code><p>" +
        link(
          repo + "/blob/main/docs/DEMO.md",
          t("查看计算方法 ↗", "How to verify this run ↗"),
        ) +
        "</p>",
    );
  }
  function share(target = s) {
    const url = demo + lib.hash(target);
    show(
      t("分享这一幕", "Share this moment"),
      "<p>" +
        t(
          "把链接发给朋友，他们会从你看到的这一幕开始。",
          "This opens on the exact line you’re watching.",
        ) +
        '</p><input id="permalink" readonly value="' +
        esc(url) +
        '" aria-label="' +
        t("分享链接", "Link") +
        '"><div class="copyline">' +
        btn("copy", t("复制链接", "Copy link")) +
        '<output id="copied"></output></div>',
    );
  }
  function downloadAll() {
    download("zhibirdtown-turns.jsonl", lib.jsonl(), "application/x-ndjson");
  }
  function scrollScreen() {
    if (
      $("billboard").getBoundingClientRect().top < -15 ||
      matchMedia("(max-width:800px)").matches
    )
      $("billboard").scrollIntoView({ block: "start" });
  }
  function traceOpen() {
    pause();
    s.panel = "trace";
    renderDrawer();
    remember();
    if (matchMedia("(max-width:800px)").matches)
      $("programme").scrollIntoView({ block: "start" });
  }
  async function cmd(token) {
    const [task, k, n, i] = token.split(":");
    if (task === "daygo") {
      chooseMoment(k, +n, i);
      return;
    }
    if (task === "daywatch") {
      pause();
      s.panel = "trace";
      renderDrawer();
      remember();
      $("billboard").scrollIntoView({ block: "start" });
      return;
    }
    if (task === "dayclose") {
      s.calendar = false;
      renderDays(s, chooseMoment);
      remember();
      $("dayOpen").focus({ preventScroll: true });
      $("billboard").scrollIntoView({ block: "start" });
      return;
    }
    if (task === "beat") {
      const panel = s.panel;
      openScene(s.clip, +k);
      s.panel = panel;
      renderDrawer();
      remember();
      return;
    }
    if (task === "clip" || task === "again") {
      openScene(+k, 0, task === "again" || playing);
      scrollScreen();
      return;
    }
    if (task === "visit") {
      viewTurn(k, +n, i, true);
      return;
    }
    if (task === "face" && (s.panel === "props" || s.panel === "compare")) {
      return cmd(
        [s.panel === "props" ? "path" : "match", s.run, s.turn, k].join(":"),
      );
    }
    if (task === "face") {
      const fromDrawer = s.panel === "trace";
      viewTurn(s.run, s.turn, k);
      if (!fromDrawer && matchMedia("(max-width:800px)").matches)
        $("subtitles").scrollIntoView({ block: "center" });
      return;
    }
    if (task === "list" || task === "scenes") {
      s.panel = "list";
      renderDrawer();
      remember();
      if (task === "scenes")
        $("programme").scrollIntoView({ block: "nearest" });
      return;
    }
    if (task === "trace") {
      traceOpen();
      return;
    }
    if (task === "compare" || task === "props" || task === "item") {
      pause();
      s.panel = task === "compare" ? "compare" : "props";
      if (task === "item" && Object.hasOwn(data.items, k)) s.item = k;
      renderDrawer();
      remember();
      return;
    }
    if (task === "match" || task === "path") {
      const changed = s.run !== k || s.turn !== Number(n);
      s = {
        ...direct(k, +n, i),
        panel: task === "match" ? "compare" : "props",
      };
      elapsed = 0;
      playing = false;
      last = 0;
      walking = false;
      program();
      if (changed) scrollScreen();
      return;
    }
    if (task === "receipt") {
      receipt(k);
      return;
    }
    if (task === "download") {
      download(
        "zhibirdtown-" + k + ".json",
        JSON.stringify(lib.save(k), null, 2) + "\n",
      );
      return;
    }
    if (task === "kit") {
      download(
        "town-recordings.zip",
        TownPack.pack(data, lib, HarborDays, TownCuts),
        "application/zip",
      );
      return;
    }
    if (task === "collection") {
      downloadAll();
      return;
    }
    if (task === "raw") {
      const d = lib.footprint(s);
      show(
        t(
          "第 " + d.turn + " 轮 · " + name(d.resident),
          "Turn " + d.turn + " · " + name(d.resident),
        ),
        "<p>" +
          t(
            "用仓库里的 Python 代码复查这一轮。",
            "Run this from the project folder to check the same decision.",
          ) +
          "</p><code>python3 -m zhibirdtown.demo --turn " +
          d.run +
          " " +
          d.turn +
          " " +
          d.resident +
          "</code><pre>" +
          esc(JSON.stringify(d, null, 2)) +
          "</pre>",
      );
      return;
    }
    if (task === "copy") {
      const field = $("permalink");
      field.select();
      try {
        await navigator.clipboard.writeText(field.value);
        $("copied").textContent = t("已复制。", "Copied.");
      } catch {
        $("copied").textContent = t(
          "已选中，按系统复制键。",
          "Selected. Press your copy shortcut.",
        );
      }
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]");
    if (b && !b.disabled) cmd(b.dataset.do);
  });
  $("play").onclick = toggle;
  $("prev").onclick = () => advance(-1);
  $("next").onclick = () => advance(1);
  $("mode").onclick = () => {
    if (!s.full) {
      lastClip = { clip: s.clip, beat: s.beat };
      viewTurn(s.run, s.turn, s.who);
      return;
    }
    if (clips[lastClip.clip].run !== s.run) {
      const j = clips.findIndex((x) => x.run === s.run);
      if (j >= 0) lastClip = { clip: j, beat: 0 };
    }
    openScene(lastClip.clip, lastClip.beat);
  };
  $("rate").onclick = () => {
    rate = rate === 1 ? 1.5 : rate === 1.5 ? 2 : rate === 2 ? 0.75 : 1;
    controlState();
  };
  $("check").onclick = traceOpen;
  $("openTown").onclick = () => {
    const r = pack().source,
      meta = takes[r];
    const part = " --scene " + r + " --after " + s.turn;
    const file = r + s.turn;
    const localCmd =
      "python3 -m zhibirdtown.local --mlx models/qwen" +
      part +
      " --out runs/" +
      file +
      "-mac.json --open";
    const apiCmd =
      "python3 -m zhibirdtown.live" +
      (r === "morning" ? " --model gpt-6.1-terra" : "") +
      part +
      " --out runs/" +
      file +
      ".json --allow-api --budget 3 --open";
    const apiOption =
      meta.engine === "OpenAI API" &&
      ["first", "lamp", "movie", "note", "morning"].includes(r);
    const base =
      "<p>" +
      t(
        "从第 " +
          s.turn +
          " 轮结束时接着玩。先下载并解压源码，在项目目录打开终端。",
        "Continue after turn " +
          s.turn +
          ". Unpack the source and open a terminal in the project directory.",
      ) +
      "</p><p>" +
      link(
        repo + "/archive/refs/heads/main.zip",
        t("下载源码", "Download source"),
      ) +
      " · " +
      link(repo + "/blob/main/docs/LIVE.md", t("启动说明", "Setup guide")) +
      "</p>";
    const api = apiOption
      ? "<h3>OpenAI API</h3><p>" +
        t(
          "先核对付款设置和余额，再在本机设好 OPENAI_API_KEY。示例中的 3 美元是这份存档的本机预算，程序看不到账号余额。",
          "Check payment settings and credits before setting OPENAI_API_KEY locally. The $3 estimate applies to this save. The game cannot see your account balance.",
        ) +
        "</p><code>" +
        esc(apiCmd) +
        "</code>"
      : "";
    const mac =
      "<h3>" +
      t("在 Mac 上用本机模型", "MLX on Apple silicon") +
      "</h3><p>" +
      t(
        "按说明装好 MLX，把模型放进 models/qwen。这种玩法不用 API 密钥。",
        "Install MLX and download the weights to models/qwen first. No API key is needed.",
      ) +
      "</p><code>" +
      esc(localCmd) +
      "</code>";
    const links =
      "<p>" +
      link(
        "live.html#lang=" + language(),
        t("打开三天实录，找一句话 ↗", "Search the three-day recording ↗"),
      ) +
      "</p>";
    show(
      t("加入小镇", "Play live"),
      s.turn >= data.limit
        ? "<p>" +
            t(
              "这局已经走到最后一轮。往前挑一个时间就能接着玩。",
              "This save is full. Pick an earlier turn to continue.",
            ) +
            "</p>"
        : base + api + mac + links,
    );
  };
  $("share").onclick = () => share();
  const editor = townEditor({
    data,
    lib,
    t,
    loc,
    name,
    stamp,
    art,
    faces,
    esc,
    icon,
    clock,
    show,
    download,
    done: (token, send) => {
      const clip = lib.edit(token);
      if (clip < 0) return;
      $("overlay").close();
      openScene(clip, 0, !send);
      scrollScreen();
      if (send) share();
    },
  });
  $("cutOpen").onclick = () => editor(s);
  const guessing = TownGuess.controller({
    lib,
    t,
    loc,
    esc,
    art,
    faces,
    name,
    place,
    stamp,
    lineText,
    show,
    language,
    remember,
    demo,
    icon,
    translate: () => $("lang").click(),
    watch: (run, n, who) => viewTurn(run, n, who, true),
  });
  $("dayOpen").onclick = () => {
    pause();
    s.calendar = true;
    renderDays(s, chooseMoment);
    remember();
    $("calendar").focus({ preventScroll: true });
    $("calendar").scrollIntoView({ block: "start" });
  };
  $("dataLink").onclick = (e) => {
    e.preventDefault();
    pause();
    $("shelf").focus({ preventScroll: true });
    $("shelf").scrollIntoView();
  };
  $("lang").onclick = () => {
    s.zh = !s.zh;
    program();
    shelf();
  };
  $("dismiss").onclick = () => $("overlay").close();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#shelf") return;
    const quiz = TownGuess.series(location.hash);
    pause();
    s = lib.parse(location.hash, autoZh);
    lastClip = { clip: s.clip, beat: s.beat };
    elapsed = 0;
    walking = false;
    program();
    shelf();
    if (quiz) guessing.open(quiz);
    else {
      if ($("overlay").open && $("guess")) $("overlay").close();
      if (s.calendar) $("calendar").scrollIntoView({ block: "start" });
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      $("overlay").open ||
      e.target.closest("button,a,input,textarea,select")
    )
      return;
    if (e.key === " ") {
      e.preventDefault();
      toggle();
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      advance(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
  HarborScene.bird($("bird").getContext("2d"), 18, 34, 0.3, 1, true);
  $("ico").href = $("bird").toDataURL();
  const wantsShelf = location.hash === "#shelf";
  const wantsQuiz = TownGuess.series(location.hash);
  program();
  shelf();
  if (wantsQuiz) guessing.open(wantsQuiz);
  else if (wantsShelf) $("shelf").scrollIntoView();
  else if (s.calendar) $("calendar").scrollIntoView({ block: "start" });
  requestAnimationFrame(raf);
}
if (typeof document !== "undefined") mountDemo();
