// Shared projection, walking routes and standing positions for both players.
const HarborReel = (() => {
  "use strict";
  const ids = [..."abcdef"],
    idx = (i) => ids.indexOf(i);
  function screening(g, show, seconds) {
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

  function walk(p, f, z) {
    const eased = z * z * (3 - 2 * z);
    return ids.map((i) => {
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
  }
  return { screening, walk, seat };
})();
if (typeof module !== "undefined") module.exports = HarborReel;
