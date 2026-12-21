// zhibirdtown's harbor. The entire illustration is built from rectangles and polygons.
// Coordinates are in logical pixels. No fonts, map tiles or sprite sheets are fetched.
const TownArt = (() => {
  const W = 496,
    H = 302,
    P = ["#e16545", "#5185bc", "#9372bf", "#2e9d88", "#d58a37", "#d3698e"];
  const bases = [
    [247, 103],
    [78, 101],
    [415, 101],
    [73, 218],
    [240, 220],
    [414, 218],
  ];
  const ids = "abcdef";
  const ink = "#32394a",
    light = "#fff3cb",
    dark = "#323b48";
  const skins = [
    "#dc9673",
    "#f3ba75",
    "#f0bc8f",
    "#a46a52",
    "#f5c191",
    "#cc8660",
  ];
  const hair = [
    "#694239",
    "#4d4056",
    "#333652",
    "#44313b",
    "#75412e",
    "#352f43",
  ];
  let g,
    seed = 35;
  function rnd(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((n * seed) / 4294967296);
  }
  function r(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function hline(x, y, w, c) {
    r(x, y, w, 1, c);
  }
  function dot(x, y, c) {
    r(x, y, 1, 1, c);
  }
  function box(x, y, w, h, c, edge = ink) {
    r(x, y, w, h, edge);
    r(x + 1, y + 1, w - 2, h - 2, c);
  }
  function oval(x, y, a, b, c) {
    for (let k = -b; k <= b; k++) {
      const w = Math.round(
        a * Math.sqrt(1 - (k * k) / ((b + 0.45) * (b + 0.45))),
      );
      r(x - w, y + k, w * 2 + 1, 1, c);
    }
  }
  function bush(x, y, s) {
    const q = ["#347e63", "#508d58", "#2c7869"][rnd(3)];
    oval(x, y, s, Math.ceil(s * 0.6), "#346950");
    oval(x, y - 2, s - 1, Math.ceil(s * 0.6), q);
    oval(x - 1, y - 3, s - 2, Math.ceil(s * 0.46), "#74ad59");
    r(x - s + 2, y - 5, 3, 2, "#aacb62");
  }
  function pine(x, y, scale = 1) {
    g.save();
    g.translate(x | 0, y | 0);
    g.scale(scale, scale);
    oval(3, 0, 9, 3, "#72a667");
    r(-2, -12, 5, 13, "#544137");
    r(-1, -12, 2, 12, "#916646");
    for (let k = 0; k < 3; k++) {
      let base = -5 - k * 7,
        a = 11 - 2 * k;
      for (let t = 0; t < a + 5; t++) {
        let s = Math.max(0, a - Math.floor((t * (a + 1)) / (a + 5)));
        r(
          -s,
          base - t,
          s * 2 + 1,
          1,
          t < 2 ? "#276454" : k === 2 ? "#357e61" : "#38815a",
        );
        if (s > 1 && t >= 2)
          r(
            1 - s,
            base - t,
            s + (t % 4 == 0 ? 2 : 0),
            1,
            k === 2 ? "#75af60" : "#599c54",
          );
        if (s > 2 && t > 3 && t % 3 === 0) r(2 - s, base - t, 2, 2, "#a2c369");
      }
    }
    g.restore();
  }
  function tree(x, y, autumn = false) {
    let sh = autumn
      ? ["#905440", "#c07543", "#eaa24c", "#fbd06b"]
      : ["#285f51", "#3a8559", "#73ae52", "#a9cb60"];
    oval(x + 3, y, 12, 4, "#679b60");
    r(x - 2, y - 16, 5, 17, "#624939");
    r(x - 1, y - 13, 2, 12, "#ac7747");
    for (const [dx, dy, sz] of [
      [1, -15, 11],
      [7, -15, 7],
      [-7, -16, 7],
      [1, -22, 9],
    ]) {
      oval(x + dx, y + dy, sz, sz - 1, sh[0]);
      oval(x + dx, y + dy - 2, sz - 1, sz - 2, sh[1]);
      oval(x + dx - 2, y + dy - 4, sz - 3, sz - 4, sh[2]);
      r(x + dx - sz + 3, y + dy - 6, 3, 2, sh[3]);
    }
    for (let a = 0; a < 13; a++)
      r(x - 9 + rnd(18), y - 23 + rnd(11), 2, 1, sh[rnd(3) + 1]);
  }
  function fence(x, y, n) {
    box(x, y - 7, n * 8, 4, "#e1b981", "#997451");
    for (let i = 0; i <= n; i++) {
      let t = x + i * 8;
      r(t, y - 10, 4, 11, "#775340");
      r(t + 1, y - 10, 2, 9, "#e8be83");
      r(t, y - 10, 3, 2, "#ffdfa1");
    }
  }
  function lamp(x, y) {
    oval(x + 2, y, 4, 1, "#a99262");
    r(x - 1, y - 15, 3, 16, ink);
    r(x - 2, y - 1, 5, 2, ink);
    r(x, y - 12, 1, 9, "#767367");
    box(x - 3, y - 19, 7, 8, "#ffd369");
    r(x - 4, y - 19, 9, 2, ink);
    r(x - 2, y - 21, 5, 2, ink);
    r(x - 1, y - 17, 2, 5, light);
  }
  function windowpane(x, y, w = 9, h = 12) {
    r(x, y, w, h, "#8b6550");
    box(x, y, w, h - 1, "#478395");
    r(x + 1, y + 1, w - 2, 3, "#98c9c2");
    r(x + 2, y + 2, 1, h - 5, "#bce2ca");
    r(x + (w >> 1), y + 1, 1, h - 2, "#fff2c4");
    r(x + 1, y + 5, w - 2, 1, "#ffebbb");
    r(x - 1, y + h - 1, w + 2, 2, "#806551");
    r(x, y + h - 1, w, 1, light);
  }
  function door(x, y, col) {
    box(x - 7, y - 18, 15, 19, "#8a5b45");
    r(x - 5, y - 16, 11, 16, col);
    box(x - 4, y - 14, 9, 6, "#98c4b9");
    r(x + 3, y - 6, 2, 2, "#f4cb72");
    r(x - 8, y, 17, 2, "#8a7a65");
    r(x - 9, y + 2, 19, 2, "#f4dcad");
  }
  const roofs = [
    ["#843d37", "#b94a39", "#da6349", "#ff9870"],
    ["#3a4a74", "#4e6991", "#688fb2", "#94b6ca"],
    ["#51446a", "#695887", "#8b76aa", "#b497bd"],
    ["#225967", "#2c777a", "#42938a", "#85bb94"],
    ["#945732", "#b47636", "#df9844", "#f6c563"],
    ["#8b475c", "#b0576c", "#d97880", "#f9a590"],
  ];
  function roof(x, y, w, h, i) {
    let pal = roofs[i],
      a = w >> 1;
    r(x - a, y, w, 4, ink);
    r(x - a + 2, y, w - 4, 2, pal[0]);
    for (let t = 0; t <= h; t++) {
      let b = a - Math.floor(t * 0.52);
      r(x - b, y - t, b * 2 + 1, 1, ink);
      r(
        x - b + 1,
        y - t,
        2 * b - 1,
        1,
        pal[t % 5 === 0 ? 0 : t % 5 === 4 ? 1 : 2],
      );
      if (t % 5 !== 0)
        for (let j = x - b + 3 + (((t / 5) | 0) % 2) * 4; j < x + b - 4; j += 8)
          r(j, y - t, 1, 1, pal[1]);
      r(x - b + 1, y - t, 2, 1, pal[3]);
      r(x + b - 4, y - t, 4, 1, pal[0]);
    }
    box(x - a + (h >> 1) - 2, y - h - 3, w - h + 5, 5, pal[1]);
    r(x - a + (h >> 1), y - h - 2, w - h, 1, pal[3]);
  }
  function flag(x, y, col) {
    r(x, y - 16, 2, 18, ink);
    r(x - 1, y - 17, 4, 2, "#ffd77a");
    r(x + 2, y - 15, 12, 7, col);
    r(x + 14, y - 14, 4, 7, col);
    r(x + 3, y - 14, 7, 1, "#ffd396");
    r(x + 6, y - 12, 3, 2, light);
  }
  function house(i) {
    const [x0, y0] = bases[i],
      x = x0,
      y = y0 - 13;
    let a = [44, 34, 35, 32, 38, 35][i],
      h = [30, 26, 28, 24, 24, 24][i];
    let paint = [
      "#f4cd90",
      "#efc494",
      "#f5dfb4",
      "#f5d293",
      "#c48858",
      "#ffe0b3",
    ][i];
    let mid = y - h;
    oval(x + 4, y + 2, a + 11, 8, "#80a55d");
    r(x - a + 6, y - h + 6, a * 2 + 4, h - 1, "#708956");
    box(x - a, y - h, 2 * a + 1, h + 1, paint);
    r(x - a + 1, y - h + 1, 2 * a - 1, 6, "#ca9467");
    r(x - a + 1, y - 4, 2 * a - 1, 4, "#be895e");
    r(x - a + 1, y - 5, 2 * a - 1, 1, "#f1d199");
    for (let k = 0; k < 42; k++) {
      let u = x - a + 2 + rnd(2 * a - 6),
        v = y - 6 - rnd(h - 11);
      r(u, v, 3, 1, i === 4 ? "#ad674b" : "#deb47c");
    }
    for (let j = -1; j <= 1; j += 2) {
      let b = x + j * (a - 3);
      r(b - 1, y - h, 3, h, "#864f41");
      r(b, y - h, 1, h, "#e6a873");
      windowpane(x + j * (a - 13) - 5, y - 19, 11, 12);
    }
    if (i !== 2) {
      box(x + a - 17, mid - 22, 8, 17, "#b06b4c");
      box(x + a - 19, mid - 24, 12, 5, "#72483d");
    }
    roof(x, mid, 2 * a + 12, i === 0 ? 19 : 16, i);
    door(x, y, roofs[i][1]);
    if (i === 0) {
      for (let dx of [-31, -14, 14, 31]) {
        let b = x + dx;
        box(b - 2, y - 25, 5, 25, "#fff1ce", "#9d7452");
        r(b + 1, y - 23, 1, 21, "#dcb182");
        box(b - 4, y - 27, 9, 4, "#f7d79e", "#a27d58");
        box(b - 4, y - 4, 9, 5, "#ffe1aa", "#957451");
      }
      box(x - 12, mid - 28, 25, 31, "#f8dead");
      roof(x, mid - 25, 31, 10, 0);
      oval(x, mid - 13, 9, 9, ink);
      oval(x, mid - 13, 7, 7, "#ffefbb");
      r(x, mid - 18, 1, 6, ink);
      r(x, mid - 13, 5, 1, ink);
      flag(x, mid - 37, "#d75640");
    } else if (i === 1) {
      box(x - 13, mid - 8, 27, 13, light);
      r(x - 10, mid - 5, 6, 7, "#446287");
      for (let k = 0; k < 3; k++) r(x - 2, mid - 5 + k * 3, 12 - k, 1, ink);
      for (let k = 0; k < 2; k++) {
        box(x + 23 + k * 4, y - 6 - k * 4, 14, 7, "#fff1ce");
        r(x + 24 + k * 4, y - 4 - k * 4, 12, 1, "#8a7b6e");
      }
    } else if (i === 2) {
      oval(x, mid - 13, 21, 17, ink);
      oval(x, mid - 14, 20, 15, "#514973");
      oval(x - 3, mid - 15, 16, 14, "#7669a3");
      oval(x - 8, mid - 18, 10, 9, "#9583bf");
      r(x - 1, mid - 29, 4, 27, "#524774");
      box(x - 23, mid - 7, 47, 6, "#d4984a");
      for (let k = 0; k < 20; k++) {
        r(x + 6 + k, mid - 21 - (k >> 1), 2, 7, ink);
        r(x + 6 + k, mid - 20 - (k >> 1), 2, 4, "#95c0c3");
      }
      box(x + 23, mid - 33, 6, 11, "#4f6791");
      r(x + 27, mid - 32, 1, 9, "#fff4ce");
    } else if (i === 3) {
      flag(x - 18, mid - 16, "#dc5b3b");
      oval(x - 15, mid + 4, 6, 6, "#f3eaca");
      oval(x - 15, mid + 4, 3, 3, "#49716b");
      r(x - 16, mid - 2, 3, 3, "#d75d42");
      r(x - 16, mid + 8, 3, 3, "#d75d42");
    } else if (i === 4) {
      for (let k = 0; k < 3; k++) {
        let u = x - 31 + k * 14;
        box(u, mid - 13, 13, 9, "#45638a");
        r(u + 1, mid - 10, 11, 1, "#82a7c8");
        r(u + 6, mid - 12, 1, 7, "#a9c3dc");
      }
      box(x + 10, y - 17, 23, 18, "#5b5049");
      for (let k = 0; k < 4; k++) r(x + 11, y - 16 + k * 3, 21, 2, "#98765a");
      oval(x + 15, y - 2, 5, 5, ink);
      oval(x + 15, y - 2, 3, 3, "#ae9a77");
    } else {
      for (let j = 0; j < 11; j++) {
        let u = x - 32 + j * 6;
        let col = j % 2 === 0 ? "#fff0bd" : "#da5964";
        r(u, y - 22, 6, 6, col);
        oval(u + 3, y - 16, 3, 2, col);
      }
      box(x + 29, y - 8, 9, 10, "#6f4b42");
      r(x + 30, y - 7, 7, 5, "#345553");
      r(x + 31, y - 5, 5, 1, light);
    }
  }

  function paving(x, y, w, h) {
    r(x, y, w, h, "#b99962");
    r(x + 1, y + 1, w - 2, h - 2, "#e4c585");
    r(x + 2, y + 2, w - 4, h - 4, "#f0d69b");
    for (let i = 0; i < (w * h) / 21; i++)
      r(
        x + 2 + rnd(w - 6),
        y + 2 + rnd(h - 4),
        1 + rnd(3),
        1,
        rnd(2) ? "#dcc28a" : "#ffebad",
      );
  }
  function boat(x, y) {
    r(x + 3, y + 2, 51, 3, "#397b8d");
    r(x + 39, y + 3, 25, 1, "#94d5cb");
    for (let i = 0; i < 7; i++)
      r(
        x + i,
        y - 6 + i,
        52 - 2 * i,
        1,
        i < 2 ? "#fff0cb" : i < 5 ? "#c35338" : ink,
      );
    box(x + 10, y - 16, 31, 11, "#fff0bc");
    r(x + 7, y - 18, 37, 3, "#aa4b33");
    for (let j = 0; j < 5; j++) {
      r(x + 13 + j * 5, y - 13, 3, 4, "#375578");
      r(x + 13 + j * 5, y - 13, 3, 1, "#79a2ae");
    }
    box(x + 19, y - 25, 8, 8, "#d06747");
    r(x + 19, y - 25, 8, 3, ink);
    r(x + 34, y - 24, 1, 7, ink);
    r(x + 34, y - 24, 7, 4, "#ffe48c");
  }
  function fountain(x, y) {
    oval(x, y + 2, 25, 11, "#bd9963");
    oval(x, y, 23, 11, "#917e68");
    oval(x, y - 3, 23, 10, "#ffebc0");
    oval(x, y - 3, 20, 8, "#437f83");
    oval(x, y - 2, 19, 7, "#69bebb");
    box(x - 4, y - 16, 9, 15, "#efd69d", "#7c765c");
    oval(x, y - 14, 11, 4, "#897957");
    oval(x, y - 16, 12, 4, "#ffefc2");
    oval(x, y - 16, 10, 3, "#55999d");
    r(x - 1, y - 24, 3, 8, "#c8ece1");
    for (let j of [-1, 1]) {
      r(x + j * 9, y - 15, 2, 9, "#b9efde");
      r(x + j * 5, y - 21, 1, 4, "#e7f6d4");
      r(x + j * 4, y - 24, 1, 2, "#ffffff");
      r(x + j * 13, y - 4, 4, 1, "#eff8cc");
    }
  }
  function pier(x, y, w, h) {
    box(x, y, w, h, "#bf8257", "#634936");
    for (let py = y + 2; py < y + h - 1; py += 4) {
      r(x + 1, py, w - 2, 1, "#805943");
      r(x + 2, py - 1, w - 4, 1, "#dfa46c");
    }
    for (let px of [x, x + w - 4])
      for (let py of [y + 6, y + h - 6]) {
        box(px, py, 5, 7, "#875438");
        r(px + 1, py + 1, 3, 2, "#ffda88");
      }
  }
  function paint(ctx) {
    seed = 238;
    g = ctx;
    r(0, 0, W, H, "#98c36c");
    // A hand-set street plan for a walkable six-stop loop.
    for (let k = 0; k < 430; k++) {
      let x = rnd(W),
        y = rnd(H);
      oval(
        x,
        y,
        4 + rnd(20),
        2 + rnd(5),
        ["#94c36a", "#a1ca70", "#93bf69", "#aacc72"][rnd(4)],
      );
    }
    for (let k = 0; k < 2400; k++) {
      let x = rnd(W),
        y = rnd(H);
      r(
        x,
        y,
        1 + rnd(3),
        1,
        ["#78af5c", "#b9d974", "#84ba60", "#c7db77"][rnd(4)],
      );
    }
    for (let x = 0; x < W; x += 12) pine(x, 15 + rnd(16), 1.1);
    for (let i = 0; i < 2; i++) {
      let x = i * 477 + 7;
      for (let y = 0; y < 239; y += 14) {
        if (rnd(3)) pine(x + rnd(8), y, 1.02);
        else tree(x, y, rnd(5) === 0);
      }
    }
    // An irregular sea wall and two timber landings.
    for (let x = 0; x < W; x++) {
      const y =
        247 +
        Math.round(2 * Math.sin(x / 11)) +
        Math.round(5 * Math.sin(x / 52));
      r(x, y, 1, H - y, "#477c76");
      r(x, y + 5, 1, 4, "#345c5b");
      r(x, y + 9, 1, H - y, "#56a7ae");
      r(x, y + 10, 1, 6, "#6cbdb8");
      r(x, y + 9 + rnd(3), 1, 1, "#aeebce");
      r(x, y - 2, 1, 3, "#d7c685");
      if (x % 10 > 0) r(x, y + 2, 1, 3, "#a59767");
    }
    for (let k = 0; k < 260; k++)
      r(
        rnd(W),
        264 + rnd(39),
        2 + rnd(7),
        1,
        ["#8acbc2", "#4399a5", "#77c9c4", "#b3e7cb"][rnd(4)],
      );
    paving(64, 74, 26, 167);
    paving(401, 74, 26, 169);
    paving(231, 79, 24, 164);
    paving(0, 116, 496, 25);
    paving(68, 222, 356, 18);
    paving(121, 128, 14, 104);
    paving(349, 128, 14, 104);
    for (let x of [78, 243, 415]) {
      oval(x, 128, 24, 16, "#f0d69b");
    }
    for (let k = 0; k < 400; k++) {
      let x = rnd(W),
        y = 116 + rnd(24);
      r(x, y, 2, 1, k % 3 ? "#e4ca8e" : "#fae5b6");
    }
    for (let x = 0; x < 495; x += 11) {
      r(x, 119, 8, 1, "#fce6af");
      r(x, 137, 7, 1, "#e5be80");
    }
    for (let x of [27, 107, 164, 296, 337, 438]) fence(x, 61, 3);
    for (let x of [23, 147, 266, 377, 453]) fence(x, 200, 3);
    for (let k = 0; k < 150; k++) {
      const x = 22 + rnd(W - 46),
        y = 32 + rnd(183);
      if (y < 110 || (y > 145 && y < 207)) {
        r(x, y, 1, 3, "#5e9957");
        r(x - 1, y - 1, 3, 2, ["#ffe3a0", "#feffd4", "#f88960"][rnd(3)]);
      }
    }
    for (let x of [15, 126, 144, 168, 312, 326, 353, 452, 471]) {
      if (x % 2) tree(x, 63 + rnd(10), x % 3 === 0);
      else pine(x, 73 + rnd(15), 1.15);
    }
    for (let x of [25, 120, 159, 192, 299, 344, 365, 462])
      bush(x, 93 + rnd(11), 6 + rnd(5));
    for (let i = 0; i < 3; i++) house(i);
    for (let x of [35, 128, 194, 298, 363, 451]) lamp(x, 111);
    for (let i = 0; i < 7; i++) {
      tree(28 + i * 13, 164 + rnd(16), i === 1);
      pine(368 + i * 15, 160 + rnd(17), 0.9);
    }
    for (let x of [159, 314]) {
      box(x - 11, 158, 24, 32, "#d19d5c", "#9d7d4b");
      for (let j = 0; j < 3; j++)
        for (let z = 0; z < 4; z++) {
          const u = x - 7 + j * 8,
            v = 162 + z * 8;
          oval(u, v, 4, 3, "#67894a");
          oval(u, v - 2, 3, 2, "#8ac15e");
          r(u - 1, v - 3, 3, 2, ["#fff2a6", "#ff9671", "#fbecb8"][rnd(3)]);
        }
      fence(x - 16, 193, 4);
      tree(x - 10, 213, x < 240);
    }
    for (let x of [183, 304]) {
      bush(x, 219, 7);
      bush(x + 10, 220, 8);
    }
    fountain(246, 142);
    for (let x of [211, 274]) {
      r(x - 2, 141, 3, 5, ink);
      r(x + 10, 141, 3, 5, ink);
      box(x - 4, 136, 19, 8, "#b47545");
      r(x - 3, 137, 17, 2, "#ffcd77");
      r(x - 3, 141, 17, 1, "#ffcd77");
    }
    for (let i = 3; i < 6; i++) house(i);
    for (let x of [19, 110, 196, 285, 374, 456]) lamp(x, 217);
    for (let x of [0, 24, 162, 335, 466, 488]) {
      bush(x, 236, 11);
      bush(x + 11, 239, 7);
    }
    pier(56, 242, 38, 50);
    pier(391, 241, 37, 32);
    for (let [x, y] of [
      [86, 253],
      [45, 266],
      [54, 261],
      [404, 250],
      [416, 259],
    ]) {
      box(x, y, 10, 9, "#966447");
      r(x + 2, y + 1, 6, 3, "#edbb6a");
      r(x + 4, y + 4, 2, 4, "#613c32");
    }
    for (let j = 0; j < 5; j++) {
      let x = 245 + j * 14,
        y = 267 + rnd(13);
      oval(x, y, 5, 2, "#387583");
      oval(x - 1, y - 2, 4, 2, "#84745e");
      r(x - 3, y - 4, 4, 1, "#e2c593");
    }
  }

  // A common face grid with individual hats, glasses, silhouettes and scarves.
  function actor(ctx, index, x, y, frame = 0, scale = 1, facing = 1) {
    g = ctx;
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(scale * facing, scale);
    let c = P[index],
      s = skins[index],
      h = hair[index],
      step = frame % 4 === 1 ? -1 : frame % 4 === 3 ? 1 : 0;
    oval(0, 0, 8, 2, "#35434166");
    r(-4, -5 + step, 4, 5, ink);
    r(2, -5 - step, 4, 5, ink);
    r(-4, -5 + step, 2, 3, "#75594c");
    r(2, -5 - step, 2, 3, "#75594c");
    g.translate(0, -Math.abs(step));
    box(-6, -12, 13, 8, c);
    r(-6, -5, 13, 1, ink);
    r(-1, -10, 3, 6, light);
    r(-8, -10, 3, 6, ink);
    r(-7, -9, 2, 3, c);
    r(6, -10, 3, 6, ink);
    r(6, -9, 2, 3, c);
    r(-7, -6, 2, 2, s);
    r(6, -6, 2, 2, s);
    box(-7, -22, 15, 12, h);
    r(-5, -20, 12, 8, s);
    r(-4, -12, 9, 2, s);
    r(-3, -10, 7, 1, ink);
    r(-6, -21, 10, 3, h);
    r(-6, -20, 3, 5, h);
    r(-2, -19, 3, 2, h);
    r(4, -20, 3, 3, h);
    r(-2, -16, 2, 3, ink);
    r(4, -16, 2, 3, ink);
    r(1, -12, 2, 1, "#974d46");
    r(-4, -13, 2, 1, "#d8665d");
    r(5, -13, 2, 1, "#d8665d");
    if (index === 0) {
      oval(-5, -22, 4, 4, ink);
      oval(-5, -22, 3, 3, h);
      r(-6, -20, 9, 2, h);
      r(-8, -20, 5, 2, c);
      r(-3, -10, 9, 2, c);
    }
    if (index === 1) {
      box(-7, -24, 15, 5, c);
      r(-8, -21, 18, 2, ink);
      r(0, -21, 10, 1, "#92ceea");
      r(4, -8, 6, 5, ink);
      r(5, -7, 4, 3, "#b7d9d6");
      r(6, -6, 2, 2, ink);
    }
    if (index === 2) {
      r(-8, -20, 3, 12, h);
      r(6, -20, 2, 9, h);
      r(-4, -17, 11, 1, ink);
      box(-4, -17, 5, 5, "#d2ecdf");
      box(3, -17, 5, 5, "#d2ecdf");
      r(-2, -16, 1, 2, ink);
      r(5, -16, 1, 2, ink);
      r(-4, -24, 10, 2, h);
      r(-7, -19, 3, 2, "#dab8f5");
    }
    if (index === 3) {
      box(-8, -24, 16, 6, light);
      r(-8, -21, 16, 2, c);
      r(-7, -19, 17, 1, ink);
      r(-4, -13, 2, 3, h);
      r(-4, -11, 10, 2, h);
      r(1, -9, 3, 2, light);
    }
    if (index === 4) {
      box(-6, -25, 13, 7, "#ffcd5d");
      r(-8, -21, 18, 2, ink);
      r(-7, -21, 16, 1, c);
      r(0, -25, 3, 4, light);
      r(-4, -9, 2, 5, "#5d5b63");
      r(4, -9, 2, 5, "#5d5b63");
    }
    if (index === 5) {
      oval(-7, -17, 3, 4, h);
      r(-8, -19, 3, 4, c);
      r(-5, -24, 10, 4, h);
      r(-7, -21, 14, 2, "#fac0b3");
      r(-4, -10, 9, 2, c);
      r(3, -8, 2, 4, c);
    }
    g.restore();
  }
  function drawWater(ctx, t) {
    g = ctx;
    for (let n = 0; n < 18; n++) {
      const x = Math.round((n * 97 + t * 4) % W),
        y = 264 + ((n * 13) % 36);
      r(x, y, 4 + (n % 6), 1, n % 3 ? "#a9e6d6" : "#fcf7bf");
    }
    boat(
      116 + Math.round(10 * Math.sin(t * 0.18)),
      283 + Math.round(Math.sin(t * 2)),
    );
    for (let i = 0; i < 3; i++) {
      let x = 342 + i * 12,
        y = 273 + i * 5 + Math.round(2 * Math.sin(t + i));
      oval(x, y, 4, 2, "#ffedc4");
      r(x + 1, y - 4, 3, 4, light);
      dot(x + 2, y - 4, ink);
      r(x + 4, y - 3, 2, 2, "#f4aa4e");
      r(x - 6, y + 2, 8, 1, "#b9e9cf");
    }
  }
  return { W, H, P, ids, bases, paint, actor, drawWater };
})();
