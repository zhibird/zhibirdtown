// The night shift has its own clock. Visitors can freeze, intervene and replay.
(() => {
  "use strict";
  // A pasted share link can change only the fragment of the current page.
  window.addEventListener("hashchange", () => location.reload());
  const $ = (id) => document.getElementById(id),
    data = JSON.parse($("records").textContent);
  const params = new URLSearchParams(location.hash.slice(1)),
    ids = NightPort.ids,
    N = NightPort.dayLength;
  if (/^[0-3]$/.test(params.get("mission") || "")) {
    const m = NightPort.missions[Number(params.get("mission"))];
    params.set("start", m.scenario);
    params.set("who", m.source);
    params.set("paper", m.paper);
    params.set("copies", m.copies ? "on" : "off");
    params.set("r", m.route || "");
    params.delete("daypaper");
    params.delete("level");
  }
  const inherited = /^[a-fA-F]{3}$/.test(params.get("r") || "")
    ? params.get("r")
    : "";
  let zh =
    params.get("lang") === "zh" ||
    (!params.has("lang") && navigator.language.startsWith("zh"));
  const t = (zhText, enText) => (zh ? zhText : enText),
    esc = (s) =>
      String(s ?? "").replace(
        /[<>&"']/g,
        (x) =>
          ({
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
            "&": "&amp;",
          })[x],
      );
  const validStart = [
    "single",
    "all",
    "blank",
    ...(inherited ? ["edition"] : []),
  ];
  const rawStart = params.get("start");
  const originalLevel = ["1", "2"].includes(params.get("level"))
    ? params.get("level")
    : "0";
  const originalPaper = ["A", "B", "C"].includes(params.get("daypaper"))
    ? params.get("daypaper")
    : ["A", "B", "C"].includes(params.get("paper"))
      ? params.get("paper")
      : "A";
  let settings = {
    scenario: validStart.includes(rawStart) ? rawStart : "single",
    source: ids.includes(params.get("who")) ? params.get("who") : "c",
    paper: ["A", "B", "C"].includes(params.get("paper"))
      ? params.get("paper")
      : "A",
    copies: params.get("copies") !== "off",
    route: inherited,
  };
  let game = NightPort.edition(data, settings),
    runs = [game.start()],
    tick = 0,
    current = runs[0],
    next = null,
    action = "-",
    active = false,
    selected = ids.indexOf(settings.source),
    speed = 1,
    progress = 0,
    clock = 0,
    startTime = 0,
    frame = 0,
    picked = false,
    announcement = 0,
    captions = true,
    lastCue = "";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controlled = (params.get("play") || "").split(".").filter(Boolean);
  if (
    controlled.length &&
    controlled.length <= N &&
    controlled.every((c) => /^(?:-|[WTL][a-f])$/.test(c)) &&
    controlled.filter((x) => x !== "-").length <= 3
  ) {
    for (const command of controlled)
      runs.push(game.step(runs.at(-1), command));
    tick = controlled.length;
    current = runs[tick];
    picked = false;
  }
  const weatherData = data.ledger;
  const actor = (i) => data.actors[ids[i]],
    name = (i) => esc(zh ? actor(i).zh : actor(i).name),
    role = (i) => esc(zh ? actor(i).roleZh : actor(i).role);
  const say = (a) => esc(zh ? a.zh : a.say),
    shot = (k) => ({ A: "Spark", B: t("待定", "Open"), C: "Mist" })[k];
  const job = (a) =>
    ({
      ask: t("求证", "Ask"),
      copy: t("送表", "Copy"),
      light: t("挂灯", "Build"),
      tea: t("喝茶", "Rest"),
      invite: t("邀约", "Invite"),
      tell: t("传话", "Tell"),
    })[a.job];
  const atTime = (n) =>
    String(18 + Math.floor(n / 2)) + ":" + (n % 2 ? "30" : "00");
  const weatherLabel = () => t("花楸港 · 夜市", "Port Rowan · Night shift");
  const option = (v, label, on) =>
    '<option value="' +
    esc(v) +
    '" ' +
    (on ? "selected" : "") +
    ">" +
    label +
    "</option>";
  const button = (cmd, label, cl = "btn", attrs = "") =>
    '<button data-do="' +
    esc(cmd) +
    '" class="' +
    cl +
    '" ' +
    attrs +
    ">" +
    label +
    "</button>";
  const aria = (s) => 'aria-label="' + esc(s) + '" title="' + esc(s) + '"';
  const pressed = (b) => 'aria-pressed="' + !!b + '"';
  const tag = (s, cl = "") => '<span class="tag ' + cl + '">' + s + "</span>";
  const sub = (s) => '<span class="sub">' + s + "</span>",
    text = (s) => "<p>" + s + "</p>",
    mini = (s) => '<div class="mini">' + s + "</div>";
  const note = (s) => '<div class="callinfo">' + s + "</div>";
  const face = (i) =>
    '<span class="face" style="--tone:' +
    TownArt.P[i] +
    '"><canvas width="23" height="29" data-face="' +
    i +
    '" aria-hidden="true"></canvas></span>';
  const labelPerson = (i, badge = "") =>
    '<div class="nameband large">' +
    face(i) +
    '<div class="who"><h2>' +
    name(i) +
    "</h2><small>" +
    role(i) +
    "</small></div>" +
    badge +
    "</div>";
  const row = (k, v) =>
    '<div class="inrow"><span class="fill">' +
    k +
    "</span><strong>" +
    v +
    "</strong></div>";
  const strip = (k, v) =>
    '<div class="replayline"><span>' + k + "</span><b>" + v + "</b></div>";
  const startName = (s) =>
    ({
      single: t("一人持表", "One reader"),
      all: t("全员持表", "All six"),
      blank: t("无人持表", "No copies"),
      edition: t("继承白天结局", "From your edition"),
    })[s];
  const power = (v, c = "") =>
    '<div class="power ' +
    c +
    '" ' +
    aria(t("精力 ", "Energy ") + v + "/4") +
    ">" +
    [1, 2, 3, 4]
      .map(
        (j) =>
          '<i class="' +
          (j <= v ? (v === 1 ? "low" : "filled") : "") +
          '"></i>',
      )
      .join("") +
    "</div>";
  const cyan = "#a7e4f9",
    gold = "#ffdb82";
  const svgs = {
    shake: "M12 2v4M8 3l4 4 4-4M3 12a9 9 0 1 0 9-9",
    lamp: "M9 2h6 M12 2v2 M6 6Q12 3 18 6Q22 12 18 17Q12 20 6 17 M9 6q-3 5 0 11 M15 6q3 5 0 11 M12 19v3",
    mail: "M3 5h18v14H3z M3 6l9 7 9-7",
    bird: "M4 7h12l4 4-6 8H8L4 7zM6 7l1-4 4 4m3 3h.1",
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17v.2",
    time: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v7l4 1",
    sliders:
      "M3 6h3M10 6h11 M3 18h11M18 18h3 M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2",
    fork: "M4 5v8q0 5 5 5h11 M8 18q0-12 6-12h6 M17 3l3 3-3 3 M17 15l3 3-3 3",
  };
  const icon = (k) =>
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    svgs[k] +
    '"/></svg>';
  const metric = (k, z, v) =>
    '<span class="metric ' +
    (k === "mail" ? "copy" : "") +
    '" ' +
    aria(z + " " + v) +
    ">" +
    icon(k) +
    '<span class="label">' +
    z +
    "</span><b>" +
    v +
    "</b></span>";
  const pair = (x, y) => '<div class="spaced">' + x + y + "</div>";
  function facePaint() {
    document.querySelectorAll("canvas[data-face]").forEach((c) => {
      const g = c.getContext("2d");
      g.clearRect(0, 0, c.width, c.height);
      TownArt.actor(g, +c.dataset.face, 11, 26);
    });
    const g = $("logo").getContext("2d");
    g.clearRect(0, 0, 34, 33);
    HarborScene.bird(g, 16, 30, 0.4, 1, true);
  }
  function url() {
    const p = new URLSearchParams({
      lang: zh ? "zh" : "en",
      start: settings.scenario,
      paper: settings.paper,
      who: settings.source,
    });
    if (inherited) {
      p.set("r", inherited);
      p.set("daypaper", originalPaper);
      if (originalLevel !== "0") p.set("level", originalLevel);
    }
    if (!settings.copies) p.set("copies", "off");
    if (current.plan.length) p.set("play", current.plan.join("."));
    return "#" + p.toString();
  }
  const bg = document.createElement("canvas");
  bg.width = 496;
  bg.height = 302;
  TownArt.paint(bg.getContext("2d"));
  const view = $("art").getContext("2d");
  function missionTitles() {
    return [
      [
        t("港口初夜", "The first night"),
        t(
          "艾达拿到了原表，镇报却支持 Spark。先旁观一晚，留意第一封信。",
          "Ada has the log but the paper backs Spark. Watch the first letter and let the town work.",
        ),
      ],
      [
        t("最后半小时", "Half an hour late"),
        t(
          "米娜先收表。不帮忙时，六人都能拿到，但有三人来不及改票。你能只出手一次吗？",
          "Mina starts with the log. Without help all six get it but three stay undecided. Fix that in one visit.",
        ),
      ],
      [
        t("无人寄出的信", "An unsent letter"),
        t(
          "头版留白。露忙着给码头挂灯，独自保管着原表。试着用两次拜访救场。",
          "The headline is blank. Rue is busy with the lights and holds the only copy. Try to save the evening in two visits.",
        ),
      ],
      [
        t("暴雨截邮", "Rain on the mail"),
        t(
          "接续白天的 bBa 结局。邮局拦下所有附件，只剩三次亲自投递的机会。",
          "Continue day route bBa. The post office drops every attachment. You have three hand deliveries left.",
        ),
      ],
    ];
  }
  function missionsPanel() {
    return (
      txtShort(
        t(
          "选择一晚，从 18:00 重开。每个挑战都要六人持表并投对，再点八盏灯。数字是最少需要的干预次数。",
          "Choose a new 18:00 start. Reach six readers, six correct votes and eight new lights. The number shows the minimum interventions needed.",
        ),
      ) +
      '<div class="missiongrid">' +
      missionTitles()
        .map(([title, summary], i) =>
          button(
            "mission:" + i,
            "<strong>" +
              i +
              "</strong><span><b>" +
              title +
              "</b><small>" +
              summary +
              "</small></span>",
            "missioncard",
          ),
        )
        .join("") +
      "</div>" +
      button("setup", t("自己设计开局", "Set up a custom night"), "btn")
    );
  }
  function greeting() {
    const i = NightPort.missionIndex(settings);
    const title = missionTitles()[i];
    return (
      '<div class="byline"><b>' +
      weatherLabel() +
      "</b>" +
      button("missions", t("四个挑战 ↗", "Four missions ↗"), "smallbtn") +
      "</div>" +
      "<h1>" +
      (title ? title[0] : t("末班船开之前", "Before the last boat")) +
      "</h1>" +
      text(
        title
          ? title[1]
          : settings.scenario === "edition"
            ? t(
                "白天的头版已经送到。今晚从你留下的原表、灯笼和选票开始。",
                "Your edition just landed. Start with the log holders, lights and votes you left behind.",
              )
            : settings.paper === "B"
              ? t(
                  "镇报把头版留白了。截稿之后，六人能找出船名，点亮码头吗？",
                  "The paper left a blank. Can the neighbors find the winner and light the quay?",
                )
              : t(
                  "镇报说 " +
                    shot(settings.paper) +
                    " 赢了。六位居民能靠自己查清这件事，再把码头点亮吗？",
                  "The paper’s pick is " +
                    shot(settings.paper) +
                    ". Can the neighbors check it and light the quay on their own?",
                ),
      ) +
      '<div class="carddata">' +
      mini(t("开场条件", "Opening conditions")) +
      strip(
        t("天气原表", "Weather log"),
        settings.scenario === "single"
          ? name(ids.indexOf(settings.source))
          : startName(settings.scenario),
      ) +
      strip(
        t("信件附件", "Attachments"),
        settings.copies ? t("正常投递", "Delivered") : t("拦截", "Dropped"),
      ) +
      strip(
        t("目标", "Goal"),
        t(
          "全员持表投对 · 再挂 " + data.target + " 盏灯",
          "6 informed & correct · +" + data.target + " lights",
        ),
      ) +
      "</div>" +
      text(
        t(
          "点播放旁观。点人物可暂停、读记忆，或用三次机会递表、送茶、帮忙点灯。",
          "Press play to watch. Select a person to pause, read their memory or spend one of three deliveries on a log, tea or light.",
        ),
      ) +
      '<div class="sides">' +
      button("setup", t("改开局", "Set up")) +
      button("proof", t("看原表", "Weather log")) +
      "</div>" +
      '<div class="base awaken">' +
      button(
        "toggle",
        "▶　" + t("开始这一晚", "Start the night"),
        "block main",
      ) +
      "</div>"
    );
  }
  function deed(a, details = false) {
    if (!a) return "";
    if (a.job === "tea") return t("去茶馆恢复精力", "Recharge at the tea shop");
    if (a.job === "light")
      return t("到码头挂一盏灯", "Hang a light at the pier");
    return (
      job(a) +
      " → " +
      name(a.to) +
      (a.lost && details ? t(" · 附件被拦截", " · Copy intercepted") : "")
    );
  }
  function cueText(a) {
    if (!a) return t("还没有行动", "No action yet");
    if (!a.model)
      return t(
        "规则动作 · 精力耗尽，必须休息",
        "Rule · Out of energy. Rest required.",
      );
    if (!a.noticed) return t("今轮信箱是空的", "No new mail");
    return (
      t(
        "先看了" + name(a.noticed.from) + "的来信",
        "Read " + name(a.noticed.from) + "’s letter first",
      ) + (a.wasTrusted ? t(" · 熟人", " · trusted") : "")
    );
  }
  function orderName(order) {
    if (!order || order === "-") return t("只旁观", "Observe");
    return (
      { W: t("送表", "Log"), T: t("递茶", "Tea"), L: t("点灯", "Light") }[
        order[0]
      ] +
      " → " +
      name(ids.indexOf(order[1]))
    );
  }
  function detail(i, ended = false) {
    const p = current.people[i],
      a = ended ? p.trail.at(-1) : next.log.at(-1).actions[i];
    const owns = ended ? p.has : a.hadLog;
    const status = owns
      ? tag(t("持有原表", "Has log"), "sky")
      : tag(t("尚无原表", "No log"), "warm");
    const hasMail = p.inbox.length > 0;
    const feed = hasMail
      ? p.inbox.map((m) => name(m.from)).join(t("、", ", "))
      : t("无", "None");
    const color = t("本轮打算", "Planned action");
    return (
      '<div class="byline"><b>' +
      atTime(tick) +
      " · " +
      (ended ? t("夜市收摊", "Closing time") : color) +
      "</b>" +
      button("overview", t("全镇", "All six"), "smallbtn") +
      "</div>" +
      labelPerson(i, status) +
      pair(
        sub(t("精力", "Energy") + "　" + p.energy + "/4"),
        power(p.energy, "alt"),
      ) +
      '<div class="carddata">' +
      mini(deed(a, true)) +
      "<blockquote>" +
      t("「", "“") +
      say(a) +
      t("」", "”") +
      "</blockquote>" +
      sub(cueText(a)) +
      "</div>" +
      strip(t("新来信", "New mail"), feed) +
      strip(
        ended ? t("最后一票", "Last vote") : t("本轮选择", "Proposed vote"),
        shot(a.vote),
      ) +
      pair(
        button("memory:" + i, t("记忆簿 ↗", "Memory ↗"), "smallbtn"),
        button("proof", t("看天气表 ↗", "Check the log ↗"), "smallbtn"),
      ) +
      (ended
        ? '<div class="base">' +
          button("closing", t("看夜市结局", "Night results"), "block main") +
          "</div>"
        : "<hr>" +
          mini(
            t(
              "你的干预 · 余 " + current.stamps + " 次",
              "Your delivery · " + current.stamps + " left",
            ),
          ) +
          '<div class="tools">' +
          ["W", "T", "L"]
            .map((key, k) =>
              button(
                "gift:" + key,
                [t("递原表", "Log"), t("送热茶", "Tea"), t("帮点灯", "Lamp")][
                  k
                ] +
                  "<small>" +
                  [
                    t("立即持表", "Proof"),
                    t("精力回满", "Full energy"),
                    t("灯笼 +1", "+1 light"),
                  ][k] +
                  "</small>",
                "btn" + (action === key + p.id ? " active" : ""),
                pressed(action === key + p.id) +
                  (!current.stamps ||
                  (key === "W" && p.has) ||
                  (key === "T" && p.energy === 4)
                    ? " disabled"
                    : ""),
              ),
            )
            .join("") +
          "</div>" +
          (action !== "-"
            ? pair(
                sub(t("本轮 ", "This turn · ") + orderName(action)),
                button("cancel", t("取消", "Cancel"), "smallbtn"),
              )
            : '<p class="helper">' +
              t(
                "每轮选一件或跳过。选好后点「走一轮」执行。",
                "Optional. Press Step to commit one visit and all six actions.",
              ) +
              "</p>") +
          '<div class="sides">' +
          button(
            "tick",
            t("走一轮", "Step"),
            "btn main",
            aria(t("执行本轮", "Commit this turn")),
          ) +
          button(
            "toggle",
            active ? t("暂停", "Pause") : t("继续播放", "Play"),
          ) +
          "</div>")
    );
  }
  function currentPanel() {
    const jobSet = next.log.at(-1).actions;
    return (
      '<div class="byline"><b>' +
      atTime(tick) +
      " → " +
      atTime(tick + 1) +
      "</b>" +
      t("六人行动", "Six actions") +
      "</div>" +
      "<h2>" +
      t("今晚，大家各忙各的", "A harbor at work") +
      "</h2>" +
      txtShort(
        t(
          "点任一居民看他的计划，时钟会停下来。",
          "Select anyone to pause and inspect their plan.",
        ),
      ) +
      jobSet
        .map((a, i) =>
          button(
            "pick:" + i,
            '<div class="flex little">' +
              face(i) +
              "<b>" +
              name(i) +
              '</b></div><span class="aside">' +
              deed(a) +
              "</span>",
            "inrow widebtn",
          ),
        )
        .join("") +
      (action !== "-"
        ? note(t("待执行　", "Queued · ") + orderName(action))
        : "") +
      '<div class="sides">' +
      button("ledger", t("查原信", "Read mail")) +
      button("pair", t("比较两种规则", "Compare rules")) +
      "</div>"
    );
  }
  function txtShort(s) {
    return '<p class="helper">' + s + "</p>";
  }
  function summary() {
    const r = game.measure(current);
    const test = NightPort.missionIndex(settings);
    const spent = NightPort.postage - current.stamps;
    const best = r.complete && test >= 0 && spent === test;
    const missed = current.people
      .filter((x) => !x.has)
      .map((x) => name(ids.indexOf(x.id)));
    return (
      '<div class="byline">' +
      weatherLabel() +
      button("missions", t("四个挑战 ↗", "Four missions ↗"), "smallbtn") +
      "</div>" +
      "<h2>" +
      (r.complete
        ? t("灯火通明，船笛响了", "A bright send-off")
        : r.reach < 6
          ? t("还有人没看过原表", "Someone missed the log")
          : r.correct < 6
            ? t("原表到了，意见仍不同", "Same log, different votes")
            : t("最后几盏灯没亮", "A few lights short")) +
      "</h2>" +
      txtShort(
        missed.length
          ? t("还在等原表　", "Waiting for proof · ") +
              missed.join(t("、", ", "))
          : t(
              "六人都在船离港前拿到了原表。",
              "All six had the weather log before departure.",
            ),
      ) +
      row(t("收到原表", "Read the log"), r.reach + "/6") +
      row(t("投对的居民", "Correct votes"), r.correct + "/6") +
      row(t("亮灯数", "Lanterns"), r.lights + "/" + game.goal) +
      row(t("原件投递次数", "Copies delivered"), r.copies) +
      (test >= 0
        ? row(
            best
              ? t("达成最少干预", "Minimum reached")
              : t("你的干预 / 最少需要", "Visits / Minimum"),
            spent + " / " + test,
          )
        : "") +
      note(
        t(
          "投票在送达之前。精力耗尽的人必须喝茶，原票保留到下次自主行动。",
          "Voting comes before delivery. Exhausted residents must rest and keep their previous vote.",
        ),
      ) +
      button(
        "pair",
        icon("fork") + t("只改邮局规则，再看一晚", "Compare mail policies"),
        "block main",
      ) +
      '<div class="sides">' +
      button("ledger", t("每一轮", "Events")) +
      (best && test < 3
        ? button("mission:" + (test + 1), t("下一个挑战", "Next mission"))
        : button("setup", t("重开", "New night"))) +
      "</div>"
    );
  }
  function nav() {
    const buttonIcon = (k, ico, name) =>
      button(
        k,
        icon(ico) + '<span class="nav-label">' + name + "</span>",
        "",
        aria(name),
      );
    const daylight =
      "index.html#lang=" +
      (zh ? "zh" : "en") +
      (inherited
        ? "&r=" +
          inherited +
          "&paper=" +
          originalPaper +
          "&level=" +
          originalLevel
        : "");
    $("tools").innerHTML =
      '<a class="nav-fill" href="' +
      esc(daylight) +
      '" ' +
      aria(t("白天送信", "Day game")) +
      ">" +
      icon("sun") +
      '<span class="nav-label">' +
      t("白天送信", "Day game") +
      "</span></a>" +
      buttonIcon("setup", "sliders", t("开局", "Set up")) +
      buttonIcon("pair", "fork", t("对照", "Compare")) +
      buttonIcon("help", "help", t("规则", "Rules")) +
      button("lang", t("EN", "中文"), "key");
    $("close").setAttribute("aria-label", t("关闭", "Close"));
    $("tools").setAttribute("aria-label", t("夜市控制", "Night controls"));
  }
  function display() {
    const done = tick === N;
    next = done ? null : game.step(current, action);
    const m = game.measure(current),
      plans = next?.log.at(-1)?.actions;
    document.title = "zhibirdtown · " + t("夜市模拟", "Night shift");
    document.documentElement.lang = zh ? "zh-CN" : "en";
    nav();
    $("hud").innerHTML =
      '<div class="date">' +
      icon("time") +
      '<b class="clocktime">' +
      atTime(tick) +
      "</b><span>" +
      weatherLabel() +
      "</span></div>" +
      '<div class="stats">' +
      metric("mail", t("原表", "Logs"), m.reach + "/6") +
      metric("lamp", t("灯笼", "Lights"), m.lights + "/" + game.goal) +
      metric("bird", t("干预次数", "Visits"), current.stamps + "/3") +
      "</div>";
    $("crew").innerHTML = ids
      .map((k, i) =>
        button(
          "pick:" + i,
          face(i) +
            '<span class="activity"><b>' +
            name(i) +
            "</b><em>" +
            (done ? shot(current.people[i].choice) : job(plans[i])) +
            "</em>" +
            power(current.people[i].energy) +
            "</span>",
          "resident",
          aria(t("查看", "Inspect ") + name(i)) +
            " " +
            pressed(picked && selected === i),
        ),
      )
      .join("");
    $("pins").innerHTML = ids
      .map((k, i) =>
        button(
          "pick:" + i,
          "<span><i></i>" +
            name(i) +
            (current.people[i].has ? "<em>◆</em>" : "") +
            "</span>",
          "pin",
          'style="--tone:' +
            TownArt.P[i] +
            '" data-active="' +
            (picked && selected === i) +
            '" ' +
            aria(name(i) + " · " + role(i)),
        ),
      )
      .join("");
    $("art").setAttribute(
      "aria-label",
      t(
        "夜市实时地图，按数字键 1 到 6 查看居民。",
        "Night map. Use 1 to 6 to inspect the residents.",
      ),
    );
    $("clockbar").innerHTML =
      '<div class="nightbuttons">' +
      button(
        "toggle",
        done
          ? "↻ " + t("再看一遍", "Replay")
          : active
            ? "Ⅱ " + t("暂停", "Pause")
            : "▶ " + t("播放", "Play"),
        "btn start",
      ) +
      button("tick", t("走一轮", "Step"), "btn", done ? "disabled" : "") +
      button("speed", speed + "×", "btn", aria(t("切换速度", "Speed"))) +
      button(
        "captions",
        "CC",
        "btn",
        pressed(captions) + " " + aria(t("居民字幕", "Resident captions")),
      ) +
      button(
        "undo",
        "↶ " + t("上一轮", "Back"),
        "btn",
        !tick ? "disabled" : "",
      ) +
      '<span class="ticks">' +
      tick +
      " / " +
      N +
      '</span></div><div class="bar"><i id="progress"></i></div>';
    $("paper").innerHTML = picked
      ? detail(selected, done)
      : done
        ? summary()
        : tick === 0 && !active
          ? greeting()
          : currentPanel();
    $("rail").innerHTML =
      pair(
        "<h3>" + t("这一晚的轨迹", "One night on the quay") + "</h3>",
        sub(
          t(
            "每格显示持表人数 · 灯数。点已完成的时间可以回到当时。",
            "Holders · lights. Select a time to go back.",
          ),
        ),
      ) +
      '<div class="hours">' +
      Array.from({ length: N + 1 }, (_, i) => {
        const s = runs[i],
          n = s ? game.measure(s) : null;
        return button(
          "jump:" + i,
          "<strong>" +
            atTime(i) +
            "</strong><small>" +
            (n ? n.reach + " · " + n.lights : "—") +
            "</small>",
          "",
          pressed(tick === i) + (s ? "" : " disabled"),
        );
      }).join("") +
      "</div>";
    $("foot").innerHTML =
      '<div class="flex hidephone">' +
      tag(
        settings.copies
          ? t("附件正常", "Copies on")
          : t("拦截附件", "Copies off"),
        "warm",
      ) +
      "<span>" +
      t("夜报头版 ", "Paper · ") +
      shot(settings.paper) +
      "</span></div>" +
      '<div class="row">' +
      button("missions", t("挑战", "Missions"), "pale") +
      button("ledger", t("行动记录", "Activity"), "pale") +
      button("pair", t("平行对照", "Compare"), "pale") +
      button("share", t("分享与导出", "Share & export"), "pale") +
      "</div>";
    $("colophon").innerHTML =
      "<span>" +
      t(
        "本机实时模拟 · 使用预先生成的角色策略 · 无在线推理",
        "Local real-time simulation · Recorded NPC policies · No live inference",
      ) +
      "</span>" +
      '<a href="lab.html#lang=' +
      (zh ? "zh" : "en") +
      '">' +
      t("七天实验室", "Seven-day lab") +
      ' ↗</a><a rel="noreferrer" href="https://github.com/zhibird/zhibirdtown">GitHub ↗</a>' +
      button("method", t("原理", "How it works"), "");
    facePaint();
    try {
      history.replaceState(null, "", url());
    } catch {}
    paint();
  }
  function toast(msg) {
    $("toast").textContent = msg;
    clearTimeout(announcement);
    announcement = setTimeout(() => ($("toast").textContent = ""), 2300);
  }
  function deliver() {
    if (tick >= N) return;
    const saved = next;
    if (!runs[tick + 1] || runs[tick + 1].plan.at(-1) !== action) {
      runs = runs.slice(0, tick + 1);
      runs.push(saved);
    }
    current = runs[++tick];
    action = runs[tick + 1]?.plan.at(-1) || "-";
    progress = 0;
    if (tick === N) {
      active = false;
      picked = false;
    }
    display();
  }
  function rewind(target, keep = false) {
    active = false;
    progress = 0;
    tick = target;
    current = runs[tick];
    action = keep ? runs[tick + 1]?.plan.at(-1) || "-" : "-";
    picked = false;
    display();
  }
  function origin(i, tick) {
    if (tick === 0)
      return [...HarborScene.homes[i], i % 3 === 2 ? -1 : 1, false];
    const p = runs[tick].people[i];
    return [...HarborScene.waypoints[p.where], i % 3 === 2 ? -1 : 1, false];
  }
  function paint() {
    const done = tick === N,
      base = reduce.matches ? 0 : clock;
    let points = ids.map((id, i) => {
      const p = current.people[i];
      if (done || !progress || reduce.matches) return origin(i, tick);
      const plan = next.people[i],
        z = Math.min(1, progress * 1.17);
      const s = HarborScene.stroll(p.where, plan.where, z * z * (3 - 2 * z));
      return [...s, z < 1 && p.where !== plan.where];
    });
    // A common doorstep becomes a small queue rather than overlapping sprites.
    const placed = [];
    for (const [i, p] of points.entries()) {
      const deltas = [
        [0, 0],
        [23, 0],
        [-23, 0],
        [0, -30],
        [24, -30],
        [-24, -30],
        [0, 29],
        [-23, 29],
        [23, 29],
        [47, 0],
        [-47, 0],
      ];
      const slot = deltas.find(
        ([dx, dy]) =>
          p[0] + dx >= 19 &&
          p[0] + dx < 477 &&
          p[1] + dy >= 39 &&
          p[1] + dy <= 281 &&
          !placed.some(
            (q) =>
              Math.abs(q[0] - p[0] - dx) < 20 &&
              Math.abs(q[1] - p[1] - dy) < 26,
          ),
      );
      if (slot) {
        p[0] += slot[0];
        p[1] += slot[1];
      }
      placed.push(p);
    }
    let av = {
      x: 186 + Math.round(Math.sin(base * 0.28) * 12),
      y: 126,
      facing: 1,
      flying: false,
    };
    if (action !== "-") {
      const [x, y] = HarborScene.homes[ids.indexOf(action[1])];
      av = { x: x + 25, y: y - 5, facing: -1, flying: true };
    }
    points = HarborScene.paint(view, bg, {
      t: base,
      day: 3,
      night: true,
      lights: current.lights,
      focus: picked ? selected : -1,
      holding: current.people.map((p) => p.has),
      quiet: reduce.matches,
      positions: points,
      win: done && game.measure(current).complete,
      avatar: av,
    });
    const speaker =
      active && !done && captions
        ? picked
          ? selected
          : (tick * 2 + (speed === 1 && progress > 0.5 ? 1 : 0)) % 6
        : -1;
    const cueKey = [
      speaker,
      tick,
      zh,
      action,
      settings.copies,
      settings.paper,
    ].join("/");
    if (lastCue !== cueKey) {
      lastCue = cueKey;
      $("skyhint").innerHTML =
        speaker < 0
          ? ""
          : "<b>" +
            name(speaker) +
            "</b>　" +
            say(next.log.at(-1).actions[speaker]);
    }
    const labels = $("pins").children,
      stacked = [];
    points.forEach(([x, y], i) => {
      const l = labels[i];
      if (l.classList.contains("speaks") !== (i === speaker))
        l.classList.toggle("speaks", i === speaker);
      if (!done && progress > 0.06) {
        const a = next.log.at(-1).actions[i];
        if (a.job === "light")
          HarborScene.bulb(view, x + 10, y - 14, true, base);
        else if (a.job !== "tea")
          HarborScene.mail(
            view,
            x - 9,
            y - 9,
            0.62,
            a.job === "copy" && !a.lost,
          );
      }
      let yy = y;
      const alternates = [0, -18, -36, 39, 58, -54, -72, 78];
      const d = alternates.find(
        (z) =>
          y + z > 43 &&
          y + z < 302 &&
          !stacked.some(
            ([px, py]) => Math.abs(x - px) < 48 && Math.abs(y + z - py) < 17,
          ) &&
          !points.some(
            ([px, py], j) =>
              j !== i &&
              Math.abs(x - px) < 21 &&
              Math.abs(y + z - py - 18) < 13,
          ),
      );
      yy = Math.max(45, y + (d || 0));
      stacked.push([x, yy]);
      l.style.left = (Math.round(x) / 496) * 100 + "%";
      l.style.top = (Math.round(yy) / 302) * 100 + "%";
      l.style.zIndex = picked && i === selected ? "9" : String(i + 1);
    });
    $("progress").style.width =
      (tick === N ? 100 : Math.max(0, Math.min(progress * 100, 100))) + "%";
  }
  function animate(now) {
    if (document.hidden || $("modal").open) return;
    const diff = now - startTime;
    if (!startTime || diff >= 1000 / (active ? 26 : 11)) {
      const sec = startTime ? Math.min(0.15, diff / 1000) : 0;
      startTime = now;
      clock += sec;
      if (active && tick < N) {
        progress += (sec * speed) / 7;
        if (progress >= 1) deliver();
      }
      paint();
    }
    if (!reduce.matches || active) frame = requestAnimationFrame(animate);
  }
  function wake() {
    cancelAnimationFrame(frame);
    startTime = 0;
    animate(performance.now());
  }
  function queue(c) {
    if (current.stamps === 0) return;
    active = false;
    progress = 0;
    action = c === action ? "-" : c;
    picked = true;
    display();
    toast(
      action === "-"
        ? t("本轮不干预", "Observing this turn")
        : t("已安排　", "Queued · ") + orderName(action),
    );
  }
  function settingsDialog() {
    const field = (key, title, items, current) =>
      "<label>" +
      title +
      '<select id="' +
      key +
      '">' +
      items.map(([k, v]) => option(k, v, current === k)).join("") +
      "</select></label>";
    return (
      '<form id="settings"><div class="setup">' +
      field(
        "scenario",
        t("谁有原表", "Initial evidence"),
        validStart.map((k) => [k, startName(k)]),
        settings.scenario,
      ) +
      field(
        "source",
        t("单人首收人", "First reader"),
        ids.map((id, i) => [id, name(i)]),
        settings.source,
      ) +
      field(
        "front",
        t("夜报印了谁赢", "Headline winner"),
        ["A", "B", "C"].map((k) => [k, shot(k)]),
        settings.paper,
      ) +
      field(
        "attachments",
        t("邮局规则", "Postal policy"),
        [
          ["on", t("允许转寄原表", "Allow copies")],
          ["off", t("只送口信，拦截附件", "Intercept attachments")],
        ],
        settings.copies ? "on" : "off",
      ) +
      "</div></form>" +
      note(
        t(
          "重开会从 18:00 开始。若从白天结局进入夜市，可以继承当时的持表状态、票数和灯笼。",
          "A new shift begins at 18:00. Enter from a finished day game to carry over its log holders, votes and lights.",
        ),
      ) +
      button("apply", t("按此开局", "Start from this setup"), "block main")
    );
  }
  function proof() {
    const c = (w, j) => {
      const [a, b] = weatherData[j][w];
      return (
        "<td>" + a + " / " + b + "　" + Math.round((a / b) * 100) + "%</td>"
      );
    };
    return (
      txtShort(
        t(
          "哪艘船在平静与风浪各占一半时更准点？",
          "Which ferry has the higher on-time rate, weighting calm and rough weather equally?",
        ),
      ) +
      '<div class="tablewrap"><table><thead><tr><th>' +
      t("水况", "Water") +
      "</th><th>Spark</th><th>Mist</th></tr></thead><tbody>" +
      ["calm", "rough"]
        .map(
          (w, i) =>
            "<tr><th>" +
            [t("平静", "Calm"), t("风浪", "Rough")][i] +
            "</th>" +
            c(w, 0) +
            c(w, 1) +
            "</tr>",
        )
        .join("") +
      '<tr class="em"><th>' +
      t("各半", "Equal mix") +
      "</th><td>55%</td><td>63.5%</td></tr></tbody></table></div>" +
      note(
        t(
          "正确答案是 Mist。原报合并所有航次才得出 Spark 83.6%、Mist 33.6%。收到说法与持有原表是两件事。",
          "Mist is correct. Pooling all voyages gives the paper’s Spark 83.6% vs Mist 33.6%. Hearing a claim does not put the original in your bag.",
        ),
      )
    );
  }
  function rules() {
    return (
      mini(t("夜市 · 每轮半小时", "Night shift · Half an hour per turn")) +
      text(
        t(
          "从 18:00 到 23:00，共十轮。你可以全程旁观，也可任选三轮派出邮鸟。目标是全员持表、六人都投对票、至少再点亮 " +
            data.target +
            " 盏灯。",
          "Ten turns from 18:00 to 23:00. Watch or intervene on three turns. Aim for six readers, six correct votes and " +
            data.target +
            " extra lights.",
        ),
      ) +
      text(
        t(
          "点居民暂停。邮鸟可以送原表、把一人的精力补满，或直接帮忙挂一盏灯。选好后可以撤销。按「走一轮」或播放时才结算。",
          "Select a resident to pause. Give them an original, refill their energy or hang one light. Cancel before stepping or playing to undo the order.",
        ),
      ) +
      text(
        t(
          "每位居民根据自己的信箱、联系人、精力和头版作决定。寄信消耗一点精力，挂灯消耗两点，喝茶恢复到四点。精力为零就休息。蓝色信封代表持有原表。",
          "Residents choose from their own mail, the public headline and energy. Mail costs one, building costs two, tea restores four. At zero, a resident must rest. Blue envelopes mark log holders.",
        ),
      ) +
      text(
        t(
          "居民先决定，再行动。所有信件在半小时结束时一起送达。刚拿到的表要等下轮才能影响投票。",
          "Decisions precede movement. All deliveries land at the end of the half hour. New evidence can first affect the next ballot.",
        ),
      ) +
      note(
        t(
          "空格播放或暂停。方向键左右回退或前进。数字 1 到 6 选择居民。切换标签时会暂停。",
          "Space plays or pauses. Arrow keys step. Keys 1–6 select residents. Switching tabs pauses the clock.",
        ),
      ) +
      '<div class="sides">' +
      button("proof", t("天气原表", "Weather log")) +
      button("method", t("查看原理", "Method")) +
      "</div>"
    );
  }
  function recordBody(p, i) {
    const labels = [
      t("收到原表", "First copy"),
      t("已挂灯笼", "Built"),
      t("目前一票", "Last vote"),
    ];
    const src =
      p.source === "start"
        ? t("开场", "Opening")
        : p.source === "bird"
          ? t("邮鸟", "Courier")
          : p.source
            ? name(ids.indexOf(p.source))
            : "—";
    const people = ids
      .map((id, j) =>
        j === i || !p.trust[j]
          ? ""
          : name(j) + " " + (p.trust[j] > 0 ? "+" : "") + p.trust[j],
      )
      .filter(Boolean);
    return (
      labelPerson(i, tag(t("精力 ", "Energy ") + p.energy + "/4")) +
      strip(labels[0], p.first === null ? "—" : atTime(p.first) + " · " + src) +
      strip(labels[1], p.lamps) +
      strip(labels[2], shot(p.choice)) +
      strip(
        t("有变化的信任分", "Trust updates"),
        people.join(t("、", ", ")) || "—",
      ) +
      (p.inbox.length
        ? "<h3>" +
          t("最新来信", "Latest mail") +
          "</h3>" +
          p.inbox
            .map(
              (m) =>
                '<div class="nightnote">' +
                mini(name(m.from) + " → " + name(i)) +
                text(say(data.policies[m.code])) +
                (m.cue === "W"
                  ? tag(t("附有原表", "Original included"), "sky")
                  : m.failed
                    ? tag(t("附件丢失", "Copy lost"), "warm")
                    : tag(t("只有口信", "No attachment"))) +
                "</div>",
            )
            .join("")
        : "") +
      "<h3>" +
      t("行动记忆", "Action history") +
      "</h3>" +
      (!p.trail.length
        ? text(t("还没有结算过的行动。", "No completed turns yet."))
        : p.trail
            .slice()
            .reverse()
            .map(
              (a, j) =>
                '<div class="nightnote">' +
                mini(atTime(tick - j - 1) + " · " + deed(a, true)) +
                text(say(a)) +
                sub(
                  cueText(a) +
                    " · " +
                    shot(a.vote) +
                    (a.code ? " · " + a.code : ""),
                ) +
                "</div>",
            )
            .join(""))
    );
  }
  function eventLog() {
    return (
      txtShort(
        t(
          "每一条都来自已完成的半小时。回到任意时刻后，继续播放可复现原走法，改选会分叉。",
          "Each row is a finished half-hour. Rewind to replay the same visits or change one and branch.",
        ),
      ) +
      (!current.log.length
        ? note(
            t(
              "先按「走一轮」看第一批信。",
              "Step once to see the first deliveries.",
            ),
          )
        : current.log
            .slice()
            .reverse()
            .map(
              (l) =>
                '<div class="tile each">' +
                pair(
                  mini(atTime(l.index) + " → " + atTime(l.index + 1)),
                  tag(orderName(l.order)),
                ) +
                txtShort(
                  t(
                    "新增灯笼 " +
                      l.lamps +
                      " · 送达原表 " +
                      l.copies +
                      " · 新持表人 ",
                    "Lights added " +
                      l.lamps +
                      " · Delivered copies " +
                      l.copies +
                      " · New holders ",
                  ) +
                    (l.received
                      .map((x) => name(ids.indexOf(x)))
                      .join(t("、", ", ")) || "—"),
                ) +
                "<details><summary>" +
                t("展开六个行动", "All six actions") +
                "</summary>" +
                l.actions
                  .map(
                    (a) =>
                      '<div class="nightnote">' +
                      mini(name(a.from) + " · " + deed(a, true)) +
                      text(say(a)) +
                      "</div>",
                  )
                  .join("") +
                "</details>" +
                '<div class="sides">' +
                button(
                  "jump:" + l.index,
                  t("回到行动之前", "Rewind here"),
                  "smallbtn",
                ) +
                "</div></div>",
            )
            .join(""))
    );
  }
  function simulation(copies, commands = current.plan) {
    const engine = NightPort.edition(data, { ...settings, copies });
    const plan = commands.slice();
    while (plan.length < N) plan.push("-");
    const history = [engine.start()];
    for (const cmd of plan) history.push(engine.step(history.at(-1), cmd));
    return {
      history,
      final: engine.measure(history.at(-1)),
      plan,
      measure: engine.measure,
    };
  }
  function bars(s, flag) {
    return (
      '<div class="numline ' +
      (flag ? "" : "nocopy") +
      '">' +
      s.history
        .map((p) => {
          const v = s.measure(p).reach;
          return (
            '<span title="' +
            atTime(p.tick) +
            '"><i style="height:' +
            (v / 6) * 100 +
            '%">' +
            v +
            "</i></span>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function compare() {
    const ref = simulation(true),
      alt = simulation(false);
    const a = ref.final,
      b = alt.final;
    const open = t("原件正常送达", "Copies delivered"),
      closed = t("只送口信", "Words only");
    const firstChanged = ref.history.findIndex((p, i) =>
      p.people.some((q, j) => q.has !== alt.history[i].people[j].has),
    );
    const names = ref.history
      .at(-1)
      .people.flatMap((p, i) =>
        p.choice !== alt.history.at(-1).people[i].choice ? [name(i)] : [],
      );
    const row = (s, k) =>
      "<tr><th>" + s + "</th><td>" + a[k] + "</td><td>" + b[k] + "</td></tr>";
    return (
      txtShort(
        t(
          "使用相同的头版、初态和已经执行的邮鸟操作。未走完的轮次按旁观推演，待执行的选择不计。左侧从 18:00 开始，右侧到 23:00。",
          "Same headline, opening state and completed player actions. Unplayed turns are simulated with no intervention. A queued action is excluded. Read the charts from 18:00 to 23:00.",
        ),
      ) +
      '<div class="tour">' +
      [ref, alt]
        .map(
          (s, j) =>
            '<div class="tile"><h3>' +
            (j ? closed : open) +
            "</h3>" +
            sub(t("每轮持有原表的人数", "Log holders at each turn")) +
            bars(s, !j) +
            "</div>",
        )
        .join("") +
      "</div>" +
      "<table><thead><tr><th>" +
      t("末班船时", "At departure") +
      "</th><th>" +
      t("带附件", "Copies") +
      "</th><th>" +
      t("无附件", "Words") +
      "</th></tr></thead><tbody>" +
      row(t("持表人数", "Holders"), "reach") +
      row(t("答对人数", "Correct"), "correct") +
      row(t("灯笼总数", "Lights"), "lights") +
      row(t("原表投递次数", "Copies by mail"), "copies") +
      row(t("附件拦截次数", "Lost copies"), "lost") +
      "</tbody></table>" +
      note(
        (firstChanged < 0
          ? t("两条线的持表名单始终相同。", "Holder lists never diverged.")
          : t(
              "持表名单首次不同在 " + atTime(firstChanged) + "。",
              "First different inventories at " + atTime(firstChanged) + ". ",
            )) +
          (names.length
            ? t("最终选票不同的人　", "Different final votes · ") +
              names.join(t("、", ", "))
            : t("最终选票相同。", "The final votes match.")),
      ) +
      txtShort(
        t(
          "拦下的是角色信件里的复印件，玩家亲自送去的原表仍然有效。拦截不会改写原信，后续决定可以随收件情况变化。",
          "Only mailed attachments are intercepted. Hand-delivered originals still work. The letter still arrives. Later actions can change with the inbox.",
        ),
      ) +
      '<div class="sides">' +
      button(
        "watch:on",
        t("回放 · 正常送达", "Watch with copies"),
        "btn main",
      ) +
      button("watch:off", t("回放 · 只送口信", "Watch without copies")) +
      "</div>"
    );
  }
  function method() {
    return (
      mini(
        t("有限策略 · 浏览器实时结算", "Recorded policies · Live simulation"),
      ) +
      text(
        t(
          "模型为六位角色分别选择动作、目标偏好、选票、情绪和一条双语台词。游戏按当前状态查找相应决定，计算收件人、路程、精力、灯笼和下一轮信箱。没有在线推理。",
          "A model picked actions, target preferences, ballots, moods and bilingual lines for six roles. The game matches observations to those policies and computes actual recipients, travel, energy, lamps and future mail locally.",
        ),
      ) +
      row(
        t("已记录情境", "Policy entries"),
        Object.keys(data.policies).length,
      ) +
      txtShort(
        esc(data.meta.model) +
          " · " +
          esc(data.meta.version) +
          " · " +
          esc(data.meta.id.slice(0, 14)),
      ) +
      text(
        t(
          "每个角色能看见自己的原表、精力是否见底、码头是否够亮、头版和一封优先来信的类别与信任标记。优先顺序为原表、索要原表、船名主张、点灯邀请。同级优先可信联系人。",
          "A resident sees their own evidence, fatigue, whether the lighting goal has been met, the headline, and the category and trust flag of one incoming letter. The attention order is proof, requests for proof, endorsements, then invitations. Trust breaks ties.",
        ),
      ) +
      text(
        t(
          "附原表加两点信任。持表人对相符或相悖的船名口信加一或减一。角色可回信、找最久没联系的人或最信任的联系人。信任只在各自记录里生效。",
          "Sending a verified copy earns two trust points. A holder gives one point for a matching claim and takes one for a conflicting one. An actor can reply or approach a trusted or least-recently contacted neighbor. Each trust record is private.",
        ),
      ) +
      note(
        t(
          "这是一段虚构的机制演示。模型没有读取整封来信来生成新台词。角色可能重复自己，也可能带着错误的解释投对票。",
          "This is a fictional demonstration. Mail is classified into signals, without a fresh reading by a model during play. Residents can repeat themselves or explain a correct vote poorly.",
        ),
      )
    );
  }
  function snapshot() {
    return {
      format: data.meta.version,
      edition: data.meta.id,
      setup: settings,
      actions: current.plan,
      nights: current.log,
      final: game.measure(current),
    };
  }
  function sharing() {
    return (
      text(
        t(
          "这条链接记录开局、邮局规则和已经结算的干预。接收者可回放，也可以自己分叉。",
          "This link preserves setup, mail policy and completed deliveries. Replay it or take a different turn.",
        ),
      ) +
      '<input readonly aria-label="' +
      t("夜市回放链接", "Night link") +
      '" class="copyinput" id="nightLink" value="' +
      esc("https://zhibird.github.io/zhibirdtown/night.html" + url()) +
      '">' +
      '<div class="sides">' +
      button("copyurl", t("复制链接", "Copy link"), "btn main") +
      button("save", t("导出 JSON", "Export JSON")) +
      '</div><div id="copyinfo" role="status"></div>'
    );
  }
  function hide() {
    if ($("modal").open) $("modal").close();
  }
  function modal(op, value) {
    active = false;
    display();
    const defs = {
      proof: [t("核实天气原表", "Weather log"), proof],
      missions: [t("四个夜市挑战", "Four night missions"), missionsPanel],
      setup: [t("重设夜市开局", "Night setup"), settingsDialog],
      help: [t("怎么玩", "How to play"), rules],
      method: [t("行动策略", "How it works"), method],
      memory: [
        t("个人记忆", "Personal memory"),
        () => recordBody(current.people[+value], +value),
      ],
      ledger: [t("行动记录", "Activity"), eventLog],
      share: [t("分享与导出", "Share & export"), sharing],
      pair: [t("同一晚，两种邮局规则", "One night, two post offices"), compare],
    };
    const [name, fn] = defs[op];
    $("dialogtitle").textContent = name;
    $("body").innerHTML = fn();
    facePaint();
    const el = $("modal");
    el.classList.toggle("wide", op === "pair" || op === "ledger");
    if (!el.open) el.showModal();
    if (op === "setup") $("source").disabled = $("scenario").value !== "single";
    el.scrollTop = 0;
    if (op === "pair" || op === "missions") {
      try {
        history.replaceState(
          null,
          "",
          url() + "&view=" + (op === "pair" ? "compare" : "missions"),
        );
      } catch {}
    }
  }
  function reset() {
    active = false;
    picked = false;
    progress = 0;
    game = NightPort.edition(data, settings);
    runs = [game.start()];
    current = runs[0];
    tick = 0;
    action = "-";
    selected = ids.indexOf(settings.source);
    display();
  }
  function act(cmd) {
    const [op, arg] = cmd.split(":");
    if (op === "lang") {
      zh = !zh;
    } else if (op === "toggle") {
      if (tick === N) rewind(0, true);
      active = !active;
    } else if (op === "tick") {
      active = false;
      deliver();
    } else if (op === "speed") {
      speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    } else if (op === "captions") {
      captions = !captions;
    } else if (op === "undo") {
      if (tick) rewind(tick - 1, true);
    } else if (op === "jump") {
      hide();
      rewind(+arg, true);
    } else if (op === "cancel") {
      queue("-");
    } else if (op === "gift") {
      queue(arg + ids[selected]);
    } else if (op === "pick") {
      active = false;
      selected = +arg;
      picked = true;
    } else if (op === "overview" || op === "closing") {
      picked = false;
    } else if (op === "mission" && /^[0-3]$/.test(arg)) {
      const hash = "#lang=" + (zh ? "zh" : "en") + "&mission=" + arg;
      if (location.hash === hash) location.reload();
      else location.hash = hash;
      return;
    } else if (op === "apply") {
      settings = {
        scenario: $("scenario").value,
        paper: $("front").value,
        source: $("source").value,
        copies: $("attachments").value === "on",
        route: inherited,
      };
      hide();
      reset();
    } else if (op === "watch") {
      const history = simulation(arg === "on");
      settings = { ...settings, copies: arg === "on" };
      game = NightPort.edition(data, settings);
      runs = history.history;
      hide();
      rewind(0, true);
      active = true;
    } else if (op === "copyurl") {
      const field = $("nightLink"),
        info = $("copyinfo");
      field.select();
      const helper = () => {
        info.textContent = t(
          "已选中，请用系统复制。",
          "Selected. Use your device’s copy command.",
        );
      };
      if (navigator.clipboard?.writeText)
        navigator.clipboard
          .writeText(field.value)
          .then(() => (info.textContent = t("已复制。", "Copied.")), helper);
      else helper();
      return;
    } else if (op === "save") {
      const src = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot(), null, 2)], {
          type: "application/json",
        }),
      );
      const a = document.createElement("a");
      a.href = src;
      a.download = "zhibirdtown-night-" + tick + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(src), 12000);
      return;
    } else {
      modal(op, arg);
      return;
    }
    display();
    wake();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]");
    if (b && !b.disabled) act(b.dataset.do);
  });
  $("art").addEventListener("click", (e) => {
    const box = $("art").getBoundingClientRect(),
      x = ((e.clientX - box.left) / box.width) * 496,
      y = ((e.clientY - box.top) / box.height) * 302;
    const dist = Array.from($("pins").children).map((el) =>
      Math.hypot(
        Number.parseFloat(el.style.left) * 4.96 - x,
        Number.parseFloat(el.style.top) * 3.02 - y - 12,
      ),
    );
    const near = Math.min(...dist);
    if (near < 26) act("pick:" + dist.indexOf(near));
  });
  $("body").addEventListener("change", (e) => {
    if (e.target.id === "scenario")
      $("source").disabled = e.target.value !== "single";
  });
  $("body").addEventListener("submit", (e) => e.preventDefault());
  $("close").onclick = hide;
  $("modal").addEventListener("close", () => {
    if ($("modal").open) return;
    try {
      history.replaceState(null, "", url());
    } catch {}
    wake();
  });
  $("modal").addEventListener("click", (e) => {
    if (e.target === $("modal")) {
      const r = $("modal").getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        hide();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      active = false;
      display();
    }
    wake();
  });
  document.addEventListener("keydown", (e) => {
    if ($("modal").open || e.ctrlKey || e.metaKey || e.altKey || e.repeat)
      return;
    if (e.key === " " && !e.target.closest("button,a")) {
      e.preventDefault();
      act("toggle");
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      act("tick");
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      act("undo");
    }
    if (/^[1-6]$/.test(e.key)) act("pick:" + (+e.key - 1));
  });
  reduce.addEventListener?.("change", wake);
  display();
  wake();
  $("icon").href = $("logo").toDataURL("image/png");
  if (params.get("view") === "missions") modal("missions");
  if (params.get("view") === "compare") modal("pair");
})();
