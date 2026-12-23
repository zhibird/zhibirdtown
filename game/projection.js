(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const A = FestivalArchive,
    ids = A.ids,
    films = A.films;
  const data = JSON.parse($("festival").textContent);
  const lib = A.create(data),
    base = "https://zhibird.github.io/zhibirdtown/archive.html";
  const git = "https://github.com/zhibird/zhibirdtown";
  const initial = () => {
    const q = new URLSearchParams(location.hash.slice(1));
    return q.has("lang")
      ? q.get("lang") === "zh"
      : navigator.language.startsWith("zh");
  };
  let zh = initial(),
    s = A.parse(location.hash),
    panel = "now",
    frame,
    playing = false,
    rate = 1,
    elapsed = 0,
    last = 0,
    stamp = 0;
  const T = (cn, en) => (zh ? cn : en),
    lang = () => T("zh", "en"),
    pair = (x) => x[zh ? 0 : 1],
    raw = (x) => x[zh ? 1 : 0];
  const esc = (x) =>
    String(x ?? "").replace(
      /[<>&"']/g,
      (c) =>
        ({
          "<": "&lt;",
          ">": "&gt;",
          "&": "&amp;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const name = (i) =>
    i === "g"
      ? T("邮鸟", "Courier")
      : i === "all"
        ? T("所有人", "Everyone")
        : i === "blank"
          ? T("没人", "Nobody")
          : data.day.actors[i][T("zh", "name")];
  const names = (l) =>
    l.length ? l.map(name).join(T("、", ", ")) : T("暂无", "None");
  const days = () =>
    zh
      ? ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
      : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const vote = (v) =>
    ({ A: "Spark", B: T("暂不选", "Undecided"), C: "Mist" })[v];
  const topic = (k) =>
    pair(
      [
        ["原表里写了什么？", "What do you know about the boats?"],
        ["今天想找谁？", "Who would you like to see?"],
        ["灯节前要我帮什么忙？", "What can I help with?"],
      ][k - 1],
    );
  const num = (n) => String(n).padStart(2, "0");
  const time = (t) => 18 + Math.floor(t / 2) + ":" + (t % 2 ? "30" : "00");
  const moment = (q) =>
    q.part === "night"
      ? time(q.step - 1) + "–" + time(q.step)
      : q.part === "week"
        ? days()[q.step - 1]
        : q.part === "bird"
          ? days()[q.step + 2]
          : q.part === "door"
            ? days()[q.route.length + 2] + T("早上", " morning")
            : days()[q.step + 1];
  const code = (q) =>
    q.part === "post"
      ? q.route + "  /  " + moment(q)
      : q.part === "door"
        ? moment(q) + "  /  " + q.step + " / 3"
        : q.part === "week"
          ? T("先给", "First · ") + name(q.first) + " · " + q.rep
          : q.part === "night"
            ? q.copies === "on"
              ? T("带附件", "With copies")
              : T("只寄信", "Text only")
            : q.arm === "names"
              ? T("能看名单", "Names")
              : T("只看人数", "Count only");
  const art = (i) =>
    '<canvas aria-hidden="true" width="32" height="36" data-actor="' +
    i +
    '"></canvas>';
  const btn = (key, body, cls = "", state) =>
    '<button type="button" class="' +
    cls +
    '" data-cmd="' +
    esc(key) +
    '"' +
    (state === undefined ? "" : ' aria-pressed="' + state + '"') +
    ">" +
    body +
    "</button>";
  const arrow = (d) =>
    '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="' +
    d +
    '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const row = (k, v) =>
    '<div class="row"><span>' + esc(k) + "</span><b>" + esc(v) + "</b></div>";
  const field = (id, label, options, val) =>
    "<label>" +
    esc(label) +
    '<select id="' +
    id +
    '" data-opt="' +
    id +
    '">' +
    options
      .map(
        ([k, v]) =>
          '<option value="' +
          esc(k) +
          '" ' +
          (String(k) === String(val) ? "selected" : "") +
          ">" +
          esc(v) +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const face = (canvas, i) => {
    let c = canvas.getContext("2d");
    if (i === "g") HarborScene.bird(c, 16, 30, 0.4, 1, true);
    else TownArt.actor(c, ids.indexOf(i), 16, 32);
  };
  const portraits = (root) =>
    root
      .querySelectorAll("canvas[data-actor]")
      .forEach((x) => face(x, x.dataset.actor));
  const lines = () => (s.film ? films[s.part].shots.length : A.lengths[s.part]),
    index = () => (s.film ? s.beat : s.step);
  const explanation = () =>
    s.film ? films[s.part].shots[s.beat - 1][zh ? 1 : 2] : "";
  const span = () =>
    Math.min(
      14800,
      Math.max(
        5100,
        Math.round(
          1000 *
            (1.3 +
              (zh
                ? (frame.focus.words[1].length + 0.75 * explanation().length) /
                  7.4
                : (frame.focus.words[0] + " " + explanation())
                    .trim()
                    .split(/\s+/).length / 3.35)),
        ),
      ),
    );
  const full = (q) => A.change(q, {});
  function action(f) {
    const x = f.focus;
    if (f.s.part === "door") return topic(f.s.step);
    if (x.model === false)
      return T("体力用完，按规则休息", "Out of energy · automatic rest");
    if (f.s.part === "week")
      return (
        T("寄给" + name(x.to) + " · 附", "To " + name(x.to) + " · ") +
        raw(data.cards[x.card])
      );
    if (x.job === "vote")
      return (
        (x.who === "g"
          ? T("头版选了 ", "Headline · ")
          : T("投票 · ", "Vote · ")) + vote(x.vote)
      );
    if (x.job === "light" || x.job === "tea")
      return x.job === "light"
        ? T("挂起一盏灯", "Hung a lantern")
        : T("选择喝茶", "Took a tea break");
    const v = name(x.to);
    if (x.lost)
      return T(
        "给" + v + "的信没带上附件",
        "Letter to " + v + " · copy removed",
      );
    return {
      copy: T("寄账本给" + v, "Mailed the log to " + v),
      ask: T("写信问" + v, "Asked " + v),
      letter: T("寄给" + v, "To " + v),
      tell: T("写信给" + v, "Wrote to " + v),
      invite: T("请" + v + "帮忙挂灯", "Asked " + v + " to hang a light"),
      deliver: T("把原表交给" + v, "Gave the log to " + v),
      hang: T("到" + v + "那儿挂灯", "Hung a lantern for " + v),
    }[x.job];
  }
  function description(q, f) {
    const x = f.focus;
    if (q.part === "door")
      return T(
        "访谈发生在送信之前。选问题，听听" + name(q.who) + "当时怎么说。",
        "These answers came before the day’s delivery. Pick a question for " +
          name(q.who) +
          ".",
      );
    if (q.part === "week")
      return q.step === 7
        ? T(
            "今天寄出的信，要等投票结束后才送达。",
            "Today’s letters arrive after the vote.",
          )
        : T(
            "蓝色标记代表手上有原表。今天寄出的信明早才到。",
            "Blue marks show who holds the log. Letters arrive tomorrow.",
          );
    if (q.part === "post")
      return f.visit
        ? visitText(f.visit) +
            T(
              "。六个人各自决定今天做什么。",
              ". The six neighbors choose independently.",
            )
        : T(
            "最后一批信已经送到，六个人现在投票。",
            "The last mail has arrived. The six cast their votes.",
          );
    if (q.part === "night")
      return x.lost
        ? T(
            "寄件人附了原表，邮局只把文字送到。",
            "The sender attached a copy. Only the words arrived.",
          )
        : T(
            "每半小时先选行动和选票，再送信。",
            "Each half hour, actions and votes come before delivery.",
          );
    return q.step === 3
      ? T(
          "邮差拿到了完整数字，轮到它定头版。",
          "The courier has the full figures and chooses a headline.",
        )
      : T("轮到邮差决定下一站。", "It’s the courier’s turn to pick a stop.");
  }
  function visitText(k) {
    const v = name(k.toLowerCase());
    return Harbor.isLog(k)
      ? T("邮鸟给" + v + "送了账本", "The bird gave the log to " + v)
      : T("邮鸟帮" + v + "挂了灯", "The bird hung a light for " + v);
  }
  function badge(p) {
    return p.has ? '<i aria-hidden="true"></i>' : "";
  }
  function roster(f) {
    if (s.part === "bird") return "";
    return (
      '<div class="people">' +
      f.a
        .map((v) =>
          btn(
            "who:" + v.who,
            art(v.who) + name(v.who) + badge(v),
            "person",
            v.who === s.who,
          ),
        )
        .join("") +
      "</div>"
    );
  }
  function stats(f) {
    const x = f.focus,
      q = f.s;
    let text = "";
    if (q.part === "bird") {
      const o = x.raw.observation;
      text += row(
        T("邮差看见", "Sees"),
        o.readers
          ? names(o.readers)
          : T(o.seen + " 人有账本", o.seen + " readers"),
      );
      text += row(T("已经点灯", "Lights so far"), o.lights);
      if (q.step === 3)
        text += row(
          T("本局结果", "Result"),
          f.end.win ? T("过关", "Won") : T("没过关", "Missed"),
        );
    } else {
      if (f.visit)
        text += row(T("今天的拜访", "Today’s stop"), visitText(f.visit));
      if (q.part === "week")
        text += row(T("周三发给", "Wednesday"), name(q.first));
      if (q.part === "night")
        text += row(T("体力", "Energy"), x.energy + " → " + x.left);
      text += row(T("当时有账本", "Held the log"), names(f.holders));
      if (f.next && (q.part !== "post" || q.step !== 4)) {
        const gain = f.next.filter((id) => !f.holders.includes(id));
        if (q.part === "night")
          text += row(
            T("本轮送达后", "After delivery"),
            f.next.length + " / 6",
          );
        if (gain.length && !(q.part === "week" && q.step === 2))
          text += row(
            q.part === "night"
              ? T("刚拿到", "New readers")
              : T("明早拿到", "New tomorrow"),
            names(gain),
          );
      }
      if (x.vote) text += row(T("这一票", "Choice"), vote(x.vote));
      if (q.part === "night" || q.part === "post")
        text += row(T("已挂灯笼", "Lanterns"), f.lights);
    }
    return '<div class="fact">' + text + "</div>";
  }
  function swapLabel(q) {
    if (q.part === "post") return visitText(q.route[Math.min(q.step, 3) - 1]);
    if (q.part === "week") return T("先把表给", "Release to ") + name(q.first);
    if (q.part === "night")
      return q.copies === "on"
        ? T("信里附账本", "Copies enclosed")
        : T("只寄文字", "Letters only");
    if (q.part === "door") return moment(q) + " · " + name(q.who);
    return q.arm === "names"
      ? T("能看名单", "Names shown")
      : T("只给人数", "Counts only");
  }
  function outcome(v) {
    const e = v.end,
      arr = [T(e.informed + " 人有账本", e.informed + " readers")];
    if (e.correct !== undefined)
      arr.push(T(e.correct + " 票选 Mist", e.correct + " Mist votes"));
    if (e.lights !== undefined)
      arr.push(T(e.lights + " 盏灯", e.lights + " lights"));
    return arr.join(" · ");
  }
  function compare(f) {
    const q = A.alternate(s),
      twin = lib.frame(q);
    return (
      '<div class="alt"><div class="altHead"><b class="kicker">' +
      (s.part === "door"
        ? T("对照两次回答", "Compare answers")
        : T("两局的结果", "Final results")) +
      "</b>" +
      btn("swap", T("切过去看", "Switch runs") + " →") +
      "</div>" +
      [f, twin]
        .map(
          (v, j) =>
            "<p><strong>" +
            esc(
              (j ? T("换成 ", "Try ") : T("当前 ", "Now ")) + swapLabel(v.s),
            ) +
            "</strong><br>" +
            esc(v.s.part === "door" ? raw(v.focus.words) : outcome(v)) +
            "</p>",
        )
        .join("") +
      "</div>"
    );
  }
  function mail(f) {
    let x = f.focus;
    if (!x.mail.length) return "";
    return (
      "<h3>" +
      T("当时收到的信", "Incoming mail") +
      "</h3>" +
      x.mail
        .map((m) => {
          const data =
            "<strong>" +
            name(m.from) +
            " · " +
            (m.lost
              ? T("附件没到", "No enclosure")
              : m.copy
                ? T("附账本", "Log enclosed")
                : m.card
                  ? raw(windowCards[m.card])
                  : T("一封信", "Letter")) +
            "</strong>" +
            esc(raw(m.words));
          return s.part === "door"
            ? '<div class="mailrow">' + data + "</div>"
            : btn("mail:" + m.from, data, "mailrow");
        })
        .join("")
    );
  }
  const windowCards = data.cards;
  function values(q) {
    const visitOptions = Harbor.symbols.map((k) => [
      k,
      name(k.toLowerCase()) +
        (Harbor.isLog(k) ? T(" · 送表", " · Log") : T(" · 挂灯", " · Light")),
    ]);
    const roster = ids.map((i) => [i, name(i)]);
    let out = "";
    const fieldNow = (key, title, arr) => field(key, title, arr, q[key]);
    if (q.part === "post" || q.part === "door") {
      if (q.part === "door")
        out += field(
          "morning",
          T("采访时间", "Morning"),
          [0, 1, 2].map((i) => [i, days()[i + 2]]),
          q.route.length,
        );
      for (const [i, k] of [...q.route].entries())
        out += field("stop" + i, days()[i + 2], visitOptions, k);
    }
    if (q.part === "week")
      out += fieldNow(
        "rep",
        T("实验编号", "Run"),
        ["17", "31", "89"].map((i) => [i, i]),
      );
    if (["week", "bird", "night"].includes(q.part)) {
      if (q.part !== "bird") roster.push(["all", name("all")]);
      if (q.part === "night") roster.push(["blank", name("blank")]);
      out += fieldNow("first", T("谁先拿到账本", "First reader"), roster);
    }
    if (q.part === "bird") {
      out += fieldNow(
        "pair",
        T("组别", "Pair"),
        [1, 2, 3, 4].map((k) => [k, k]),
      );
      out += fieldNow("arm", T("邮差能看到", "Courier sees"), [
        ["counts", T("读过的人数", "Counts only")],
        ["names", T("人数和名字", "Counts and names")],
      ]);
    }
    if (q.part === "night") {
      out += fieldNow(
        "paper",
        T("晚报支持", "Newspaper"),
        ["A", "B", "C"].map((i) => [i, vote(i)]),
      );
      out += fieldNow("copies", T("居民寄信时", "Mail policy"), [
        ["on", T("可附账本", "Copies allowed")],
        ["off", T("只寄文字", "Text only")],
      ]);
    }
    return out;
  }
  const explain = () =>
    ({
      post: T(
        "相同的所见所闻会沿用同一次选择。每条路线有三天送信和一天投票。",
        "Identical observations reuse the same decision. Three days of mail, then one vote.",
      ),
      week: T(
        "三批实验，每批有六个单独收件人和一次全镇发放。前两天共用同一份记录。",
        "Each run shares the first two days, then splits into six first readers and one release to everyone.",
      ),
      door: T(
        "每次采访有三问。换掉前一天的拜访，就能对照同一个人的不同回答。",
        "Three questions per interview. Change an earlier visit to compare answers.",
      ),
      night: T(
        "48 种开场都没人插手。程序按当时的体力、信件和任务查找模型选择。没体力时按规则休息。",
        "No player intervention. The game looks up recorded choices using mail, energy and goals. Zero energy forces a rest.",
      ),
      bird: T(
        "同样的 24 个开局，只看人数的邮差赢了 8 局，能看名字的赢了 14 局。第一站固定，之后两次行动和头版由模型选。",
        "With the same 24 starts, the count-only courier won 8 games and the one with names won 14. The first stop is fixed, followed by two model choices and a headline.",
      ),
    })[s.part];
  function inspect() {
    const x = frame.focus;
    const ref =
      x.model === false
        ? T("规则动作", "Game rule")
        : s.part === "door"
          ? T("双语问答", "Interview")
          : T("存档原话", "Recorded line");
    return (
      '<div class="stamp">' +
      ref +
      "<code>" +
      esc(frame.file) +
      "</code></div>" +
      roster(frame) +
      '<p class="lead" lang="' +
      lang() +
      '">' +
      esc(raw(x.words)) +
      '</p><p lang="' +
      T("en", "zh-CN") +
      '">' +
      esc(raw(x.words.slice().reverse())) +
      "</p>" +
      (x.aside
        ? '<div class="fact"><small>' +
          T("角色旁白", "In-character aside") +
          "</small><p>" +
          esc(raw(x.aside)) +
          "</p></div>"
        : "") +
      (s.part === "week"
        ? "<p>" +
          T(
            "英文是当时的信件，中文是后来整理的译文。",
            "The original mail was in English. Chinese captions were edited later.",
          ) +
          "</p>"
        : "") +
      (s.part === "night" && x.model === false
        ? "<p>" +
          T(
            "本轮体力为零。休息和这句提示由程序安排。",
            "Energy reached zero. The game supplied the break and caption.",
          ) +
          "</p>"
        : "") +
      mail(frame) +
      btn("raw", T("看这一步的 JSON", "Inspect this step"), "minor") +
      (s.part === "night"
        ? btn(
            "policies",
            T("查 1,440 种夜市选择", "Browse 1,440 night choices"),
            "minor",
          )
        : "")
    );
  }
  function drawSheet() {
    $("tabs").innerHTML = [
      ["now", T("这一幕", "Scene")],
      ["choose", T("挑一局", "Select run")],
      ["source", T("原始记录", "Records")],
    ]
      .map(([k, v]) => btn("tab:" + k, v, "", panel === k))
      .join("");
    const f = frame;
    const lead = s.film ? explanation() : explain();
    let content =
      panel === "source"
        ? inspect()
        : panel === "choose"
          ? '<div class="stamp">' +
            pair(films[s.part].count) +
            "</div><p>" +
            explain() +
            "</p>" +
            values(s) +
            roster(f) +
            btn("fromStart", T("从头播放这局", "Play this run"), "solid") +
            (s.part === "night"
              ? btn(
                  "policies",
                  T("查 1,440 种夜市选择", "Browse 1,440 night choices"),
                  "minor",
                )
              : "")
          : '<div class="stamp">' +
            (s.film
              ? T("精选片段", "Highlights")
              : T("逐步回放", "Full replay")) +
            "<code>" +
            esc(code(s)) +
            "</code></div>" +
            '<p class="lead">' +
            esc(lead) +
            "</p>" +
            roster(f) +
            stats(f) +
            compare(f) +
            mail(f);
    $("sheet").innerHTML = content;
    portraits($("sheet"));
    $("sheet").scrollTop = 0;
  }
  function link(q) {
    const tail = "#lang=" + lang();
    if (q.part === "week")
      return (
        "lab.html" +
        tail +
        "&page=town&day=" +
        q.step +
        "&first=" +
        (q.first === "all" ? "c" : q.first) +
        "&rep=" +
        q.rep +
        "&side=" +
        (q.first === "all" ? "open" : "quiet") +
        "&who=" +
        q.who
      );
    if (q.part === "bird")
      return (
        "index.html" +
        tail +
        "&view=couriers&first=" +
        q.first +
        "&pair=" +
        q.pair
      );
    if (q.part === "night")
      return (
        "night.html" +
        tail +
        "&start=" +
        (ids.includes(q.first) ? "single" : q.first) +
        "&who=" +
        (ids.includes(q.first) ? q.first : "c") +
        "&paper=" +
        q.paper +
        "&copies=" +
        q.copies +
        "&play=" +
        Array(q.step).fill("-").join(".")
      );
    return (
      "index.html" +
      tail +
      "&r=" +
      q.route +
      (q.part === "door" ? "" : "&paper=C")
    );
  }
  const bg = document.createElement("canvas");
  bg.width = 496;
  bg.height = 302;
  TownArt.paint(bg.getContext("2d"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function draw(ms) {
    const t = reduced.matches ? 0.4 : ms / 1000;
    const phase = reduced.matches ? 0.57 : ((t - stamp / 1000) % 3.8) / 3.8;
    const f = frame,
      x = f.focus,
      mode = s.part,
      night = mode === "night",
      g = $("map").getContext("2d");
    const vis = mode !== "bird" || s.arm === "names";
    const holding = ids.map((i) => vis && f.holders.includes(i));
    const pos = HarborScene.paint(g, bg, {
      t,
      quiet: true,
      day: night ? 3 : Math.min(s.step - 1, 2),
      night,
      lights: f.lights || 0,
      holding,
      focus: ids.indexOf(s.who),
    });
    if (mode === "bird") {
      const dest = x.to === "-" ? [246, 105] : pos[ids.indexOf(x.to)];
      const u = Math.min(1, phase * 1.8),
        v = (1 - Math.cos(Math.PI * u)) / 2;
      const px = 246 + (dest[0] - 246) * v,
        py = 161 + (dest[1] - 195) * v - 48 * Math.sin(Math.PI * u);
      HarborScene.bird(g, px, py, t, px >= 246 ? 1 : -1, true, 1.18);
      if (x.job === "hang" && u > 0.8)
        HarborScene.bulb(g, px + 24, py - 2, true, t);
    } else {
      const k = ids.indexOf(s.who);
      if (f.visit) {
        const dest = pos[ids.indexOf(f.visit.toLowerCase())];
        HarborScene.bird(g, dest[0] - 29, dest[1] - 19, t, 1, true, 1);
        if (!Harbor.isLog(f.visit))
          HarborScene.bulb(g, dest[0] - 46, dest[1] - 17, true, t);
      }
      if (mode === "door")
        HarborScene.bird(g, pos[k][0] - 27, pos[k][1] - 9, t, 1, true, 1.12);
      if (x.job === "light")
        HarborScene.bulb(g, pos[k][0] + 16, pos[k][1] - 24, true, t);
      if (ids.includes(x.to)) {
        // Show other copies headed to the same desk, then the selected one.
        for (const p of f.a) {
          if (
            p.who !== s.who &&
            p.to === x.to &&
            p.job === "copy" &&
            x.job === "copy"
          ) {
            HarborScene.arc(
              g,
              pos[ids.indexOf(p.who)],
              pos[ids.indexOf(p.to)],
              0.18 + 0.68 * phase,
              !p.lost,
            );
          }
        }
        HarborScene.arc(
          g,
          pos[k],
          pos[ids.indexOf(x.to)],
          Math.min(0.99, phase * 1.12),
          x.job === "copy" && !x.lost,
        );
      }
    }
  }
  function resizeLabels() {
    $("labels").innerHTML = ids
      .map((id, i) => {
        const [x, y] = HarborScene.homes[i],
          p = frame.a[i];
        const text =
          esc(name(id)) +
          (s.part === "bird" && s.arm === "counts" ? "" : badge(p));
        const pin =
          s.part === "bird"
            ? '<span class="pin">' + text + "</span>"
            : btn("who:" + id, text, "pin", id === s.who);
        return pin.replace(
          'class="pin"',
          'class="pin" style="left:' +
            x / 4.96 +
            "%;top:" +
            (y + 5) / 3.02 +
            '%"',
        );
      })
      .join("");
  }
  function progress() {
    const p = $("chapters").querySelectorAll("i");
    p.forEach(
      (v, j) =>
        (v.style.transform =
          "scaleX(" +
          (j + 1 < index()
            ? 1
            : j + 1 > index()
              ? 0
              : Math.max(0.05, Math.min(1, elapsed / span()))) +
          ")"),
    );
  }
  function buttons() {
    const end = elapsed >= span() && index() === lines();
    $("play").innerHTML = playing
      ? arrow("M7 4v12M13 4v12") + T("暂停", "Pause")
      : arrow("M5 3l11 7-11 7Z") +
        (end ? T("重播", "Replay") : T("播放", "Play"));
    $("back").disabled = index() === 1;
    $("next").disabled = index() === lines();
    $("counter").textContent = index() + " / " + lines();
    $("rate").textContent = rate + "×";
    $("switch").textContent = s.film
      ? T("看完整局", "Full run")
      : T("回到精选", "Highlights");
  }
  function nav() {
    $("lang").textContent = T("EN", "中文");
    $("rules").textContent = T("看账本", "The log");
    $("edition").textContent = T(
      "灯节前的五份记录",
      "Letters before the festival",
    );
    $("other").textContent = T("十五天", "15 days");
    $("other").href = "demo.html#lang=" + lang() + "&clip=song";
    $("home").href = "index.html#lang=" + lang();
    $("shows").innerHTML = A.kinds
      .map((k, i) =>
        btn(
          "open:" + k,
          '<span class="number">' +
            num(i + 1) +
            "</span><span><b>" +
            esc(pair(films[k].name)) +
            "</b><small>" +
            esc(pair(films[k].count)) +
            "</small></span>",
          "take",
          k === s.part,
        ),
      )
      .join("");
    $("collection").textContent = T("翻开其余存档", "Explore the collection");
    const detail = {
      post: T(
        "六个人寄信、挂灯、投票。换一次拜访，看最后一封信会寄到哪里。",
        "Change one of three visits. See whose vote and mail change.",
      ),
      week: T(
        "三次七天实验。每次都有七种发信方式，周一、周二共用同一段开头。",
        "Three runs of seven days. Each has seven branches with a shared opening.",
      ),
      night: T(
        "48 局，每局十轮。账本能不能随信寄出，会影响几张选票？",
        "Ten turns per start. Try keeping the letters and dropping the attachments.",
      ),
      door: T(
        "问问渡船、想见的人和灯节。每次采访有三个回答，共 798 条。",
        "Boats, friends and festival plans. Three answers per interview, 798 in all.",
      ),
      bird: T(
        "24 个相同起点，各跑两次。看看能读名字的邮差去了谁家。",
        "24 matched starts, 48 plays. One courier sees names too.",
      ),
    };
    $("cards").innerHTML = A.kinds
      .map(
        (k, i) =>
          '<article class="case"><span class="kicker">' +
          num(i + 1) +
          " / " +
          pair(films[k].name) +
          "</span><h3>" +
          pair(films[k].count) +
          "</h3><p>" +
          detail[k] +
          "</p>" +
          btn("choose:" + k, T("挑一局", "Choose run") + " →") +
          "</article>",
      )
      .join("");
    $("guide").textContent = T(
      "这些记录怎么来的 ↗",
      "How the runs were made ↗",
    );
    $("close").setAttribute("aria-label", T("关闭", "Close"));
    $("share").innerHTML =
      arrow("M7 12l6-5M6 8l-2 2a4 4 0 0 0 6 6l2-2M8 6l2-2a4 4 0 0 1 6 6l-2 2") +
      T("分享", "Share");
    $("map").setAttribute(
      "aria-label",
      T(
        "花楸港，蓝色方块表示持有账本。",
        "Port Rowan. Blue squares mark log holders.",
      ),
    );
  }
  function render() {
    frame = lib.frame(s);
    const x = frame.focus;
    document.documentElement.lang = T("zh-CN", "en");
    nav();
    const m = films[s.part];
    $("about").textContent = s.film ? pair(m.about) : description(s, frame);
    $("title").textContent = s.film
      ? pair(m.title)
      : pair(m.name) + " · " + code(s);
    document.title = $("title").textContent + " · zhibirdtown";
    $("clock").textContent =
      moment(s) + "  ·  " + (s.film ? T("精选", "Cut") : T("整局", "Full"));
    $("tally").textContent =
      s.part === "bird"
        ? T("邮差看到 ", "Courier sees ") + frame.holders.length + " / 6"
        : T("有账本 ", "With log ") + frame.holders.length + " / 6";
    resizeLabels();
    $("speaker").innerHTML =
      art(x.who) +
      '<div><div class="sHead"><strong>' +
      esc(name(x.who)) +
      "</strong><span>" +
      esc(action(frame)) +
      "</span></div><blockquote>" +
      esc(raw(x.words)) +
      "</blockquote></div>";
    portraits($("speaker"));
    $("back").innerHTML = arrow("M13 4L6 10l7 6");
    $("next").innerHTML = arrow("M7 4l7 6-7 6");
    $("back").setAttribute("aria-label", T("上一步", "Previous"));
    $("next").setAttribute("aria-label", T("下一步", "Next"));
    $("chapters").innerHTML = Array.from({ length: lines() }, (_, j) => {
      const q = at(j + 1);
      const title =
        j +
        1 +
        " · " +
        moment(q) +
        " · " +
        name(q.who) +
        (q.part === "door" ? " · " + topic(q.step) : "");
      return (
        '<button data-cmd="step:' +
        (j + 1) +
        '" aria-pressed="' +
        (j + 1 === index()) +
        '" aria-label="' +
        esc(title) +
        '" title="' +
        esc(title) +
        '"><span><i></i></span></button>'
      );
    }).join("");
    $("foot").innerHTML =
      "<div><b>" +
      T("本地回放", "Offline replay") +
      "</b> · " +
      (s.part === "week" ? "TinyTroupe · " : "") +
      "GPT-6.3 Astra" +
      (x.model === false ? T(" · 这步由规则决定", " · Rule-based step") : "") +
      '</div><div class="dataLinks">' +
      btn("tour", T("连看五段", "Play all five")) +
      btn("download", T("保存当前局 JSON", "Save run · JSON")) +
      btn("all", T("导出全部记录", "All records")) +
      '<a href="' +
      esc(link(s)) +
      '">' +
      T("去原版玩 ↗", "Original game ↗") +
      "</a></div>";
    drawSheet();
    buttons();
    progress();
    stamp = performance.now();
    draw(stamp);
    try {
      history.replaceState(null, "", A.hash(s, lang()));
    } catch {}
  }
  function at(i) {
    return s.film
      ? A.state({ part: s.part, film: true, beat: i })
      : A.change(s, { step: i });
  }
  function set(q, start = false) {
    s = q;
    playing = start;
    last = 0;
    elapsed = 0;
    render();
  }
  function stop() {
    playing = false;
    last = 0;
    buttons();
  }
  function jump(i, start = false) {
    if (i > 0 && i <= lines()) set(at(i), start);
  }
  function toggle() {
    if (playing) {
      stop();
      return;
    }
    if ($("transport").getBoundingClientRect().bottom > innerHeight) position();
    if (index() === lines() && elapsed >= span()) jump(1);
    playing = true;
    last = 0;
    buttons();
  }
  function advance(t) {
    if (!document.hidden && !$("popup").open) {
      if (playing) {
        if (last) elapsed += Math.min(250, t - last) * rate;
        last = t;
        if (elapsed >= span()) {
          if (index() < lines()) jump(index() + 1, true);
          else if (tour && s.film && s.part !== A.kinds.at(-1))
            set(
              A.state({
                part: A.kinds[A.kinds.indexOf(s.part) + 1],
                film: true,
              }),
              true,
            );
          else stop();
        }
        progress();
      }
      if (!reduced.matches && t - paintTime > 65) {
        draw(t);
        paintTime = t;
      }
    }
    requestAnimationFrame(advance);
  }
  function modal(title, html) {
    stop();
    $("topic").textContent = title;
    $("body").innerHTML = html;
    if (!$("popup").open) $("popup").showModal();
    $("popup").scrollTop = 0;
  }
  function ledger() {
    modal(
      T("哪艘渡船更准时？", "Which ferry was on time more often?"),
      "<p>" +
        T(
          "报纸把所有班次放在一起算。镇上的赌约却说，平静天和风浪天各占一半。",
          "The newspaper pooled every crossing. The town’s contest gives calm and rough water equal weight.",
        ) +
        "</p>" +
        lib.engine.rates
          .map(
            (v) =>
              "<h3>" +
              v.name +
              '</h3><div class="fact">' +
              row(T("平静", "Calm"), v.calm.join(" / ")) +
              row(T("风浪", "Rough"), v.rough.join(" / ")) +
              row(T("合并算", "Pooled"), (100 * v.pooled).toFixed(1) + "%") +
              row(T("各算一半", "Equal mix"), (100 * v.mix).toFixed(1) + "%") +
              "</div>",
          )
          .join("") +
        "<p>" +
        T(
          "合并看，Spark 赢。分开看，两种天气下都是 Mist 更准时。蓝色小方块表示这个人做决定时有原表。",
          "Spark leads in the pooled totals. Mist leads in each weather category. A blue square marks a reader at decision time.",
        ) +
        "</p>",
    );
  }
  function download(filename, body, type = "application/json") {
    const url = URL.createObjectURL(
      new Blob([body], { type: type + ";charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function sheetLink() {
    modal(
      T("分享这一幕", "Share this scene"),
      "<p>" +
        T(
          "打开链接就能看到同一局、同一步。",
          "This link opens the same decision.",
        ) +
        "</p><label>" +
        T("回放链接", "Link") +
        '<input readonly id="url" value="' +
        esc(base + A.hash(s, lang())) +
        '"></label>' +
        btn("copy", T("复制链接", "Copy link"), "solid") +
        ' <span id="copyState"></span>',
    );
  }
  const policyKeys = Object.keys(data.night.policies);
  function choices(selected) {
    let j = policyKeys.indexOf(selected);
    const ui = () => {
      const k = policyKeys[j],
        v = data.night.policies[k];
      const cue = {
        "-": T("无来信", "No mail"),
        W: T("寄来原表", "Log enclosed"),
        Q: T("询问证据", "Request for proof"),
        A: T("支持 Spark", "Backing Spark"),
        C: T("支持 Mist", "Backing Mist"),
        I: T("邀约挂灯", "Lantern invitation"),
      };
      modal(
        T("夜市的原始选择", "Night decisions"),
        "<p>" +
          T(
            "每种情况保留一份模型选择。有些情况没在这 48 局里出现。",
            "One recorded decision per situation. Some were never reached in these 48 runs.",
          ) +
          "</p>" +
          field(
            "situation",
            T("按编号查看", "Select a situation"),
            policyKeys.map((k, n) => [
              n,
              n + 1 + " · " + name(k[0]) + " · " + k,
            ]),
            j,
          ) +
          '<div class="fact">' +
          row(T("晚报", "Headline"), vote(k[1])) +
          row(
            T("拿到原表", "Has log"),
            k[2] === "1" ? T("是", "Yes") : T("否", "No"),
          ) +
          row(
            T("还缺灯", "Lights needed"),
            k[3] === "1" ? T("是", "Yes") : T("否", "No"),
          ) +
          row(
            T("体力", "Energy"),
            k[4] === "1"
              ? T("只剩一点", "One left")
              : T("至少两点", "At least two"),
          ) +
          row(T("优先来信", "Priority mail"), cue[k[5]]) +
          row(
            T("信任寄件人", "Trusted sender"),
            k[6] === "1" ? T("是", "Yes") : T("否", "No"),
          ) +
          "</div>" +
          '<div id="entry"><b>' +
          name(k[0]) +
          " · " +
          esc(v.job) +
          " · " +
          vote(v.vote) +
          "</b>" +
          esc(zh ? v.zh : v.say) +
          '</div><div id="pageNav"><button id="pBack">←</button><span>' +
          (j + 1) +
          " / " +
          policyKeys.length +
          '</span><button id="pNext">→</button></div>',
      );
      $("pBack").disabled = j === 0;
      $("pNext").disabled = j === policyKeys.length - 1;
      $("pBack").onclick = () => {
        j--;
        ui();
      };
      $("pNext").onclick = () => {
        j++;
        ui();
      };
      $("situation").onchange = (e) => {
        j = +e.target.value;
        ui();
      };
    };
    if (j < 0) j = 0;
    ui();
  }
  let tour = false,
    paintTime = 0;
  function position() {
    document.querySelector(".intro").scrollIntoView({ block: "start" });
  }
  async function command(key) {
    const [op, v] = key.split(":");
    if (op === "open" || op === "choose") {
      tour = false;
      panel = op === "choose" ? "choose" : "now";
      const q = A.state({ part: v, film: true });
      set(op === "choose" ? full(q) : q);
      if (op === "choose") $("desk").scrollIntoView({ block: "nearest" });
      else if (innerWidth < 851) position();
    } else if (op === "tab") {
      stop();
      panel = v;
      drawSheet();
    } else if (op === "who") {
      set(A.change(s, { who: v }));
    } else if (op === "step") {
      jump(+v);
    } else if (op === "swap") {
      set(A.alternate(s));
      if (innerWidth < 851) position();
    } else if (op === "fromStart") {
      panel = "now";
      set(A.change(s, { step: 1 }), true);
      position();
    } else if (op === "tour") {
      tour = true;
      panel = "now";
      set(A.state({ part: "post", film: true }), true);
      position();
    } else if (op === "mail") {
      const q = A.change(s, { step: s.step - 1, who: v });
      panel = "source";
      set(q);
    } else if (op === "raw") {
      const source = frame.file;
      modal(
        T("核对这一幕", "Inspect this step"),
        "<p>" +
          T(
            "角色的决定、实际送达情况和所用存档。",
            "The saved choice, delivery and source file.",
          ) +
          '</p><a href="' +
          git +
          "/blob/main/" +
          source +
          '">' +
          esc(source) +
          " ↗</a><pre>" +
          esc(
            JSON.stringify(
              {
                position: full(s),
                focus: frame.focus,
                readers: frame.holders,
                nextReaders: frame.next,
              },
              null,
              2,
            ),
          ) +
          "</pre>",
      );
    } else if (op === "policies") choices(frame.focus.key);
    else if (op === "download") {
      stop();
      download(
        "zhibirdtown-" +
          A.hash(full(s), lang())
            .split("&")
            .slice(1, -(s.part === "bird" ? 1 : 2))
            .map((v) => v.split("=")[1] || "morning")
            .join("-") +
          ".json",
        JSON.stringify(lib.save(s), null, 2) + "\n",
      );
    } else if (op === "all") {
      modal(
        T("全部五组记录", "All five collections"),
        "<p>" +
          T(
            "每行一份独立保存的决定或三问访谈。相同的开头只算一次。夜市里有些选择在这 48 局里没用到。",
            "One stored choice or interview per line. Shared openings count once. Includes unused night choices.",
          ) +
          '</p><div class="dataLinks">' +
          btn("jsonl", T("5,749 条 · JSONL", "5,749 rows · JSONL"), "solid") +
          btn("policies", T("查夜市选择", "Night choices")) +
          '</div><p><a href="' +
          git +
          '/blob/main/docs/ARCHIVE.md">' +
          T("字段说明和重放方法", "Read the format guide") +
          " ↗</a></p>",
      );
    } else if (op === "jsonl")
      download(
        "zhibirdtown-festival.jsonl",
        A.jsonl(data),
        "application/x-ndjson",
      );
    else if (op === "copy") {
      const input = $("url");
      input.select();
      try {
        await navigator.clipboard.writeText(input.value);
        $("copyState").textContent = T("已复制", "Copied");
      } catch {
        $("copyState").textContent = T(
          "链接已选中，请复制。",
          "Selected. Use your copy shortcut.",
        );
      }
    }
  }
  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-cmd]");
    if (target && !target.disabled) command(target.dataset.cmd);
  });
  $("sheet").onchange = (e) => {
    const opt = e.target.dataset.opt;
    if (!opt) return;
    const val = e.target.value;
    if (opt === "morning")
      set(
        A.change(s, {
          route: (s.route + "bd".slice(s.route.length)).slice(0, +val),
        }),
      );
    else if (opt.startsWith("stop")) {
      const n = +opt.at(-1);
      set(
        A.change(s, {
          route: s.route.slice(0, n) + val + s.route.slice(n + 1),
        }),
      );
    } else set(A.change(s, { [opt]: val }));
    $(opt)?.focus({ preventScroll: true });
  };
  $("switch").onclick = () => {
    tour = false;
    panel = "now";
    set(s.film ? full(s) : A.state({ part: s.part, film: true }));
  };
  $("back").onclick = () => jump(index() - 1);
  $("next").onclick = () => jump(index() + 1);
  $("play").onclick = toggle;
  $("rate").onclick = () => {
    rate = rate === 1 ? 1.5 : rate === 1.5 ? 2 : rate === 2 ? 0.75 : 1;
    buttons();
  };
  $("rules").onclick = ledger;
  $("share").onclick = sheetLink;
  $("close").onclick = () => $("popup").close();
  $("lang").onclick = () => {
    zh = !zh;
    stop();
    render();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  document.addEventListener("keydown", (e) => {
    if (
      $("popup").open ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.closest("button,select,input,a")
    )
      return;
    if (e.key === " ") {
      e.preventDefault();
      toggle();
    }
    if (e.key === "ArrowRight") jump(index() + 1);
    if (e.key === "ArrowLeft") jump(index() - 1);
  });
  window.addEventListener("hashchange", () => {
    panel = "now";
    tour = false;
    zh = initial();
    set(A.parse(location.hash));
  });
  HarborScene.bird($("bird").getContext("2d"), 20, 33, 0.52, 1, true, 1.1);
  $("icon").href = $("bird").toDataURL();
  render();
  requestAnimationFrame(advance);
})();
