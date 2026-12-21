// Offline viewer. Quoted model text is escaped. Replay data is inert JSON.
(() => {
  "use strict";
  // A pasted share link can change only the fragment of the current page.
  window.addEventListener("hashchange", () => location.reload());
  const $ = (k) => document.getElementById(k),
    D = JSON.parse($("data").textContent);
  const N = D.notes,
    archive = N.forks || null;
  let R = D.run,
    paths = R.paths,
    meta = R.meta,
    activeHash = D.hash;
  const art = TownArt,
    ids = Object.keys(R.case.agents),
    sides = ["quiet", "open"];
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );
  const parameters = () => new URLSearchParams(location.hash.slice(1));
  let url = parameters(),
    zh = R.case.locale === "zh" || Boolean(N.zh && url.get("lang") === "zh");
  let replicate = archive?.labels.includes(url.get("rep"))
    ? url.get("rep")
    : String(meta.seed);
  let first =
    archive && ids.includes(url.get("first"))
      ? url.get("first")
      : R.case.fork.first;
  function switchArchive() {
    if (!archive) return;
    const base = archive.byRun[replicate],
      branch = base.tails[first];
    R = {
      ...D.run,
      case: { ...D.run.case, fork: { ...D.run.case.fork, first } },
      caseHash: branch.caseHash,
      paths: {
        open: base.open,
        quiet: [...base.open.slice(0, D.run.case.fork.day - 1), ...branch.tail],
      },
      meta: branch.meta,
    };
    paths = R.paths;
    meta = R.meta;
    activeHash = branch.hash;
  }
  switchArchive();
  let C, A, K, F, L, journal;
  const langs = () => {
    C = zh && N.zh ? N.zh.case : R.case;
    A = C.agents;
    K = C.cards;
    F = { ...C.fork, first };
    L = zh && N.zh ? N.zh.letters || {} : {};
    journal = zh && N.zh ? N.zh.story : N.story;
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.title = "zhibirdtown · " + C.title;
  };
  langs();
  const t = (cn, en) => (zh ? cn : en);
  const pages = () => ({
    town: t("逛小镇", "Town"),
    compare: t("对照", "Compare"),
    cards: t("证据", "Evidence"),
    route: t("送信挑战", "Play"),
    notes: t("周报", "Field notes"),
  });
  let guess = null;
  let page = Object.hasOwn(pages(), url.get("page")) ? url.get("page") : "town";
  let who = ids.includes(url.get("who")) ? url.get("who") : F.first;
  let day = Math.max(
    1,
    Math.min(7, parseInt(url.get("day"), 10) || (N.wager ? 1 : F.day)),
  );
  let side = sides.includes(url.get("side")) ? url.get("side") : "quiet";
  let auto = null,
    timelineStart = performance.now();
  const num = (n) => String(n).padStart(2, "0"),
    title = (i) => esc(A[i].name),
    dayName = (d) =>
      (zh
        ? ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
        : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])[d - 1];
  const events = (s = side, d = day) => paths[s][d - 1],
    at = (s, d, a) => events(s, d).find((e) => e.id === a),
    me = () => at(side, day, who);
  const tr = (s) => esc(L[s] || s);
  const holders = (s, d, card = F.card) =>
    events(s, d)
      .filter((e) => e.known.includes(card))
      .map((e) => e.id);
  const firstSeen = (s, i, k) =>
    paths[s].findIndex((es) => es.find((e) => e.id === i).known.includes(k)) +
    1;
  const count = (s, d, k, field = "vote") =>
    events(s, d).filter((e) => e[field] === k).length;
  const btn = (a, label, cl = "quiet", attrs = "") =>
    '<button class="' +
    cl +
    '" data-act="' +
    esc(a) +
    '" ' +
    attrs +
    ">" +
    label +
    "</button>";
  const h = (cls, body) => '<div class="' + cls + '">' + body + "</div>";
  const spread = (a, b) => h("spread", a + b);
  const tag = (v) =>
    '<span class="tag pos' + v + '">' + esc(C.choices[v].label) + "</span>";
  const mono = (a) => h("smallcap", a);
  const badge = '<i class="diamond" aria-hidden="true"></i>';
  const keyName = (s) =>
    s === "quiet" ? t("只给一人", "One inbox") : t("全镇公告", "Everyone");
  const switcher = () =>
    h(
      "seg",
      sides
        .map((s) =>
          btn(
            "side:" + s,
            keyName(s),
            "",
            'aria-pressed="' + (s === side) + '"',
          ),
        )
        .join(""),
    );
  const anchorTo = (s, d, a, txt, cl = "jump") =>
    btn("show:" + s + ":" + d + ":" + a, txt, cl);
  const face = (a) =>
    '<span class="face" style="background:' +
    art.P[art.ids.indexOf(a)] +
    '23"><canvas data-avatar="' +
    a +
    '" width="24" height="28" aria-hidden="true"></canvas></span>';
  const cite = (k, more = false) =>
    btn(
      "card:" + k,
      spread(
        mono(esc(k) + " / " + t("随信证据", "Enclosed evidence")),
        "<span>↗</span>",
      ) +
        "<strong>" +
        esc(K[k].title) +
        "</strong>" +
        (more ? "<p>" + esc(K[k].fact) + "</p>" : ""),
      "cite",
    );
  const chip = (k) =>
    btn(
      "card:" + k,
      esc(k),
      "chip" + (k === F.card ? " main" : ""),
      'title="' + esc(K[k].title) + '"',
    );
  const caution = (s, d, i) => {
    const checks = zh && N.zh ? N.zh.checks : N.checks;
    const event = at(s, d, i);
    const text = [
      event.repeatOf
        ? t(
            "这句与" + dayName(event.repeatOf) + "的原话相同。",
            "Repeated verbatim from " + dayName(event.repeatOf) + ".",
          )
        : "",
      N.wager && event.say.includes("nine percentage points")
        ? t(
            "按原始天气表，差距是 8.5 个百分点。这里把差距写成了 9，未说明取整。",
            "The exact gap is 8.5 percentage points. The letter gives nine without mentioning rounding.",
          )
        : "",
      checks?.[s + ":" + d + ":" + i] || checks?.["both:" + d + ":" + i],
    ]
      .filter(Boolean)
      .join(" ");
    return text
      ? h("note", "<b>" + t("核查", "Check") + " · </b>" + esc(text))
      : "";
  };
  const names = (list) =>
    list.map(title).join(t("、", ", ")) || t("尚无人", "No one yet");
  const sceneHeader = () =>
    ({
      town: [C.title, C.question],
      compare: [
        t("同一周，两条时间线", "One week, two timelines"),
        t(
          "从" +
            dayName(F.day) +
            "起，只改变关键资料的首批收件人。看原件的传播范围和观点是否一同变化。",
          "On " +
            dayName(F.day) +
            ", change who gets the same document. Follow the paper trail and compare the votes.",
        ),
      ],
      cards: [
        t("证据档案", "The evidence desk"),
        t(
          "按首次发放日查看全部资料。点击可查来源、原文摘要和每次传递。这里会显示后续日期的资料。",
          "Open any card to see its source, first recipients and handoffs. Includes spoilers for the full week.",
        ),
      ],
      route: [
        t("你能让所有人及时收到吗？", "Can you reach the whole town?"),
        t(
          "这轮你来投递关键证据。每位知情者每天限发一封，次日早上送到。争取周日表决前覆盖全部六人。",
          "Deliver the key evidence yourself. Each informed resident gets one letter a day. Mail arrives next morning. Reach all six before Sunday’s vote.",
        ),
      ],
      notes: [
        t("一周之后", "After the vote"),
        t(
          "原始发言、证据和下方的编辑核查分开展示。角色的意见不代表真实研究结论。",
          "What the records say, what the agents said, and where those two came apart.",
        ),
      ],
    })[page];
  function chrome() {
    const tabs = pages();
    if (archive) {
      const wordmark = document.querySelector(".brand");
      wordmark.href = "index.html#lang=" + (zh ? "zh" : "en");
      wordmark.setAttribute(
        "aria-label",
        t("回到 zhibirdtown 游戏", "Back to zhibirdtown"),
      );
      wordmark.setAttribute(
        "title",
        t("回到白天送信游戏", "Return to the day game"),
      );
    }
    $("nav").setAttribute("aria-label", t("页面", "Pages"));
    $("dismiss").setAttribute("aria-label", t("关闭", "Close"));
    $("nav").innerHTML = Object.entries(tabs)
      .map(([id, label]) =>
        btn("nav:" + id, label, "", 'aria-current="' + (page === id) + '"'),
      )
      .join("");
    $("toptools").innerHTML =
      '<span class="status">' +
      (N.pages
        ? t("私有材料 · 仅本机", "Private · on device")
        : t("离线回放", "Offline replay")) +
      "</span>" +
      (N.zh ? btn("lang", zh ? "EN" : "中文", "") : "") +
      btn("info", t("规则", "How it works"), "") +
      btn("save", t("导出 ↓", "Export ↓"), "");
    const [headline, dek] = sceneHeader();
    $("heading").innerHTML =
      "<div>" +
      h(
        "kicker",
        (archive ? t("七天实验室　 / 　", "Seven-day lab　 / 　") : "") +
          esc(C.subtitle),
      ) +
      "<h1>" +
      esc(headline) +
      "</h1><p>" +
      esc(dek) +
      "</p></div>" +
      (page === "town"
        ? btn(
            N.wager ? "guess" : "motion",
            N.wager
              ? t("你选哪艘船？ →", "Place your vote →")
              : t("查看投票选项", "What are the choices?"),
            N.wager ? "go" : "quiet",
          )
        : btn("nav:town", t("← 回到小镇", "← Back to town"), "quiet"));
    $("credits").innerHTML =
      "<span>zhibirdtown · TinyTroupe " +
      esc(meta.version) +
      " · " +
      esc(meta.model) +
      " · " +
      (meta.replicate ? t("运行编号 ", "run ") : t("种子 ", "seed ")) +
      esc(meta.seed) +
      "</span><span>" +
      t(
        "虚构角色 · 本地回放不会发起 API 请求",
        "Fictional residents · No API calls during playback",
      ) +
      "</span>" +
      (archive
        ? '<a class="source-link" href="index.html#lang=' +
          (zh ? "zh" : "en") +
          '">' +
          t("白天送信", "Day game") +
          '</a><a class="source-link" href="night.html#lang=' +
          (zh ? "zh" : "en") +
          '">' +
          t("夜市模拟", "Night shift") +
          '</a><a class="source-link" href="https://github.com/zhibird/zhibirdtown" target="_blank" rel="noopener noreferrer">' +
          t("在 GitHub 查看源码与数据 ↗", "Code & data on GitHub ↗") +
          "</a>"
        : "");
    $("town").hidden = page !== "town";
    $("below").hidden = page !== "town";
    $("alt").hidden = page === "town";
  }
  function facePaint() {
    for (let c of document.querySelectorAll("[data-avatar]")) {
      const i = art.ids.indexOf(c.dataset.avatar);
      art.actor(c.getContext("2d"), i, 12, 26);
    }
  }
  function dayControls() {
    $("timeline").innerHTML =
      h(
        "steps",
        btn(
          "play",
          auto ? "Ⅱ" : "▶",
          "play",
          'aria-label="' +
            (auto
              ? t("暂停回放", "Pause replay")
              : t("播放这一周", "Play week")) +
            '"',
        ) +
          h(
            "days",
            C.days
              .map((o, i) =>
                btn(
                  "day:" + (i + 1),
                  dayName(i + 1),
                  i + 1 === F.day ? "fork" : "",
                  'aria-pressed="' +
                    (day === i + 1) +
                    '" title="' +
                    esc(o.title) +
                    '"',
                ),
              )
              .join(""),
          ),
      ) +
      spread(
        "<b>" + num(day) + "　" + esc(C.days[day - 1].title) + "</b>",
        h(
          "compact",
          btn(
            "day:" + Math.max(1, day - 1),
            "←",
            "mini",
            'aria-label="' +
              t("前一天", "Previous day") +
              '" ' +
              (day === 1 ? "disabled" : ""),
          ) +
            btn(
              "day:" + Math.min(7, day + 1),
              "→",
              "mini",
              'aria-label="' +
                t("后一天", "Next day") +
                '" ' +
                (day === 7 ? "disabled" : ""),
            ),
        ),
      ) +
      h("muted", esc(C.days[day - 1].task));
  }
  function inspector() {
    const e = me(),
      a = A[who],
      last = day > 1 ? at(side, day - 1, who) : null;
    const mail = e.inbox
      .map((m) =>
        h(
          "mail",
          h(
            "flex",
            anchorTo(side, day - 1, m.from, title(m.from) + " ↗") +
              chip(m.card),
          ) +
            tr(m.say) +
            caution(side, day - 1, m.from),
        ),
      )
      .join("");
    const now = firstSeen(side, who, F.card);
    const links = e.known.map((k) => chip(k)).join("");
    let raw =
      "<blockquote>" +
      t("「", "“") +
      tr(e.say) +
      t("」", "”") +
      "</blockquote>";
    if (L[e.say])
      raw +=
        "<details><summary>" +
        t("查看原始英文", "Original") +
        "</summary>" +
        esc(e.say) +
        "</details>";
    $("inspector").innerHTML =
      spread(
        h(
          "identity",
          face(who) +
            "<div><h2>" +
            title(who) +
            "</h2>" +
            h("muted", esc(a.role) + " · " + esc(C.sites[who])) +
            "</div>",
        ),
        btn("person:" + who, t("档案 ↗", "Profile ↗"), "jump"),
      ) +
      "<hr>" +
      spread(
        "<b>" + dayName(day) + t("的选择", " vote") + "</b>",
        btn(
          "motion",
          tag(e.vote),
          "",
          'aria-label="' + t("查看投票选项", "View voting choices") + '"',
        ),
      ) +
      (last && last.vote !== e.vote
        ? h(
            "muted",
            t("昨天选择了", "Previously voted for ") +
              esc(C.choices[last.vote].label),
          )
        : "") +
      h(
        "contact",
        t("致 ", "To ") +
          anchorTo(side, day, e.to, title(e.to) + " ↗") +
          '<span class="muted"> · ' +
          (day < 7
            ? t("明晨送达", "arrives tomorrow")
            : t("表决后寄出", "after the vote")) +
          "</span>",
      ) +
      raw +
      caution(side, day, who) +
      cite(e.card) +
      h(
        "rowKey",
        "<span>" +
          t("优先行动", "Next step") +
          "</span>" +
          btn("moves", esc(C.moves[e.move].label) + " ↗", "jump"),
      ) +
      "<details " +
      (e.inbox.length && e.inbox.length < 3 ? "open" : "") +
      "><summary>" +
      t("今早的来信", "Inbox") +
      " (" +
      e.inbox.length +
      ")</summary>" +
      (mail || h("muted", t("今早没有新信。", "No new letters."))) +
      "</details>" +
      "<details><summary>" +
      t("已读资料", "Cards in hand") +
      " (" +
      e.known.length +
      ")</summary>" +
      h("chips", links) +
      h(
        "sub",
        e.issued.length
          ? t("今天新发放：", "New releases · ") + e.issued.map(esc).join(" / ")
          : t("今天没有直接发放的新卡。", "No direct release today."),
      ) +
      h(
        "sub",
        now && now <= day
          ? t("首次读到关键表：", "First saw the key card · ") + dayName(now)
          : t("还没拿到关键表。", "No copy of the key card yet."),
      ) +
      "</details>";
  }
  function choicesBar() {
    if (!archive) return "";
    return h(
      "compact forks",
      "<label>" +
        t("首收", "First") +
        ' <select id="first-recipient">' +
        ids
          .map(
            (i) =>
              '<option value="' +
              i +
              '" ' +
              (first === i ? "selected" : "") +
              ">" +
              title(i) +
              "</option>",
          )
          .join("") +
        "</select></label><label>" +
        t("运行", "Run") +
        ' <select id="replicate">' +
        archive.labels
          .map(
            (i) =>
              '<option value="' +
              i +
              '" ' +
              (i === replicate ? "selected" : "") +
              ">" +
              esc(i) +
              "</option>",
          )
          .join("") +
        "</select></label>",
    );
  }
  function changeTimeline(rep, id) {
    if (!archive || !archive.labels.includes(rep) || !ids.includes(id)) return;
    first = id;
    replicate = rep;
    switchArchive();
    langs();
    problemStart = first;
    restartRoute();
  }
  function branchBoard() {
    const rows = ids
      .map(
        (a) =>
          "<tr><th>" +
          title(a) +
          " <small>" +
          esc(A[a].role) +
          "</small></th>" +
          archive.labels
            .map((rep) => {
              const end = archive.byRun[rep].tails[a].tail.at(-1);
              const n = end.filter((x) => x.known.includes(F.card)).length,
                votes = end.filter((x) => x.vote === "C").length;
              return (
                "<td>" +
                btn(
                  "chooseFork:" + rep + ":" + a,
                  n + " · " + votes,
                  "mini " +
                    (n < ids.length ? "missed " : "") +
                    (a === first && rep === replicate ? "active" : ""),
                  'title="' +
                    title(a) +
                    " · " +
                    esc(rep) +
                    '" aria-label="' +
                    title(a) +
                    " · " +
                    esc(rep) +
                    " · " +
                    n +
                    t(" 人收到，", " informed, ") +
                    votes +
                    t(" 人答对", " correct") +
                    '"',
                ) +
                "</td>"
              );
            })
            .join("") +
          "</tr>",
      )
      .join("");
    return h(
      "box margbtm",
      spread(
        "<h2>" +
          t("周三，先把原件交给谁？", "Who should get the first copy?") +
          "</h2>",
        h("tag posB", "18 " + t("条私信线", "single-inbox paths")),
      ) +
        h(
          "sub",
          t(
            "每格显示周日「拿到天气表的人数 · 选对船的人数」，每次共 6 人。点任意格看回放。18 条私信线中，12 条及时传遍全镇，其余 6 条都漏了一人。",
            "Sunday results out of six, shown as holders · correct votes. Select a cell to replay it. Twelve paths reached everyone. Six missed one person.",
          ),
        ) +
        h(
          "tablewrap",
          '<table class="proof branchgrid"><thead><tr><th>' +
            t("首收人", "First reader") +
            "</th>" +
            archive.labels
              .map(
                (k) => "<th>" + t("第 " + k + " 号", "Run " + esc(k)) + "</th>",
              )
              .join("") +
            "</tr></thead><tbody>" +
            rows +
            "</tbody></table>",
        ) +
        h(
          "spread",
          h(
            "sub",
            t("当前对照 · ", "Comparing · ") +
              title(first) +
              " · " +
              esc(replicate),
          ),
          choicesBar(),
        ),
    );
  }

  function town() {
    const seen = holders(side, day);
    $("bar").innerHTML =
      switcher() +
      choicesBar() +
      h(
        "stamp",
        badge +
          (day < F.day
            ? t(dayName(F.day) + "发放", dayName(F.day) + " release")
            : t("见过关键表 ", "Informed ") + seen.length + "/6"),
      );
    $("pins").innerHTML = art.bases
      .map(([x, y], i) => {
        const a = art.ids[i];
        return btn(
          "who:" + a,
          "<span>" +
            title(a) +
            "<em>" +
            esc(C.sites[a]) +
            "</em>" +
            (seen.includes(a) ? badge : "") +
            "</span>",
          "pin",
          'style="--p:' +
            art.P[i] +
            ";left:" +
            (x / art.W) * 100 +
            "%;top:" +
            ((y + 6) / art.H) * 100 +
            '%" aria-label="' +
            title(a) +
            " · " +
            esc(C.sites[a]) +
            '" aria-pressed="' +
            (who === a) +
            '"',
        );
      })
      .join("");
    dayControls();
    inspector();
    const racks = events()
      .map((e) =>
        btn(
          "who:" + e.id,
          face(e.id) +
            "<div><strong>" +
            title(e.id) +
            "</strong>" +
            tag(e.vote) +
            "</div>",
          "pick",
          'aria-pressed="' + (who === e.id) + '"',
        ),
      )
      .join("");
    $("below").innerHTML =
      (N.wager ? mathHook() : "") +
      h(
        "box",
        spread(
          "<h2>" + t("今夜的六张票", "Tonight’s six votes") + "</h2>",
          btn("nav:compare", t("对照两条线 →", "Compare timelines →"), "jump"),
        ) +
          h(
            "sub",
            t(
              "点选居民查看信件。金色菱形表示已拿到关键表，虚线指向这封信的收件人。",
              "Pick a resident to read their mail. A gold diamond means they hold the key card. The dashed route follows the selected letter.",
            ),
          ) +
          h("rack", racks),
      ) +
      h(
        "box",
        spread(
          "<h3>" + t("关键证据到过谁手里？", "Who has the logbook?") + "</h3>",
          btn(
            "card:" + F.card,
            t("查看原件和投递链 ↗", "Source and handoffs ↗"),
            "jump",
          ),
        ) +
          h(
            "sub",
            day < F.day
              ? t(
                  "两条线在发放前完全相同。",
                  "Both timelines are identical before release.",
                )
              : names(seen),
          ) +
          (day < F.day ? "" : journey(F.card, side, day)),
      );
    draw(performance.now());
  }
  function journey(card, s, upto = 7) {
    let list = [];
    for (let d = 1; d <= upto; d++) {
      const es = events(s, d),
        release = es.filter((e) => e.issued.includes(card)).map((e) => e.id);
      if (release.length)
        list.push(
          h(
            "mail",
            "<b>" +
              dayName(d) +
              "</b> · " +
              t("发给 ", "Released to ") +
              names(release),
          ),
        );
      for (let e of es.filter((e) => e.card === card)) {
        const arrived = d < upto;
        const isNew = firstSeen(s, e.to, card) === d + 1;
        let flag = arrived
          ? isNew
            ? t("次日首次收到", "first copy next morning")
            : t("次日重复收到", "already held a copy")
          : d === 7
            ? t("表决后送达", "after final vote")
            : t("在途", "in transit");
        if (
          arrived &&
          isNew &&
          at(s, d + 1, e.to).inbox.filter((m) => m.card === card).length > 1
        )
          flag = t("次日同时收到多份", "several first copies together");
        list.push(
          h(
            "mail",
            h(
              "flex",
              "<b>" +
                dayName(d) +
                "</b>" +
                anchorTo(s, d, e.id, title(e.id) + " → " + title(e.to)) +
                "<small>" +
                flag +
                "</small>",
            ),
          ),
        );
      }
    }
    return list.join("");
  }

  function compare() {
    const dates = C.days.map((x, j) => dayName(j + 1));
    const datesRow = C.days
      .map((x, j) =>
        btn("cmpDay:" + (j + 1), dates[j], j + 1 === day ? "now" : ""),
      )
      .join("");
    const seen = (s) =>
      h("person", keyName(s)) +
      paths[s]
        .map((ev, j) => {
          const n = holders(s, j + 1).length;
          return btn(
            "cmpDay:" + (j + 1),
            '<b style="height:' + (n / 6) * 100 + '%"></b>' + n + "/6",
            "meter " + (n === 6 ? "full " : "") + (j + 1 === day ? "now" : ""),
          );
        })
        .join("");
    let changed = events("quiet", day)
      .filter((e) => at("open", day, e.id).vote !== e.vote)
      .map((e) => e.id);
    let switches = paths.open.map(
      (es, d) =>
        es.filter((e) => e.vote !== at("quiet", d + 1, e.id).vote).length,
    );
    const matrix = (sideId) =>
      h(
        "box",
        spread(
          "<h3>" + keyName(sideId) + "</h3>",
          btn(
            "sideView:" + sideId,
            t("看这条线 ↗", "Open timeline ↗"),
            "jump",
          ),
        ) +
          h(
            "tablewrap",
            h(
              "matrix",
              "<span></span>" +
                datesRow +
                ids
                  .map(
                    (a) =>
                      btn(
                        "compareWho:" + a,
                        title(a),
                        "person " + (a === who ? "ranked" : ""),
                      ) +
                      paths[sideId]
                        .map((_, j) => {
                          const e = at(sideId, j + 1, a);
                          let got = e.known.includes(F.card);
                          return btn(
                            "cell:" + a + ":" + (j + 1),
                            e.vote + (got ? "<sup> ◆</sup>" : ""),
                            "pos" +
                              e.vote +
                              (a === who && j + 1 === day ? " active" : ""),
                            'title="' +
                              title(a) +
                              " · " +
                              dayName(j + 1) +
                              " · " +
                              esc(C.choices[e.vote].label) +
                              '"',
                          );
                        })
                        .join(""),
                  )
                  .join(""),
            ),
          ) +
          h(
            "sub",
            t("周日", "Sunday") +
              "　" +
              Object.keys(C.choices)
                .map((v) => v + " " + count(sideId, 7, v) + "/6")
                .join("　"),
          ),
      );
    const snapshots = (s) => {
      const e = at(s, day, who);
      return h(
        "box",
        spread("<h3>" + keyName(s) + "</h3>", tag(e.vote)) +
          h(
            "sub",
            t("收件人 ", "To ") +
              title(e.to) +
              "　·　" +
              t("下一步 ", "Next ") +
              esc(C.moves[e.move].label),
          ) +
          '<p class="marg">' +
          tr(e.say) +
          "</p>" +
          caution(s, day, who) +
          h("chips", e.known.map(chip).join("")) +
          h("marg", anchorTo(s, day, who, t("查看原信 ↗", "Open letter ↗"))),
      );
    };
    return (
      h(
        "box",
        spread(
          "<h2>" + t("谁读过关键表？", "Who saw the key card?") + "</h2>",
          chip(F.card),
        ) +
          h(
            "tablewrap",
            h(
              "matrix",
              "<span></span>" +
                datesRow +
                sides.map(seen).join("") +
                h("person", t("投票不同", "Votes differ")) +
                switches
                  .map((n, j) =>
                    btn(
                      "cmpDay:" + (j + 1),
                      n + "/6",
                      j + 1 === day ? "now" : "",
                    ),
                  )
                  .join(""),
            ),
          ) +
          h(
            "sub",
            t(
              "先选日期。" +
                dayName(day) +
                "两条线上的选票有 " +
                changed.length +
                " 张不同。",
              "Choose a day. On " +
                dayName(day) +
                ", " +
                changed.length +
                " of the six votes differ.",
            ) +
              " " +
              (changed.length ? names(changed) : ""),
          ) +
          "<hr>" +
          h(
            "badges",
            Object.keys(C.choices)
              .map(
                (v) =>
                  '<span class="tag pos' +
                  v +
                  '">' +
                  v +
                  " · " +
                  esc(C.choices[v].label) +
                  "</span>",
              )
              .join("") +
              h(
                "muted",
                "◆ " +
                  t(
                    "读过关键表，点任意一票看对照。",
                    "has a copy. Click a vote for its paired letter.",
                  ),
              ),
          ),
      ) +
      h("pair marg", sides.map(matrix).join("")) +
      h(
        "marg",
        h(
          "flex",
          face(who) + "<h2>" + title(who) + " · " + dayName(day) + "</h2>",
        ),
      ) +
      h("pair marg", sides.map(snapshots).join("")) +
      h(
        "box read",
        "<h3>" +
          t("能从对照中判断什么？", "What does this contrast show?") +
          "</h3>" +
          "<p>" +
          t(
            "相同人物、证据、通路与日程，分支前逐条复用原信。分支后，模型可以自行选收件人、证据、立场和下一步。人数变化描述这一次模拟；不等同于对真实研究团队的因果估计。",
            "Both worlds start with the same people, evidence, contacts and schedule. Earlier turns are reused exactly. After release, each agent chooses a recipient, a card, a position and a next step. This describes a simulated run, not a causal estimate about real voters.",
          ) +
          "</p>",
      )
    );
  }
  function allCards() {
    const issued = (k) =>
      paths.quiet.findIndex((a) => a.some((e) => e.issued.includes(k))) + 1;
    return (
      h(
        "flex",
        switcher() +
          h(
            "muted",
            t(
              "完整一周 · 点击查看投递链",
              "Full week · open a card to trace its route",
            ),
          ),
      ) +
      h(
        "auditlist",
        Object.keys(K)
          .sort((x, y) => issued(x) - issued(y))
          .map((k) =>
            btn(
              "card:" + k,
              spread(
                mono(dayName(issued(k)) + " / " + esc(k)),
                k === F.card ? badge : "",
              ) +
                "<h3>" +
                esc(K[k].title) +
                "</h3><p>" +
                esc(K[k].fact) +
                "</p><small>" +
                esc(K[k].source) +
                '</small><b class="jump">' +
                t("已读 ", "Reached ") +
                holders(side, 7, k).length +
                "/6　↗</b>",
              "evid " + (k === F.card ? "main" : ""),
            ),
          )
          .join(""),
      )
    );
  }
  function story() {
    const heads = journal || [];
    return (
      (N.wager ? evidenceMath() + seedReport() : "") +
      h(
        "box read",
        "<h2>" +
          t("本周设定", "The setup") +
          '</h2><p class="marg">' +
          esc(C.intro) +
          "</p>" +
          "<p>" +
          esc(C.question) +
          "</p>" +
          h(
            "badges marg",
            btn("motion", t("投票选项", "Ballot"), "mini") +
              btn("moves", t("行动清单", "Follow-ups"), "mini") +
              btn("nav:compare", t("并排查看", "Compare both"), "mini"),
          ),
      ) +
      heads
        .map((s, idx) =>
          h(
            "box read",
            mono(num(idx + 1) + " / " + esc(s.label)) +
              "<h3>" +
              esc(s.title) +
              "</h3>" +
              s.paras.map((p) => "<p>" + esc(p) + "</p>").join("") +
              h(
                "chips",
                (s.cards || [])
                  .map((k) =>
                    btn(
                      "card:" + k,
                      esc(k) + " · " + esc(K[k].title) + " ↗",
                      "mini",
                    ),
                  )
                  .join("") +
                  (s.jump && archive && s.jump[0] === "quiet"
                    ? btn(
                        "original:" +
                          s.jump[2] +
                          ":" +
                          s.jump[1] +
                          ":" +
                          (s.first || "c"),
                        t(
                          "查看 17 号回放 · " +
                            title(s.first || "c") +
                            "首收 ↗",
                          "See run 17, " + title(s.first || "c") + " first ↗",
                        ),
                        "jump",
                      )
                    : s.jump
                      ? anchorTo(
                          s.jump[0],
                          s.jump[1],
                          s.jump[2],
                          t("定位发言 ↗", "Go to letter ↗"),
                        )
                      : ""),
              ),
          ),
        )
        .join("") +
      h(
        "box read",
        "<h2>" +
          t("运行记录", "Run receipt") +
          '</h2><p class="marg">' +
          esc(meta.model) +
          " · TinyTroupe " +
          esc(meta.version) +
          " · " +
          esc(meta.prompt) +
          "</p>" +
          h(
            "sub",
            t(
              "每条线 42 封信，去除共享前缀后共 " +
                meta.distinct +
                " 个不同回合。包含格式重试在内共 " +
                meta.usage.calls +
                (meta.reusedTurns
                  ? " 次新请求，复用 " + meta.reusedTurns + " 个原始回合。"
                  : " 次模型请求。") +
                "各角色共用一个模型，独立保存信箱。",
              "42 letters per path. " +
                meta.distinct +
                " unique turns after sharing the prefix, " +
                meta.usage.calls +
                (meta.reusedTurns
                  ? " new requests, reusing " +
                    meta.reusedTurns +
                    " turns from the same run. Six separate inboxes share one model."
                  : " requests including retries. Six separate inboxes share one model."),
            ),
          ) +
          h(
            "sub",
            t(
              "角色发言可能有误。信件跟踪验证的是收件顺序与卡片可见性，不保证发言内容正确。",
              "Agents may make mistakes. The audit verifies receipt and card availability, not the truth of a speaker’s interpretation.",
            ),
          ) +
          '<p class="muted" style="overflow-wrap:anywhere">SHA-256 · ' +
          esc(activeHash) +
          "</p>" +
          h(
            "badges marg",
            btn("save", t("保存完整 JSON", "Save replay JSON"), "quiet") +
              btn("csv", t("保存选票 CSV", "Save ballot CSV"), "quiet") +
              btn("info", t("了解方法", "Method"), "quiet"),
          ),
      )
    );
  }
  function modal(body) {
    stop();
    $("inside").innerHTML = body;
    facePaint();
    if (!$("modal").open) $("modal").showModal();
    $("modal").scrollTop = 0;
  }
  function figures(k) {
    const refs = N.references?.[k] || [];
    if (!refs.length) return "";
    return h(
      "flex marg",
      refs
        .map((n) =>
          btn(
            "source:" + k + ":" + n,
            t("查原页 ", "See page ") + esc(N.pages[n].title) + " ↗",
            "mini",
          ),
        )
        .join(""),
    );
  }
  function openSource(k, n) {
    const info = N.pages?.[n];
    if (!info || !/^data:image\/png;base64,[A-Za-z0-9+=/]+$/.test(info.data))
      return;
    $("modal").classList.add("sourceview");
    modal(
      h(
        "spread",
        btn("card:" + k, t("← 回到证据卡", "← Back to card"), "quiet") +
          mono(esc(info.title)),
      ) +
        '<button class="facsimile" data-act="zoom" aria-label="Zoom"><img alt="' +
        esc(info.title) +
        '" src="' +
        info.data +
        '"></button>',
    );
  }
  function openDoc(k) {
    const entry = K[k];
    modal(
      mono(t("证据卡 ", "Evidence ") + esc(k) + " / " + esc(entry.source)) +
        "<h2>" +
        esc(entry.title) +
        "</h2>" +
        "<p>" +
        esc(entry.fact) +
        "</p>" +
        figures(k) +
        ((N.extra || {})[k] ? h("note", esc(N.extra[k])) : "") +
        "<hr>" +
        h(
          "spread",
          "<h3>" +
            t("逐次投递", "Every handoff") +
            "</h3>" +
            h(
              "seg",
              sides
                .map((s) =>
                  btn(
                    "docSide:" + s + ":" + k,
                    keyName(s),
                    "",
                    'aria-pressed="' + (s === side) + '"',
                  ),
                )
                .join(""),
            ),
        ) +
        h(
          "sub",
          t("周日表决前读过的人", "Holders at the Sunday vote") +
            " · " +
            names(holders(side, 7, k)),
        ) +
        journey(k, side),
    );
  }
  function rate(x) {
    return x[0] / x[1];
  }
  function boatNumbers() {
    return N.wager.boats.map(({ name, calm, rough, code }) => ({
      name: esc(name),
      code,
      calm: rate(calm),
      rough: rate(rough),
      pooled: (calm[0] + rough[0]) / (calm[1] + rough[1]),
      balanced: (rate(calm) + rate(rough)) / 2,
      counts: [calm, rough],
    }));
  }
  function pc(x) {
    return (x * 100).toFixed(1) + "%";
  }
  function mathHook() {
    const boats = boatNumbers();
    return h(
      "box odds",
      spread(
        "<div>" +
          mono(t("试试你的直觉", "Make your own call")) +
          "<h3>" +
          boats.map((k) => k.name + " " + pc(k.pooled)).join("　·　") +
          "</h3>" +
          h(
            "sub",
            t(
              "这是合并所有航次的准点率。风浪和平静天气各算一半，赢家会变吗？",
              "Those are the pooled rates. Does the winner change when each type of weather counts equally?",
            ),
          ) +
          "</div>",
        h(
          "flex",
          btn("guess", t("我来投票", "Place a vote"), "go") +
            btn("proof", t("算一遍", "Show the math"), "quiet"),
        ),
      ),
    );
  }
  function startGuess() {
    modal(
      mono(
        t(
          "玩家投票 · 不影响模拟",
          "Your ballot · separate from the simulation",
        ),
      ) +
        "<h2>" +
        esc(C.question) +
        "</h2><p>" +
        esc(K.H.fact) +
        "</p>" +
        h(
          "badges marg",
          Object.keys(C.choices)
            .map((v) => btn("bet:" + v, esc(C.choices[v].label), "go"))
            .join(""),
        ) +
        h(
          "sub",
          t(
            "选一个猜测，揭开分层记录。只靠总数还不足以算出答案。",
            "Make a guess to reveal the breakdown. The totals alone are insufficient.",
          ),
        ),
    );
  }
  function evidenceMath() {
    const b = boatNumbers(),
      ranked = [...b].sort((x, y) => y.balanced - x.balanced);
    let picks = guess
      ? h(
          "note",
          t("你选了 ", "Your pick · ") +
            esc(C.choices[guess].label) +
            t("。", ". ") +
            (guess === ranked[0].code
              ? t("猜中了。", "That matches the ledger.")
              : guess === "B"
                ? t(
                    "只看合并数据，暂不判断是合理的。",
                    "From the headline alone, it is reasonable to wait.",
                  )
                : t(
                    "合并航次的赢家与等权比较的赢家不同。",
                    "The pooled result reverses when each condition gets equal weight.",
                  )),
        )
      : "";
    const gap = (ranked[0].balanced - ranked[1].balanced) * 100;
    return h(
      "box read",
      mono(t("复核 · 虚构账本", "Audit · synthetic ledger")) +
        "<h2>" +
        ranked[0].name +
        t(
          " 以 " + gap.toFixed(1) + " 个百分点领先。",
          " wins by " + gap.toFixed(1) + " points.",
        ) +
        "</h2>" +
        picks +
        h(
          "tablewrap",
          '<table class="proof"><thead><tr><th>' +
            t("天气", "Measure") +
            "</th>" +
            b.map((x) => "<th>" + x.name + "</th>").join("") +
            "</tr></thead><tbody>" +
            ["pooled", "calm", "rough", "balanced"]
              .map(
                (k, j) =>
                  "<tr><td>" +
                  [
                    t("合并", "Pooled"),
                    t("平静", "Calm"),
                    t("风浪", "Rough"),
                    t("各半", "50/50"),
                  ][j] +
                  "</td>" +
                  b
                    .map(
                      (x) =>
                        "<td><b>" +
                        pc(x[k]) +
                        "</b>" +
                        (j === 1 || j === 2
                          ? "<br><small>" +
                            x.counts[j - 1].join(" / ") +
                            "</small>"
                          : "") +
                        "</td>",
                    )
                    .join("") +
                  "</tr>",
              )
              .join("") +
            "</tbody></table>",
        ) +
        "<p>" +
        t(
          "分别计算两种天气的准点率，再取简单平均。Spark 有更多航次在平静水面上，合并后优势被放大。两组里都是 Mist 领先。这是辛普森悖论的一个例子。",
          "Average the two within-weather rates for each boat. Spark had more calm-water trips, so pooling flips the ranking even though Mist leads in both groups. This is an example of Simpson’s paradox.",
        ) +
        "</p>" +
        h(
          "sub",
          t(
            "这只回答账本中的算术题，不能判断更换船或船员的因果效果。",
            "This answers a question about the ledger. It does not establish a causal effect of the boat or crew.",
          ),
        ) +
        h(
          "badges marg",
          btn("chooseDay", t("到周三看原件", "See Wednesday"), "go") +
            btn("nav:compare", t("对照选票", "Compare votes"), "quiet"),
        ),
    );
  }
  function seedReport() {
    if (!N.wager.runs?.length) return "";
    return h(
      "box read",
      mono(t("稳健性检查", "Robustness check")) +
        "<h2>" +
        t("谁拿到了表，谁算对了？", "Who had the log? Who called it?") +
        "</h2>" +
        h(
          "sub",
          t(
            "每行是一次完整周日表决。前两列是六人中见到原件、投给 Mist 的人数，末列是见过原件的人中投给 Mist 的比例。",
            "Each row is a Sunday vote. The first counts are out of six residents. The last column counts Mist votes among people with the log.",
          ),
        ) +
        h(
          "tablewrap",
          '<table class="proof"><thead><tr>' +
            [
              t("编号", "Run"),
              t("分支", "Release"),
              t("持有", "Holders"),
              "Mist",
              t("持有且答对", "Mist / holders"),
            ]
              .map((z) => "<th>" + z + "</th>")
              .join("") +
            "</tr></thead><tbody>" +
            N.wager.runs
              .map(
                (x) =>
                  "<tr><td>" +
                  esc(x.seed) +
                  "</td><td>" +
                  keyName(x.side) +
                  "</td><td>" +
                  esc(x.seen) +
                  "</td><td>" +
                  esc(x.correct) +
                  "</td><td>" +
                  esc(x.both) +
                  " / " +
                  esc(x.seen) +
                  "</td></tr>",
              )
              .join("") +
            "</tbody></table>",
        ) +
        h(
          "sub",
          t(
            "表中固定由艾达首收。三轮实验使用同一模型，编号仅用来区分重复运行，不能视为独立人类样本。",
            "This table holds Ada as first recipient. Run labels identify separate model calls, not reproducible provider seeds or independent human samples.",
          ),
        ),
    );
  }

  function profile(a) {
    const p = A[a];
    modal(
      h(
        "identity",
        face(a) +
          "<div><h2>" +
          title(a) +
          "</h2>" +
          h("muted", esc(p.role) + " · " + esc(C.sites[a])) +
          "</div>",
      ) +
        "<p>" +
        esc(p.goal) +
        "</p>" +
        h(
          "sub",
          t("可以投递给 ", "Can write to ") + names(Array.from(p.links)),
        ) +
        "<hr><h3>" +
        keyName(side) +
        " · " +
        t("七天的去信", "Seven sent letters") +
        "</h3>" +
        paths[side]
          .map((_, i) => {
            const e = at(side, i + 1, a);
            return h(
              "mail",
              h(
                "flex",
                anchorTo(
                  side,
                  i + 1,
                  a,
                  dayName(i + 1) + " → " + title(e.to) + " ↗",
                ) +
                  chip(e.card) +
                  tag(e.vote),
              ) +
                tr(e.say) +
                caution(side, i + 1, a),
            );
          })
          .join(""),
    );
  }
  function rules() {
    modal(
      mono("zhibirdtown / TinyTroupe") +
        "<h2>" +
        t("一封信，一天后送到。", "One letter. Delivered tomorrow.") +
        "</h2><p>" +
        esc(C.intro) +
        "</p>" +
        "<p>" +
        t(
          "每天，每位角色只向自己的一个联系人发一封信，附上一张已持有的卡。原件不会被移走，信件次日才进入收件人的记忆。表决在当天发信时记录。周日发出的信赶不上末次投票。",
          "Each morning residents receive yesterday’s mail and any scheduled cards. Each may send a copy of one card they hold to one contact, along with a note. Votes are recorded before delivery. Sunday’s letters arrive too late to affect the final vote.",
        ) +
        "</p>" +
        "<p>" +
        t(
          dayName(F.day) +
            "，关键证据「" +
            esc(K[F.card].title) +
            "」在一条线只发给" +
            title(F.first) +
            "，在另一条线发给所有人。点击居民、日期、证据卡或切换时间线，查看真实模拟记录。",
          "On " +
            dayName(F.day) +
            ", " +
            title(F.first) +
            " alone receives the key card in one timeline. Everyone receives it in the other. Pick any resident, day, or evidence card to inspect the recorded run.",
        ) +
        "</p>" +
        (C.speech
          ? h(
              "note",
              t(
                "本场采用轮换联络。每人今天不能再寄给自己昨天的收件人。投票选项的显示顺序按角色和日期轮换。",
                "In this case, senders cannot repeat yesterday’s contact. Ballot order rotates by resident and day.",
              ),
            )
          : "") +
        "<p>" +
        t(
          "模拟使用微软 TinyTroupe 的角色、记忆和世界时钟，自定义策略负责生成受约束的口信。本页只回放存档。「送信挑战」采用同一联系人网络，只重算通路，不伪造角色的新观点。",
          "TinyTroupe supplies people, episodic memory and the clock. A custom policy proposes constrained letters. This viewer replays a stored run. Play mode recomputes routes on the same network without inventing new opinions.",
        ) +
        "</p>" +
        h(
          "sub",
          t(
            "键盘 · ← → 切换日期，空格播放。",
            "Keyboard · ← → step through days. Space toggles playback.",
          ),
        ) +
        h(
          "badges marg",
          btn("motion", t("查看议案", "Ballot"), "go") +
            btn("nav:notes", t("查看周报", "Field notes"), "quiet"),
        ),
    );
  }
  function ballot(moves = false) {
    const obj = moves ? C.moves : C.choices;
    modal(
      mono(
        moves
          ? t("每人另选一项行动", "Each resident also picks one follow-up")
          : t("每人每天一票", "One ballot per person per day"),
      ) +
        "<h2>" +
        esc(moves ? t("优先行动", "Next steps") : C.question) +
        "</h2>" +
        Object.entries(obj)
          .map(
            ([k, o]) =>
              '<div class="result"><b>' +
              esc(k) +
              " · " +
              esc(o.label) +
              "</b><p>" +
              esc(moves ? o.detail : o.value) +
              "</p></div>",
          )
          .join(""),
    );
  }

  // A fully local counterfactual. This part models only delivery, never new votes.
  let plan,
    problemStart = F.first;
  function restartRoute() {
    plan = [{ holders: [problemStart], orders: {} }];
  }
  restartRoute();
  function combinations(kn) {
    let actions = [{}];
    for (const i of kn) {
      const opts = Array.from(A[i].links).filter((k) => !kn.includes(k));
      actions = actions.flatMap((r) =>
        opts.map((k) => ({ ...r, [i]: k })).concat([r]),
      );
    }
    return actions;
  }
  const arrival = (kn, orders) =>
    [...new Set(kn.concat(Object.values(orders).filter(Boolean)))].sort();
  function solve(start) {
    const q = [[start, []]],
      seen = new Set([start.join("")]);
    for (const [known, path] of q) {
      if (known.length === ids.length) return path;
      for (let orders of combinations(known)) {
        const h = arrival(known, orders),
          k = h.join("");
        if (!seen.has(k)) {
          q.push([h, [...path, orders]]);
          seen.add(k);
        }
      }
    }
    return null;
  }
  function challenge() {
    const d = F.day + plan.length - 1,
      state = plan.at(-1),
      kn = state.holders,
      all = kn.length === 6,
      ended = d === 7 || all;
    const fastest = solve([problemStart]),
      hint = solve(kn),
      limit = fastest ? F.day + fastest.length : null;
    const reached = paths.quiet.findIndex((es) =>
      es.every((e) => e.known.includes(F.card)),
    );
    const recorded =
      reached < 0
        ? t(
            "周日只有 " + holders("quiet", 7).length + " 人收到。",
            "only " +
              holders("quiet", 7).length +
              " received a copy by Sunday.",
          )
        : t(
            dayName(reached + 1) + "到齐。",
            "all six by " + dayName(reached + 1) + ".",
          );
    let a = h(
      "box",
      spread(
        "<h2>" + dayName(d) + " · " + kn.length + "/6</h2>",
        btn("reset", t("重来", "Reset"), "quiet"),
      ) +
        h(
          "sub",
          t(
            "你只能重排信件，不能替任何角色改票。",
            "Delivery only. You cannot rewrite the agents’ votes.",
          ),
        ) +
        h(
          "marg",
          "<label>" +
            t("最初发给 ", "First copy goes to ") +
            '<select id="origin">' +
            ids
              .map(
                (i) =>
                  '<option value="' +
                  i +
                  '" ' +
                  (i === problemStart ? "selected" : "") +
                  ">" +
                  title(i) +
                  "</option>",
              )
              .join("") +
            "</select></label>",
        ) +
        h(
          "marg",
          h(
            "badges",
            ids
              .map((i) =>
                h(
                  "tag " + (kn.includes(i) ? "posB" : ""),
                  (kn.includes(i) ? "◆ " : "○ ") + title(i),
                ),
              )
              .join(""),
          ),
        ) +
        h(
          "marg",
          ended
            ? "<h3>" +
                (all
                  ? limit === d
                    ? t("最短路径达成！", "Fastest possible delivery!")
                    : t("全员收到！", "Everyone got a copy!")
                  : t("表决时间到了。", "Time to vote.")) +
                "</h3>"
            : kn
                .map((i) => {
                  const opts = Array.from(A[i].links).filter(
                    (j) => !kn.includes(j),
                  );
                  return h(
                    "spread result",
                    h("identity", face(i) + "<b>" + title(i) + "</b>") +
                      (opts.length
                        ? '<label>→ <select data-order="' +
                          i +
                          '" aria-label="' +
                          title(i) +
                          '"><option value="">' +
                          t("不发", "Hold") +
                          "</option>" +
                          opts
                            .map(
                              (k) =>
                                '<option value="' +
                                k +
                                '" ' +
                                (state.orders[i] === k ? "selected" : "") +
                                ">" +
                                title(k) +
                                "</option>",
                            )
                            .join("") +
                          "</select></label>"
                        : h(
                            "muted",
                            t("所有联系人已读", "All contacts informed"),
                          )),
                  );
                })
                .join(""),
        ) +
        h(
          "badges marg",
          (!ended
            ? btn("deliver", t("送信到次日 →", "Deliver overnight →"), "go") +
              (hint ? btn("hint", t("提示一步", "Hint"), "quiet") : "")
            : "") +
            (plan.length > 1
              ? btn("undo", t("撤回一天", "Undo day"), "quiet")
              : "") +
            (ended ? btn("reset", t("再试一次", "Try again"), "go") : ""),
        ) +
        h(
          "note",
          (limit
            ? t(
                "从这里出发，最快可以全员收到的时间是",
                "Earliest possible delivery to all six · ",
              ) + (limit <= 7 ? dayName(limit) : t("周日之后", "after Sunday"))
            : t(
                "从这里出发无法覆盖所有人",
                "This network cannot reach everyone from here",
              )) +
            t(
              "。原始回放由 " + title(first) + " 首收，",
              ". In the recorded run with " + title(first) + " first, ",
            ) +
            recorded,
        ),
    );
    let b = h(
      "box",
      "<h2>" +
        t("投递路线", "Your mail route") +
        "</h2>" +
        '<div class="marg" style="overflow:hidden;border-radius:10px"><canvas id="playmap" width="496" height="302" style="width:100%;height:auto;display:block" aria-label="Routes"></canvas></div>' +
        h(
          "sub",
          t(
            "沿用真实模拟中的联系人。金色圆点代表已持有原件。转发是复制，重复投递不会增加覆盖面。",
            "Same contacts as the recorded run. Gold markers mean informed. Forwarding makes a copy. Duplicate deliveries do not expand reach.",
          ),
        ) +
        "<hr>" +
        plan
          .map((p, index) => {
            const orders = Object.entries(p.orders).filter(([i, j]) => j);
            return h(
              "mail",
              "<b>" +
                dayName(index + F.day) +
                " · " +
                p.holders.length +
                "/6</b>　" +
                (orders
                  .map(([i, j]) => title(i) + " → " + title(j))
                  .join("　") || "—"),
            );
          })
          .join("") +
        h(
          "marg",
          btn(
            "nav:compare",
            t("对照真实回放", "See the recorded vote"),
            "quiet",
          ),
        ),
    );
    return h("pair", a + b);
  }
  function routeMap() {
    const c = $("playmap").getContext("2d"),
      p = plan.at(-1);
    c.drawImage(base, 0, 0);
    art.drawWater(c, 0);
    for (let [i, j] of Object.entries(p.orders)) if (j) curve(c, i, j, 0.7);
    ids.forEach((i) => {
      const [x, y] = art.bases[art.ids.indexOf(i)];
      art.actor(c, art.ids.indexOf(i), x, y + 5);
      c.beginPath();
      c.arc(x + 12, y - 14, 5, 0, Math.PI * 2);
      c.fillStyle = p.holders.includes(i) ? "#ffbf4d" : "#fffcdd";
      c.fill();
      c.strokeStyle = "#1c3a33";
      c.lineWidth = 1.6;
      c.stroke();
      c.font = "bold 10px sans-serif";
      c.textAlign = "center";
      let text = A[i].name,
        w = c.measureText(text).width / 2 + 6;
      c.fillStyle = "#15382f";
      c.fillRect(x - w, y + 5, w * 2, 15);
      c.fillStyle = "#fff9de";
      c.fillText(text, x, y + 16);
    });
  }
  const base = document.createElement("canvas");
  base.width = art.W;
  base.height = art.H;
  art.paint(base.getContext("2d"));
  const map = $("ground").getContext("2d"),
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function curve(ctx, from, to, progress) {
    const [x0, y0] = art.bases[art.ids.indexOf(from)],
      [x1, y1] = art.bases[art.ids.indexOf(to)];
    const dx = x1 - x0,
      dy = y1 - y0;
    const cx = (x0 + x1) / 2 + (Math.abs(dx) < 45 ? (x0 > 250 ? -48 : 48) : 0);
    const cy = (y0 + y1) / 2 - (Math.abs(dy) < 35 ? 68 : 32);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 10);
    ctx.quadraticCurveTo(cx, cy - 10, x1, y1 - 10);
    ctx.setLineDash([4, 4]);
    ctx.lineCap = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#23392fba";
    ctx.stroke();
    ctx.lineWidth = 1.65;
    ctx.strokeStyle = "#fff3bd";
    ctx.stroke();
    const t = progress,
      s = 1 - t;
    const x = Math.round(s * s * x0 + 2 * s * t * cx + t * t * x1),
      y = Math.round(s * s * y0 + 2 * s * t * cy + t * t * y1 - 10);
    ctx.fillStyle = "#563729";
    ctx.fillRect(x - 8, y - 6, 17, 12);
    ctx.fillStyle = "#fff5ce";
    ctx.fillRect(x - 7, y - 5, 15, 10);
    ctx.strokeStyle = "#ae5235";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 5);
    ctx.lineTo(x, y + 1);
    ctx.lineTo(x + 7, y - 5);
    ctx.stroke();
    ctx.fillStyle = "#e25936";
    ctx.fillRect(x - 1, y, 4, 3);
    ctx.restore();
  }
  function draw(now) {
    if (page !== "town" || document.hidden) return;
    const seconds = reduced.matches ? 0 : (now - timelineStart) / 1000;
    map.drawImage(base, 0, 0);
    art.drawWater(map, seconds);
    const e = me();
    const pos = art.ids.indexOf(who),
      [px, py] = art.bases[pos];
    map.beginPath();
    map.ellipse(px, py + 4, 16, 6, 0, 0, Math.PI * 2);
    map.lineWidth = 3;
    map.strokeStyle = "#fffdde";
    map.stroke();
    map.lineWidth = 1;
    map.strokeStyle = "#143e30";
    map.stroke();
    for (let i = 0; i < 6; i++) {
      let [x, y] = art.bases[i],
        phase = (seconds * 1.25 + 1.38 * i) % 9;
      const stroll =
        reduced.matches || pos === i
          ? 0
          : Math.min(1, Math.max(0, 2 - Math.abs(phase - 3.5)));
      let facing = i % 3 === 2 ? -1 : 1,
        walk = (stroll > 0 && stroll < 1) || i === pos;
      art.actor(
        map,
        i,
        x + Math.round(12 * stroll * facing),
        y + 5,
        walk ? Math.floor(seconds * 4) : 0,
        1,
        stroll && phase > 3.5 ? -facing : facing,
      );
    }
    curve(map, who, e.to, reduced.matches ? 0.48 : (seconds * 0.245 + 0.4) % 1);
  }
  let previous = 0;
  function animate(now) {
    if (now - previous > 74) {
      draw(now);
      previous = now;
    }
    if (!reduced.matches && !document.hidden && page === "town")
      frame = requestAnimationFrame(animate);
  }
  let frame = 0;
  function dynamic() {
    cancelAnimationFrame(frame);
    draw(performance.now());
    if (!reduced.matches && page === "town" && !document.hidden)
      frame = requestAnimationFrame(animate);
  }
  function render() {
    chrome();
    if (page === "town") {
      $("alt").replaceChildren();
      town();
    } else {
      $("bar").replaceChildren();
      $("alt").innerHTML = {
        cards: allCards,
        compare,
        route: challenge,
        notes: story,
      }[page]();
    }
    if (page === "compare" && archive)
      $("alt").insertAdjacentHTML("afterbegin", branchBoard());
    if (page === "route") routeMap();
    facePaint();
    dynamic();
    const params = new URLSearchParams({
      page,
      side,
      day,
      who,
      lang: zh ? "zh" : "en",
    });
    if (archive) {
      params.set("rep", replicate);
      params.set("first", first);
    }
    try {
      history.replaceState(null, "", "#" + params.toString());
    } catch {}
  }
  function stop() {
    if (auto) {
      clearInterval(auto);
      auto = null;
      if (page === "town") dayControls();
    }
  }
  function toggle() {
    if (auto) {
      stop();
      return;
    }
    if (day === 7) day = 1;
    auto = setInterval(() => {
      if (day < 7) day++;
      if (day === 7) stop();
      timelineStart = performance.now();
      render();
    }, 5500);
    render();
  }
  function save(csv) {
    let output = "",
      format = "application/json";
    if (!csv) output = JSON.stringify(R, null, 2);
    else {
      format = "text/csv";
      let rows = ["branch,day,agent,to,card,vote,move,has_key"];
      for (let s of sides)
        for (let es of paths[s])
          for (let e of es) {
            rows.push(
              [
                s,
                e.day,
                e.id,
                e.to,
                e.card,
                e.vote,
                e.move,
                e.known.includes(F.card) ? 1 : 0,
              ].join(","),
            );
          }
      output = rows.join("\r\n");
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([output], { type: format }));
    a.download =
      "claimtown-" +
      R.case.id.replace(/[^\w-]/g, "") +
      (archive ? "-" + replicate + "-" + first : "") +
      (csv ? "-votes.csv" : ".json");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  function dispatch(cmd) {
    const [op, a, b, c] = cmd.split(":");
    if (op === "play") {
      toggle();
      return;
    }
    stop();
    if (op === "guess") return startGuess();
    if (op === "bet") {
      guess = a;
      render();
      return modal(evidenceMath());
    }
    if (op === "proof") return modal(evidenceMath());
    if (op === "zoom") return $("modal").classList.toggle("zoomed");
    if (op === "source") return openSource(a, b);
    $("modal").classList.remove("sourceview", "zoomed");
    if (op === "card") return openDoc(a);
    if (op === "person") return profile(a);
    if (op === "moves" || op === "motion") return ballot(op === "moves");
    if (op === "info") return rules();
    if (op === "save" || op === "csv") return save(op === "csv");
    if (op === "docSide") {
      side = a;
      render();
      return openDoc(b);
    }
    if ($("modal").open) $("modal").close();
    let top = false;
    if (op === "lang") {
      zh = !zh;
      langs();
    }
    if (op === "chooseFork") {
      changeTimeline(a, b);
      day = 7;
      side = "quiet";
      who = ids.find((i) => !holders(side, day).includes(i)) || first;
      page = "town";
      top = true;
    }
    if (op === "original") {
      changeTimeline("17", c || "c");
      day = +b;
      side = "quiet";
      who = a;
      page = "town";
      top = true;
    }
    if (op === "nav") {
      page = a;
      top = true;
    }
    if (op === "chooseDay") {
      day = F.day;
      page = "town";
      side = "quiet";
      who = F.first;
      top = true;
    }
    if (op === "day" || op === "cmpDay") day = +a;
    if (op === "side") side = a;
    if (op === "sideView") {
      side = a;
      page = "town";
      top = true;
    }
    if (op === "who" || op === "compareWho") who = a;
    if (op === "show") {
      side = a;
      day = +b;
      who = c;
      page = "town";
      top = true;
    }
    if (op === "cell") {
      who = a;
      day = +b;
    }
    if (op === "reset") restartRoute();
    if (op === "hint") {
      plan.at(-1).orders = solve(plan.at(-1).holders)?.[0] || {};
    }
    if (op === "undo" && plan.length > 1) plan.pop();
    if (op === "deliver" && plan.length <= 7 - F.day) {
      const { holders: k, orders } = plan.at(-1);
      plan.push({ holders: arrival(k, orders), orders: {} });
    }
    timelineStart = performance.now();
    render();
    if (top) window.scrollTo({ top: 0 });

    if (op === "who" && window.innerWidth <= 885)
      $("inspector").scrollIntoView({ block: "start" });
    if (op === "cell" || op === "compareWho")
      $("alt")
        .querySelector(".marg .identity, .marg .flex .face")
        ?.scrollIntoView({ block: "center" });
  }
  document.addEventListener("click", (e) => {
    const k = e.target.closest("button[data-act]");
    if (k && !k.disabled) dispatch(k.dataset.act);
    if (!archive && e.target.closest(".brand")) {
      e.preventDefault();
      dispatch("nav:town");
    }
  });
  $("modal").addEventListener("close", () =>
    $("modal").classList.remove("sourceview", "zoomed"),
  );
  $("dismiss").onclick = () => $("modal").close();
  $("modal").addEventListener("click", (e) => {
    if (e.target === $("modal")) {
      const z = $("modal").getBoundingClientRect();
      if (
        e.clientX < z.left ||
        e.clientX > z.right ||
        e.clientY < z.top ||
        e.clientY > z.bottom
      )
        $("modal").close();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "replicate" || e.target.id === "first-recipient") {
      stop();
      changeTimeline(
        e.target.id === "replicate" ? e.target.value : replicate,
        e.target.id === "first-recipient" ? e.target.value : first,
      );
      side = "quiet";
      day = Math.max(day, F.day);
      who = first;
      render();
      return;
    }
    if (e.target.id === "origin") {
      if (archive) {
        changeTimeline(replicate, e.target.value);
        who = first;
        side = "quiet";
      } else {
        problemStart = e.target.value;
        restartRoute();
      }
      render();
    }
    if (e.target.dataset.order) {
      plan.at(-1).orders[e.target.dataset.order] = e.target.value;
      render();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      page !== "town" ||
      $("modal").open ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      ["SELECT", "TEXTAREA", "INPUT", "SUMMARY"].includes(e.target.tagName)
    )
      return;
    if (e.key === " " && !e.target.closest("button,a")) {
      e.preventDefault();
      toggle();
    }
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      dispatch(
        "day:" +
          Math.max(1, Math.min(7, day + (e.key === "ArrowRight" ? 1 : -1))),
      );
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    dynamic();
  });
  reduced.addEventListener?.("change", dynamic);
  render();
})();
