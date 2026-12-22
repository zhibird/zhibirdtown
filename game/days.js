// Calendar rows refer to settled frames. A day stops at 03:00 in harbor time.
const HarborDays = (() => {
  "use strict";
  const ids = [..."abcdef"];
  function calendar(tape) {
    const days = [];
    for (let n = 1; n < tape.length; n++) {
      const f = tape[n],
        index = f.day - 1;
      const d =
        days[index] ??
        (days[index] = {
          day: f.day,
          turns: [],
          spoken: 0,
          letters: 0,
          misses: [],
          gatherings: [],
          props: [],
          screenings: [],
        });
      d.turns.push(n);
      const site = f.people.a.site;
      if (ids.every((i) => f.people[i].site === site)) d.gatherings.push(n);
      for (const e of f.events) {
        const ch = f.choices[e.who].to;
        if (ch === "here") {
          d.spoken++;
          if (e.heard.length === 0) d.misses.push([n, e.who]);
        }
        if (ids.includes(ch)) d.letters++;
        if (e.ok && ["give", "take", "put", "fit"].includes(e.job))
          d.props.push([n, e.who]);
        if (e.ok && e.job === "show") d.screenings.push([n, e.who]);
      }
    }
    return days;
  }
  function renderer({
    data,
    lib,
    loc,
    t,
    art,
    faces,
    stamp,
    name,
    place,
    esc,
    btn,
    press,
    icon,
  }) {
    const panel = document.getElementById("calendar");
    const open = document.getElementById("dayOpen");
    const shelf = Object.fromEntries(
      lib.keys.map((k) => [k, calendar(lib.runs[k])]),
    );
    const pick = (key, index, time) => {
      const d = shelf[key][index],
        frames = lib.runs[key];
      return d.turns.find((n) => frames[n].time === time) ?? d.turns[0];
    };
    const select = (label, id, options, value) =>
      '<select aria-label="' +
      esc(label) +
      '" id="' +
      id +
      '">' +
      options
        .map(
          ([k, x]) =>
            '<option value="' +
            esc(k) +
            '"' +
            (k === value ? " selected" : "") +
            ">" +
            esc(x) +
            "</option>",
        )
        .join("") +
      "</select>";
    function show(s, go) {
      open.innerHTML = icon("calendar") + t("看日程", "Day view");
      open.setAttribute("aria-expanded", String(s.calendar));
      panel.hidden = !s.calendar;
      if (!s.calendar) return;
      const run = s.run,
        tape = lib.runs[run],
        f = tape[s.turn],
        person = s.who === "v" ? f.visitor.to : s.who;
      const days = shelf[run],
        index = f.day - 1,
        d = days[index];
      const dayLabel = (n) => t("第 " + n + " 天", "Day " + n);
      const target = (n, i = person) => "daygo:" + run + ":" + n + ":" + i;
      const menu =
        '<div class="dateBar">' +
        select(
          t("哪一局", "Recording"),
          "dayRun",
          lib.keys.map((k) => [k, loc(lib.takes[k].name)]),
          run,
        ) +
        "<div>" +
        btn(
          index ? target(pick(run, index - 1, f.time)) : "",
          icon("previous"),
          "dayStep",
          'aria-label="' +
            t("前一天", "Previous day") +
            '"' +
            (index ? "" : " disabled"),
        ) +
        select(
          t("哪一天", "Day"),
          "dayN",
          days.map((v, k) => [k, dayLabel(v.day)]),
          index,
        ) +
        btn(
          index < days.length - 1 ? target(pick(run, index + 1, f.time)) : "",
          icon("next"),
          "dayStep",
          'aria-label="' +
            t("后一天", "Next day") +
            '"' +
            (index < days.length - 1 ? "" : " disabled"),
        ) +
        "</div>" +
        select(
          t("几点", "Time"),
          "dayTime",
          d.turns.map((n) => [n, tape[n].time]),
          s.turn,
        ) +
        btn(
          "dayclose",
          "×",
          "dayClose",
          'aria-label="' + t("收起日程", "Close day view") + '"',
        ) +
        "</div>";
      const legend = ids
        .map(
          (i) =>
            '<span><i class="place-' + i + '"></i>' + esc(place(i)) + "</span>",
        )
        .join("");
      const table =
        '<div class="dayScroll" tabindex="0"><div class="dayTable" style="--count:' +
        d.turns.length +
        '">' +
        '<div class="ticks"><div></div>' +
        d.turns
          .map(
            (n, j) =>
              "<small>" +
              (j % 4 === 0 || tape[n].time === "00:00"
                ? tape[n].time.slice(0, 2)
                : "") +
              "</small>",
          )
          .join("") +
        "</div>" +
        ids
          .map(
            (i) =>
              '<div class="track">' +
              btn(
                target(s.turn, i),
                art(i) + esc(name(i)),
                "trackName",
                press(i === person),
              ) +
              d.turns
                .map((n) => {
                  const z = tape[n],
                    placeId = z.people[i].site,
                    title = stamp(z) + " · " + name(i) + " · " + place(placeId);
                  const chosen = n === s.turn && person === i;
                  return btn(
                    target(n, i),
                    "",
                    "cell place-" + placeId + (n === s.turn ? " now" : ""),
                    'title="' +
                      esc(title) +
                      '" aria-label="' +
                      esc(title) +
                      '" tabindex="' +
                      (chosen ? 0 : -1) +
                      '" ' +
                      press(chosen),
                  );
                })
                .join("") +
              "</div>",
          )
          .join("") +
        "</div></div>";
      const frame = ids
        .map((i) => {
          const a = f.choices[i],
            msg = s.zh ? a.say || a.act : a.en || a.action;
          return btn(
            target(s.turn, i),
            '<span class="spot"><i class="place-' +
              f.people[i].site +
              '"></i><b>' +
              esc(name(i)) +
              "</b> · " +
              esc(place(f.people[i].site)) +
              "</span><span>" +
              esc(msg) +
              "</span>",
            "dayLine",
            press(i === person),
          );
        })
        .join("");
      function jump(list, label, tag) {
        const options = list.map((v) => {
          const [n, i] = Array.isArray(v) ? v : [v, person];
          return [
            n + ":" + i,
            tape[n].time +
              " · " +
              (Array.isArray(v) ? name(i) + " · " : "") +
              place(tape[n].people[i].site),
          ];
        });
        const title = label + " " + list.length;
        return options.length
          ? select(title, "jump" + tag, [["", title], ...options], "")
          : '<span class="noJump">' + esc(title) + "</span>";
      }
      const counts =
        '<div class="dayStats">' +
        "<span>" +
        t(
          "当面说了 " + d.spoken + " 句，寄了 " + d.letters + " 张纸条",
          d.spoken + " spoken lines · " + d.letters + " private notes",
        ) +
        "</span>" +
        jump(d.misses, t("没人听见", "Unheard"), "miss") +
        jump(d.gatherings, t("六人同场", "All together"), "crowd") +
        jump(d.props, t("动过道具", "Prop changes"), "prop") +
        jump(d.screenings, t("成功放映", "Screenings"), "film") +
        "</div>";
      panel.innerHTML =
        '<div class="dayHeading"><h2>' +
        t("这天去了哪儿？", "Where did they go?") +
        "</h2>" +
        menu +
        "</div>" +
        "<p>" +
        t(
          "一行一个人，每格一轮。相同的颜色表示人在同一个地方。点格子看当时的六个人。",
          "One row per person, one square per turn. Matching colors mean the same place. Pick a square to see all six choices.",
        ) +
        "</p>" +
        '<div class="legend">' +
        legend +
        "</div>" +
        table +
        counts +
        '<div class="moment"><strong>' +
        esc(stamp(f)) +
        "</strong><span>" +
        esc(lib.takes[lib.source(run, s.turn)].model) +
        "</span>" +
        btn("daywatch", t("回到这一轮", "Watch this turn") + icon("arrow")) +
        '</div><div class="dayLines">' +
        frame +
        "</div>";
      faces(panel);
      const field = (id) => document.getElementById(id);
      field("dayRun").onchange = (e) => {
        const k = e.target.value;
        go(k, pick(k, Math.min(index, shelf[k].length - 1), f.time), person);
      };
      field("dayN").onchange = (e) =>
        go(run, pick(run, +e.target.value, f.time), person);
      field("dayTime").onchange = (e) => go(run, +e.target.value, person);
      for (const el of panel.querySelectorAll(".dayStats select"))
        el.onchange = () => {
          if (!el.value) return;
          const [n, i] = el.value.split(":");
          go(run, +n, i);
        };
      const scroller = panel.querySelector(".dayScroll");
      const cell = panel.querySelector('.cell[aria-pressed="true"]');
      scroller.scrollLeft = cell.offsetLeft - scroller.clientWidth / 2;
    }
    return show;
  }
  return { calendar, renderer };
})();
if (typeof module !== "undefined") module.exports = HarborDays;
