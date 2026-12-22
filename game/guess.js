// A question points at three real lines. Nothing is sent to the residents.
const TownGuess = (() => {
  "use strict";
  // Recording, next turn, first speaker, next speaker, other line by the next speaker.
  const opening = [
    ["first", 85, "f", "e", 84],
    ["note", 24, "e", "f", 22],
    ["lamp", 38, "e", "a", 40],
    ["movie", 67, "b", "c", 69],
    ["local", 129, "f", "d", 113],
    ["morning", 506, "e", "b", 488],
  ];
  const asides = [
    [
      "同一轮，艾达也说打呼噜才算。她和露选好台词时，还没听到对方的答案。",
      "Ada made the same joke about snoring. Neither had heard the other’s answer yet.",
    ],
    [
      "八点半，皮普说吃完就划。九点半，露已经出拳了，皮普还惦记着锅里的煎饺。",
      "At 8:30 Pip promised to play after breakfast. An hour later Rue had started and Pip was still talking about dumplings.",
    ],
    [
      "米娜先让露别嚼饼干。又过了一小时，她让船长别唱了。",
      "First Mina asked Rue to stop crunching cookies. An hour later she asked the skipper to stop singing.",
    ],
    [
      "放映机真的转起来了。档案馆里只有艾达和基特。",
      "The projector started. Only Ada and Kit were in the archive.",
    ],
    [
      "皮普说灯亮了，索尔却说灯坏了。上一轮放映没成，记录里缺的是胶片。",
      "Pip said the light was on. Sol said it was broken. What stopped the screening a turn earlier was the missing film.",
    ],
    [
      "上午七点半那句，露没听见。下午四点半这句，她听到了。这是第十五天最后一轮。",
      "Rue missed the 7:30 offer. She heard the one at 16:30. That was the last turn of day fifteen.",
    ],
  ];
  function series(hash) {
    const key = new URLSearchParams(hash.replace(/^#/, "")).get("guess");
    return /^[1-9][0-9]{0,3}$/.test(key || "") ? Number(key) : null;
  }
  function link(zh, seed) {
    return "#lang=" + (zh ? "zh" : "en") + "&guess=" + seed;
  }
  const pools = new WeakMap();
  function pairs(lib) {
    if (pools.has(lib)) return pools.get(lib);
    // Freeze the original endpoint so a shared set survives longer recordings.
    const pool = {};
    for (const who of "abcdef") {
      const bySpeaker = {};
      for (let n = 2; n <= 506; n++) {
        const hit = lib.inspect("morning", n, who);
        if (hit.audience.length !== 1) continue;
        const from = hit.audience[0];
        const prior = lib.inspect("morning", n - 1, from);
        if (prior.audience.length !== 1 || prior.audience[0] !== who) continue;
        (bySpeaker[from] ||= []).push({ n, from, answer: hit.act });
      }
      // Both choices were spoken or written to the same neighbor. Prefer nearby turns.
      pool[who] = [];
      for (const lines of Object.values(bySpeaker)) {
        for (const { n, from, answer } of lines) {
          const options = lines
            .filter(
              (x) => x.answer.say !== answer.say && x.answer.en !== answer.en,
            )
            .sort((a, b) => Math.abs(a.n - n) - Math.abs(b.n - n))
            .slice(0, 4);
          if (options.length) pool[who].push({ n, from, options });
        }
      }
    }
    pools.set(lib, pool);
    return pool;
  }
  function deck(lib, seed) {
    if (!Number.isInteger(seed) || seed < 1 || seed > 9999)
      throw Error("Unknown set.");
    // Mix the set number first. Neighboring links should not start on the same line.
    let state = Math.imul(seed, 2654435761) >>> 0;
    function draw(list) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return list[Math.floor((state / 4294967296) * list.length)];
    }
    const used = new Set();
    const picks =
      seed === 1
        ? opening
        : [..."abcdef"].map((who) => {
            // Alternate halves of the pool to keep the next six fresh. A
            // question must never reveal the answer to a later one.
            const possible = pairs(lib)[who].filter(
              ({ n, options }, i) =>
                i % 2 === seed % 2 &&
                !used.has(n) &&
                !used.has(n - 1) &&
                options.some((x) => x.n !== n - 1 && !used.has(x.n)),
            );
            const { n, from, options } = draw(possible);
            const other = draw(
              options.filter((o) => o.n !== n - 1 && !used.has(o.n)),
            ).n;
            used.add(n - 1);
            used.add(n);
            used.add(other);
            return ["morning", n, from, who, other];
          });
    return picks.map(([run, n, from, who, other], j) => {
      const right = seed === 1 ? [1, 0, 0, 1, 1, 0][j] : draw([0, 1]);
      const turns = right ? [other, n] : [n, other];
      return {
        run,
        n,
        from,
        who,
        other,
        right,
        turns,
        aside: seed === 1 ? asides[j] : null,
      };
    });
  }
  function game(lib, seed) {
    const questions = deck(lib, seed);
    const picks = [];
    let index = 0;
    return {
      seed,
      questions,
      picks,
      get index() {
        return index;
      },
      get score() {
        return picks.reduce(
          (x, p, j) => x + Number(questions[j].right === p),
          0,
        );
      },
      answer(j, i) {
        if (
          j !== index ||
          !questions[j] ||
          j !== picks.length ||
          (i !== 0 && i !== 1)
        )
          return false;
        picks.push(i);
        return true;
      },
      next(j) {
        if (j !== index || picks.length !== index + 1) return false;
        index++;
        return true;
      },
    };
  }

  function controller({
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
    watch,
    language,
    translate,
    remember,
    demo,
    icon,
  }) {
    const $ = (id) => document.getElementById(id);
    const modal = $("overlay");
    const host = $("body");
    let turn = null,
      reviewing = false;
    const action = (cmd, text, cls = "") =>
      '<button type="button" data-guess="' +
      cmd +
      '" class="' +
      cls +
      '">' +
      text +
      "</button>";
    const label = (q, n) => stamp(lib.runs[q.run][n]) + " · #" + n;
    function annotation(q) {
      if (q.aside) return loc(q.aside);
      const hit = lib.inspect(q.run, q.n, q.who);
      const at = place(hit.to.site),
        speaker = name(q.who),
        listener = name(q.from);
      if (hit.act.to === "here")
        return t(
          speaker + "和" + listener + "都在" + at + "，旁边没有别人。",
          speaker +
            " and " +
            listener +
            " were alone at the " +
            at.toLowerCase() +
            ".",
        );
      const dest = place(hit.frame.people[q.from].site);
      return t(
        speaker +
          "在" +
          at +
          "写了张纸条。" +
          listener +
          "在" +
          dest +
          "收到了它。",
        speaker +
          " sent a note from the " +
          at.toLowerCase() +
          ". " +
          listener +
          " got it at the " +
          dest.toLowerCase() +
          ".",
      );
    }
    function button() {
      $("guessOpen").innerHTML = icon("reply") + t("猜下一句", "Guess a line");
      $("guessBack").hidden = !reviewing;
      $("guessBack").textContent = t("← 回到猜下一句", "← Back to the quiz");
    }
    function board() {
      const { questions, picks, index, seed, score } = turn;
      const q = questions[index];
      const done = !q,
        answered = picks.length > index;
      const heading = t("猜下一句", "Guess the next line");
      const bar =
        '<div class="qbar"><span>' +
        (seed === 1
          ? t("六份存档，各猜一句", "One line per recording")
          : t("港口十五天", "Fifteen days")) +
        " · " +
        (done ? t("共六题", "6 / 6") : index + 1 + " / " + questions.length) +
        "</span>" +
        action("lang", t("EN", "中文")) +
        "</div>";
      let html;
      if (done) {
        const list = questions
          .map((r, j) =>
            action(
              "read:" + j + ":next",
              art(r.who) +
                "<b>" +
                name(r.who) +
                "</b><span>" +
                esc(lineText(lib.line(r.run, r.n, r.who))) +
                "</span><small>" +
                (r.right === picks[j]
                  ? t("✓ 猜中", "✓ Right")
                  : t("再看", "Replay")) +
                "</small>",
              "qrow",
            ),
          )
          .join("");
        html =
          bar +
          '<h3 tabindex="-1" id="qfocus">' +
          t("猜中了 " + score + " 句", "You got " + score + " of 6") +
          "</h3><p>" +
          t(
            "点一句，回到当时的现场。",
            "Pick a line to see the original turn.",
          ) +
          "</p>" +
          list +
          '<div class="qbuttons">' +
          action("new", t("换六题", "New set"), "qgo") +
          action("again", t("再猜一次", "Try again")) +
          "</div>" +
          '<label for="permalink">' +
          t(
            "把这组六题发给朋友",
            "Challenge a friend with the same six lines",
          ) +
          "</label>" +
          '<input id="permalink" readonly value="' +
          esc(demo + link(language() === "zh", seed)) +
          '">' +
          '<div class="copyline"><button data-do="copy">' +
          t("复制链接", "Copy link") +
          '</button><output id="copied"></output></div>';
      } else {
        const prior = lib.runs[q.run][q.n - 1];
        const prompt = lib.line(q.run, q.n - 1, q.from);
        const correct = q.right === picks[index];
        const address =
          prompt.to === "here"
            ? t(
                name(q.who) + "听见" + name(q.from) + "说",
                name(q.who) + " heard " + name(q.from),
              )
            : t(
                name(q.from) + "写给" + name(q.who),
                name(q.from) + " wrote to " + name(q.who),
              );
        const cue =
          '<div class="qcue">' +
          art(q.from) +
          "<div><small>" +
          address +
          " · " +
          stamp(prior) +
          " · " +
          place(prior.people[q.from].site) +
          "</small><blockquote>" +
          esc(lineText(prompt)) +
          "</blockquote></div></div>";
        const intro = answered
          ? '<details open class="qbefore"><summary>' +
            t(
              "看看" + name(q.who) + "收到的上句",
              "What " + name(q.who) + " received",
            ) +
            "</summary>" +
            cue +
            "</details>"
          : cue;
        const ask =
          '<h3 tabindex="-1" id="qfocus">' +
          art(q.who) +
          t(
            name(q.who) + "接下来说了哪一句？",
            "What did " + name(q.who) + " say next?",
          ) +
          "</h3>";
        const alternatives = q.turns
          .map((n, i) => {
            const match = q.right === i;
            const letter = i ? "B" : "A";
            const tag = answered
              ? (match ? t("下一句", "Next line") : t("另一轮", "Other turn")) +
                " · " +
                label(q, n) +
                (picks[index] === i ? t(" · 你选的", " · Your pick") : "")
              : "";
            const body =
              "<b>" +
              letter +
              "</b><span>" +
              esc(lineText(lib.line(q.run, n, q.who))) +
              (answered ? "<small>" + esc(tag) + "</small>" : "") +
              "</span>";
            return answered
              ? '<div class="qoption ' +
                  (match ? "qhit" : "qother") +
                  '">' +
                  body +
                  "</div>"
              : action("pick:" + index + ":" + i, body, "qoption");
          })
          .join("");
        const after = !answered
          ? "<p>" +
            t(
              "两句都是" + name(q.who) + "的原话，只有一句出现在下一轮。",
              "Both lines are " +
                name(q.who) +
                "’s. Only one came on the next turn.",
            ) +
            "</p>"
          : '<div class="qanswer" role="status" tabindex="-1"><b>' +
            (correct
              ? t("猜中了。", "Got it. ")
              : t(
                  "是 " + (q.right ? "B" : "A") + "。",
                  "It was " + (q.right ? "B" : "A") + ". ",
                )) +
            "</b>" +
            esc(annotation(q)) +
            "<small>" +
            esc(loc(lib.takes[q.run].name)) +
            " · " +
            esc(lib.takes[lib.source(q.run, q.n)].model) +
            "</small></div>" +
            '<div class="qbuttons">' +
            action(
              "next:" + index,
              index + 1 === questions.length
                ? t("看得分", "Score")
                : t("下一题", "Next"),
              "qgo",
            ) +
            action("read:" + index + ":next", t("看这一轮", "See turn")) +
            action("read:" + index + ":other", t("查另一句", "Other line")) +
            "</div>";
        html = bar + intro + ask + alternatives + after;
      }
      reviewing = false;
      button();
      show(heading, '<section id="guess">' + html + "</section>");
      faces(host);
      if (answered) {
        const details = host.querySelector(".qbefore");
        if (modal.scrollHeight > modal.clientHeight) details.open = false;
        else details.querySelector("summary").hidden = true;
      }
      const focus = answered ? host.querySelector(".qanswer") : $("qfocus");
      focus.focus({ preventScroll: true });
      if (answered) modal.scrollTop = modal.scrollHeight;
      try {
        history.replaceState(null, "", link(language() === "zh", seed));
      } catch {}
    }
    function open(seed) {
      if (!turn || (seed && turn.seed !== seed)) turn = game(lib, seed || 1);
      board();
    }
    host.addEventListener("click", (e) => {
      const btn = e.target.closest("#guess [data-guess]");
      if (!btn || !turn) return;
      const [op, j, value] = btn.dataset.guess.split(":");
      if (op === "read") {
        const q = turn.questions[+j];
        if (!q || +j >= turn.picks.length) return;
        reviewing = true;
        modal.close();
        watch(q.run, value === "next" ? q.n : q.other, q.who);
        $("guessBack").focus({ preventScroll: true });
        return;
      }
      if (op === "pick" && !turn.answer(+j, +value)) return;
      if (op === "next" && !turn.next(+j)) return;
      if (op === "lang") translate();
      if (op === "new" || op === "again")
        turn = game(
          lib,
          op === "new" ? (turn.seed === 9999 ? 2 : turn.seed + 1) : turn.seed,
        );
      board();
    });
    $("guessBack").onclick = $("guessOpen").onclick = () => open();
    modal.addEventListener("close", () => {
      if (!modal.open && $("guess")) remember();
    });
    return { button, open };
  }
  return { series, link, deck, game, controller };
})();
if (typeof module !== "undefined") module.exports = TownGuess;
