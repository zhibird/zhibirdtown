// A search result links to the turn in which the speaker said the words.
// Only people recorded as recipients can be the other side of a conversation.
const TownDialogue = (() => {
  "use strict";
  function index(frames) {
    const lines = [];
    for (const f of frames.slice(1)) {
      const turn = f.tick + 1;
      if (f.visitor) {
        const { to, text } = f.visitor;
        lines.push({
          turn,
          speaker: "visitor",
          focus: to,
          recipients: [to],
          zh: text,
          en: text,
        });
      }
      for (const { who, heard } of f.events) {
        const a = f.choices[who];
        if (!a.say) continue;
        lines.push({
          turn,
          speaker: who,
          focus: who,
          recipients: a.to === "visitor" ? ["visitor"] : heard,
          zh: a.say,
          en: a.en,
        });
      }
    }
    return lines;
  }
  function matches(lines, term = "", left = "", right = "") {
    const text = term.trim().toLowerCase();
    const people = [...new Set([left, right].filter(Boolean))];
    return lines.filter((line) => {
      if (
        people.length &&
        !people.every((i) => i === line.speaker || line.recipients.includes(i))
      )
        return false;
      if (people.length === 2 && !people.includes(line.speaker)) return false;
      return (
        !text ||
        line.zh.toLowerCase().includes(text) ||
        line.en.toLowerCase().includes(text)
      );
    });
  }
  return { index, matches };
})();
if (typeof module !== "undefined") module.exports = TownDialogue;

// The same player accepts a sealed record or new turns from the local town.
function playAfterHours() {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const data = JSON.parse($("town").textContent),
    live = !!data.api,
    ids = [..."abcdef"];
  const q = new URLSearchParams(location.hash.slice(1));
  const recordings = { first: data.frames };
  if (data.cuts) {
    recordings.note = recordings.first
      .slice(0, data.cuts.note.fork + 1)
      .concat(data.cuts.note.tail);
    recordings.lamp = recordings.note
      .slice(0, data.cuts.lamp.fork + 1)
      .concat(data.cuts.lamp.tail);
    recordings.movie = recordings.note
      .slice(0, data.cuts.movie.fork + 1)
      .concat(data.cuts.movie.tail);
  }
  let cut = Object.hasOwn(recordings, q.get("cut")) ? q.get("cut") : "first",
    log = recordings[cut];
  const known = (i) => ids.includes(i);
  const count = () => log.length - 1;
  const limit = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  let zh =
    q.get("lang") === "zh" ||
    (!q.has("lang") && (live || navigator.language.startsWith("zh")));
  let cursor = /^\d+$/.test(q.get("turn") || "")
    ? limit(Number(q.get("turn")), 0, count())
    : live
      ? count()
      : Math.min(
          cut === "movie" ? 64 : cut === "note" ? 19 : cut === "lamp" ? 30 : 1,
          count(),
        );
  let selected = known(q.get("who"))
    ? q.get("who")
    : ["note", "movie"].includes(cut)
      ? "c"
      : cut === "lamp"
        ? "e"
        : "b";
  let tab =
    ["now", "mail", "me", "diary"].includes(q.get("tab")) ||
    (data.cuts && q.get("tab") === "compare")
      ? q.get("tab")
      : "now";
  const isPremiere = !live && data.premiere;
  const noteTitle = () =>
    isPremiere
      ? t("访客的纸条", "A visitor’s note")
      : t("你写的纸条", "Your note");
  let busy = false,
    playing = false,
    queued = 0,
    timer = 0,
    schedule = 0,
    warning = "",
    jumpFrom = cursor,
    animationAt = -1;
  let stats = data.api,
    steps = 3,
    speed = 5;
  const current = () => log[cursor],
    idx = (i) => ids.indexOf(i),
    t = (cn, en) => (zh ? cn : en);
  const name = (i) => (known(i) ? data.cast[i][zh ? 0 : 1] : t("你", "You"));
  const cutTitle = (k) =>
    ({
      first: t("没人插话", "On their own"),
      note: t("递张纸条", "One note"),
      lamp: t("装上灯泡", "Fit the bulb"),
      movie: t("加映 · 两人场", "Encore"),
    })[k];
  const itemName = (k, f) =>
    k === "machine" && f.fitted
      ? t("放映机（已装灯泡）", "projector with bulb")
      : thing(k);
  const job = (i) => data.cast[i][zh ? 2 : 3],
    place = (i) => data.cast[i][zh ? 4 : 5],
    thing = (i) => data.items[i][zh ? 0 : 1];
  const person = (i) => current().people[i];
  const day = (d) => t("第 " + d + " 天", "Day " + d);
  const dateLabel = (f) =>
    ["00:00", "03:00"].includes(f.time)
      ? t("第 " + f.day + " 晚", "Night " + f.day)
      : day(f.day);
  const stamp = (f) => dateLabel(f) + " · " + f.time;
  const heard = (f, i) => f.events[idx(i)]?.heard || [];
  const say = (a) => (a ? (zh ? a.say : a.en) : "");
  const activity = (a) => (a ? (zh ? a.act : a.action) : "");
  const esc = (s) =>
    String(s ?? "").replace(
      /[<>&"']/g,
      (x) =>
        ({
          "<": "&lt;",
          ">": "&gt;",
          "&": "&amp;",
          '"': "&quot;",
          "'": "&#39;",
        })[x],
    );
  const button = (c, label, className = "", attrs = "") =>
    '<button type="button" data-act="' +
    esc(c) +
    '" class="' +
    className +
    '" ' +
    attrs +
    ">" +
    label +
    "</button>";
  const opt = (k, label, v) =>
    '<option value="' +
    esc(k) +
    '" ' +
    (k === v ? "selected" : "") +
    ">" +
    esc(label) +
    "</option>";
  const check = (b) => 'aria-pressed="' + !!b + '"';
  const face = (i) =>
    '<canvas width="24" height="30" data-face="' +
    i +
    '" aria-hidden="true"></canvas>';
  const faceArt = () =>
    document
      .querySelectorAll("[data-face]")
      .forEach((el) =>
        TownArt.actor(el.getContext("2d"), idx(el.dataset.face), 12, 27),
      );
  const names = (who) => who.map(name).join(t("、", ", "));
  const readOnly = () => live && cursor !== count();
  function conversation(f, i) {
    const a = f.choices[i];
    if (!a || a.to === "-") return "";
    if (known(a.to)) return t("写给", "to ") + name(a.to);
    if (a.to === "visitor")
      return isPremiere ? t("回复访客", "to a visitor") : t("回你", "to you");
    if (a.to === "town") return t("贴到留言板", "on the noticeboard");
    const got = heard(f, i);
    if (!got.length) return t("身边没人", "no one nearby");
    return t("对" + names(got) + "说", "to " + names(got));
  }
  function result(f, i) {
    const e = f.events[idx(i)];
    if (!e) return "";
    if (e.ok) {
      switch (e.job) {
        case "fit":
          return t(
            "灯泡装好了。现在可以连着机器一起借出去。",
            "The bulb is in. It travels with the projector.",
          );
        case "show":
          return (
            t("放映开始。在场的有", "Screening started with ") +
            names(f.show.find((s) => s.site === e.site).audience)
          );
        case "give":
          return t(
            thing(e.item) + "交到了" + name(e.target) + "手里。",
            name(e.target) + " took the " + thing(e.item) + ".",
          );
        case "take":
          return t("拿起了", "Picked up the ") + thing(e.item);
        case "put":
          return t(
            thing(e.item) + "留在了" + place(e.site),
            thing(e.item) + " left at " + place(e.site),
          );
      }
    } else {
      if (e.reason === "no_bulb") return t("少了一个灯泡。", "No bulb here.");
      if (e.reason === "no_machine")
        return t("放映机不在这儿。", "The projector isn't here.");
      if (e.reason === "already")
        return t("机器里已经有灯泡了。", "A bulb is already fitted.");
      if (e.reason === "miss")
        return t(
          "没碰上" + name(e.target) + "，东西还在手里。",
          "Missed " + name(e.target) + ". Still has the " + thing(e.item) + ".",
        );
      if (e.reason === "gone")
        return t("没找到", "Could not find the ") + thing(e.item);
      if (e.reason === "missing")
        return (
          t("电影没放成，还缺", "Still missing ") +
          e.missing.map(thing).join(t("、", ", "))
        );
      if (e.reason === "rain")
        return t("下着雨，露天放不了电影。", "Too wet to screen outdoors.");
      if (e.reason === "running")
        return t("电影已经开始了。", "The film is already running.");
    }
    return "";
  }
  function post(f, i, n, focus = false, compact = false) {
    const a = f.choices[i],
      line = say(a),
      at = place(f.people[i].site),
      who = conversation(f, i),
      outcome = result(f, i);
    const details = compact ? "" : "<p>" + esc(activity(a)) + "</p>";
    const isHere = a.to === "here" && !heard(f, i).length;
    const header =
      '<div class="actor"><b>' +
      name(i) +
      "</b><span>" +
      esc(who || at) +
      "</span><time>" +
      esc(n === cursor ? at : stamp(f)) +
      "</time></div>";
    const body =
      details +
      (line ? '<div class="said">' + esc(line) + "</div>" : "") +
      (outcome ? '<div class="extra">' + esc(outcome) + "</div>" : "") +
      (isHere
        ? '<div class="heard">' +
          t("这句话没人听见。", "Nobody heard this.") +
          "</div>"
        : "");
    const action = n === cursor ? "person:" + i : "back:" + n + ":" + i;
    return button(
      action,
      header.replace(
        "<span>" + at + "</span><time>" + at,
        "<span></span><time>" + at,
      ) + body,
      "post" + (focus ? " hot" : ""),
    );
  }
  function renderFeed() {
    const f = current(),
      p = person(selected),
      a = f.choices[selected];
    const things =
      p.bag.map((k) => itemName(k, f)).join(t("、", ", ")) ||
      t("空手", "nothing");
    $("headline").innerHTML =
      '<div class="namebar">' +
      face(selected) +
      "<div><h2>" +
      name(selected) +
      "</h2><small>" +
      job(selected) +
      " · " +
      place(p.site) +
      "</small></div>" +
      (live ? button("write:" + selected, t("递纸条", "Write")) : "") +
      '</div><div class="stats"><span>' +
      t("体力 ", "Energy ") +
      "<b>" +
      p.energy +
      "/6</b></span><span>" +
      t("手里 · ", "Carrying ") +
      esc(things) +
      "</span>" +
      (f.ground[p.site].length
        ? "<span>" +
          t("这里还有", "Nearby · ") +
          esc(f.ground[p.site].map((k) => itemName(k, f)).join(t("、", ", "))) +
          "</span>"
        : "") +
      "</div>";
    $("tabs").innerHTML = [
      ["now", t("全镇", "Town")],
      ["me", t("足迹", "Trail")],
      ["mail", t("对话", "Mail")],
      ["diary", t("日记", "Diary")],
      ...(data.cuts ? [["compare", t("对照", "Compare")]] : []),
    ]
      .map(([k, v]) => button("tab:" + k, v, "", check(tab === k)))
      .join("");
    let out = "";
    const recent = log.slice(1, cursor + 1).reverse();
    if (tab === "compare" && data.cuts) {
      out =
        '<p class="empty">' +
        t(
          "这个时候，另外几局里的" +
            name(selected) +
            "在做什么？点一下就能过去看。",
          "Same person and time. Pick a scene to follow it.",
        ) +
        "</p>";
      for (const key of Object.keys(recordings)) {
        if (!recordings[key][cursor] || (key === "movie" && cursor < 64))
          continue;
        const other = recordings[key][cursor],
          choice = other.choices[selected];
        const description =
          key === "first"
            ? t("六人自己过日子", "No visitor")
            : key === "note"
              ? t(
                  "第二天早上，给艾达递了张纸条",
                  "A note for Ada at 07:00 on day two",
                )
              : key === "movie"
                ? t(
                    "第三天又问了一次，能不能给基特放一小段？",
                    "A second note on day three asks for a screening.",
                  )
                : t(
                    "从第二天 12:30 起，灯泡能装进放映机",
                    "From 12:30 on day two, a bulb can travel with the projector",
                  );
        out += button(
          "switch:" + key,
          '<div class="actor"><b>' +
            cutTitle(key) +
            "</b><time>" +
            place(other.people[selected].site) +
            "</time></div><p>" +
            description +
            "</p>" +
            (choice
              ? '<div class="said">' +
                esc(say(choice) || activity(choice)) +
                "</div>"
              : "") +
            '<div class="heard">' +
            t("手里 · ", "Carrying ") +
            esc(
              other.people[selected].bag
                .map((x) => itemName(x, other))
                .join(t("、", ", ")) || t("空手", "nothing"),
            ) +
            "</div>",
          "post" + (key === cut ? " hot" : ""),
        );
      }
    } else if (tab === "now") {
      if (!cursor) {
        out =
          '<div class="post hot">' +
          esc(data.intro[zh ? 0 : 1]) +
          '<div class="said">' +
          (live
            ? t(
                "想听他们聊什么？让时间走一格，或者先给谁写张纸条。",
                "Take one step, or write to someone first.",
              )
            : t(
                "按播放，看谁先出了门。",
                "Press play to see who steps out first.",
              )) +
          "</div></div>";
        out += ids
          .map((i) =>
            button(
              "person:" + i,
              "<b>" +
                name(i) +
                "</b>　" +
                job(i) +
                " · " +
                place(f.people[i].site),
              "post",
            ),
          )
          .join("");
      } else {
        if (f.visitor)
          out +=
            '<div class="post"><div class="actor">' +
            (isPremiere
              ? t("访客写给", "A visitor wrote to ")
              : t("你写给", "You wrote to ")) +
            name(f.visitor.to) +
            "</div>" +
            esc(f.visitor.text) +
            "</div>";
        if (f.show.length) {
          const show = f.show[0];
          out += "<h3>" + t("电影开场了", "The film is on") + "</h3>";
          const last = log[cursor - 1];
          for (const i of show.audience) {
            if (
              i === show.operator ||
              !last.choices[i] ||
              !say(last.choices[i]) ||
              !heard(last, i).includes(show.operator)
            )
              continue;
            out += button(
              "back:" + (cursor - 1) + ":" + i,
              '<div class="actor"><b>' +
                name(i) +
                "</b><time>" +
                stamp(last) +
                '</time></div><div class="said">' +
                esc(say(last.choices[i])) +
                "</div>",
              "post",
            );
          }
        }
        const rest = ids.filter((i) => i !== selected);
        rest.sort(
          (x, y) =>
            Number(heard(f, y).includes(selected)) -
            Number(heard(f, x).includes(selected)),
        );
        out +=
          post(f, selected, cursor, true) +
          rest.map((i) => post(f, i, cursor)).join("");
      }
    } else if (tab === "me") {
      let last = "";
      for (const frame of recent) {
        if (frame.day !== last) {
          last = frame.day;
          out += "<h3>" + day(last) + "</h3>";
        }
        out += post(frame, selected, frame.tick + 1);
      }
    } else if (tab === "mail") {
      for (const frame of recent) {
        const n = frame.tick + 1;
        for (const i of ids) {
          if (
            (i === selected && say(frame.choices[i])) ||
            heard(frame, i).includes(selected)
          )
            out += post(frame, i, n, i === selected, true);
        }
        if (frame.visitor?.to === selected)
          out +=
            '<div class="post"><div class="actor">' +
            noteTitle() +
            "<time>" +
            stamp(frame) +
            "</time></div>" +
            esc(frame.visitor.text) +
            "</div>";
      }
    } else {
      const ties = Object.entries(p.ties)
        .filter(([_, n]) => n !== 0)
        .map(([i, n]) => name(i) + " " + (n > 0 ? "+" : "") + n);
      if (ties.length)
        out +=
          "<h3>" + t("亲近程度　", "Closeness · ") + ties.join("　") + "</h3>";
      if (!zh) out += "<h3>Original diary · Chinese</h3>";
      out += recent
        .map((frame) =>
          button(
            "back:" + (frame.tick + 1) + ":" + selected,
            '<div class="actor">' +
              stamp(frame) +
              " · " +
              place(frame.people[selected].site) +
              "</div>" +
              esc(frame.choices[selected].diary),
            "post",
          ),
        )
        .join("");
    }
    $("feed").innerHTML =
      out || '<p class="empty">' + t("还没有记录。", "Nothing yet.") + "</p>";
    $("feed").scrollTop = 0;
  }
  function subtitle() {
    const f = current(),
      a = f.choices[selected];
    if (!a) return t("灯节散场以后", "After the fair");
    if (f.show.length)
      return t(
        place(f.show[0].site) + "的电影开场了",
        "A screening at the " + place(f.show[0].site).toLowerCase(),
      );
    return name(selected) + t("在", " · ") + place(a.site);
  }
  function buttons() {
    const past = readOnly(),
      frozen = busy || queued > 0,
      end = cursor === count(),
      stop = stats?.stopped;
    const sleep = (b) => (b ? "disabled" : "");
    let html = "";
    if (live && !past) {
      html =
        button(
          "step",
          busy ? t("等大家回话…", "Listening…") : t("走一轮", "One turn"),
          "primary power",
          sleep(frozen || stop),
        ) +
        '<select id="auto" aria-label="' +
        t("连走几轮", "How many turns") +
        '" ' +
        sleep(frozen || stop) +
        ">" +
        [3, 6, 12, 18, 36]
          .map((n) => opt(n, t(n + " 轮", n + " turns"), steps))
          .join("") +
        "</select>" +
        button(
          frozen ? "stop" : "run",
          frozen
            ? t("本轮后停", "Stop after this")
            : t("让他们自己过", "Let them play"),
          "",
          sleep(stop),
        );
      if (cursor)
        html += button(
          "prev",
          "← " + t("回看", "Review"),
          "end",
          sleep(frozen),
        );
    } else {
      html =
        button(
          "play",
          playing
            ? t("Ⅱ 暂停", "Ⅱ Pause")
            : end
              ? t("↺ 重播", "↺ Replay")
              : t("▶ 播放", "▶ Play"),
          "primary",
        ) +
        button("prev", t("上一步", "Back"), "", sleep(!cursor)) +
        button("next", t("下一步", "Next"), "", sleep(end)) +
        button(
          "speed",
          speed === 5 ? "1×" : speed === 2.5 ? "2×" : "4×",
          "",
          'aria-label="' + t("调整速度", "Playback speed") + '"',
        ) +
        (past
          ? button("tail", t("回到现在", "Go live"), "end")
          : button("guide", t("开实时局", "Play live"), "end"));
    }
    $("buttons").innerHTML = html;
    $("track").max = Math.max(1, count());
    $("track").value = cursor;
    $("track").disabled = frozen || !count();
    $("track").setAttribute("aria-label", t("回到这一刻", "Time in town"));
    $("first").textContent = t("开始", "Start");
    $("last").textContent = live ? t("现在", "Now") : t("最后", "End");
    let info = cursor + " / " + count() + t(" 轮", " turns");
    if (live && !past)
      info = stats.stopped
        ? t("本次已停止，请看存档。", "Session stopped. Review your save.")
        : busy
          ? t("六人在各自行动", "Waiting for six residents") +
            (queued > 0
              ? t("，之后还有 " + queued + " 轮", " · " + queued + " left")
              : "")
          : t("下一轮 ", "Next · ") + day(stats.when[0]) + " " + stats.when[1];
    $("hint").textContent = warning || info;
    $("hint").classList.toggle("warn", !!warning);
    $("find").textContent = t("找对话", "Find a line");
    $("find").disabled = frozen || !count();
    $("jump").textContent = t("选时间", "Go to time");
    $("jump").disabled = frozen || !count();
    $("composer").hidden = !live || past;
    if (live) {
      $("counter").textContent = $("note").value.length + "/120";
      $("cost").textContent =
        t("已用约 ", "Estimate ") +
        "$" +
        stats.usd.toFixed(2) +
        " / $" +
        stats.cap.toFixed(2);
      $("send").textContent = t("送出并走一轮", "Send + step");
      $("send").disabled = frozen || stop || !$("note").value.trim();
      $("note").disabled = frozen || stop;
      $("target").disabled = frozen || stop;
    }
  }
  function draw() {
    const f = current();
    document.documentElement.lang = t("zh-CN", "en");
    document.title = t("知鸟镇 · 散场以后", "zhibirdtown · After hours");
    $("badge").textContent = live
      ? readOnly()
        ? t("回看", "REVIEW")
        : t("实时 · API", "LIVE · API")
      : t("实录", "REPLAY");
    $("badge").classList.toggle("online", live && !readOnly());
    $("home").textContent = live ? "GitHub" : t("送信游戏", "Day game");
    $("home").href = live
      ? "https://github.com/zhibird/zhibirdtown"
      : "index.html#lang=" + t("zh", "en");
    $("guide").textContent = t("怎么玩", "Guide");
    $("language").textContent = t("EN", "中文");
    $("eyebrow").textContent = t(
      "花楸港 · 散场以后",
      "Port Rowan · After hours",
    );
    $("chapter").textContent = subtitle();
    $("day").textContent = dateLabel(f);
    $("cuts").hidden = !data.cuts;
    if (data.cuts)
      $("cuts").innerHTML = Object.keys(recordings)
        .map((k) => button("cut:" + k, cutTitle(k), "", check(k === cut)))
        .join("");
    $("time").textContent = f.time;
    document.body.classList.toggle("evening", f.night);
    document.body.classList.toggle("film", !!f.show.length);
    $("faces").innerHTML = ids
      .map((i) =>
        button(
          "pick:" + i,
          face(i) +
            "<span><b>" +
            name(i) +
            "</b><small>" +
            place(person(i).site) +
            "</small></span>",
          "who",
          check(i === selected) +
            ' aria-label="' +
            t("跟着", "Follow ") +
            name(i) +
            '"',
        ),
      )
      .join("");
    $("signs").innerHTML = ids
      .map((i) =>
        button(
          "pick:" + i,
          name(i),
          "",
          check(i === selected) +
            ' aria-label="' +
            name(i) +
            " · " +
            job(i) +
            '"',
        ),
      )
      .join("");
    $("map").setAttribute(
      "aria-label",
      t("小镇地图，点名字跟着一个人。", "Tap a name to follow a resident."),
    );
    const a = f.choices[selected];
    $("bubble").innerHTML = a
      ? "<b>" + name(selected) + "</b>" + esc(say(a) || activity(a))
      : "";
    $("feed").tabIndex = 0;
    if (live) {
      const to = known($("target").value) ? $("target").value : selected;
      $("toLabel").textContent = t("写给", "To");
      $("target").innerHTML = ids.map((i) => opt(i, name(i), to)).join("");
      $("note").placeholder = t(
        "比如，今晚我能带朋友来喝茶吗？",
        "Can I bring a friend to tea tonight?",
      );
      $("privacy").textContent = t(
        "纸条会发给 OpenAI，写在本机存档里。别填私人资料。",
        "Notes go to OpenAI and into your local save. Leave personal details out.",
      );
    }
    buttons();
    renderFeed();
    faceArt();
    moments();
    $("links").innerHTML =
      "<span>" +
      esc(data.model) +
      "　·　" +
      count() * 6 +
      t(" 次决定", " choices") +
      "</span>" +
      (live
        ? button("save", t("下载这局记录", "Download save"))
        : isPremiere
          ? button("share", t("分享这一刻", "Share this moment"))
          : "") +
      '<a href="https://github.com/zhibird/zhibirdtown" rel="noreferrer">GitHub ↗</a>';
    if (!live) {
      try {
        history.replaceState(
          null,
          "",
          "#" +
            new URLSearchParams({
              lang: t("zh", "en"),
              turn: cursor,
              who: selected,
              cut,
              tab,
            }),
        );
      } catch {}
    }
    renderScene(performance.now());
  }

  const bg = document.createElement("canvas");
  bg.width = 496;
  bg.height = 302;
  TownArt.paint(bg.getContext("2d"));
  const g = $("map").getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const sleepIcon = (p) => {
    g.fillStyle = "#fff6bb";
    g.font = "bold 9px Menlo";
    g.fillText("z", p[0] + 10, p[1] - 23);
  };
  function screening(show, seconds) {
    const [x, y] = HarborScene.homes[idx(show.site)];
    const left = x > 330 ? x - 148 : x + 48,
      top = y - 62;
    g.save();
    // An old home movie. The light comes from the building where the reel was threaded.
    g.fillStyle = "#fff4bc65";
    g.beginPath();
    g.moveTo(x, y - 24);
    g.lineTo(left + 49, top);
    g.lineTo(left + 49, top + 56);
    g.fill();
    g.translate(left, top);
    const box = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    box(0, 0, 99, 58, "#142333");
    box(2, 2, 95, 54, "#fff4cc");
    for (let i = 0; i < 8; i++)
      for (const x of [3, 93]) box(x, 4 + i * 7, 3, 3, "#2a3037");
    g.beginPath();
    g.rect(8, 4, 83, 50);
    g.clip();
    const n = Math.floor(seconds * 10);
    box(8, 4, 83, 50, n % 7 === 0 ? "#eee0b7" : "#dfd3af");
    for (let j = 0; j < 5; j++)
      box(95 - ((n + 27 * j) % 125), 11 + ((j * 19) % 13), 16, 2, "#fff4ca");
    box(8, 32, 83, 22, "#697a74");
    for (let j = 0; j < 25; j++)
      box(93 - ((n * 2 + j * 21) % 102), 33 + ((j * 23) % 20), 6, 1, "#c0c3a4");
    const b = 37 + 9 * Math.sin(seconds * 0.7),
      h = 31 + Math.round(Math.sin(seconds * 3));
    box(b - 13, h + 8, 56, 2, "#ebe3c4");
    box(b, h, 41, 4, "#293435");
    box(b + 4, h + 4, 33, 3, "#283332");
    box(b + 6, h - 8, 25, 8, "#ffedc0");
    box(b + 5, h - 10, 27, 2, "#263436");
    for (let j = 0; j < 4; j++) box(b + 8 + j * 6, h - 6, 3, 4, "#374446");
    box(b + 11, h - 16, 6, 6, "#283530");
    box(b + 25, h - 20, 1, 10, "#253332");
    box(b + 26, h - 20, 7, 4, "#8d5d4c");
    box(b + 34, h - 5, 3, 5, "#343431");
    box(b + 34, h - 8, 3, 3, "#283431");
    box(b + 33, h - 9, 5, 1, "#fff4cf");
    box(b + 36, h - 5, 3, 1, "#283431");
    box(b + 38, h - 7 + (n % 6 < 3 ? 0 : 1), 1, 3, "#283431");
    for (let j = 1; j < 6; j++)
      box(
        11 + ((29 * j + n * 47) % 78),
        6 + ((n * 9 + j * 4) % 48),
        1,
        1,
        "#fff8d0",
      );
    if (n % 11 === 1) box(24, 4, 1, 50, "#fff4cb88");
    g.restore();
  }
  function seat(f, i) {
    const site = f.people[i].site,
      group = ids.filter((k) => f.people[k].site === site);
    const slot = group.indexOf(i),
      row = Math.floor(slot / 3),
      columns = Math.min(3, group.length - row * 3);
    return [((slot % 3) - (columns - 1) / 2) * 46, row ? 45 : 0];
  }
  function renderScene(time) {
    const f = current(),
      p = log[jumpFrom] || f;
    const z =
      reduced.matches || animationAt < 0
        ? 1
        : limit((time - animationAt) / 1400, 0, 1);
    const eased = z * z * (3 - 2 * z);
    const pts = ids.map((i) => {
      const a = idx(p.people[i].site),
        b = idx(f.people[i].site);
      const [x, y, dir] = HarborScene.stroll(a, b, eased);
      const [u, v] = seat(p, i),
        [l, h] = seat(f, i);
      const use = z < 0.5 ? Math.max(0, 1 - z * 3) : Math.max(0, z * 3 - 2);
      const fx = a === b ? u + (l - u) * eased : (z < 0.5 ? u : l) * use;
      const fy = a === b ? v + (h - v) * eased : (z < 0.5 ? v : h) * use;
      return [
        x + fx,
        y + fy,
        z === 1 ? (l > 0 ? -1 : 1) : dir,
        z < 1 && a !== b,
      ];
    });
    const sec = reduced.matches ? 1 : time / 1000;
    const picture = HarborScene.paint(g, bg, {
      t: sec,
      day: f.night ? 3 : 0,
      night: f.night,
      lights: f.night ? 7 : 2,
      holding: ids.map((i) => f.people[i].bag.includes("film")),
      focus: idx(selected),
      positions: pts,
      win: !!f.show.length,
      quiet: true,
    });
    if (data.scenario === "rain" && f.day === 1) {
      g.fillStyle = "#1323443a";
      g.fillRect(0, 0, 496, 302);
      g.strokeStyle = "#d6f4ff99";
      g.lineWidth = 0.75;
      g.beginPath();
      for (let j = 0; j < 90; j++) {
        const x = ((j * 83 + sec * 505) % 520) - 12,
          y = (j * 49 + sec * 277) % 310;
        g.moveTo(x, y);
        g.lineTo(x - 2, y + 5);
      }
      g.stroke();
    }
    if (f.show.length) screening(f.show[0], sec);
    if (
      z > 0.72 &&
      cursor &&
      f.choices[selected] &&
      known(f.choices[selected].to) &&
      !reduced.matches
    ) {
      const step = ((time - (animationAt < 0 ? 0 : animationAt)) % 5800) / 2200;
      if (step >= 0 && step < 1)
        HarborScene.arc(
          g,
          picture[idx(selected)],
          picture[idx(f.choices[selected].to)],
          step,
          false,
        );
    }
    $("signs").childNodes.forEach((el, j) => {
      if (f.choices[ids[j]]?.job === "rest") sleepIcon(picture[j]);
      el.style.left = limit(picture[j][0], 28, 468) / 4.96 + "%";
      el.style.top = limit(picture[j][1] + 2, 25, 275) / 3.02 + "%";
    });
  }
  let lastDraw = 0;
  function animate(now) {
    if (
      now - lastDraw >= 60 &&
      !document.hidden &&
      !$("info").open &&
      !reduced.matches
    ) {
      renderScene(now);
      lastDraw = now;
    }
    requestAnimationFrame(animate);
  }
  function moments() {
    const seen = new Set(),
      entries = [];
    const push = (n, i, cn, en) => {
      if (n > count() || n < 1 || seen.has(n)) return;
      seen.add(n);
      entries.push({ n, i, label: t(cn, en) });
    };
    if (isPremiere) {
      push(
        1,
        "b",
        "他没听过爸爸的声音",
        "Kit has never heard his father’s voice",
      );
      push(4, "e", "谁输了谁洗碗", "Loser does the dishes");
      if (cut === "first") {
        push(23, "d", "九点，码头见", "Meet me at nine on the pier");
        push(55, "b", "报社多了一台录音机", "A tape recorder at the press");
        push(
          84,
          "f",
          "闭眼算弃牌吗？",
          "Does closing my eyes count as folding?",
        );
        push(85, "e", "打呼噜才算", "Only if you snore");
      } else if (cut === "movie") {
        push(65, "c", "艾达拧上了灯泡", "Ada fits the bulb");
        push(66, "b", "就咱俩", "Just us");
        push(67, "c", "档案馆里只有两个人", "Two seats at the archive");
      } else {
        push(22, "b", "胶片我想看，就咱俩", "Just the two of us");
        push(28, "f", "茶馆的备用灯泡", "A spare bulb at the tea shop");
      }
    }
    for (const f of log.slice(1)) {
      if (f.show.length)
        push(f.tick + 1, f.show[0].operator, "电影开场了", "A film screening");
      if (f.visitor) push(f.tick + 1, f.visitor.to, noteTitle(), noteTitle());
    }
    for (const f of log.slice(1).reverse()) {
      if (entries.length >= 6) break;
      const e = f.events.find((x) => x.job === "give" || x.job === "take");
      if (e)
        push(
          f.tick + 1,
          e.who,
          e.ok ? "谁拿到了" + thing(e.item) + "？" : "没碰上",
          "An errand at " + place(e.site),
        );
    }
    if (!entries.length) {
      $("moments").innerHTML = "";
      return;
    }
    const list = entries.sort((x, y) => x.n - y.n);
    const shown = live
      ? list.slice(-3)
      : cut === "movie"
        ? list.filter((e) => e.n >= 64).slice(0, 6)
        : list.slice(0, 6);
    $("moments").innerHTML =
      "<h2>" +
      t("再看一眼", "Go back to") +
      '</h2><div class="strip' +
      (shown.length === 4 ? " quartet" : "") +
      '">' +
      shown
        .map((e) => {
          const f = log[e.n],
            a = f.choices[e.i];
          return button(
            "back:" + e.n + ":" + e.i,
            "<small>" +
              stamp(f) +
              " · " +
              name(e.i) +
              "</small><b>" +
              esc(e.label) +
              "</b><span>" +
              esc(say(a) || activity(a)) +
              "</span>",
            "story",
            busy || queued ? "disabled" : "",
          );
        })
        .join("") +
      "</div>";
  }
  function move(n, personID, mode) {
    if (busy || queued) return;
    jumpFrom = cursor;
    cursor = limit(n, 0, count());
    if (known(personID)) selected = personID;
    if (mode) tab = mode;
    if (cursor !== jumpFrom) animationAt = performance.now();
    warning = "";
    draw();
  }
  function pause() {
    clearTimeout(timer);
    playing = false;
  }
  function queueReplay() {
    clearTimeout(timer);
    if (!playing) return;
    timer = setTimeout(() => {
      if (document.hidden || $("info").open) {
        pause();
        buttons();
        return;
      }
      if (cursor < count()) move(cursor + 1);
      if (cursor >= count()) pause();
      buttons();
      queueReplay();
    }, speed * 1000);
  }
  function showBox(title, body) {
    pause();
    buttons();
    $("heading").textContent = title;
    $("close").setAttribute("aria-label", t("关闭", "Close"));
    $("explain").innerHTML = body;
    $("info").scrollTop = 0;
    if (!$("info").open) $("info").showModal();
  }
  const search = { text: "", left: "", right: "" };
  function findDialogue() {
    if (busy || queued || !count()) return;
    const lines = TownDialogue.index(log);
    const visitorLabel = isPremiere ? t("访客", "Visitor") : t("你", "You");
    const people = [...ids];
    if (lines.some((line) => line.speaker === "visitor"))
      people.push("visitor");
    const choices = (key) =>
      opt("", t("不限", "Anyone"), search[key]) +
      people
        .map((i) => opt(i, known(i) ? name(i) : visitorLabel, search[key]))
        .join("");
    const hints = (
      zh
        ? ["跑调", "九点", "洗碗", "灯泡", "弃牌", "签名", "饺子", "风筝"]
        : [
            "sing",
            "nine",
            "dishes",
            "bulb",
            "fold",
            "signature",
            "dumpling",
            "kite",
          ]
    )
      .filter((x) => TownDialogue.matches(lines, x).length)
      .slice(0, 6);
    const title = t("找对话", "Find a line");
    showBox(
      title,
      '<div class="lookup"><input type="search" id="words" maxlength="90" autocomplete="off" aria-label="' +
        t("搜台词和纸条", "Search words and notes") +
        '" placeholder="' +
        t("记得哪几个字？", "What did they say?") +
        '">' +
        '<div class="filters"><select id="leftWho" aria-label="' +
        t("第一个人", "First person") +
        '">' +
        choices("left") +
        "</select><span>" +
        t("和", "and") +
        '</span><select id="rightWho" aria-label="' +
        t("第二个人", "Second person") +
        '">' +
        choices("right") +
        "</select></div>" +
        '<div class="samples">' +
        hints.map((x) => button("term", esc(x))).join("") +
        button("clearSearch", t("清空", "Clear"), "reset") +
        '</div><div class="found" id="found" role="status"></div></div><div id="hits"></div>',
    );
    const input = $("words"),
      left = $("leftWho"),
      right = $("rightWho");
    input.value = search.text;
    let hits = [],
      added = 0;
    function more() {
      const needle = search.text.trim().toLowerCase();
      const group = hits.slice(added, added + 45);
      const html = group
        .map((line) => {
          const f = log[line.turn],
            visitor = line.speaker === "visitor";
          const who = visitor ? visitorLabel : name(line.speaker);
          const channel = visitor
            ? t("写给", "to ") + name(line.focus)
            : conversation(f, line.speaker);
          const primary = zh ? line.zh : line.en;
          const phrase = primary.toLowerCase().includes(needle)
            ? primary
            : zh
              ? line.en
              : line.zh;
          const j = needle ? phrase.toLowerCase().indexOf(needle) : -1;
          const speech =
            j < 0
              ? esc(phrase)
              : esc(phrase.slice(0, j)) +
                "<mark>" +
                esc(phrase.slice(j, j + needle.length)) +
                "</mark>" +
                esc(phrase.slice(j + needle.length));
          return button(
            "back:" + line.turn + ":" + line.focus,
            '<div class="actor"><b>' +
              esc(who) +
              "</b>" +
              esc(channel) +
              "<time>" +
              stamp(f) +
              '</time></div><div class="said">' +
              speech +
              "</div>",
            "post",
          );
        })
        .join("");
      added += group.length;
      $("hits").querySelector(".more")?.remove();
      $("hits").insertAdjacentHTML(
        "beforeend",
        html +
          (added < hits.length
            ? button("moreHits", t("接着看", "More lines"), "more")
            : ""),
      );
    }
    function update() {
      search.text = input.value;
      search.left = left.value;
      search.right = right.value;
      hits = TownDialogue.matches(
        lines,
        search.text,
        search.left,
        search.right,
      );
      $("found").textContent = hits.length
        ? t(
            "这局共 " + hits.length + " 句，点一句回到当时。",
            hits.length +
              (hits.length === 1 ? " line" : " lines") +
              ". Pick one to go back.",
          )
        : t(
            "这局没找到。换个词，或少选一个人。",
            "No matches. Try fewer words or one person.",
          );
      $("hits").replaceChildren();
      added = 0;
      more();
      $("info").scrollTop = 0;
    }
    $("explain").querySelector(".samples").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.act === "clearSearch") {
        input.value = "";
        left.value = "";
        right.value = "";
      } else input.value = b.textContent;
      update();
    };
    $("hits").onclick = (e) => {
      if (e.target.closest(".more")) more();
    };
    input.oninput = update;
    left.onchange = update;
    right.onchange = update;
    update();
    if (matchMedia("(pointer:fine)").matches)
      input.focus({ preventScroll: true });
  }

  $("find").onclick = findDialogue;
  function guide() {
    let body =
      "<p>" +
      t(
        "点名字跟着一个人。点「对话」能读他发过的纸条、收到的信，还能看到当时有没有人听见。",
        "Choose a name to follow someone. Mail shows what they heard and who heard them.",
      ) +
      "</p>";
    body +=
      "<p>" +
      t(
        "点「找对话」搜一句话，或选两个人看他们聊过什么。点一句就能回到现场。",
        "Use Find a line to look up a phrase or pick two neighbors to see what they said to each other. Select a line to go back.",
      ) +
      "</p>";
    if (live) {
      body +=
        "<p>" +
        t(
          "每轮通常会问六次模型。有人给出的动作读不懂，就再问他，最多重试两次。想歇会儿就点「本轮后停」。",
          "Each turn asks OpenAI for six moves. An invalid move gets at most two retries. Stop after any turn.",
        ) +
        "</p><p>" +
        t(
          "给一个人写张纸条，他下一轮就能看到。别人只有听他讲起才会知道。回看不花额度，回到现在才能继续。",
          "Only your recipient sees your note, unless they tell someone. Reading older turns is free. Return to the latest turn to continue.",
        ) +
        "</p>";
    } else {
      body +=
        "<p>" +
        t(
          data.cuts
            ? "想从这一刻接着玩？你可以给镇上的人写信，看看他接下来做什么。"
            : "这是一份存档。要另开一局，可以用下面的命令。",
          "You’re watching a saved game. Start the live version on your computer to write to a resident.",
        ) +
        "</p>" +
        "<p>" +
        t(
          "下载并解压源码。在项目文件夹打开终端，先设好 OPENAI_API_KEY，再运行下面这行命令。",
          "Download and unpack the source. In a terminal in the project folder, set OPENAI_API_KEY locally, then run",
        ) +
        "</p>" +
        "<code>python3 -m zhibirdtown.live " +
        (data.cuts
          ? "--scene " +
            cut +
            " --after " +
            cursor +
            " --out runs/" +
            cut +
            cursor +
            ".json "
          : "") +
        "--allow-api --budget 3 --open</code>" +
        "<p>" +
        t(
          "每一轮都用自己的 API 额度。上面的 3 是这份存档的美元预算。",
          "Live turns use your own API credit. The example sets a $3 budget for this save.",
        ) +
        "</p>" +
        '<p><a href="https://github.com/zhibird/zhibirdtown/blob/main/docs/LIVE.md" target="_blank" rel="noreferrer">' +
        t("启动说明 ↗", "Setup guide ↗") +
        "</a></p>";
    }
    body +=
      "<p>" +
      t(
        "片子、放映机和灯泡要在一处，才能开场。光说一声“给你”，东西还在自己手里。",
        "To run the film, bring the reel, projector and bulb together. A promise alone moves nothing.",
      ) +
      "</p>";
    showBox(
      live
        ? t("和镇上的人说话", "Talking to residents")
        : t("怎么玩实时版", "Play live"),
      body,
    );
  }
  async function advance(visitor = null) {
    if (!live || busy || cursor !== count() || stats.stopped) return;
    busy = true;
    warning = "";
    buttons();
    moments();
    const seq = count();
    try {
      const reply = await fetch("/turn", {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          "X-Town": data.api.token,
        },
        body: JSON.stringify({
          tick: seq,
          to: visitor?.to || "",
          text: visitor?.text || "",
        }),
      });
      const output = await reply.json();
      if (output.stats) stats = output.stats;
      if (!reply.ok || !output.frame || output.frame.tick !== seq)
        throw Error(output.error || "connection");
      if (visitor) {
        selected = visitor.to;
        tab = "now";
        $("note").value = "";
      }
      log.push(output.frame);
      jumpFrom = cursor;
      cursor = count();
      animationAt = performance.now();
    } catch (e) {
      queued = 0;
      const notices = {
        stale: t(
          "另一页已经走过这一轮。刷新后继续。",
          "Another tab moved ahead. Reload.",
        ),
        busy: t(
          "这一轮已经在跑了。稍后刷新。",
          "Turn in progress. Reload shortly.",
        ),
        input: t(
          "纸条写短些，去掉链接和特殊符号。",
          "Keep notes short and leave out links.",
        ),
        paused: t(
          "已暂停。请检查额度和终端，之前的进度已保存。",
          "Paused. Check your credit and terminal. Earlier turns are saved.",
        ),
        stop: t(
          "本次调用已停止。可以继续看回放。",
          "Live calls stopped. Replay is available.",
        ),
        end: t("这份存档已满。请另开一局。", "Save full. Start a new game."),
      };
      warning =
        notices[e.message] ||
        t(
          "本机连接断开。刷新查看最后保存的进度。",
          "Lost the local connection. Reload for the latest save.",
        );
    } finally {
      busy = false;
      draw();
      if (queued > 0 && !stats.stopped) {
        schedule = setTimeout(() => {
          queued--;
          advance();
        }, 1000);
      } else {
        queued = 0;
        buttons();
      }
    }
  }
  function pick(i) {
    if (!known(i)) return;
    pause();
    selected = i;
    if (live && !$("note").value) $("target").value = i;
    draw();
  }
  function dispatch(cmd) {
    const [a, v, u] = cmd.split(":");
    if (a === "guide") return guide();
    if (
      (a === "cut" || a === "switch") &&
      data.cuts &&
      Object.hasOwn(recordings, v)
    ) {
      pause();
      cut = v;
      log = recordings[v];
      if (a === "switch") move(cursor, selected, "now");
      else
        move(
          v === "first" ? 1 : v === "note" ? 19 : v === "movie" ? 64 : 30,
          v === "first" ? "b" : v === "lamp" ? "e" : "c",
          "now",
        );
      jumpFrom = cursor;
      animationAt = -1;
      renderScene(performance.now());
      return;
    }
    if (a === "write") {
      if (readOnly()) {
        pause();
        move(count(), v, "now");
      }
      $("target").value = v;
      $("note").focus();
      return;
    }
    if (a === "step") return advance();
    if (a === "run") {
      if (!busy && !queued) {
        queued = steps - 1;
        advance();
      }
      return;
    }
    if (a === "stop") {
      clearTimeout(schedule);
      queued = 0;
      buttons();
      moments();
      return;
    }
    if (a === "pick" || a === "person") return pick(v);
    if (a === "tab") {
      pause();
      tab = v;
      draw();
      return;
    }
    if (a === "play") {
      if (playing) {
        pause();
      } else {
        if (cursor === count()) move(0);
        playing = true;
        queueReplay();
      }
      buttons();
      return;
    }
    if (a === "speed") {
      speed = speed === 5 ? 2.5 : speed === 2.5 ? 1.25 : 5;
      queueReplay();
      buttons();
      return;
    }
    if (a === "prev" || a === "next" || a === "tail" || a === "back") {
      pause();
      $("info").close();
      if (a === "back") {
        move(+v, u, "now");
        $("chapter").scrollIntoView({ block: "start" });
      } else move(a === "tail" ? count() : cursor + (a === "next" ? 1 : -1));
    }
    if (a === "share" && isPremiere) {
      const link =
        "https://zhibird.github.io/zhibirdtown/live.html" + location.hash;
      showBox(
        t("分享这一刻", "Share this moment"),
        "<p>" +
          t(
            "复制下面的网址，朋友打开就能看到这一幕。",
            "Copy this URL to open the same moment.",
          ) +
          "</p><code>" +
          esc(link) +
          "</code>",
      );
    }
    if (a === "save") {
      const body = {
        version: "harbor-live/1",
        model: data.model,
        scenario: data.scenario,
        turns: log.slice(1).map(({ tick, choices, events, visitor }) => ({
          tick,
          choices,
          events,
          visitor,
        })),
      };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(body)], { type: "application/json" }),
      );
      a.download = "my-town.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (b && !b.disabled) dispatch(b.dataset.act);
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "auto") steps = Number(e.target.value);
  });
  $("language").onclick = () => {
    zh = !zh;
    draw();
  };
  $("guide").onclick = guide;
  $("close").onclick = () => $("info").close();
  $("send").onclick = () => {
    const text = $("note").value.trim();
    if (text && !busy && !queued) advance({ text, to: $("target").value });
  };
  $("note").oninput = () => {
    $("counter").textContent = $("note").value.length + "/120";
    $("send").disabled =
      busy || queued > 0 || stats.stopped || !$("note").value.trim();
  };
  $("track").oninput = (e) => {
    pause();
    move(+e.target.value);
  };
  $("jump").onclick = () => {
    showBox(
      t("回到哪一刻？", "Pick a time"),
      '<div class="times">' +
        log
          .slice(1)
          .map((f, j) =>
            button(
              "back:" + (j + 1) + ":" + selected,
              stamp(f),
              "",
              check(cursor === j + 1),
            ),
          )
          .join("") +
        "</div>",
    );
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      $("info").open ||
      e.target.closest("input,textarea,button,select,a")
    )
      return;
    if (/^[1-6]$/.test(e.key)) pick(ids[+e.key - 1]);
    if (!busy && !queued && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      dispatch(e.key === "ArrowLeft" ? "prev" : "next");
    }
    if (e.key === " " && !live) {
      e.preventDefault();
      dispatch("play");
    }
  });
  window.addEventListener("hashchange", () => {
    if (!live) location.reload();
  });
  HarborScene.bird($("logo").getContext("2d"), 17, 31, 0.2, 1, true);
  $("icon").href = $("logo").toDataURL();
  draw();
  requestAnimationFrame(animate);
}
if (typeof document !== "undefined") playAfterHours();
