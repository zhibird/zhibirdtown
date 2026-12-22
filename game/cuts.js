// A cut names turns in one public recording. No text is accepted from the URL.
const TownCuts = (() => {
  "use strict";
  const max = 20;
  const id = ([n, i]) => String(n) + i;
  const encode = (key, beats) => [key, ...beats.map(id)].join(".");
  function decode(value, runs) {
    if (typeof value !== "string" || value.length > 130) return null;
    const [run, ...pieces] = value.split(".");
    if (
      !Object.hasOwn(runs, run) ||
      pieces.length < 2 ||
      pieces.length > max ||
      new Set(pieces).size !== pieces.length
    )
      return null;
    const beats = [];
    let prev = 0;
    for (const part of pieces) {
      if (!/^[1-9][0-9]{0,2}[a-fv]$/.test(part)) return null;
      const n = Number(part.slice(0, -1)),
        who = part.at(-1);
      const frame = runs[run][n];
      if (!frame || n < prev || (who === "v" && !frame.visitor)) return null;
      beats.push([n, who]);
      prev = n;
    }
    return { run, beats };
  }
  function metadata(record, data, runs) {
    const { run, beats } = record;
    const frame = ([n]) => runs[run][n];
    const cast = [
      ...new Set(beats.map((b) => (b[1] === "v" ? frame(b).visitor.to : b[1]))),
    ];
    const names = [0, 1].map((lang) => cast.map((i) => data.cast[i][lang]));
    const start = frame(beats[0]).day,
      end = frame(beats.at(-1)).day;
    const days = start === end ? String(start) : start + "–" + end;
    const zh = cast.length < 3 ? names[0].join("和") : "花楸港";
    const en = cast.length < 3 ? names[1].join(" & ") : "Port Rowan";
    const by = data.takes[run].name;
    return {
      run,
      beats,
      slug: "custom",
      name: [
        zh + " · 第 " + days + " 天",
        en + " · " + (start === end ? "Day " : "Days ") + days,
      ],
      blurb: [
        "从「" +
          by[0] +
          "」里选了 " +
          beats.length +
          " 句。点「看整局」，可以接着看这些话前后发生的事。",
        "A cut of " +
          beats.length +
          " moments from “" +
          by[1] +
          "”. Choose Full run to see what happened in between.",
      ],
      pair: cast[0] + (cast[1] || cast[0]),
    };
  }
  function code(ms) {
    const part = (n, w = 2) => String(n).padStart(w, "0");
    return (
      [
        part(Math.floor(ms / 3600000)),
        part(Math.floor(ms / 60000) % 60),
        part(Math.floor(ms / 1000) % 60),
      ].join(":") +
      "," +
      part(ms % 1000, 3)
    );
  }
  function srt(record, data, lib, zh) {
    let now = 0;
    return record.beats
      .map(([n, who], j) => {
        const begin = now;
        now += lib.duration(record.run, n, who);
        const a = lib.line(record.run, n, who);
        const label =
          who === "v" ? (zh ? "访客" : "Visitor") : data.cast[who][+!zh];
        const spoken = zh ? a.say : a.en;
        const move = zh ? a.act : a.action;
        return (
          [
            j + 1,
            code(begin) + " --> " + code(now),
            label + (zh ? "　" : " — ") + (spoken || "(" + move + ")"),
          ].join("\r\n") + "\r\n"
        );
      })
      .join("\r\n");
  }
  function index(run, data, lib) {
    const rows = [];
    for (const [n, f] of lib.runs[run].entries()) {
      if (!n) continue;
      for (const who of [
        ...(f.visitor ? ["v"] : []),
        ...Object.keys(f.choices),
      ]) {
        const a = lib.line(run, n, who);
        const event = who === "v" ? null : f.events.find((e) => e.who === who);
        const speaker =
          who === "v" ? ["访客", "Visitor"] : data.cast[who].slice(0, 2);
        const site = event?.site || f.people[f.visitor.to].site;
        const item = event?.item;
        const text = [
          a.act,
          a.say,
          a.en,
          a.action,
          a.job,
          ...speaker,
          ...data.cast[site].slice(4),
          ...(data.items[item] || []),
          f.time,
          "#" + n,
        ]
          .join(" ")
          .normalize("NFKC")
          .toLowerCase();
        rows.push({
          beat: [n, who],
          uid: id([n, who]),
          frame: f,
          who,
          site,
          a,
          event,
          text,
        });
      }
    }
    return rows;
  }
  function find(rows, actor, term, kind) {
    const query = term.trim().normalize("NFKC").toLowerCase();
    return rows.filter(({ who, a, event, text, beat }) => {
      if (actor && actor !== who) return false;
      if (
        query &&
        (/^#\d+$/.test(query)
          ? beat[0] !== +query.slice(1)
          : !text.includes(query))
      )
        return false;
      if (kind === "miss") return a.to === "here" && !event.heard.length;
      if (kind === "handoff")
        return ["put", "take", "give", "fit"].includes(a.job) && event.ok;
      if (kind === "missedGift") return a.job === "give" && !event.ok;
      if (kind === "show") return a.job === "show";
      if (kind === "letter")
        return who === "v" || a.to === "visitor" || /^[a-f]$/.test(a.to);
      return true;
    });
  }
  return { max, id, encode, decode, metadata, srt, index, find };
})();
if (typeof module !== "undefined") module.exports = TownCuts;
