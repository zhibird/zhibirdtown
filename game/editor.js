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
        button("video", icon("film") + t("视频", "Video")) +
        button(
          "srt",
          icon("download") + t("字幕", "SRT"),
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
      for (const k of ["preview", "share", "video", "json", "srt"])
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
        if (op === "video") {
          const source = data.clips.find(
            (c) => tools.encode(c.run, c.beats) === token(),
          );
          exportPortrait(
            options,
            source || tools.metadata(decoded, data, lib.runs),
            zh,
            () => open(s),
          );
          return;
        }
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

// Record only our drawing canvas. A save link is created after the last frame.
function exportPortrait({ data, lib, show, t, esc, clock }, clip, zh, back) {
  const $ = (id) => document.getElementById(id),
    modal = $("overlay");
  const token = TownCuts.encode(clip.run, clip.beats);
  const cli =
    "node examples/render_short.cjs " +
    (clip.slug === "custom" ? "--mix " + token : "--clip " + clip.slug) +
    " --lang " +
    (zh ? "zh" : "en") +
    " --out my-town.mp4";
  const video =
    typeof MediaRecorder !== "undefined" &&
    typeof MediaRecorder.isTypeSupported === "function"
      ? [
          "video/mp4;codecs=avc1.42001f",
          "video/mp4",
          "video/webm;codecs=vp8",
          "video/webm",
        ].find((s) => MediaRecorder.isTypeSupported(s))
      : "";
  const needFile = t(
    "浏览器无法导出视频。可以用下面的命令生成 MP4。",
    "Video export is unavailable here. Use the command below to create an MP4.",
  );
  show(
    t("导出竖屏视频", "Portrait video"),
    '<div id="shortDesk"><canvas id="shortFrame" width="720" height="1280" aria-label="' +
      t("片段预览", "Clip preview") +
      '"></canvas><div class="shortInfo">' +
      '<b id="shortLength"></b><p id="shortNote"></p><progress id="shortProgress" hidden></progress><output id="shortState" aria-live="polite"></output>' +
      '<div class="shortButtons"><button id="shortStart">' +
      t("开始导出", "Start export") +
      '</button><a id="shortLink" hidden></a><button id="shortBack">' +
      t("返回剪辑", "Back to clip") +
      "</button></div>" +
      "<details><summary>" +
      t("在电脑上生成 MP4", "Render an MP4 locally") +
      '</summary><p><a href="https://github.com/zhibird/zhibirdtown/blob/main/docs/DEMO.md#render-a-portrait-video">' +
      t("先看安装说明 ↗", "Install the tools first ↗") +
      "</a></p><code>" +
      esc(cli) +
      "</code></details></div></div>",
  );
  const screen = $("shortFrame"),
    info = $("shortNote"),
    progress = $("shortProgress"),
    state = $("shortState"),
    save = $("shortLink"),
    start = $("shortStart"),
    close = $("shortBack");
  const film = TownPortrait.make({
    screen,
    create: () => document.createElement("canvas"),
    clip,
    lib,
    data,
    art: TownArt,
    scene: HarborScene,
    reel: HarborReel,
    zh,
  });
  const ext = video?.startsWith("video/mp4") ? "mp4" : "webm";
  const possible = video && typeof screen.captureStream === "function";
  film.paint(0);
  $("shortLength").textContent =
    "720 × 1280 · " +
    clock(film.ms) +
    (possible ? " · " + ext.toUpperCase() : "");
  info.textContent = possible
    ? t(
        "导出时请把页面留在前台。成片含中英文字幕，无声。",
        "Keep the page in view while it renders. The video includes Chinese and English captions and no audio.",
      )
    : needFile;
  start.hidden = !possible;
  if (!possible) $("shortDesk").querySelector("details").open = true;
  let recorder,
    stream,
    url,
    rafId,
    cancelled = false;
  function stopTracks() {
    if (stream) stream.getTracks().forEach((track) => track.stop());
    stream = null;
    cancelAnimationFrame(rafId);
  }
  function abort() {
    cancelled = true;
    if (recorder?.state === "recording") recorder.stop();
    stopTracks();
    if (url) URL.revokeObjectURL(url);
    document.removeEventListener("visibilitychange", visibility);
    modal.removeEventListener("close", abort);
  }
  function error(message) {
    abort();
    state.textContent = message;
    start.hidden = true;
    progress.hidden = true;
    $("shortDesk").querySelector("details").open = true;
  }
  function visibility() {
    if (document.hidden && recorder?.state === "recording")
      error(
        t(
          "页面切到后台，导出已停止。回到剪辑即可重试。",
          "The page went into the background. Return to the editor to try again.",
        ),
      );
  }
  close.onclick = () => {
    abort();
    back();
  };
  modal.addEventListener("close", abort, { once: true });
  document.addEventListener("visibilitychange", visibility);
  start.onclick = () => {
    if (cancelled || start.disabled || !possible) return;
    start.disabled = true;
    try {
      stream = screen.captureStream(20);
      recorder = new MediaRecorder(stream, {
        mimeType: video,
        videoBitsPerSecond: 3200000,
      });
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data?.size && !cancelled) chunks.push(e.data);
      };
      recorder.onerror = () => {
        if (!cancelled) error(needFile);
      };
      recorder.onstop = () => {
        stopTracks();
        if (cancelled) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || video });
        if (!blob.size) {
          error(needFile);
          return;
        }
        start.hidden = true;
        url = URL.createObjectURL(blob);
        save.href = url;
        save.download =
          "zhibirdtown-" + clip.run + "-" + clip.beats[0][0] + "." + ext;
        save.textContent = t("保存 ", "Save ") + ext.toUpperCase();
        save.hidden = false;
        state.textContent =
          t("视频已生成，", "Ready · ") +
          (blob.size / 1000000).toFixed(1) +
          " MB";
        document.removeEventListener("visibilitychange", visibility);
        save.focus({ preventScroll: true });
      };
      progress.hidden = false;
      progress.max = film.ms;
      recorder.start();
      let origin = null,
        previous = -100;
      start.hidden = true;
      function frame(now) {
        if (cancelled || !modal.open) {
          abort();
          return;
        }
        if (origin === null) origin = now;
        const elapsed = now - origin;
        if (elapsed - previous >= 46 || elapsed >= film.ms) {
          film.paint(elapsed);
          progress.value = Math.min(film.ms, elapsed);
          const time = clock(Math.max(0, film.ms - elapsed));
          const label = t("还需约 ", "About ") + time + t("", " left");
          if (state.textContent !== label) state.textContent = label;
          previous = elapsed;
        }
        if (elapsed < film.ms) rafId = requestAnimationFrame(frame);
        else if (recorder.state === "recording") recorder.stop();
      }
      rafId = requestAnimationFrame(frame);
    } catch {
      error(needFile);
    }
  };
}
