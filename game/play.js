// zhibirdtown · The Lantern Post. All NPC decisions are part of the edition.
(() => {
  "use strict";
  // A pasted share link can change only the fragment of the current page.
  window.addEventListener("hashchange", () => location.reload());
  const $ = (id) => document.getElementById(id);
  const data = JSON.parse($("records").textContent),
    model = Harbor.create(data);
  const ids = Harbor.ids,
    at = Harbor.index,
    log = Harbor.isLog,
    chars = data.actors;
  const canonical = "https://zhibird.github.io/zhibirdtown/";
  const repo = "https://github.com/zhibird/zhibirdtown";
  const P = new URLSearchParams(location.hash.slice(1));
  if (["town", "compare", "route", "notes", "cards"].includes(P.get("page"))) {
    location.replace("lab.html#" + P.toString());
    return;
  }
  const esc = (s) =>
    String(s ?? "").replace(
      /[<>&"']/g,
      (k) =>
        ({
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
          "&": "&amp;",
        })[k],
    );
  const old = () => {
    try {
      return JSON.parse(localStorage.getItem("zhibirdtown-v1") || "{}") || {};
    } catch {
      return {};
    }
  };
  let past = old();
  function remember(patch) {
    past = { ...past, ...patch };
    try {
      localStorage.setItem("zhibirdtown-v1", JSON.stringify(past));
    } catch {}
  }
  let zh =
    P.get("lang") === "zh" ||
    (!P.has("lang") && (past.lang || navigator.language).startsWith("zh"));
  let route = Harbor.valid(P.get("r")) ? P.get("r") : "";
  let headline =
    route.length === 3 && ["A", "B", "C"].includes(P.get("paper"))
      ? P.get("paper")
      : null;
  let mode = headline
    ? "done"
    : route && P.get("at") === "dusk"
      ? "dusk"
      : route.length === 3
        ? "press"
        : "day";
  let difficulty = ["0", "1", "2"].includes(P.get("level"))
    ? Number(P.get("level"))
    : 0;
  let selected = -1,
    topic = "talk",
    state = model.play(route),
    modalName = "",
    modalArg = "",
    timer = 0,
    notif = 0;
  let comparedAt = 2,
    alternative = "",
    beforeSwap = "";
  const g = () => data.goals[difficulty];
  const t = (cn, en) => (zh ? cn : en);
  const actor = (i) => chars[ids[i]];
  const name = (i) => esc(zh ? actor(i).zh : actor(i).name);
  const role = (i) => esc(zh ? actor(i).roleZh : actor(i).role);
  const say = (a) => esc(zh ? a.zh : a.say),
    aside = (a) => esc(zh ? a.mind : a.thought);
  const nDays = () => (mode === "dusk" ? route.length - 1 : route.length);
  const day = (n) =>
    (zh
      ? ["周三", "周四", "周五", "周六"]
      : ["Wednesday", "Thursday", "Friday", "Saturday"])[n];
  const dayMini = (n) =>
    (zh ? ["周三", "周四", "周五", "周六"] : ["Wed", "Thu", "Fri", "Sat"])[n];
  const actionTitle = (a) =>
    ({
      copy: t("寄出天气表", "Sent the log"),
      tell: t("传话", "Sent an opinion"),
      ask: t("问个问题", "Sent a question"),
      light: t("挂灯", "Lit a lantern"),
      vote: t("投票", "Voted"),
    })[a.job];
  const mood = (a) =>
    ({
      hopeful: t("期待", "Hopeful"),
      wary: t("谨慎", "Wary"),
      proud: t("自豪", "Proud"),
      curious: t("好奇", "Curious"),
      busy: t("忙碌", "Busy"),
      worried: t("担心", "Worried"),
    })[a.mood];
  const vote = (v) =>
    ({ A: "Spark", B: t("待定", "Undecided"), C: "Mist" })[v] || "—";
  const difficultyName = (i) =>
    [t("启航", "Classic"), t("夜航", "Hard"), t("领航", "Expert")][i];
  const percent = (r) => (r * 100).toFixed(1) + "%";
  const num = (n) => n.toLocaleString(zh ? "zh-CN" : "en-US");
  const incl = (c) => (log(c) ? t("送表", "Log") : t("点灯", "Light"));
  const symbolName = (c) => incl(c) + " · " + name(at(c));
  const verified = (i) =>
    mode === "dusk" ? state.rounds.at(-1).work[i] : state.people[i];
  const pronoun = (i) => t("与" + name(i) + "交谈", "Talk to " + name(i));
  function url(r = route, p = headline, phase = mode, level = difficulty) {
    const f = new URLSearchParams({ lang: zh ? "zh" : "en" });
    if (r) f.set("r", r);
    if (p) f.set("paper", p);
    if (phase === "dusk" && r && !p) f.set("at", "dusk");
    if (level) f.set("level", level);
    return "#" + f.toString();
  }
  const laboratory = () => "lab.html#lang=" + (zh ? "zh" : "en");
  const nightURL = () =>
    "night.html#lang=" +
    (zh ? "zh" : "en") +
    (mode === "done"
      ? "&r=" +
        route +
        "&paper=" +
        headline +
        "&start=edition&level=" +
        difficulty
      : "");
  const paths = {
    ledger: "M5 3h14v18H5z M9 3v18 M12 8h4 M12 12h4 M12 16h3",
    lamp: "M9 2h6 M12 2v2 M6 6Q12 3 18 6Q22 12 18 17Q12 20 6 17Q2 12 6 6 M9 6q-3 5 0 11 M15 6q3 5 0 11 M12 19v3",
    mail: "M3 5h18v14H3z M3 6l9 7 9-7",
    rewind: "M5 8V3 M5 8h5 M5 8a8 8 0 1 1-1 8",
    people:
      "M16 20v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2 M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M16 4a3 3 0 0 1 0 6 M18 14q4 0 4 6",
    sound: "M3 9h4l5-4v14l-5-4H3z M16 8q3 4 0 8 M19 5q5 7 0 14",
    mute: "M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6",
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17v.2",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2",
    moon: "M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12 M18 4v6 M15 7h6",
    lab: "M8 3h8 M10 3v6L4 19q-.5 2 2 2h12q2.5 0 2-2L14 9V3 M7 15h10",
    filter:
      "M3 7h3 M10 7h11 M3 17h11 M18 17h3 M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M18 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    branch: "M4 5v8q0 5 5 5h11 M8 18q0-12 6-12h6 M17 3l3 3-3 3 M17 15l3 3-3 3",
    arrow: "M4 12h16 M14 6l6 6-6 6",
    star: "M12 2l3 6.4 7 .9-5.2 5.1 1.3 7-6.1-3.5-6.1 3.5 1.3-7L2 9.3l7-.9z",
    link: "M10 14a4 4 0 0 1 0-6l4-4a4.25 4.25 0 0 1 6 6l-2 2M14 10a4 4 0 0 1 0 6l-4 4a4.25 4.25 0 0 1-6-6l2-2",
    stamp: "M5 19h14 M3 16h18v-3l-6-3V7a3 3 0 1 0-6 0v3l-6 3z",
  };
  const icon = (i) =>
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[i] +
    '"/></svg>';
  const button = (cmd, label, cl = "btn", more = "") =>
    '<button type="button" class="' +
    cl +
    '" data-do="' +
    esc(cmd) +
    '" ' +
    more +
    ">" +
    label +
    "</button>";
  const link = (href, label, cl = "") =>
    '<a class="' +
    cl +
    '" rel="noopener noreferrer" target="_blank" href="' +
    esc(href) +
    '">' +
    label +
    "</a>";
  const aria = (s) => 'aria-label="' + esc(s) + '" title="' + esc(s) + '"';
  const checked = (v) => 'aria-pressed="' + String(!!v) + '"';
  const face = (i) =>
    '<span class="face" style="--tone:' +
    TownArt.P[i] +
    '"><canvas aria-hidden="true" width="23" height="29" data-face="' +
    i +
    '"></canvas></span>';
  const stamp = () =>
    '<span class="stamp"><canvas width="34" height="33" data-bird aria-hidden="true"></canvas></span>';
  const quote = (s) =>
    "<blockquote>" + t("「", "“") + s + t("」", "”") + "</blockquote>";
  const note = (s) => '<div class="sub note">' + s + "</div>";
  const mini = (s) => '<div class="mini">' + s + "</div>";
  const txt = (s) => "<p>" + s + "</p>";
  const chip = (s, cl = "") => '<span class="tag ' + cl + '">' + s + "</span>";
  const small = (s) => '<span class="sub">' + s + "</span>";
  const tagline = (a, b) => '<div class="spaced">' + a + b + "</div>";
  const stat = (label, value) =>
    '<div class="inrow"><span class="fill">' +
    label +
    "</span><strong>" +
    value +
    "</strong></div>";
  const full = () => Number(data.report.full);
  const detail = (a, i) => {
    if (a.job === "vote") return vote(a.vote);
    if (a.job === "light") return "+1 " + t("盏灯", "lantern");
    return name(i) + " → " + name(at(a.to));
  };
  const badge = (i) =>
    verified(i).has
      ? chip(t("拿到表了", "Has log"), "sky")
      : chip(t("还没拿到", "No log"), "warm");
  function itemLink() {
    return button(
      "ledger",
      icon("ledger") +
        "<span><b>" +
        t("看两艘船的记录", "Open the weather log") +
        "</b><small>" +
        t(
          "分开看，有风浪和没风浪时各准点几趟",
          "See how often each boat arrived on time",
        ) +
        "</small></span><em>↗</em>",
      "card-link",
    );
  }
  function drawFaces() {
    document.querySelectorAll("canvas[data-face]").forEach((b) => {
      const c = b.getContext("2d");
      c.clearRect(0, 0, b.width, b.height);
      TownArt.actor(c, +b.dataset.face, 11, 26, 0, 1, 1);
    });
    document.querySelectorAll("canvas[data-bird],#logo").forEach((b) => {
      let c = b.getContext("2d");
      c.clearRect(0, 0, 34, 33);
      HarborScene.bird(c, 16, 30, 0.33, 1, true);
    });
  }
  let audio = null,
    enabled = false;
  function notes(frequencies = [493, 659], dt = 0.085, volume = 0.045) {
    if (!enabled || !audio) return;
    if (audio.state === "suspended") audio.resume().catch(() => {});
    frequencies.forEach((f, n) => {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        begin = audio.currentTime + n * dt;
      osc.type = n % 2 ? "sine" : "triangle";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, begin);
      gain.gain.exponentialRampToValueAtTime(volume, begin + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, begin + 0.32);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(begin);
      osc.stop(begin + 0.34);
    });
  }
  function notify(text) {
    $("toast").textContent = text;
    clearTimeout(notif);
    notif = setTimeout(() => ($("toast").textContent = ""), 2800);
  }
  function sky(text) {
    $("skyhint").textContent = text;
    clearTimeout(timer);
    if (text) timer = setTimeout(() => ($("skyhint").textContent = ""), 2750);
  }
  function talkLine(i) {
    return [
      t(
        "还记得上回剪彩吗？码头太黑，我连剪刀都找不着。",
        "Last time I cut a ribbon on a dark pier. I’d like to see the scissors this year.",
      ),
      t(
        "头版是我写的。要是算错了，现在改还来得及。",
        "I wrote that story about Spark. Look, the ink’s still wet.",
      ),
      t(
        "你等会儿。我去翻翻两条船的出航记录。",
        "Give me a minute. I’ll pull the sailing records for both boats.",
      ),
      t(
        "我开的是 Mist。我们出了多少趟大风天的船，报纸上写了吗？",
        "I steer Mist. The paper counted our trips. Did it count the storms?",
      ),
      t(
        "灯我来接线。你帮我扶一下梯子？",
        "I tuned Spark. I also wire the lanterns. There’s only room for one kit in my bag.",
      ),
      t(
        "早上那班船又晚了。你看，店里还坐着好几个等船的。",
        "A customer mutters about a late boat and the whole town knows before the tea cools.",
      ),
    ][i];
  }
  function drawn() {
    const q = mode === "dusk";
    const shown = q ? state.rounds.at(-1).work : state.people;
    const dayIndex = nDays(),
      totals = model.sum(shown);
    return { dayIndex, shown, ...totals };
  }
  function navbar() {
    const navbtn = (cmd, k, label) =>
      button(
        cmd,
        icon(k) + '<span class="nav-label">' + label + "</span>",
        "",
        aria(label),
      );
    $("tools").setAttribute("aria-label", t("游戏选项", "Game controls"));
    $("tools").innerHTML =
      '<a class="house-link" href="demo.html#lang=' +
      (zh ? "zh" : "en") +
      '">' +
      t("实机演示", "Demos") +
      "</a>" +
      navbtn("journal", "mail", t("邮袋", "Postbag")) +
      navbtn("goals", "star", t("挑战", "Challenges")) +
      '<a class="nightvisit" href="' +
      esc(nightURL()) +
      '" ' +
      aria(t("夜市模拟", "Night shift")) +
      ">" +
      icon("moon") +
      '<span class="nav-label">' +
      t("夜市", "Night shift") +
      "</span></a>" +
      navbtn("help", "help", t("玩法", "How to play")) +
      '<a class="lab" href="' +
      esc(laboratory()) +
      '" ' +
      aria(t("七天实验室", "Seven-day lab")) +
      ">" +
      icon("lab") +
      '<span class="nav-label">' +
      t("实验室 ↗", "Lab ↗") +
      "</span></a>" +
      button(
        "sound",
        icon(enabled ? "sound" : "mute"),
        "key",
        aria(
          enabled
            ? t("关闭音效", "Mute sounds")
            : t("开启音效", "Enable sounds"),
        ) +
          " " +
          checked(enabled),
      ) +
      button(
        "lang",
        t("EN", "中文"),
        "key",
        aria(t("Switch to English", "切换为中文")),
      );
    $("close").setAttribute("aria-label", t("关闭", "Close"));
  }
  function hud() {
    const { dayIndex: d, informed, lights } = drawn();
    const phase =
      mode === "dusk"
        ? t("入夜", "Dusk")
        : mode === "done"
          ? t("灯节", "Lantern night")
          : mode === "press"
            ? t("截稿", "Press time")
            : t("早晨", "Morning");
    const weather = t(
      ["晴空", "海雾", "晚霞", "灯节"][d],
      ["Clear sky", "Sea mist", "Amber sky", "Lantern fair"][d],
    );
    const metric = (item, id, value, met, cls = "") =>
      button(
        "goals",
        icon(item) +
          '<span class="label">' +
          id +
          "</span><b>" +
          value +
          "</b>",
        "metric " + cls + (met ? " win" : ""),
        aria(id + " " + value),
      );
    $("hud").innerHTML =
      '<div class="date">' +
      icon(mode === "dusk" || mode === "done" ? "moon" : "sun") +
      '<div class="phase"><strong>' +
      day(d) +
      " · " +
      phase +
      "</strong><span>" +
      weather +
      "　/　" +
      difficultyName(difficulty) +
      "</span></div></div>" +
      '<div class="stats">' +
      metric(
        "mail",
        t("拿到表", "Log holders"),
        informed + "/6",
        informed === 6,
        "copy",
      ) +
      metric(
        "lamp",
        t("灯笼", "Lanterns"),
        lights + "/" + g().lights,
        lights >= g().lights,
      ) +
      button(
        "rewind",
        icon("rewind") + "<span> " + t("回溯", "Rewind") + "</span>",
        "reset",
        aria(t("回到任意一天", "Rewind the week")) +
          (!route ? " disabled" : ""),
      ) +
      "</div>";
  }
  function cast() {
    $("crew").innerHTML = ids
      .map((k, i) => {
        const person = verified(i);
        const w =
          mode === "done"
            ? vote(state.votes[i].vote)
            : mode === "dusk"
              ? actionTitle(state.rounds.at(-1).ballots[i])
              : person.has
                ? t("已拿到表", "Has log")
                : role(i);
        return button(
          "meet:" + i,
          face(i) + "<span><b>" + name(i) + "</b><em>" + w + "</em></span>",
          "resident",
          checked(selected === i) + " " + aria(pronoun(i)),
        );
      })
      .join("");
    $("pins").innerHTML = ids
      .map((k, i) =>
        button(
          "meet:" + i,
          "<span><i></i>" +
            name(i) +
            (verified(i).has ? "<em>◆</em>" : "") +
            "</span>",
          "pin",
          'style="--tone:' +
            TownArt.P[i] +
            '" data-active="' +
            (selected === i) +
            '" ' +
            aria(name(i) + " · " + role(i)),
        ),
      )
      .join("");
    $("art").setAttribute(
      "aria-label",
      t(
        "花楸港。用方向键飞行，按 E 和最近的居民交谈，或点下方头像。",
        "Port Rowan. Fly with the arrow keys and press E near a resident, or use the portraits.",
      ),
    );
  }
  function byline(label, right = "", k = "mail") {
    return (
      '<div class="byline"><b>' + icon(k) + label + "</b>" + right + "</div>"
    );
  }
  function portrait(i, more = "") {
    return (
      '<div class="nameband large">' +
      face(i) +
      '<div class="who"><h2>' +
      name(i) +
      "</h2><small>" +
      role(i) +
      "</small></div>" +
      more +
      "</div>"
    );
  }
  function task(n, label) {
    return (
      '<div class="taskline"><span class="token">' +
      n +
      "</span><span>" +
      label +
      "</span></div>"
    );
  }
  function chooseAction(i) {
    const repeat = state.people[i].has;
    return (
      '<div class="base">' +
      mini(t("选完今天就过去了", "Pick one to end today’s shift")) +
      '<div class="actions" style="margin-top:9px">' +
      button(
        "visit:" + ids[i],
        icon("mail") +
          (repeat
            ? t("请他再寄一份", "Ask to forward")
            : t("送一份表", "Give the log")),
        "block blue",
      ) +
      button(
        "visit:" + ids[i].toUpperCase(),
        icon("lamp") + t("一起挂灯 +1", "Hang a light +1"),
        "block honey",
      ) +
      "</div></div>"
    );
  }
  function letterHead() {
    return (
      byline(
        t("花楸港 · 灯节特刊", "Port Rowan · Special edition"),
        t("第 01 期", "No. 01"),
        "stamp",
      ) +
      '<div class="spaced head"><h1>' +
      t("哪艘船更准点？", "The Lantern Post") +
      "</h1>" +
      stamp() +
      "</div>" +
      txt(
        t(
          "镇报说 Spark 更准点。船长索尔不服气：“遇上大风，出海的多半是我的 Mist。”",
          "The paper says Spark runs on time. Sol objects. “My ferry takes most of the rough crossings.”",
        ),
      ) +
      '<div class="frontpage">' +
      model.rates
        .map(
          (x) =>
            "<div><span>" +
            x.name +
            "</span><strong>" +
            percent(x.pooled) +
            "</strong></div>",
        )
        .join("") +
      "</div>" +
      txt(
        t(
          "要是两艘船都有一半航程碰上风浪，谁更准点？",
          "Which ferry wins if both kinds of weather count equally?",
        ),
      ) +
      itemLink() +
      task(
        1,
        t(
          "你是邮差。三天，每天选一家。送份表，或者帮忙挂盏灯。",
          "Fly to one neighbor each day. Share the log or hang a light.",
        ),
      ) +
      task(
        2,
        t(
          "周六前把表传给六个人，挂够 " +
            g().lights +
            " 盏灯。开票时大家都要选对船。",
          "Get six correct votes, light " +
            g().lights +
            " lanterns and print the right winner.",
        ),
      ) +
      '<div class="base">' +
      button(
        "choose",
        t("先去谁家？", "Choose your first stop") + icon("arrow"),
        "block main",
      ) +
      '<a class="after-hours" href="demo.html#lang=' +
      (zh ? "zh" : "en") +
      '">' +
      t(
        "看实机演示 · 下班以后他们去了哪儿？",
        "Watch the neighbors after work →",
      ) +
      "</a>" +
      "</div>"
    );
  }
  function peopleRow(i) {
    return (
      '<div class="info-strip">' +
      small(t("常联系", "Contacts")) +
      '<div class="people">' +
      actor(i)
        .links.split("")
        .map((k) =>
          button(
            "meet:" + at(k),
            face(at(k)) + name(at(k)),
            "miniature",
            aria(t("去找", "Visit ") + name(at(k))),
          ),
        )
        .join("") +
      "</div></div>"
    );
  }
  function morning() {
    if (selected < 0) {
      if (!route) return letterHead();
      const last = state.rounds.at(-1);
      const fresh = state.people
        .map((p, i) => (p.has && !last.work[i].has ? name(i) : ""))
        .filter(Boolean);
      const a = state.people
        .map((p, i) => (!p.has ? name(i) : ""))
        .filter(Boolean);
      return (
        byline(t("晨间投递", "Morning mail"), dayMini(route.length)) +
        '<div class="spaced head"><h2>' +
        (fresh.length
          ? t(
              fresh.length + " 人刚拿到了表",
              fresh.length +
                " new " +
                (fresh.length === 1 ? "reader" : "readers"),
            )
          : t("拿到表的还是昨天那几个人", "No new readers today")) +
        "</h2>" +
        stamp() +
        "</div>" +
        txt(
          fresh.length
            ? t(
                "昨晚的表送到了" + fresh.join("、") + "。",
                "Overnight copies reached " + fresh.join(", ") + ".",
              )
            : last.ballots.some((a) => a.job === "copy")
              ? t(
                  "昨晚寄出的表，都到了手上已经有一份的人家。",
                  "Every new copy went to someone who already had one.",
                )
              : t("昨晚没人寄表。", "Nobody sent a copy last night."),
        ) +
        stat(
          t("昨晚新增灯笼", "New lanterns"),
          "+" + (state.lights - model.sum(last.before).lights),
        ) +
        stat(t("还能去几家", "Visits left"), 3 - route.length) +
        note(
          a.length
            ? t(
                "还在等表的有" + a.join("、") + "。",
                "Still waiting for a copy · " + a.join(", "),
              )
            : t(
                "六份表都送到了。去看看灯挂够了没。",
                "Everyone has the log. A good time to light the quay.",
              ),
        ) +
        '<div class="sides">' +
        button("journal", t("读昨晚的信", "Read the mail")) +
        button("ledger", t("看天气表", "Check the log")) +
        "</div>" +
        '<div class="base">' +
        button(
          "choose",
          t("下一站去哪？", "Choose a neighbor") + icon("arrow"),
          "block main",
        ) +
        "</div>"
      );
    }
    const i = selected,
      p = state.people[i],
      last = p.history.at(-1);
    const quoteLine =
      topic === "talk"
        ? last
          ? aside(last)
          : talkLine(i)
        : last
          ? say(last)
          : t(
              "今天还没人给我写信。",
              "The mailbag just came in. Nothing from my neighbors yet.",
            );
    const immediate = p.arrivals[0];
    const lastAction = last
      ? dayMini(route.length - 1) +
        " · " +
        actionTitle(last) +
        (last.to !== "-" ? " → " + name(at(last.to)) : "")
      : t("见面的话", "At the door");
    const held = immediate
      ? t("这份表来自", "Copy from ") +
        (immediate.from === "player"
          ? t("你", "you")
          : name(at(immediate.from)))
      : t("手里还没有天气表。", "No verified log in hand.");
    return (
      byline(
        t("今天拜访谁", "Today's visit"),
        button("intro", t("← 返回", "← Back"), "smallbtn"),
      ) +
      portrait(i, badge(i)) +
      '<div class="speaking">' +
      small(topic === "talk" ? t("随口聊聊", "An aside") : lastAction) +
      quote(quoteLine) +
      (last
        ? button(
            "topic",
            topic === "talk"
              ? t("昨晚你说了什么？", "What did you say?")
              : t("你当时怎么想？", "What was on your mind?"),
            "smallbtn",
          )
        : small(t("第一次见面", "First meeting"))) +
      "</div>" +
      (data.morning
        ? button(
            "interview",
            t(
              "和" + name(i) + "聊几句 →",
              "Ask " + name(i) + " about the town →",
            ),
            "chatlink",
          )
        : "") +
      '<div class="info-strip">' +
      small(held) +
      button(
        "memory:" + i,
        t("看信 ", "Mail & memory ") + p.mail.length + " ↗",
        "smallbtn",
      ) +
      "</div>" +
      peopleRow(i) +
      note(
        p.has
          ? t(
              "对方手里有表了。可以请他再寄一份，也可以帮他挂灯。",
              "This resident has the log. Ask for another handoff or add one lantern yourself.",
            )
          : t(
              "送表后，收件人也能转寄。挂灯能让码头多亮一盏。",
              "A new reader can forward a copy. Hanging a light uses the visit instead.",
            ),
      ) +
      chooseAction(i)
    );
  }
  function interview(topicName = "fact") {
    const i = selected;
    const lines = data.conversations[data.morning[route][i]];
    const qs = {
      fact: t("报上说得对吗？", "What do you actually know?"),
      people: t("你想给谁写信？", "Who would you talk to?"),
      night: t("今天要我帮忙吗？", "What can I help with?"),
    };
    const key = Object.hasOwn(qs, topicName) ? topicName : "fact";
    const localized = (s) =>
      zh
        ? s.replace(/ *\b(Mina|Kit|Ada|Sol|Rue|Pip)\b */g, (n) =>
            name(ids.findIndex((_, j) => actor(j).name === n.trim())),
          )
        : s;
    const original = localized(esc(lines[key][zh ? 1 : 0]));
    const intro = {
      fact: [
        "我还没见着那张表。你说，镇报把大风天也算进去了吗？",
        "头版是我写的。我只算了总数，还没按天气分开看。",
        "报纸上是 Spark 领先。可我这儿还缺张按天气分开的表。",
        "我没说 Spark 慢。可你看看，两条船各跑过几趟大风天？",
        "我给 Spark 修过引擎，当然盼它赢。还是先看看记录吧。",
        "茶客都说 Spark 快。可我问他们碰上大风呢，没人答得上来。",
      ],
      people: [
        "我想问问基特，这几个数他是怎么算的。",
        "先找米娜。要是得改稿，我想赶在明早之前。",
        "我去问米娜要那张表。复印两份寄给同一个人有什么用？",
        "找基特。我得跟他讲讲，我们船员每天跑的是什么班。",
        "我想听听基特怎么说。我怕自己太偏心 Spark 了。",
        "米娜。坐下来喝杯茶，码头上的事她知道得多。",
      ],
      night: [
        "帮我试试那几盏灯？上回剪彩可把我摸黑摸怕了。",
        "你帮我挂头一盏吧。我手上全是油墨。",
        "帮我把第一盏灯挂起来。我腾不开手。",
        "我这哨子又卡住了。你能帮我瞧瞧吗？",
        "帮我扶住灯，我找找钳子。",
        "帮我挂盏灯吧，水要开了，我得进去看着。",
      ],
    };
    const edited = zh && !route;
    return (
      portrait(i, badge(i)) +
      mini(day(nDays()) + t(" · 上门之前", " · Before the visit")) +
      '<div class="speaking" style="margin-top:10px">' +
      small(qs[key]) +
      quote(edited ? intro[key][i] : original) +
      (edited
        ? '<details class="original"><summary>看原回答</summary><p>' +
          original +
          "</p></details>"
        : "") +
      "</div>" +
      '<div class="questions">' +
      Object.keys(qs)
        .map((k) =>
          button(
            "interview:" + k,
            qs[k],
            "btn" + (key === k ? " main" : ""),
            checked(k === key),
          ),
        )
        .join("") +
      "</div>" +
      note(
        t(
          "多聊几句也行。送表或挂灯才算过了一天。",
          "Ask as much as you like. A day passes when you deliver a log or hang a light.",
        ),
      ) +
      '<div class="sides">' +
      button("memory:" + i, t("查看信", "See the record")) +
      button("hide", t("回去做决定", "Choose your visit"), "btn main") +
      "</div>"
    );
  }
  function twilight() {
    const r = state.rounds.at(-1),
      i = selected < 0 ? r.target : selected;
    const a = r.ballots[i],
      inc = state.lights - model.sum(r.before).lights;
    const jobs = r.ballots.filter((x) => x.job === "copy").length;
    return (
      byline(
        t("晚间回信", "Evening post"),
        dayMini(r.day) + " · " + symbolName(r.symbol),
        "moon",
      ) +
      portrait(i, chip(mood(a))) +
      '<div class="speaking">' +
      small(actionTitle(a) + " · " + detail(a, i)) +
      quote(topic === "talk" ? say(a) : aside(a)) +
      button(
        "topic",
        topic === "talk"
          ? t("你为什么这么做？", "Why this choice?")
          : t("回到原话", "Read the line"),
        "smallbtn",
      ) +
      "</div>" +
      stat(t("今晚点亮", "New lights"), "+" + inc) +
      stat(t("寄出去的表", "Copies in transit"), jobs) +
      small(t("明早送到。", "Mail lands next morning.")) +
      '<div class="sides">' +
      button("letters:" + r.day, t("查看六人动态", "All six actions")) +
      button("memory:" + i, t("看信", "Memory")) +
      "</div>" +
      '<div class="base">' +
      button(
        "next",
        route.length === 3
          ? t("周六，去报社", "Saturday · To press")
          : t(
              "睡到" + day(route.length) + "早上",
              "Wake up on " + day(route.length),
            ) + icon("arrow"),
        "block main",
      ) +
      "</div>"
    );
  }
  function press() {
    let start =
      byline(
        t("周六 · 报纸要印了", "Saturday · Press time"),
        button("journal", t("邮袋", "Postbag"), "smallbtn"),
        "stamp",
      ) +
      "<h2>" +
      t("头版上写谁更准点？", "Which boat gets the headline?") +
      "</h2>" +
      txt(
        t(
          "编辑在等你的答复。记得把两种天气的准点率加起来除以二。",
          "The last mail is in. Give each kind of weather equal weight before naming a winner.",
        ),
      ) +
      itemLink();
    if (selected >= 0) {
      const i = selected,
        p = state.people[i],
        last = p.history.at(-1);
      start +=
        '<div class="speaking" style="margin-top:13px">' +
        small(name(i) + " · " + t("昨晚", "Last night")) +
        quote(aside(last)) +
        button(
          "memory:" + i,
          t("读今早的信", "This morning’s mail"),
          "smallbtn",
        ) +
        "</div>";
    } else {
      start += note(
        t(
          "六个人都投完票了。你选好就开票。",
          "Six sealed ballots are waiting. Print the headline to reveal the tally.",
        ),
      );
    }
    return (
      start +
      '<div class="base actions press">' +
      button("print:A", "Spark", "block blue") +
      button("print:C", "Mist", "block main") +
      '</div><div class="pager" style="margin-top:14px">' +
      button(
        "print:B",
        t("还拿不准，先不登", "Withhold the result"),
        "smallbtn",
      ) +
      "</div>"
    );
  }
  function outcomeText(s, choice, level) {
    const h = model.test(s, choice, level),
      win = h.win;
    if (win) return t("港口亮了，号外！", "The harbor shines!");
    if (choice !== model.winner)
      return choice === "B"
        ? t("空白的头版", "The missing headline")
        : t("明早要刊登更正", "A correction at dawn");
    if (s.informed < 6)
      return t("还有人没看到天气表", "Someone missed the log");
    if (s.correct < 6) return t("有人还没拿定主意", "A divided harbor");
    return t("船选对了，还差几盏灯", "Right call, dim quay");
  }
  function done() {
    const end = state.end,
      l = g(),
      result = model.test(end, headline, l);
    const who = selected < 0 ? null : state.votes[selected];
    const unmet = state.people
      .map((p, i) => (p.has ? "" : name(i)))
      .filter(Boolean);
    const info = unmet.length
      ? t(
          unmet.join("、") + "没拿到表。",
          "Missed the log · " + unmet.join(", ") + ".",
        )
      : t("六个人都拿到了表。", "Everyone received the log.");
    let by = byline(
      t("花楸港 · 周六号外", "Port Rowan · Saturday extra"),
      chip(
        result.win ? t("通关", "Cleared") : t("已付印", "Printed"),
        result.win ? "" : "warm",
      ),
      "stamp",
    );
    if (who) {
      by +=
        portrait(selected, chip(vote(who.vote))) +
        '<div class="speaking">' +
        small(mood(who)) +
        quote(topic === "talk" ? say(who) : aside(who)) +
        button(
          "topic",
          topic === "talk"
            ? t("让我再听听", "Another thought")
            : t("回到选票", "Back to vote"),
          "smallbtn",
        ) +
        "</div>" +
        '<div class="sides">' +
        button("memory:" + selected, t("看以前的信", "Trace memory")) +
        button("intro", t("回到结局", "Back to results")) +
        "</div>";
    } else {
      by +=
        "<h2>" +
        outcomeText(end, headline, l) +
        "</h2>" +
        txt(
          t(
            "你选了" + vote(headline) + "。",
            "Your choice · " + vote(headline) + ". ",
          ) +
            t(
              "两种天气各算一半，Mist 领先 8.5 个百分点。",
              "Mist wins by 8.5 points with equal weather weights.",
            ),
        ) +
        tagline(
          small(info),
          button("ledger", t("看算式", "Check math"), "smallbtn"),
        ) +
        stat(t("拿到表", "Read the log"), end.informed + "/6") +
        stat(t("投给 Mist", "Voted Mist"), end.correct + "/6") +
        stat(t("节日灯笼", "Lanterns"), end.lights + "/" + l.lights) +
        '<div class="info-strip">' +
        small(t("能过这关的走法", "Routes meeting this goal")) +
        "<b>" +
        num(data.report.wins[difficulty]) +
        " / 1,728</b></div>";
    }
    return (
      by +
      '<div class="base">' +
      button(
        "fork",
        icon("branch") + t("换一天试试", "Change one visit"),
        "block main",
      ) +
      '<div class="sides">' +
      button("share", icon("link") + t("明信片", "Postcard")) +
      button("restart", t("再来一局", "Play again")) +
      "</div>" +
      '<a class="after" href="' +
      esc(nightURL()) +
      '">' +
      icon("moon") +
      t("去夜市，接着玩 →", "Continue into the night →") +
      "</a>" +
      (beforeSwap
        ? '<div class="pager"><button class="smallbtn" data-do="swapBack">' +
          t("回到上条路线 ", "Previous route ") +
          esc(beforeSwap) +
          "</button></div>"
        : "") +
      "</div>"
    );
  }
  function footer() {
    let keyboard =
      '<div class="desktop"><kbd>WASD</kbd> ' +
      t("飞行", "Fly") +
      "　<kbd>E</kbd> " +
      t("和最近的人交谈", "Talk nearby") +
      "</div>";
    let controls =
      (data.guests
        ? button("guests", icon("star") + " " + t("对战 AI", "Race AI"), "pale")
        : "") +
      button("ledger", icon("ledger") + " " + t("天气表", "Ledger"), "pale") +
      button(
        "journal",
        icon("mail") + " " + t("投递记录", "Mail trail"),
        "pale",
      ) +
      button(
        "findings",
        icon("branch") + " " + t("1,728 条路线", "1,728 paths"),
        "pale",
      );
    $("foot").innerHTML = keyboard + '<div class="flex">' + controls + "</div>";
    $("colophon").innerHTML =
      "<span>" +
      t("这局用的是录好的决定", "Offline game · Recorded choices") +
      "</span>" +
      link(nightURL(), t("夜市模拟 ↗", "Night shift ↗")) +
      link(laboratory(), t("七天实验室 ↗", "Seven-day lab ↗")) +
      link(repo, "GitHub ↗") +
      button("about", t("制作与数据", "Credits & data"), "");
  }
  function draw(initial = false) {
    document.title = t("知鸟镇 · 谁更准点？", "zhibirdtown · The Lantern Post");
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.body.dataset.scene = mode;
    document.body.classList.toggle("night", ["dusk", "done"].includes(mode));
    navbar();
    hud();
    cast();
    $("paper").innerHTML =
      '<div class="contents">' +
      { day: morning, dusk: twilight, press, done }[mode]() +
      "</div>";
    footer();
    drawFaces();
    try {
      history.replaceState(null, "", url());
    } catch {}
    // A shared example in another tab must not replace a player's saved route.
    if (route && !initial)
      remember({
        last: { r: route, at: mode, paper: headline, level: difficulty },
      });
    sceneRefresh();
  }
  function weather(answers = false) {
    const r = model.rates;
    const c = (k, i) =>
      "<td><b>" +
      percent(r[i][k][0] / r[i][k][1]) +
      "</b><small>" +
      r[i][k].join(" / ") +
      "</small></td>";
    return (
      txt(
        t(
          "比如 90 / 100，就是跑了 100 趟，90 趟准点。镇报把两种天气加在一起算。",
          "The weather log counts on-time trips out of all trips in each condition. The paper pooled the voyages.",
        ),
      ) +
      "<table><thead><tr><th>" +
      t("水况", "Water") +
      "</th><th>Spark</th><th>Mist</th></tr></thead><tbody>" +
      "<tr><th>" +
      t("镇报", "Headline") +
      "</th><td>83.6%<small>92 / 110</small></td><td>33.6%<small>37 / 110</small></td></tr>" +
      "<tr><th>" +
      t("平静", "Calm") +
      "</th>" +
      c("calm", 0) +
      c("calm", 1) +
      "</tr><tr><th>" +
      t("风浪", "Rough") +
      "</th>" +
      c("rough", 0) +
      c("rough", 1) +
      "</tr>" +
      (answers
        ? '<tr class="em"><th>' +
          t("各半", "Equal mix") +
          "</th><td><b>" +
          percent(r[0].mix) +
          "</b></td><td><b>" +
          percent(r[1].mix) +
          "</b></td></tr>"
        : "") +
      "</tbody></table>" +
      note(
        t(
          "对每艘船，把“平静”和“风浪”两行的百分数相加，再除以二。",
          "Festival rule · Give calm and rough water equal weight. Find each percentage, then average the two.",
        ),
      ) +
      (answers
        ? "<h3>" +
          t("结果翻转了", "The order flips") +
          "</h3>" +
          txt(
            "Spark　(90% + 20%) ÷ 2 = 55.0%<br>Mist　(100% + 27%) ÷ 2 = 63.5%",
          ) +
          txt(
            t(
              "海面平静时，Spark 跑了 100 趟，Mist 只跑了 10 趟。两种天气分开比，都是 Mist 更准点。合在一起，名次反倒变了。",
              "Spark made more trips on calm water. The pooled ranking favors it, although Mist leads in both weather groups. This illustrates Simpson’s paradox. The record cannot tell us which crew caused delays.",
            ),
          )
        : '<div class="sides">' +
          button("answer", t("揭晓完整算式", "Reveal the math"), "btn main") +
          "</div>") +
      "<hr>" +
      small(
        t(
          "两艘船各跑了 110 趟。",
          "Fictional ledger · All four count rows are packaged in this game.",
        ),
      )
    );
  }
  function choose() {
    return (
      txt(
        t(
          "想先找谁聊聊？",
          "Pick a resident to talk. Only handing over the log or hanging a light advances time.",
        ),
      ) +
      '<div class="tiles">' +
      ids
        .map((id, i) =>
          button(
            "meet:" + i,
            '<div class="nameband">' +
              face(i) +
              '<div class="who"><b>' +
              name(i) +
              "</b><small>" +
              role(i) +
              "</small></div>" +
              badge(i) +
              "</div>" +
              small(
                t("能联系 ", "Can reach ") +
                  actor(i)
                    .links.split("")
                    .map((k) => name(at(k)))
                    .join(t("、", ", ")),
              ),
            "tile",
          ),
        )
        .join("") +
      "</div>"
    );
  }
  function sceneLine(a, i, withAsides = true) {
    return (
      '<div class="trackletter">' +
      tagline(
        '<div class="flex little">' + face(i) + "<b>" + name(i) + "</b></div>",
        chip(
          actionTitle(a) + (a.to === "-" ? "" : " → " + name(at(a.to))),
          a.job === "light" ? "warm" : a.job === "copy" ? "sky" : "",
        ),
      ) +
      txt(say(a)) +
      (withAsides
        ? small(t("心情", "Mood") + " · " + mood(a) + "　" + aside(a))
        : "") +
      "</div>"
    );
  }
  function letters(d) {
    const r = state.rounds[d];
    if (!r) return journal();
    return (
      tagline(
        mini(day(d) + " · " + symbolName(r.symbol)),
        button("journal", t("回到邮袋", "Back to postbag"), "smallbtn"),
      ) +
      txt(
        t(
          "这些信明早才到。",
          "These six decisions were made separately after the morning mail. Letters arrive tomorrow.",
        ),
      ) +
      r.ballots.map((a, i) => sceneLine(a, i)).join("")
    );
  }
  function journal() {
    const deliver = mode === "dusk";
    if (!route)
      return (
        txt(
          t(
            "邮袋里有一张天气表。第一封信还没寄出去。",
            "Your bag holds the weather log. No letters have gone out yet.",
          ),
        ) +
        itemLink() +
        '<div class="sides">' +
        button("choose", t("去找一位居民", "Meet a resident"), "btn main") +
        button("help", t("了解规则", "Rules")) +
        "</div>"
      );
    let html = txt(
      t(
        "蓝信封里夹着表，收件人明天就能再寄一份。",
        "A blue envelope carries the original. Letters and inventory are recorded separately.",
      ),
    );
    for (const r of state.rounds) {
      const incoming = r.day === state.rounds.length - 1 && deliver;
      html +=
        '<div class="tile each">' +
        tagline(
          mini(day(r.day)),
          chip(symbolName(r.symbol), r.blue ? "sky" : "warm"),
        ) +
        txt(
          t("新增灯笼 ", "Lanterns +") +
            (model.sum(r.work).lights - model.sum(r.before).lights) +
            " · " +
            t("寄出天气表 ", "Copies sent ") +
            r.ballots.filter((a) => a.job === "copy").length,
        ) +
        r.ballots
          .map((a, i) =>
            a.job !== "copy"
              ? ""
              : '<div class="inrow">' +
                icon("mail") +
                '<span class="fill">' +
                detail(a, i) +
                "</span>" +
                small(
                  incoming
                    ? t("投递中", "In transit")
                    : r.work[at(a.to)].has
                      ? t("重复送达", "Already held")
                      : r.mail[at(a.to)].filter((m) => m.job === "copy")
                            .length > 1
                        ? t("同时送达", "Met another copy")
                        : t("新读者", "New reader"),
                ) +
                "</div>",
          )
          .join("") +
        '<div class="sides">' +
        button(
          "letters:" + r.day,
          t("查看六封原话", "Read all six lines"),
          "smallbtn",
        ) +
        button("back:" + r.day, t("回到当天", "Rewind here"), "smallbtn") +
        "</div></div>";
    }
    return (
      html +
      txt(t("点头像查个人记忆", "Open a resident’s memory")) +
      '<div class="row little">' +
      ids
        .map((k, i) => button("memory:" + i, face(i), "", aria(name(i))))
        .join("") +
      "</div>"
    );
  }
  function memory(i) {
    const p = verified(i);
    let content =
      portrait(i, badge(i)) +
      peopleRow(i) +
      note(
        t(
          "看看谁把表寄给了谁。",
          "Only a person holding the weather log can enclose a copy. Residents can be mistaken.",
        ),
      );
    if (!route) content += quote(talkLine(i));
    for (const r of state.rounds) {
      const act = r.ballots[i],
        received = r.before[i].mail;
      content +=
        "<hr>" +
        mini(
          day(r.day) +
            " · " +
            (r.target === i ? incl(r.symbol) : t("未拜访", "No visit")),
        ) +
        received
          .map((l) =>
            txt(
              "<b>" +
                name(at(l.from)) +
                " → " +
                name(i) +
                "</b>　" +
                say(l) +
                (l.job === "copy" ? " " + chip(t("附表", "Log"), "sky") : ""),
            ),
          )
          .join("") +
        sceneLine(act, i) +
        small(t("当晚的选择 ", "Interim vote · ") + vote(act.vote));
    }
    if (mode !== "dusk" && p.mail.length) {
      content +=
        "<hr>" +
        mini(t("今早的新信", "New this morning")) +
        p.mail
          .map((l) =>
            txt(
              "<b>" +
                name(at(l.from)) +
                "</b>　" +
                say(l) +
                (l.job === "copy" ? " " + chip(t("附表", "Log"), "sky") : ""),
            ),
          )
          .join("");
    }
    if (mode === "done")
      content +=
        "<hr>" +
        mini(t("最终投票", "Final vote") + " · " + vote(state.votes[i].vote)) +
        sceneLine(state.votes[i], i);
    return (
      content +
      '<div class="sides">' +
      button("meet:" + i, pronoun(i), "btn main") +
      button("journal", t("邮袋", "Postbag")) +
      "</div>"
    );
  }
  function rules() {
    return (
      mini(t("你有三天时间", "Three visits · Six neighbors · One port")) +
      txt(
        t(
          "船长说报纸算错了。周六早上，编辑要你选出更准点的船。",
          "You’re the blue mailbird. The paper pooled all the crossings. A skipper calls foul. On Saturday morning, you choose the festival headline.",
        ),
      ) +
      task(
        1,
        t(
          "点地图上的人或下方头像。先问问他知道些什么。",
          "Tap a person or portrait. Talk and read freely. You only spend a day on a visit.",
        ),
      ) +
      task(
        2,
        t(
          "每天选一次。送表，或者帮人挂一盏灯。",
          "Hand over a log to give someone proof. Hanging one light adds a guaranteed lantern instead.",
        ),
      ) +
      task(
        3,
        t(
          "有表的人可以寄给朋友。信明早到。蓝信封表示他手里已经有表。",
          "Residents choose to hang a light, ask, tell or mail a copy they hold. Copies arrive overnight and stay with the sender too. A blue mark indicates a holder.",
        ),
      ) +
      task(
        4,
        t(
          "周六开票时，六个人都要拿到表、选对船，码头要亮起 " +
            g().lights +
            " 盏灯。别忘了你也得选对。",
          "Give the two weather rates equal weight. Win with all six informed and correct, " +
            g().lights +
            " lights or more, and the right headline.",
        ),
      ) +
      note(
        t(
          "方向键或 WASD 移动，E 打招呼。按 1 到 6 也能选人。",
          "Use arrow keys or WASD to fly. Press E to visit the closest neighbor or 1–6 to pick directly. Tap anywhere on the map to fly there.",
        ),
      ) +
      txt(
        t(
          "进度保存在这台设备上。",
          "Your last route and completed challenges stay in this browser. Decisions only affect the game.",
        ),
      ) +
      '<div class="sides">' +
      button("goals", t("挑战簿", "Challenges")) +
      button("about", t("模拟原理", "The simulation")) +
      "</div>"
    );
  }
  function goals() {
    let v =
      '<div class="segment">' +
      data.goals
        .map((x, i) =>
          button("goal:" + i, difficultyName(i), "", checked(difficulty === i)),
        )
        .join("") +
      "</div>";
    const goal = g(),
      n = data.report.wins[difficulty];
    v +=
      "<h3>" +
      t(
        "给港口点亮 " + goal.lights + " 盏灯",
        "Light " + goal.lights + " lanterns",
      ) +
      "</h3>" +
      txt(
        t(
          "选高一档就得多挂几盏灯。换难度会保留这局进度。",
          "All six must have the log and vote for the right ferry. You must also name it. Changing difficulty adjusts only the lantern goal. Your visits stay the same.",
        ),
      ) +
      stat(
        t("达到目标的路线", "Routes meeting the target"),
        num(n) + " / 1,728",
      ) +
      note(
        t(
          "每一档都要六人拿到表，所有人选对船。",
          "Try a harder goal on the same route. Records live only on this device.",
        ),
      ) +
      '<div class="tiles">' +
      data.goals
        .map((x, i) => {
          const saved = past["win" + i];
          return (
            '<div class="tile ' +
            (difficulty === i ? "active" : "") +
            '"><b>' +
            difficultyName(i) +
            "　" +
            x.lights +
            " " +
            t("盏", "lights") +
            "</b><small>" +
            (Harbor.valid(saved) && saved.length === 3
              ? t("已完成", "Complete") + " · " + esc(saved)
              : t("等待通关", "Not completed yet")) +
            "</small></div>"
          );
        })
        .join("") +
      "</div>";
    v +=
      '<div class="sides">' +
      button(
        "nearest",
        t("找最少改动的路线", "Find the fewest changes"),
        "btn blue",
      ) +
      "</div>";
    if (data.guests)
      v +=
        '<div class="sides">' +
        button(
          "guests",
          t("和 AI 邮差比一局", "Race the AI courier"),
          "btn main",
        ) +
        "</div>";
    const last = past.last;
    if (last && Harbor.valid(last.r) && last.r.length > 0 && !route)
      v +=
        '<div class="sides">' +
        button("resume", t("继续上次路线", "Resume last route")) +
        "</div>";
    return (
      v +
      '<div class="sides">' +
      button("hide", t("回到小镇", "Return to town"), "btn main") +
      (route ? button("restart", t("重开一局", "Start over")) : "") +
      "</div>"
    );
  }
  function rewinder() {
    return (
      txt(
        t(
          "从哪天重来？后面的选择可以再做一次。",
          "Pick a morning. The visit on that day and subsequent choices will reset.",
        ),
      ) +
      route
        .split("")
        .map(
          (c, i) =>
            '<div class="inrow"><span class="fill"><b>' +
            day(i) +
            "</b>　" +
            symbolName(c) +
            "</span>" +
            button("back:" + i, t("回到这里", "Rewind here")) +
            "</div>",
        )
        .join("") +
      (mode === "done"
        ? '<div class="sides">' +
          button("edit", t("只改头版", "Change headline")) +
          button("fork", t("只改一次拜访", "Change one visit"), "btn main") +
          "</div>"
        : "")
    );
  }
  let registry;
  let opener = ids.includes(P.get("first")) ? P.get("first") : "",
    sampleRound = ["1", "2", "3", "4"].includes(P.get("pair"))
      ? Number(P.get("pair"))
      : 1;
  let rule = Harbor.ruleOK(P.get("rule")) ? P.get("rule") : "ni6f";
  function coachPanel() {
    const [view, priority] = [...rule];
    const rows = model.coach(rule);
    const guest = data.guests.plays.filter(
      (g) => g.arm === (view === "n" ? "names" : "counts"),
    );
    const wins = rows.filter((r) => r.win).length;
    const theirs = guest.filter((g) => g.result.win).length;
    const ribbon = (n) =>
      '<div class="ribbon"><i style="width:' + (n / 24) * 100 + '%"></i></div>';
    const pairScore = (label, n) =>
      "<div>" +
      mini(label) +
      "<strong>" +
      n +
      " / 24</strong>" +
      ribbon(n) +
      "</div>";
    const toggle = (i, label, items) => {
      const cells = items
        .map(([k, title]) =>
          button("rule:" + i + k, title, "", checked(rule[i] === k)),
        )
        .join("");
      return (
        '<div class="criteria"><b>' +
        label +
        '</b><div class="segment" role="group" aria-label="' +
        esc(label) +
        '">' +
        cells +
        "</div></div>"
      );
    };
    const blurb = {
      i: t(
        "谁最难收到朋友寄来的表，先去谁家。",
        "Deliver to whoever has the fewest possible senders among known holders.",
      ),
      b: t(
        "谁能把表转给更多还在等的人，先去谁家。",
        "Deliver to whoever can write to the most neighbors outside the known list.",
      ),
      o: t(
        "从名单开头找第一个可能还没拿到表的人。",
        "Deliver to the first neighbor outside the known list in this round’s order.",
      ),
    }[priority];
    const exact = (row, rival) => {
      const s =
        t("周三先给", "Start with ") +
        name(at(row.first)) +
        t("，第 ", " · Pair ") +
        row.pair +
        t(" 局", "") +
        " · " +
        row.route +
        " · " +
        t("拿到表 ", "Readers ") +
        row.informed +
        "/6 · " +
        t("灯 ", "Lights ") +
        row.lights +
        " · " +
        t("AI 邮差 ", "AI courier ") +
        rival.route +
        (rival.result.win ? t(" 通关", " cleared") : t(" 未过关", " missed"));
      return (
        '<a class="racecell ' +
        (row.win ? "won" : "miss") +
        '" href="index.html' +
        esc(url(row.route, row.paper, "done", 0)) +
        '" rel="noopener noreferrer" target="_blank" ' +
        aria(s) +
        ">" +
        "<b>" +
        row.route +
        "</b><small>" +
        (row.win ? "✓ " : "× ") +
        row.informed +
        " · " +
        row.lights +
        "</small></a>"
      );
    };
    const cases = ids
      .map(
        (first, i) =>
          '<div class="racerow"><strong>' +
          name(i) +
          "</strong>" +
          rows
            .map((r, j) => (r.first === first ? exact(r, guest[j]) : ""))
            .join("") +
          "</div>",
      )
      .join("");
    const shareURL =
      canonical + "#lang=" + (zh ? "zh" : "en") + "&view=coach&rule=" + rule;
    return (
      tagline(
        mini(t("四盏灯 · 24 局", "Classic · 24 matched starts")),
        chip(rule, "sky"),
      ) +
      '<div class="raceboard" role="status" aria-live="polite">' +
      pairScore(t("你的规则通关", "Your rule clears"), wins) +
      pairScore(t("模型邮差通关", "AI courier clears"), theirs) +
      "</div>" +
      '<div class="coachdesk">' +
      toggle(0, t("邮差能看到", "Your courier sees"), [
        ["c", t("人数", "Counts")],
        ["n", t("人数与名单", "Counts + names")],
      ]) +
      toggle(1, t("先去谁家", "Deliver first to"), [
        ["o", t("排在前面", "First in line")],
        ["i", t("少人联系", "Few senders")],
        ["b", t("能多转寄", "Wide reach")],
      ]) +
      toggle(
        2,
        t("几人拿到表就开始挂灯？", "Light at this many readers"),
        [..."23456"].map((n) => [n, n]),
      ) +
      toggle(3, t("顺序怎么排", "Ties and lamp visits"), [
        ["f", t("顺序", "Forward")],
        ["r", t("倒序", "Reverse")],
      ]) +
      "</div>" +
      note(
        blurb +
          " " +
          t(
            "有表的人先跳过。灯挂够四盏，再接着送表。周六程序会帮你算出答案。",
            "Known holders are skipped when possible. Once four lights are up, resume deliveries. The rule computes Saturday’s headline from the raw counts.",
          ),
      ) +
      txt(
        t(
          "每行换一个起点，每列换一种名单顺序。点三个字母看那一局。",
          "Rows show Wednesday’s recipient. Columns rotate the roster. Open any route to read the mail.",
        ),
      ) +
      '<div class="racegrid"><div class="racerow"><b>' +
      t("起点", "Start") +
      "</b>" +
      [1, 2, 3, 4]
        .map((n) => "<b>" + t("第 " + n + " 局", "Pair " + n) + "</b>")
        .join("") +
      "</div>" +
      cases +
      "</div>" +
      txt(
        small(
          t(
            "✓ 表示过关。下面是收表人数和灯数。AI 邮差要自己算出哪艘船赢。",
            "✓ Cleared, × missed. Small numbers show readers and lights. AI couriers share the starts and visibility setting but pick their own headline. Both scores apply to this edition only.",
          ),
        ),
      ) +
      '<label for="perma">' +
      t("分享这条规则", "Share this rule") +
      '</label><input class="copyinput" id="perma" readonly value="' +
      esc(shareURL) +
      '">' +
      '<div class="sides">' +
      button("copy", t("复制规则链接", "Copy rule link"), "btn main") +
      button("guests", t("看模型邮差", "AI playbook")) +
      '</div><div role="status" id="copyresult"></div>' +
      link(
        repo + "/blob/main/docs/COURIERS.md",
        t("用 Python 写个邮差 ↗", "Build your own courier in Python ↗"),
        "smallbtn",
      )
    );
  }
  function guestPanel() {
    if (!data.guests) return about();
    const rows = data.guests.plays;
    if (!opener) opener = route && log(route[0]) ? route[0] : "b";
    const titleArm = (arm) =>
      arm === "counts"
        ? t("只看人数", "Counts only")
        : t("还能看名单", "Names too");
    const stats = (arm) => {
      const games = rows.filter((x) => x.arm === arm);
      const numWins = games.filter((r) => r.result.win).length;
      return (
        '<div class="tile">' +
        mini(titleArm(arm)) +
        '<h3 style="padding:7px 0">' +
        numWins +
        " / " +
        games.length +
        " " +
        t("通关", "cleared") +
        "</h3>" +
        '<div class="ribbon"><i style="width:' +
        (100 * numWins) / games.length +
        '%"></i></div>' +
        txt(
          t("六人都拿到表 ", "Full reach ") +
            games.filter((x) => x.result.informed === 6).length +
            " · " +
            t("不同路线 ", "Distinct paths ") +
            new Set(games.map((x) => x.route)).size,
        ) +
        "</div>"
      );
    };

    const paired = rows.filter(
      (p) => p.first === opener && p.round === sampleRound,
    );
    function allChoices(k) {
      return button("guestFirst:" + k, name(at(k)), "", checked(opener === k));
    }
    const describe = (arm) => {
      const r = paired.find((x) => x.arm === arm),
        s = r.result;
      const moves = r.turns
        .map((p, d) => {
          const isVote = d === 2,
            move = p.decision.pick,
            report = p.observation,
            text = t(p.decision.zh, p.decision.line);
          const x = report.readers
            ? report.readers.map((c) => name(at(c))).join(t("、", ", "))
            : t("名单隐藏", "Names hidden");
          return (
            '<div class="trackletter"><b>' +
            dayMini(d + 1) +
            "　" +
            (isVote ? vote(move) : symbolName(move)) +
            "</b>" +
            "<small>" +
            t("当时拿到表 ", "Holders ") +
            report.seen +
            "/6 · " +
            t("灯 ", "Lights ") +
            report.lights +
            " · " +
            x +
            "</small>" +
            txt(esc(text)) +
            "</div>"
          );
        })
        .join("");
      return (
        '<div class="tile">' +
        tagline(
          "<b>" + titleArm(arm) + "</b>",
          chip(
            s.win ? t("通关", "Cleared") : t("未过关", "Missed"),
            s.win ? "" : "warm",
          ),
        ) +
        txt(
          t("路线 ", "Route ") +
            esc(r.route) +
            " · " +
            t("选对 ", "Correct ") +
            s.correct +
            "/6 · " +
            t("灯 ", "Lights ") +
            s.lights,
        ) +
        moves +
        link(
          "index.html" + url(r.route, s.headline, "done", 0),
          t("读这局原信 ↗", "Open the mail ↗"),
          "btn",
        ) +
        "</div>"
      );
    };
    return (
      mini(t("四盏灯 · 48 局", "Same town · New players")) +
      "<h3>" +
      t(
        "知道谁还没拿到表，有用吗？",
        "Does giving the courier a list of names help?",
      ) +
      "</h3>" +
      txt(
        t(
          "周三先把表送到同一家。接下来两天让 AI 自己选。一组只知道几人拿到了表，另一组还能看到名字。六个起点，各比四次。",
          "Wednesday’s log recipient is assigned. The model chooses two more visits and the headline. Both arms see holder and light counts, contacts and their own visits. One also sees holder names. Each of six starts gets four pairs at the four-light goal.",
        ),
      ) +
      '<div class="tiles">' +
      stats("counts") +
      stats("names") +
      "</div>" +
      '<div class="sides">' +
      button(
        "coach",
        icon("filter") + t("试试你自己的送信办法", "Build a courier rule"),
        "btn main",
      ) +
      "</div>" +
      note(
        t(
          "周三先送表，接下来有 864 种走法。假设头版选对，其中 300 种能过关。",
          "Reference · If the headline is correct, 300 of the 864 log-first histories clear this level. This is a small, repeated set of model plays.",
        ),
      ) +
      "<h3>" +
      t("周三先去谁家？", "Choose the Wednesday recipient") +
      '</h3><div class="segment" style="margin-top:10px">' +
      ids.map(allChoices).join("") +
      "</div>" +
      pairedInvite() +
      '<div class="segment">' +
      [1, 2, 3, 4]
        .map((n) =>
          button(
            "guestRound:" + n,
            t("第 " + n + " 局", "Pair " + n),
            "",
            checked(sampleRound === n),
          ),
        )
        .join("") +
      "</div>" +
      '<div class="tiles">' +
      describe("counts") +
      describe("names") +
      "</div>" +
      txt(
        small(
          t(
            "两个邮差都知道谁能给谁写信，也都能数灯。谁都看不到居民之间的私信。",
            "Player dispatches report a choice. Neither courier gets the residents’ mail or interviews. Final scores are recomputed by the same game.",
          ),
        ),
      ) +
      link(
        repo + "/blob/main/stories/COURIER-PLAN.md",
        t("看实验设计 ↗", "Read the design ↗"),
        "smallbtn",
      )
    );
    function pairedInvite() {
      let line = link(
        "index.html" + url(opener, null, "day", 0),
        t("从这里开始，我来试试 ↗", "Try this start ↗"),
        "btn main",
      );
      if (mode === "done" && route[0] === opener) {
        line +=
          "<b>" +
          t("你的四灯结果　", "Your classic result · ") +
          (model.test(state.end, headline, data.goals[0]).win
            ? t("通关", "Cleared")
            : t("未通过", "Missed")) +
          "</b>";
      }
      return '<div class="row" style="margin:12px 0 18px">' + line + "</div>";
    }
  }

  function findings() {
    if (!registry) registry = model.switches();
    const { byDay, surprises } = registry;
    const table =
      '<div class="tablewrap"><table><thead><tr>' +
      [
        t("只改这天", "Change"),
        t("更多人", "More"),
        t("人数不变", "Same"),
        t("更少人", "Fewer"),
      ]
        .map((s) => "<th>" + s + "</th>")
        .join("") +
      "</tr></thead><tbody>" +
      byDay
        .map(
          (n, i) =>
            "<tr><th>" +
            day(i) +
            "</th><td><b>" +
            n.more +
            "</b></td><td>" +
            n.same +
            "</td><td>" +
            n.less +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table></div>";
    const exceptions = surprises
      .map(({ route: r, other, i, had, difference: d }) => {
        const label =
          dayMini(i) +
          t(" · 给", " · ") +
          name(at(r[i])) +
          t("挂灯", " · lamp");
        const count = d.before.informed + " → " + d.after.informed;
        return (
          '<div class="inrow"><div class="fill"><b>' +
          label +
          "</b><br>" +
          small(
            r +
              " → " +
              other +
              "　" +
              (had
                ? t("已有天气表", "Already held")
                : t("当时没表", "No prior log")),
          ) +
          '</div><b class="mono">' +
          count +
          "</b>" +
          link(
            "index.html" + url(r, "C", "done", difficulty) + "&flip=" + i,
            t("对照 ↗", "Compare ↗"),
            "btn",
          ) +
          "</div>"
        );
      })
      .join("");
    return (
      mini(t("三天里只改一次", "1,728 routes · 2,592 pairs")) +
      "<h3>" +
      t(
        "少送一张表，怎么多了个人收到？",
        "Can delivering one less log reach more people?",
      ) +
      "</h3>" +
      txt(
        t(
          "同一天去同一家，把送表换成挂灯。看周六拿到表的人多了还是少了。",
          "Change a log visit to a lantern for the same resident. Leave both other visits untouched. Compare how many people hold the log on Saturday.",
        ),
      ) +
      table +
      note(
        t(
          "有 9 回，帮忙挂灯反倒多送到一个人。其中 8 回，那户人家早就有表了。",
          "Nine switches reached an extra reader. Eight were repeat deliveries to a person who already had the log. Open a pair and trace the changed letters.",
        ),
      ) +
      "<h3>" +
      t("九个例外", "Nine exceptions") +
      "</h3>" +
      exceptions +
      txt(
        t(
          "点开任意一组，看看是谁改了收件人。两边的头版都选 Mist。",
          "Each pair opens with Mist on the front page. Look for the letter that went to a different door.",
        ),
      ) +
      '<div class="sides">' +
      button("about", t("核实来源", "How it works")) +
      link(
        repo + "/blob/main/docs/FINDINGS.md",
        t("数据与复算 ↗", "Analysis ↗"),
        "btn",
      ) +
      "</div>"
    );
  }

  function about() {
    return (
      mini(t("这座小镇怎样运转", "Inside this town")) +
      txt(
        t(
          "皮普只知道自己收到了哪些信。你在码头跟谁说过话，他得等别人告诉他才知道。",
          "Pip knows what came in the mail. If you spoke to Sol on the pier, someone has to tell Pip.",
        ),
      ) +
      stat(t("可能的路线", "Possible routes"), "12³ = 1,728") +
      stat(
        t("居民做过的不同决定", "Distinct decisions"),
        num(data.actions.length),
      ) +
      stat(t("周六六人都拿到表", "All read the log"), num(full())) +
      stat(
        t("周六六人都选对", "All voted correctly"),
        num(data.report.consensus),
      ) +
      txt(
        t(
          "如果两条路线里皮普看到的东西完全一样，他也会做同样的事。",
          "When Pip sees exactly the same things on two routes, he makes the same choice.",
        ),
      ) +
      note(
        t(
          "这局用的是提前录好的回答，可以断网玩。",
          "The mail game plays offline using recorded choices.",
        ),
      ) +
      txt(
        t(
          "在七天实验室里，你能试试把表先交给一个人，或一早就发给全镇。",
          "In the seven-day lab, try giving the log to one person or telling everyone at once.",
        ),
      ) +
      '<div class="sides">' +
      link(laboratory(), t("去实验室 ↗", "Open lab ↗"), "btn main") +
      link(repo, t("代码与数据 ↗", "Code & data ↗"), "btn") +
      "</div><hr>" +
      small(
        esc(data.meta.model) +
          " · " +
          esc(data.meta.version) +
          " · " +
          esc(data.meta.id.slice(0, 14)),
      ) +
      '<div class="sides">' +
      button("receipt", t("下载这局的记录", "Export this run · JSON")) +
      button("forget", t("清除本机记录", "Local records")) +
      "</div>"
    );
  }
  function diff(value) {
    return (
      '<b class="diff ' +
      (value === 0 ? "" : value > 0 ? "pos" : "neg") +
      '">' +
      (value > 0 ? "+" : "") +
      value +
      "</b>"
    );
  }
  function nearest() {
    const choice = model.nearest(route, g());
    if (!choice)
      return note(t("这条路走不通。", "No matching path for this target."));
    const { first, path, edits, count, keep } = choice;
    const change = edits.length > 0,
      complete = route.length === 3;
    const intro = change
      ? t(
          "最少需要改 " + edits.length + " 次拜访。",
          "Change at least " +
            edits.length +
            " visit" +
            (edits.length > 1 ? "s" : "") +
            ".",
        )
      : complete
        ? t("三次拜访都选好了。", "All three visits already meet the goal.")
        : t(
            "保持已完成的选择，还有 " + keep + " 种走法可以达标。",
            "Keep your visits. " +
              keep +
              " completions can still meet the goal.",
          );
    const clue = change
      ? t(
          "这条建议从" + day(first) + "重新安排。",
          "This suggestion starts again on " + day(first) + ".",
        )
      : complete
        ? t("现在只剩选头版了。", "Check your headline next.")
        : t(
            "你下一次可以拜访" + name(at(path.route[route.length])) + "。",
            "Try visiting " + name(at(path.route[route.length])) + " next.",
          );
    return (
      mini(t("离过关还有几步？", "Offline search · Your route is unchanged")) +
      "<h3>" +
      intro +
      "</h3>" +
      txt(clue) +
      note(
        t(
          "能少改一天就少改一天。如果有几种改法，尽量从后面改。头版你自己选。",
          "This search scores readers, votes and lights. You still choose the headline. Ties favor keeping your early visits.",
        ),
      ) +
      '<details style="margin:17px 0"><summary>' +
      t("展开一条完整走法", "Reveal one complete route") +
      "</summary>" +
      [...path.route]
        .map(
          (c, j) =>
            '<div class="inrow"><b>' +
            day(j) +
            "</b><span>" +
            symbolName(c) +
            "</span>" +
            chip(
              j >= route.length
                ? t("建议", "Next")
                : c === route[j]
                  ? t("保留", "Keep")
                  : t("改动", "Change"),
              c !== route[j] ? "warm" : "",
            ) +
            "</div>",
        )
        .join("") +
      txt(
        t(
          "这条路线有 " +
            path.informed +
            " 人拿到表，" +
            path.correct +
            " 人投对，点亮 " +
            path.lights +
            " 盏灯。",
          "This path yields " +
            path.informed +
            " holders, " +
            path.correct +
            " correct votes and " +
            path.lights +
            " lanterns.",
        ),
      ) +
      "</details>" +
      '<div class="sides">' +
      button("hide", t("自己试试", "Try it myself"), "btn main") +
      (change
        ? button(
            "back:" + first,
            t("回到" + day(first), "Rewind to " + day(first)),
          )
        : complete && mode === "done"
          ? button("edit", t("重选头版", "Pick another headline"))
          : "") +
      "</div>"
    );
  }
  function changedMail(other) {
    if (other.route === route) return "";
    const lines = [];
    const operation = (a) =>
      actionTitle(a) + (a.to === "-" ? "" : " → " + name(at(a.to)));
    for (let j = comparedAt; j < 3; j++) {
      const x = state.rounds[j],
        y = other.rounds[j];
      for (let i = 0; i < 6; i++) {
        const prev = x.ballots[i],
          next = y.ballots[i];
        if (prev.job === next.job && prev.to === next.to) continue;
        lines.push(
          "<tr><th>" +
            dayMini(j) +
            " · " +
            name(i) +
            "</th><td>" +
            operation(prev) +
            "</td><td>" +
            operation(next) +
            "</td></tr>",
        );
      }
    }
    if (!lines.length)
      return note(
        t(
          "居民做的事没变。差别来自你送的那份表或挂的灯。",
          "Residents took the same actions. Your own deliveries can still affect the tally.",
        ),
      );
    return (
      "<h3>" +
      t("哪封信变了？", "Which letters changed?") +
      "</h3>" +
      small(
        t(
          "这里只列出做了别的事或换了收件人的人。",
          "Only changes of job or addressee are shown.",
        ),
      ) +
      '<div class="tablewrap"><table><thead><tr><th>' +
      t("居民", "Resident") +
      "</th><th>" +
      t("原行动", "Original") +
      "</th><th>" +
      t("改选后", "Alternative") +
      "</th></tr></thead><tbody>" +
      lines.join("") +
      "</tbody></table></div>"
    );
  }

  function alts() {
    const position = comparedAt,
      rows = model.neighbors(route, position);
    const target =
      rows.find((d) => d.after.route === alternative) ||
      rows.find((d) => d.after.route !== route);
    alternative = target.after.route;
    let choices =
      '<div class="segment">' +
      route
        .split("")
        .map((s, i) =>
          button(
            "which:" + i,
            dayMini(i) + " · " + name(at(s)),
            "",
            checked(position === i),
          ),
        )
        .join("") +
      "</div>";
    const fixed = route
      .split("")
      .map((s, i) =>
        i === position ? dayMini(i) + " ?" : dayMini(i) + " " + symbolName(s),
      )
      .join("　→　");
    const option = (c) => {
      let candidate = route.slice(0, position) + c + route.slice(position + 1);
      const row = rows.find((q) => q.after.route === candidate);
      return button(
        "alt:" + c,
        "<b>" +
          name(at(c)) +
          "</b> · " +
          row.after.informed +
          " / " +
          row.after.correct +
          " / " +
          row.after.lights,
        "btn" +
          (alternative === candidate
            ? " main"
            : candidate === route
              ? " honey"
              : ""),
        checked(alternative === candidate) +
          " " +
          aria(
            symbolName(c) +
              " · " +
              row.after.informed +
              ", " +
              row.after.correct +
              ", " +
              row.after.lights,
          ),
      );
    };
    const h = target.after;
    const a = model.play(alternative),
      changed = target.switched.map((k) => name(at(k))).join(t("、", ", "));
    return (
      choices +
      small(fixed) +
      txt(
        t(
          "点一天，试试另外的安排。三个数分别是拿到表的人、投对的人和灯数。金色那格是你原来的选择。",
          "Other visits stay fixed. Each option shows holders / correct votes / lamps. Gold is your original choice.",
        ),
      ) +
      [ids, ids.map((k) => k.toUpperCase())]
        .map(
          (set) =>
            '<div class="each">' +
            mini(incl(set[0])) +
            '<div class="row" style="margin-top:6px">' +
            set.map(option).join("") +
            "</div></div>",
        )
        .join("") +
      "<h3>" +
      t("改为 ", "Try ") +
      symbolName(alternative[position]) +
      "</h3>" +
      '<div class="tablewrap"><table><thead><tr><th>' +
      t("路线", "Route") +
      "</th><th>" +
      t("拿到表", "Holders") +
      "</th><th>" +
      t("投对", "Correct") +
      "</th><th>" +
      t("灯笼", "Lights") +
      "</th></tr></thead><tbody>" +
      [state.end, h]
        .map(
          (r, i) =>
            '<tr class="' +
            (i ? "em" : "") +
            '"><th class="mono">' +
            esc(r.route) +
            "</th><td>" +
            r.informed +
            "</td><td>" +
            r.correct +
            "</td><td>" +
            r.lights +
            "</td></tr>",
        )
        .join("") +
      "<tr><th>" +
      t("差值", "Change") +
      "</th><td>" +
      diff(target.informed) +
      "</td><td>" +
      diff(target.correct) +
      "</td><td>" +
      diff(target.lights) +
      "</td></tr></tbody></table></div>" +
      note(
        (changed
          ? t("改票的人　", "Switched votes · ") + changed
          : t("没有人改票。", "No one switched votes.")) +
          "　" +
          (model.test(h, headline, g()).win
            ? t("新路线通关。", "This route clears the challenge.")
            : ""),
      ) +
      '<div class="sides">' +
      button(
        "swap",
        t("进入这条路线", "Play this result"),
        "btn main",
        alternative === route ? "disabled" : "",
      ) +
      button("back:" + position, t("从这天重玩", "Replay from this morning")) +
      "</div>" +
      changedMail(a) +
      '<div class="tablewrap"><table><thead><tr><th>' +
      t("居民", "Resident") +
      "</th><th>" +
      t("原票", "Before") +
      "</th><th>" +
      t("新票", "After") +
      "</th><th>" +
      t("首次拿到表", "First copy") +
      "</th></tr></thead><tbody>" +
      ids
        .map(
          (id, i) =>
            '<tr class="' +
            (target.switched.includes(id) ? "em" : "") +
            '"><th>' +
            name(i) +
            "</th><td>" +
            vote(state.votes[i].vote) +
            "</td><td>" +
            vote(a.votes[i].vote) +
            "</td><td>" +
            [state, a]
              .map((s) =>
                s.people[i].has ? dayMini(s.people[i].arrivals[0].day) : "—",
              )
              .join(" → ") +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table></div>"
    );
  }
  const bg = document.createElement("canvas");
  bg.width = 496;
  bg.height = 302;
  TownArt.paint(bg.getContext("2d"));
  let cardURL = "";
  function postcard() {
    const c = document.createElement("canvas"),
      g2 = c.getContext("2d");
    c.width = 1200;
    c.height = 904;
    g2.imageSmoothingEnabled = false;
    g2.fillStyle = "#102a36";
    g2.fillRect(0, 0, 1200, 904);
    const field = document.createElement("canvas");
    field.width = 496;
    field.height = 302;
    HarborScene.paint(field.getContext("2d"), bg, {
      day: 3,
      night: true,
      t: 0.67,
      win: model.test(state.end, headline, g()).win,
      holding: state.people.map((q) => q.has),
      lights: state.lights,
      avatar: { x: 169, y: 132, facing: 1 },
      quiet: true,
    });
    g2.drawImage(field, 0, 0, 496, 302, 0, 0, 1200, 731);
    function word(
      s,
      x,
      y,
      size,
      color = "#fff4d5",
      align = "left",
      font = "system-ui",
    ) {
      g2.fillStyle = color;
      g2.font = "700 " + size + "px " + font;
      g2.textAlign = align;
      g2.fillText(s, x, y);
    }
    word("zhibirdtown", 43, 791, 50, "#ffe6a4", "left", "Georgia, serif");
    word(
      outcomeText(state.end, headline, g()),
      1155,
      791,
      34,
      "#fff4d5",
      "right",
    );
    word(
      t("拿到表 ", "Logs ") +
        state.informed +
        "/6   ·   " +
        t("选对 ", "Correct ") +
        state.end.correct +
        "/6   ·   " +
        t("灯笼 ", "Lights ") +
        state.lights,
      44,
      856,
      27,
    );
    word(
      difficultyName(difficulty) +
        "   /   " +
        route +
        "   /   " +
        vote(headline),
      1155,
      856,
      26,
      "#a6d8c8",
      "right",
    );
    return c.toDataURL("image/png");
  }
  function share() {
    cardURL = postcard();
    return (
      '<img alt="' +
      t("本局明信片", "Your final postcard") +
      '" src="' +
      cardURL +
      '">' +
      '<label for="perma">' +
      t(
        "对方打开链接就能看到这局的选择和难度。",
        "The link includes your three choices, headline, difficulty and language.",
      ) +
      "</label>" +
      '<input class="copyinput" id="perma" readonly value="' +
      esc(canonical + url()) +
      '">' +
      '<div class="sides">' +
      button("copy", t("复制链接", "Copy link"), "btn main") +
      button("save", t("保存图片", "Save image")) +
      button("receipt", t("原始记录", "Run data")) +
      '</div><div role="status" id="copyresult"></div>'
    );
  }
  const winKeys = ["win0", "win1", "win2"];
  function records() {
    const rows = winKeys
      .map((k, i) =>
        stat(difficultyName(i), Harbor.valid(past[k]) ? esc(past[k]) : "—"),
      )
      .join("");
    return (
      rows +
      txt(
        t(
          "清除这台设备上的路线、成绩和语言设置？当前这局还能接着玩。",
          "Clearing removes this game’s language and route history from this browser. Your active game stays open.",
        ),
      ) +
      '<div class="sides">' +
      button("clear", t("清除本机游戏记录", "Clear local game records")) +
      button("hide", t("保留", "Keep"), "btn main") +
      "</div>"
    );
  }
  function hide() {
    if ($("modal").open) $("modal").close();
    modalName = "";
    cardURL = "";
  }
  function syncPanel(which = "") {
    const hash = new URLSearchParams(url().slice(1));
    if (which === "coach") {
      hash.set("view", "coach");
      hash.set("rule", rule);
    } else if (which === "guests") {
      hash.set("view", "couriers");
      hash.set("first", opener);
      hash.set("pair", String(sampleRound));
    } else if (which === "findings") {
      hash.set("view", "findings");
    } else if (which === "fork" && mode === "done") {
      hash.set("flip", String(comparedAt));
      hash.set("to", alternative[comparedAt]);
    }
    try {
      history.replaceState(null, "", "#" + hash.toString());
    } catch {}
  }
  function modal(which, arg = "") {
    let definitions = {
      choose: [t("今天拜访谁？", "Choose a neighbor"), choose],
      ledger: [t("码头天气表", "Weather log"), () => weather(mode === "done")],
      answer: [t("按天气各算一半", "The equal mix"), () => weather(true)],
      help: [t("怎么玩", "How to play"), rules],
      nearest: [t("路线提示", "Route hint"), nearest],
      interview: [t("门口访谈", "At the door"), () => interview(arg)],
      journal: [t("邮袋", "Postbag"), journal],
      memory: [t("居民的记忆", "Personal memory"), () => memory(+arg)],
      letters: [t("六个决定", "Six decisions"), () => letters(+arg)],
      guests: [t("AI 邮差挑战", "AI couriers"), guestPanel],
      coach: [t("邮差训练场", "Courier workshop"), coachPanel],
      findings: [t("换一次拜访", "One small switch"), findings],
      about: [t("镇上的六个智能体", "Six agents in a harbor"), about],
      goals: [t("灯节挑战簿", "Lantern challenges"), goals],
      fork: [t("如果只改一天", "Change one visit"), alts],
      rewind: [t("回到哪一天？", "Which morning?"), rewinder],
      share: [t("带走这座小镇", "Take your town home"), share],
      forget: [t("本机游戏记录", "Local game records"), records],
      restart: [
        t("重新开始？", "Start another round?"),
        () =>
          txt(
            t(
              "要从周三重来吗？以前的通关记录还在。",
              "Reset your route. Completed challenges will remain in this browser.",
            ),
          ) +
          '<div class="sides">' +
          button("hide", t("先等等", "Go back")) +
          button("back:0", t("重新开始", "Start again"), "btn main") +
          "</div>",
      ],
    };
    if (!definitions[which]) return;
    const panel = $("modal"),
      [title, body] = definitions[which],
      scroll =
        ["fork", "guests", "coach"].includes(which) && modalName === which
          ? panel.scrollTop
          : 0;
    modalName = which;
    modalArg = arg;
    $("dialogtitle").textContent = title;
    panel.classList.toggle(
      "wide",
      ["fork", "choose", "guests", "coach"].includes(which),
    );
    panel.classList.toggle("coaching", which === "coach");
    $("body").innerHTML = body();
    drawFaces();
    if (!panel.open) panel.showModal();
    panel.scrollTop = scroll;
    syncPanel(which);
  }
  function download(src, suffix) {
    const a = document.createElement("a");
    a.href = src;
    a.download = "zhibirdtown-" + (route || "start") + suffix;
    document.body.append(a);
    a.click();
    a.remove();
    if (src.startsWith("blob:"))
      setTimeout(() => URL.revokeObjectURL(src), 10000);
  }
  function saveRecord() {
    const end = mode === "done";
    const rec = {
      game: "zhibirdtown",
      edition: data.meta.id,
      level: difficulty,
      route,
      days: state.rounds.map((r) => ({
        day: r.day + 1,
        visit: r.symbol,
        actions: r.ballots,
      })),
      final: end ? state.votes : undefined,
      headline: headline || undefined,
      result: end ? state.end : undefined,
    };
    download(
      URL.createObjectURL(
        new Blob([JSON.stringify(rec, null, 2)], { type: "application/json" }),
      ),
      ".json",
    );
  }
  function bestAlternate() {
    const r = model
      .neighbors(route, comparedAt)
      .filter((o) => o.after.route !== route);
    return r.sort(
      (a, b) =>
        b.switched.length - a.switched.length ||
        b.after.correct - a.after.correct ||
        b.after.lights - a.after.lights,
    )[0].after.route;
  }
  function rememberVictory() {
    if (mode !== "done") return;
    const patch = {};
    data.goals.forEach((z, i) => {
      if (i <= difficulty && model.test(state.end, headline, z).win)
        patch[winKeys[i]] = route;
    });
    remember(patch);
  }
  const scene = $("art").getContext("2d"),
    reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const bird = { x: 180, y: 135, facing: 1, flying: false };
  let target = null,
    follow = -1,
    positions = HarborScene.homes,
    elapsed = 0,
    lastTime = 0,
    frame = 0,
    active = new Set(),
    lastPhase = "",
    stageOpt = {};
  function go(x, y) {
    target = {
      x: Math.min(480, Math.max(16, x)),
      y: Math.min(296, Math.max(32, y)),
    };
    if (reduce.matches) {
      bird.x = target.x;
      bird.y = target.y;
      target = null;
    }
  }
  function sceneRefresh() {
    const { dayIndex, shown, lights } = drawn();
    const key = mode + dayIndex;
    if (lastPhase !== key) {
      elapsed = 0;
      lastPhase = key;
    }
    const recent = route ? state.rounds.at(-1).ballots : [];
    const mail = recent
      .map((a, i) => ({ ...a, from: i }))
      .filter((a) => a.to !== "-");
    stageOpt = {
      day: dayIndex,
      night: mode === "dusk" || mode === "done",
      lights,
      holding: shown.map((p) => p.has),
      actions: recent,
      focus: selected,
      avatar: bird,
      win: mode === "done" && model.test(state.end, headline, g()).win,
      flight:
        mode === "dusk"
          ? { list: mail, single: mail.findIndex((m) => m.from === selected) }
          : null,
    };
    lastTime = 0;
    cancelAnimationFrame(frame);
    animate(performance.now());
  }
  function animate(now) {
    if (document.hidden) return;
    if (!lastTime || now - lastTime >= 1000 / 26) {
      const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 0;
      lastTime = now;
      if (!$("modal").open && !reduce.matches) elapsed += dt;
      const dx = Number(active.has("right")) - Number(active.has("left")),
        dy = Number(active.has("down")) - Number(active.has("up"));
      if (dx || dy) {
        target = null;
        follow = -1;
        const speed = (120 * dt) / Math.hypot(dx, dy);
        bird.x = Math.max(16, Math.min(480, bird.x + speed * dx));
        bird.y = Math.max(32, Math.min(296, bird.y + speed * dy));
        bird.facing = dx || bird.facing;
        bird.flying = true;
      } else {
        if (follow >= 0) {
          const [x, y] = positions[follow];
          go(x + (x > 350 ? -26 : 26), y - 3);
        }
        if (target) {
          const u = target.x - bird.x,
            v = target.y - bird.y,
            r = Math.hypot(u, v);
          if (r < 2) {
            bird.flying = false;
            target = null;
          } else {
            const fraction = Math.min(1, (dt * Math.max(205, r * 5)) / r);
            bird.x += u * fraction;
            bird.y += v * fraction;
            bird.facing = Math.sign(u) || bird.facing;
            bird.flying = true;
          }
        } else {
          bird.flying = false;
          if (follow >= 0) bird.facing = positions[follow][0] > 350 ? 1 : -1;
        }
      }
      positions = HarborScene.paint(scene, bg, {
        ...stageOpt,
        t: elapsed,
        quiet: reduce.matches,
      });
      const pins = $("pins").children,
        used = [];
      positions.forEach(([x, y], i) => {
        const b = pins[i];
        let yy = Math.min(281, y);
        for (const [px, py] of used)
          if (Math.abs(x - px) < 44 && Math.abs(yy - py) < 18)
            yy = py + 18 > 282 ? py - 20 : py + 18;
        used.push([x, yy]);
        b.style.left = (Math.round(x) / 496) * 100 + "%";
        b.style.top = (Math.round(yy) / 302) * 100 + "%";
        b.style.zIndex = String(i === selected ? 9 : 1 + i);
      });
    }
    if (
      !document.hidden &&
      (!reduce.matches || active.size || bird.flying) &&
      !$("modal").open
    )
      frame = requestAnimationFrame(animate);
  }
  function awaken() {
    cancelAnimationFrame(frame);
    lastTime = 0;
    animate(performance.now());
  }
  function focusPaper() {
    if (innerWidth < 931) {
      const rect = $("paper").getBoundingClientRect();
      if (rect.top > innerHeight * 0.58 || rect.top < 0)
        $("crew").scrollIntoView({
          block: "start",
          behavior: reduce.matches ? "instant" : "smooth",
        });
    }
  }
  function meet(i) {
    hide();
    selected = i;
    topic = "talk";
    follow = i;
    notes([587 + i * 37], 0.15, 0.025);
    draw();
    focusPaper();
  }
  function showMorning() {
    selected = -1;
    follow = -1;
    target = null;
    bird.x = 180;
    bird.y = 135;
    bird.facing = 1;
    bird.flying = false;
    topic = "talk";
    sky("");
    draw();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function stepBack(i) {
    hide();
    route = route.slice(0, i);
    headline = null;
    beforeSwap = "";
    mode = "day";
    state = model.play(route);
    notes([698, 523, 392]);
    showMorning();
  }
  function handle(command) {
    const [op, arg] = command.split(":");
    if (op === "rule" && arg && /^[0-3][a-z2-6]$/.test(arg)) {
      const i = Number(arg[0]),
        candidate = rule.slice(0, i) + arg[1] + rule.slice(i + 1);
      if (Harbor.ruleOK(candidate)) {
        rule = candidate;
        modal("coach");
        $("body")
          .querySelector('[data-do="rule:' + arg + '"]')
          .focus({ preventScroll: true });
      }
      return;
    }
    if (op === "guestFirst" || op === "guestRound") {
      if (op === "guestFirst") opener = arg;
      else sampleRound = +arg;
      modal("guests");
      return;
    }
    if (op === "hide") {
      hide();
      return;
    }
    if (op === "sound") {
      try {
        if (!audio) {
          const Audio = window.AudioContext || window.webkitAudioContext;
          audio = new Audio();
        }
        enabled = !enabled;
        notes([523, 659, 784]);
        navbar();
      } catch {
        notify(t("这台设备播不了声音。", "Audio unavailable on this device."));
      }
      return;
    }
    if (op === "lang") {
      zh = !zh;
      remember({ lang: zh ? "zh" : "en" });
      draw();
      return;
    }
    if (op === "meet") {
      if (mode === "dusk" && selected === +arg && !$("modal").open) {
        modal("memory", arg);
        return;
      }
      meet(+arg);
      return;
    }
    if (op === "intro") {
      selected = -1;
      follow = -1;
      topic = "talk";
      draw();
      return;
    }
    if (op === "topic") {
      topic = topic === "talk" ? "said" : "talk";
      draw();
      return;
    }
    if (
      op === "visit" &&
      mode === "day" &&
      route.length < 3 &&
      Harbor.symbols.includes(arg)
    ) {
      route += arg;
      state = model.play(route);
      mode = "dusk";
      selected = at(arg);
      topic = "talk";
      follow = selected;
      draw();
      notes(log(arg) ? [494, 622, 740, 987] : [392, 523, 659, 784], 0.11);
      sky(t("天黑了，看看他们做了什么。", "Dusk · Six decisions"));
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (op === "next" && mode === "dusk") {
      mode = route.length === 3 ? "press" : "day";
      notes([523, 659, 784], 0.1);
      showMorning();
      return;
    }
    if (op === "print" && mode === "press") {
      headline = arg;
      mode = "done";
      rememberVictory();
      showMorning();
      notes(
        model.test(state.end, headline, g()).win
          ? [523, 659, 784, 1047, 988, 1047]
          : [440, 392, 523],
        0.14,
      );
      return;
    }
    if (op === "goal") {
      difficulty = +arg;
      draw();
      rememberVictory();
      modal("goals");
      return;
    }
    if (op === "resume") {
      const l = past.last;
      if (!l || !Harbor.valid(l.r) || !l.r) return;
      route = l.r;
      headline =
        route.length === 3 && ["A", "B", "C"].includes(l.paper)
          ? l.paper
          : null;
      mode = headline
        ? "done"
        : l.at === "dusk"
          ? "dusk"
          : route.length === 3
            ? "press"
            : "day";
      if ([0, 1, 2].includes(l.level)) difficulty = l.level;
      hide();
      state = model.play(route);
      showMorning();
      return;
    }
    if (op === "edit") {
      headline = null;
      mode = "press";
      hide();
      showMorning();
      return;
    }
    if (op === "back") {
      stepBack(+arg);
      return;
    }
    if (op === "fork" || op === "which" || op === "alt") {
      if (op === "fork") {
        comparedAt = 2;
        alternative = bestAlternate();
      }
      if (op === "which") {
        comparedAt = +arg;
        alternative = bestAlternate();
      }
      if (op === "alt")
        alternative =
          route.slice(0, comparedAt) + arg + route.slice(comparedAt + 1);
      modal("fork");
      return;
    }
    if (op === "swap" || op === "swapBack") {
      const temp = route;
      route = op === "swap" ? alternative : beforeSwap;
      beforeSwap = temp;
      state = model.play(route);
      hide();
      notes([392, 523, 659]);
      showMorning();
      return;
    }
    if (op === "copy") {
      const field = $("perma");
      field.focus();
      field.select();
      const tip = $("copyresult");
      const fallback = () =>
        (tip.textContent = t(
          "链接已选好，请用系统复制。",
          "Selected. Use your device’s copy command.",
        ));
      if (navigator.clipboard?.writeText)
        navigator.clipboard
          .writeText(field.value)
          .then(
            () => (tip.textContent = t("链接已复制。", "Link copied.")),
            fallback,
          );
      else fallback();
      return;
    }
    if (op === "save") {
      download(cardURL, ".png");
      return;
    }
    if (op === "receipt") {
      saveRecord();
      return;
    }
    if (op === "clear") {
      try {
        localStorage.removeItem("zhibirdtown-v1");
      } catch {}
      past = {};
      hide();
      notify(t("已清除游戏记录。", "Game records cleared."));
      return;
    }
    modal(op, arg);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-do]");
    if (b && !b.disabled) handle(b.dataset.do);
  });
  $("art").addEventListener("click", (e) => {
    const box = $("art").getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 496,
      y = ((e.clientY - box.top) / box.height) * 302;
    const close = positions.map(([a, b]) => Math.hypot(a - x, b - y - 12));
    const i = close.indexOf(Math.min(...close));
    if (close[i] < 18) {
      meet(i);
      return;
    }
    follow = -1;
    go(x, y);
    awaken();
  });
  const keyMap = {
    arrowleft: "left",
    a: "left",
    arrowright: "right",
    d: "right",
    arrowdown: "down",
    s: "down",
    arrowup: "up",
    w: "up",
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      $("modal").open ||
      ["SELECT", "INPUT", "TEXTAREA"].includes(e.target.tagName)
    )
      return;
    const k = e.key.toLowerCase();
    if (Object.hasOwn(keyMap, k)) {
      e.preventDefault();
      if (!active.has(keyMap[k])) {
        active.add(keyMap[k]);
        awaken();
      }
    } else if (!e.repeat && k === "e") {
      e.preventDefault();
      const dist = positions.map((p) =>
        HarborScene.distance(p, [bird.x, bird.y]),
      );
      meet(dist.indexOf(Math.min(...dist)));
    } else if (!e.repeat && /^[1-6]$/.test(k)) {
      meet(Number(k) - 1);
    } else if (k === "escape" && selected >= 0) {
      handle("intro");
    }
  });
  document.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (Object.hasOwn(keyMap, k)) active.delete(keyMap[k]);
  });
  window.addEventListener("blur", () => active.clear());
  document.addEventListener("visibilitychange", () => {
    active.clear();
    awaken();
  });
  reduce.addEventListener?.("change", () => awaken());
  $("close").addEventListener("click", hide);
  $("modal").addEventListener("close", () => {
    if ($("modal").open) return;
    active.clear();
    modalName = "";
    cardURL = "";
    syncPanel();
    awaken();
  });
  $("modal").addEventListener("click", (e) => {
    if (e.target === $("modal")) {
      const b = e.target.getBoundingClientRect();
      if (
        e.clientX < b.left ||
        e.clientX > b.right ||
        e.clientY < b.top ||
        e.clientY > b.bottom
      )
        hide();
    }
  });
  draw(true);
  $("icon").href = $("logo").toDataURL("image/png");
  if (P.get("view") === "findings") modal("findings");
  if (P.get("view") === "couriers" && data.guests) modal("guests");
  if (P.get("view") === "coach" && data.guests) modal("coach");
  const matched = P.get("flip");
  if (mode === "done" && ["0", "1", "2"].includes(matched)) {
    comparedAt = Number(matched);
    const earlier = route[comparedAt];
    const later = Harbor.symbols.includes(P.get("to"))
      ? P.get("to")
      : log(earlier)
        ? earlier.toUpperCase()
        : earlier.toLowerCase();
    alternative =
      route.slice(0, comparedAt) + later + route.slice(comparedAt + 1);
    modal("fork");
  }
})();
