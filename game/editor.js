// Assemble a short scene locally. Drafts never leave this page.
function townEditor(options) {
  "use strict";
  const {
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
    done,
  } = options;
  const $ = (id) => document.getElementById(id);
  const drafts = new Map();
  const tools = TownCuts;
  const button = (job, label, extra = "") =>
    '<button type="button" data-edit="' +
    job +
    '" ' +
    extra +
    ">" +
    label +
    "</button>";
  const option = ([key, text]) =>
    '<option value="' + key + '">' + esc(text) + "</option>";
  const field = (id, label, entries) =>
    '<select id="' +
    id +
    '" aria-label="' +
    esc(label) +
    '">' +
    entries.map(option).join("") +
    "</select>";
  return function open(s) {
    const zh = s.zh;
    const current = tools.id([s.turn, s.who]);
    const base = lib.clips[s.clip];
    let key = s.run,
      rows = [],
      lookup = new Map(),
      picks = [],
      filtered = [],
      page = 0;
    const size = 24;
    const custom = !s.full && base.slug === "custom";
    const initial = custom ? base.beats.map(tools.id) : [current];
    if (!drafts.has(key)) drafts.set(key, initial.slice());
    if (
      custom &&
      drafts.get(key).join(".") !== initial.join(".") &&
      open.last !== base
    )
      drafts.set(key, initial.slice());
    open.last = base;
    const buttons = [
      ["", t("所有动作", "All actions")],
      ["letter", t("往来纸条", "Letters")],
      ["miss", t("没人听见", "Unheard")],
      ["handoff", t("动过道具", "Prop changes")],
      ["missedGift", t("没送到的东西", "Missed gifts")],
      ["show", t("尝试放映", "Try to screen")],
    ];
    show(
      t("剪一段", "Make a clip"),
      '<div id="workbench"><p>' +
        t(
          "在一局里选 2 到 20 句，按镇上的时间播放。同一轮选了两人，先点谁就先播谁。",
          "Pick 2 to 20 lines in one run. They play in time order. For the same turn, pick the speaker you want first.",
        ) +
        '</p><div class="edFilters">' +
        field(
          "edRun",
          t("哪一局", "Recording"),
          lib.keys.map((k) => [k, loc(lib.takes[k].name)]),
        ) +
        field("edWho", t("谁说的", "Speaker"), [
          ["", t("所有人", "Everyone")],
          ...[..."abcdefv"].map((i) => [i, name(i)]),
        ]) +
        field("edKind", t("哪类动作", "Type of action"), buttons) +
        '<input type="search" id="edTerm" autocomplete="off" maxlength="100" spellcheck="false" aria-label="' +
        t("搜台词、地点或轮次", "Search lines, places or turn") +
        '" placeholder="' +
        t("搜「九点」或 #24", "Try “pier” or #24") +
        '"></div>' +
        '<div class="edCols"><section>' +
        '<div class="edBar"><strong id="edCount"></strong>' +
        button(
          "back",
          icon("previous"),
          'aria-label="' + t("上一页", "Previous page") + '"',
        ) +
        button(
          "more",
          icon("next"),
          'aria-label="' + t("下一页", "Next page") + '"',
        ) +
        '</div><div id="edResults" tabindex="0"></div></section>' +
        '<section><div class="edBar"><strong id="edSummary" aria-live="polite"></strong>' +
        button("current", t("当前句", "This line")) +
        (!s.full ? button("scene", t("用这段", "Load scene")) : "") +
        button("clear", t("清空", "Clear")) +
        '</div><div id="edQueue" tabindex="0"></div></section></div>' +
        '<div class="edBottom">' +
        button("preview", icon("play") + t("播放", "Play")) +
        button("share", icon("link") + t("分享", "Share")) +
        button(
          "srt",
          icon("download") + t("中文字幕", "Subtitles"),
          'title="' + t("保存中文字幕 SRT", "Download English SRT") + '"',
        ) +
        button(
          "json",
          icon("download") + t("片单", "Cut list"),
          'title="' + t("保存片单 JSON", "Download JSON") + '"',
        ) +
        "</div>" +
        '<small class="edNote">' +
        t(
          "链接只含对局名、轮次和人物代号。换一局可单独剪，关闭网页前记得保存。",
          "Links only identify public lines. Each run has its own draft. Save before closing the page.",
        ) +
        "</small></div>",
    );
    const root = $("workbench");
    const control = (k) => root.querySelector('[data-edit="' + k + '"]');
    const take = () => ({
      run: key,
      beats: picks.map((uid) => lookup.get(uid).beat),
    });
    const token = () => tools.encode(key, take().beats);
    const summary = () => {
      const duration = take().beats.reduce(
        (v, [n, i]) => v + lib.duration(key, n, i),
        0,
      );
      $("edSummary").textContent =
        t(
          "选了 " + picks.length + " 句",
          picks.length + (picks.length === 1 ? " line" : " lines"),
        ) +
        " · " +
        clock(duration);
      for (const k of ["preview", "share", "json", "srt"])
        control(k).disabled = picks.length < 2;
      control("clear").disabled = !picks.length;
      control("current").disabled =
        key !== s.run || picks.includes(current) || picks.length >= tools.max;
      if (!s.full) control("scene").disabled = key !== s.run;
    };
    const rowText = (r) => (zh ? r.a.say || r.a.act : r.a.en || r.a.action);
    const card = (uid, queue) => {
      const r = lookup.get(uid),
        checked = picks.includes(uid);
      const detail =
        "#" + r.beat[0] + " · " + stamp(r.frame) + " · " + name(r.who);
      const status =
        r.event && !r.event.ok
          ? t("没办成", "Failed")
          : r.event && r.event.job === "show"
            ? t("放映成功", "Screened")
            : r.a.to === "here" && !r.event.heard.length
              ? t("没人听见", "Unheard")
              : "";
      const description = esc(
        (queue
          ? t("移出", "Remove ")
          : checked
            ? t("取消选择", "Remove ")
            : t("选入", "Add ")) +
          detail +
          " " +
          rowText(r),
      );
      return button(
        (queue ? "remove:" : "toggle:") + uid,
        art(r.who) +
          "<span><small>" +
          esc(detail) +
          (status ? " · " + status : "") +
          "</small><span>" +
          esc(rowText(r)) +
          '</span></span><i aria-hidden="true">' +
          (queue ? "×" : checked ? "✓" : "+") +
          "</i>",
        'class="edLine" aria-label="' +
          description +
          '" ' +
          (queue ? "" : 'aria-pressed="' + checked + '"') +
          (!checked && picks.length >= tools.max ? " disabled" : ""),
      );
    };
    function results(reset, focus = "") {
      const list = $("edResults"),
        y = reset ? 0 : list.scrollTop;
      const pages = Math.max(1, Math.ceil(filtered.length / size));
      page = Math.max(0, Math.min(pages - 1, page));
      $("edCount").textContent =
        t(filtered.length + " 句", filtered.length + " found") +
        " · " +
        (page + 1) +
        "/" +
        pages;
      control("back").disabled = !page;
      control("more").disabled = page >= pages - 1;
      list.innerHTML =
        filtered
          .slice(page * size, (page + 1) * size)
          .map((r) => card(r.uid, false))
          .join("") ||
        "<p>" +
          t(
            "没找到。试着换个人，或清掉搜索词。",
            "No lines found. Try another person or clear the search.",
          ) +
          "</p>";
      faces(list);
      list.scrollTop = y;
      if (focus) {
        const button = control("toggle:" + focus);
        button?.focus({ preventScroll: true });
      }
    }
    function queue(focus = "") {
      const list = $("edQueue"),
        y = list.scrollTop;
      list.innerHTML =
        picks.map((uid) => card(uid, true)).join("") ||
        "<p>" +
          t(
            "点一句，放到这里。再点一下就能移走。",
            "Choose a line to add it here. Choose again to remove it.",
          ) +
          "</p>";
      faces(list);
      list.scrollTop = y;
      if (focus)
        control("remove:" + focus)?.scrollIntoView({ block: "nearest" });
      summary();
    }
    function filter(centre = false) {
      filtered = tools.find(
        rows,
        $("edWho").value,
        $("edTerm").value,
        $("edKind").value,
      );
      const where =
        centre && key === s.run
          ? filtered.findIndex((r) => r.uid === current)
          : 0;
      page = Math.max(0, Math.floor(where / size));
      results(true);
      if (where > 0)
        control("toggle:" + current)?.scrollIntoView({ block: "nearest" });
    }
    function load(keyName) {
      key = keyName;
      $("edRun").value = key;
      if (!drafts.has(key)) drafts.set(key, []);
      picks = drafts.get(key);
      rows = tools.index(key, data, lib);
      lookup = new Map(rows.map((r) => [r.uid, r]));
      for (const id of ["edTerm", "edWho", "edKind"]) $(id).value = "";
      filter(true);
      queue();
    }
    function toggle(uid, viaQueue) {
      if (!lookup.has(uid)) return;
      const pos = picks.indexOf(uid);
      if (pos !== -1) picks.splice(pos, 1);
      else if (!viaQueue && picks.length < tools.max) {
        picks.push(uid);
        picks.sort((a, b) => lookup.get(a).beat[0] - lookup.get(b).beat[0]);
      }
      queue(pos === -1 ? uid : "");
      results(false, viaQueue ? "" : uid);
      if (viaQueue && picks.length)
        control("remove:" + picks[Math.min(pos, picks.length - 1)])?.focus({
          preventScroll: true,
        });
    }
    $("edRun").onchange = () => load($("edRun").value);
    $("edTerm").oninput =
      $("edWho").onchange =
      $("edKind").onchange =
        () => filter();
    root.onclick = (e) => {
      const button = e.target.closest("[data-edit]");
      if (!button || button.disabled) return;
      const [op, uid] = button.dataset.edit.split(":");
      if (op === "back" || op === "more") {
        page += op === "back" ? -1 : 1;
        results(true);
      } else if (op === "clear" || op === "scene") {
        picks.splice(
          0,
          picks.length,
          ...(op === "clear" ? [] : base.beats.map(tools.id)),
        );
        queue();
        results(false);
      } else if (op === "toggle" || op === "remove" || op === "current") {
        toggle(op === "current" ? current : uid, op === "remove");
      } else {
        const decoded = tools.decode(token(), lib.runs);
        if (!decoded) return;
        const slug = "town-" + key + "-" + decoded.beats[0][0];
        if (op === "srt")
          download(
            slug + "." + (zh ? "zh" : "en") + ".srt",
            tools.srt(decoded, data, lib, zh),
            "application/x-subrip",
          );
        else if (op === "json")
          download(
            slug + ".json",
            JSON.stringify(
              { ...tools.metadata(decoded, data, lib.runs), slug: "my-scene" },
              null,
              2,
            ) + "\n",
          );
        else if (op === "preview" || op === "share")
          done(token(), op === "share");
      }
    };
    load(key);
  };
}
