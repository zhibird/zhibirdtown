// The portrait export and the in-page player draw the same world at the same turn.
const TownPortrait = (() => {
  "use strict";
  const width = 720,
    height = 1280,
    ids = [..."abcdef"];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function timeline(clip, lib) {
    let ms = 0;
    const shots = clip.beats.map(([n, i]) => {
      const start = ms,
        duration = lib.duration(clip.run, n, i);
      ms += duration;
      return { n, i, start, duration };
    });
    return { shots, ms };
  }
  function make({
    screen,
    create,
    clip,
    lib,
    data,
    art,
    scene,
    reel,
    zh = true,
  }) {
    screen.width = width;
    screen.height = height;
    const ctx = screen.getContext("2d"),
      create2 = (w, h) => {
        const c = create(w, h);
        c.width = w;
        c.height = h;
        return c;
      };
    const bg = create2(496, 302),
      map = create2(496, 302),
      portrait = create2(28, 34);
    const g = map.getContext("2d"),
      p = portrait.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    art.paint(bg.getContext("2d"));
    const { shots, ms } = timeline(clip, lib);
    const ink = "#13353e",
      deep = "#0c252f",
      pale = "#fff7e2",
      gold = "#ffda84",
      mint = "#b4ead2",
      green = "#235e4b",
      dim = "#466762",
      coral = "#a54028";
    const sans =
      'Arial,"Hiragino Sans GB","PingFang SC","Noto Sans CJK SC",sans-serif';
    const serif = 'Georgia,"Songti SC","Noto Serif CJK SC",serif';
    const mono = 'Menlo,"SFMono-Regular",monospace';
    const t = (a, b) => (zh ? a : b);
    const name = (i) => (i === "v" ? t("访客", "Visitor") : data.cast[i][+!zh]);
    const place = (i) => data.cast[i][4 + +!zh];
    const index = (i) => ids.indexOf(i);
    const bgColor = ctx.createLinearGradient(0, 0, 0, height);
    bgColor.addColorStop(0, "#1b4950");
    bgColor.addColorStop(0.58, deep);
    bgColor.addColorStop(1, "#102f3a");
    function box(x, y, w, h, col, r = 0) {
      ctx.fillStyle = col;
      ctx.beginPath();
      if (r) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
      ctx.fill();
    }
    const setFont = (size, font = sans, bold = false) =>
      (ctx.font = (bold ? "bold " : "") + size + "px " + font);
    function txt(
      s,
      x,
      y,
      size,
      color,
      bold = false,
      font = sans,
      align = "left",
      max = width,
    ) {
      setFont(size, font, bold);
      ctx.textAlign = align;
      ctx.fillStyle = color;
      ctx.fillText(s, x, y, max);
    }
    const segmenter =
      typeof Intl.Segmenter === "function"
        ? new Intl.Segmenter("zh", { granularity: "word" })
        : null;
    function wrap(text, size, bold, cn) {
      setFont(size, sans, bold);
      const raw = cn
        ? segmenter
          ? [...segmenter.segment(text)].map((x) => x.segment)
          : [...text]
        : text.split(/\s+/);
      const parts = [];
      for (const word of raw) {
        if (cn && parts.length && /^[，。！？、…”）]+$/.test(word))
          parts[parts.length - 1] += word;
        else parts.push(word);
      }
      // Prefer clause boundaries and avoid leaving a single short word on its own line.
      const best = [{ cost: 0, lines: [] }];
      for (let i = 1; i <= parts.length; i++) {
        let result = { cost: Infinity };
        for (let j = i - 1; j >= 0; j--) {
          const line = parts.slice(j, i).join(cn ? "" : " ");
          const w = ctx.measureText(line).width;
          if (w > 577 && j < i - 1) break;
          const cutsClause =
            cn && i !== parts.length && !/[，。！？、…”）]$/.test(line);
          const slack = Math.max(0, 577 - w);
          const cost =
            best[j].cost +
            50000 +
            slack * slack * (i === parts.length ? 0.67 : 1) +
            (cutsClause ? 38000 : 0);
          if (cost < result.cost)
            result = { cost, lines: [...best[j].lines, line] };
        }
        best.push(result);
      }
      return best.at(-1).lines;
    }
    // Preserve both original captions. Fit long exchanges to a fixed safe area.
    function layout(a) {
      const cn = a.say || a.act,
        en = a.en || a.action;
      let body, sub;
      for (let sz = 41; sz >= 15; sz--) {
        const sm = Math.max(15, Math.round(sz * 0.67));
        body = {
          rows: wrap(t(cn, en), sz, true, zh),
          size: sz,
          step: Math.round(sz * 1.28),
        };
        sub = {
          rows: wrap(t(en, cn), sm, false, !zh),
          size: sm,
          step: Math.round(sm * 1.31),
        };
        const h =
          body.rows.length * body.step + sub.rows.length * sub.step + 14;
        if (h <= 255 || sz === 15) return { body, sub, h };
      }
    }
    const views = shots.map(({ n, i }) => {
      const hit = lib.inspect(clip.run, n, i),
        note = hit.act;
      const speaker = hit.who;
      const f = hit.frame;
      const whom = hit.audience.map(name).join(t("、", ", "));
      const result =
        i === "v"
          ? t("写给" + name(speaker), "For " + name(speaker))
          : note.to === "here"
            ? whom
              ? t(whom + "听见了", "Heard by " + whom)
              : t("没有人听见", "Nobody heard this")
            : note.to === "town"
              ? t("写在公告板上", "On the noticeboard")
              : note.to === "visitor"
                ? t("回信给访客", "Reply to visitor")
                : ids.includes(note.to)
                  ? t("写给" + name(note.to), "Note to " + name(note.to))
                  : t("没有说话", "Silent");
      const job = hit.event;
      const important =
        i !== "v" &&
        (!job.ok ||
          job.job === "show" ||
          job.job === "give" ||
          job.job === "fit");
      const outcome = !job.ok
        ? job.job === "show"
          ? t("没放成电影", "No screening")
          : job.job === "give"
            ? t("东西没送到", "Gift missed")
            : t("没办成", "Action failed")
        : job.job === "show"
          ? f.show[0].audience.length === 1
            ? t(
                "电影开场了，只有" + name(i) + "在场",
                "Screening · " + name(i) + " alone",
              )
            : t(
                "电影开场了，在场的有" +
                  f.show[0].audience.map(name).join("、"),
                "Screening · " + f.show[0].audience.map(name).join(", "),
              )
          : job.job === "give"
            ? t("已交给" + name(job.target), "Given to " + name(job.target))
            : t("灯泡装好了", "Bulb fitted");
      return { hit, result, important, outcome, words: layout(note), f };
    });
    function paint(msIn) {
      const now = Math.min(ms - 0.01, Math.max(0, msIn)),
        sec = now / 1000;
      const k = shots.findIndex((q) => now < q.start + q.duration);
      const { i, n, start, duration } = shots[k],
        v = views[k],
        f = v.f,
        h = v.hit;
      const prog = (now - start) / duration,
        j = h.who;
      const last = lib.runs[clip.run][n - 1];
      const motion =
        k && shots[k - 1].n + 1 === n ? clamp((now - start) / 1050) : 1;
      const pos = scene.paint(g, bg, {
        t: sec,
        day: f.night ? 3 : 0,
        night: f.night,
        lights: f.night ? 7 : 2,
        focus: index(j),
        positions: reel.walk(last, f, motion),
        quiet: true,
        win: !!f.show.length,
      });
      if (f.show.length) reel.screening(g, f.show[0], sec);
      if (motion > 0.8) {
        const [x, y] = pos[index(j)];
        const u = clamp((prog - 0.21) / 0.56);
        if (i === "v" && u < 1)
          scene.arc(g, [92, 156], pos[index(j)], u, false);
        if (i !== "v" && ids.includes(h.act.to) && u < 1) {
          const point = pos[index(h.act.to)];
          if (scene.distance(pos[index(j)], point) > 69)
            scene.arc(g, pos[index(j)], point, u, false);
          else
            scene.mail(
              g,
              (x + point[0]) / 2,
              (y + point[1]) / 2 - 38 + Math.sin(5 * sec),
              1,
              true,
            );
        }
        if (h.event.job === "fit" && h.event.ok)
          scene.bulb(g, x + 18, y - 20, true, sec);
        if (h.act.to === "here") {
          for (const listener of h.audience) {
            const [a, b] = pos[index(listener)];
            g.save();
            g.strokeStyle = "#fff5a6";
            g.lineWidth = 1.5;
            g.beginPath();
            g.arc(a, b - 11, 14 + 1.6 * Math.sin(4 * sec), 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }
          g.fillStyle = "#fff9d2";
          for (let s = 0; s < 3; s++)
            g.fillRect(
              x + 11 + s * 4,
              y - 25 - Math.round(Math.sin(sec * 6 + s)),
              2,
              2,
            );
        }
      }
      box(0, 0, width, height, bgColor);
      scene.bird(ctx, 55, 75, sec, 1, true, 1.48);
      txt("zhibirdtown", 91, 74, 40, gold, true, serif);
      const src = lib.takes[h.source];
      const model = src.model
        .replace(/^gpt-/, "GPT-")
        .replace("-astra", " Astra")
        .replace("-terra", " Terra");
      txt(
        (src.engine === "MLX" ? "MLX" : "API") + "  /  " + model,
        680,
        72,
        21,
        mint,
        true,
        mono,
        "right",
        342,
      );
      box(36, 102, 648, 1, "#6c9187");
      txt(
        clip.name[+!zh],
        36,
        175,
        51,
        pale,
        true,
        zh ? sans : serif,
        "left",
        645,
      );
      const d =
        f.time === "00:00" || f.time === "03:00"
          ? t("第 " + f.day + " 晚", "Night " + f.day)
          : t("第 " + f.day + " 天", "Day " + f.day);
      txt(
        d + "   /   " + f.time + "   /   " + place(h.to.site),
        38,
        228,
        27,
        mint,
        true,
        sans,
        "left",
        470,
      );
      txt(
        "#" + String(n).padStart(3, "0"),
        680,
        228,
        28,
        gold,
        true,
        mono,
        "right",
      );
      const left = 25,
        top = 263,
        sw = 670,
        sh = 408;
      box(left - 2, top - 2, sw + 4, sh + 4, "#91b698", 24);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(left, top, sw, sh, 22);
      ctx.clip();
      ctx.drawImage(map, left, top, sw, sh);
      const audience = h.audience.filter((a) => ids.includes(a) && a !== j);
      for (const resident of [...audience, j]) {
        const focus = resident === j;
        if (motion < 0.87 && !focus) continue;
        const [x, y] = pos[index(resident)];
        const xx = Math.round(left + (sw * x) / 496),
          yy = Math.round(top + (sh * y) / 302 + 6);
        const label = name(resident);
        setFont(19, sans, true);
        const w = Math.max(
          48,
          Math.min(62, Math.ceil(ctx.measureText(label).width + 13)),
        );
        box(xx - w / 2 - 1, yy - 1, w + 2, 31, ink, 8);
        box(xx - w / 2, yy, w, 29, focus ? gold : green, 7);
        txt(
          label,
          xx,
          yy + 21,
          19,
          focus ? ink : pale,
          true,
          sans,
          "center",
          w - 7,
        );
      }
      ctx.restore();
      const cardY = 700;
      box(31, cardY + 5, 658, 448, "#041e28", 24);
      box(31, cardY, 658, 448, pale, 24);
      p.clearRect(0, 0, 28, 34);
      if (i === "v") scene.mail(p, 13, 18, 1.2, false);
      else art.actor(p, index(i), 14, 31);
      ctx.drawImage(portrait, 58, cardY + 5, 77, 94);
      txt(name(i), 147, cardY + 63, 35, ink, true, sans, "left", 135);
      txt(
        v.result,
        651,
        cardY + 61,
        25,
        h.act.to === "here" && !h.audience.length ? coral : green,
        true,
        sans,
        "right",
        355,
      );
      for (let a = 64; a < 648; a += 15) box(a, cardY + 101, 7, 2, "#b8c5b1");
      const { body, sub, h: space } = v.words;
      let y = cardY + 118 + Math.max(0, (251 - space) / 2);
      for (const line of body.rows) {
        txt(line, 72, y + body.size, body.size, ink, true, sans, "left", 578);
        y += body.step;
      }
      y += 14;
      for (const line of sub.rows) {
        txt(line, 72, y + sub.size, sub.size, dim, false, sans, "left", 578);
        y += sub.step;
      }
      box(68, cardY + 384, 584, 1, "#c2ccb8");
      const action = zh ? h.act.act : h.act.action;
      const fallback = t("第 " + n + " 轮", "Turn " + n);
      const lower = v.important
        ? v.outcome
        : h.act.say && action
          ? action
          : fallback;
      txt(
        lower,
        72,
        cardY + 424,
        23,
        v.important && !h.event.ok ? coral : green,
        true,
        sans,
        "left",
        566,
      );
      const gap = 7,
        sz = (640 - gap * (shots.length - 1)) / shots.length;
      for (let z = 0; z < shots.length; z++) {
        const x = 40 + z * (sz + gap);
        box(x, 1187, sz, 6, "#456e70", 3);
        if (z <= k)
          box(x, 1187, z === k ? Math.max(4, sz * prog) : sz, 6, gold, 3);
      }
      txt(
        "github.com/zhibird/zhibirdtown",
        39,
        1243,
        22,
        mint,
        false,
        mono,
        "left",
        506,
      );
      txt(
        k + 1 + " / " + shots.length,
        681,
        1243,
        22,
        gold,
        true,
        mono,
        "right",
      );
      return k;
    }
    return { paint, shots, ms, views };
  }
  return { make, timeline, width, height };
})();
if (typeof module !== "undefined") module.exports = TownPortrait;
