// Original sprites and harbor effects. All distances are in logical pixels.
// The visual clock never changes a ballot, a delivery or an evidence holder.
const HarborScene = (() => {
  "use strict";
  const W = 496,
    H = 302,
    tau = Math.PI * 2,
    ink = "#1b2441",
    cream = "#fff2cd",
    gold = "#ffca57";
  const homes = [
    [246, 105],
    [79, 105],
    [415, 105],
    [73, 220],
    [239, 220],
    [415, 220],
  ];
  // North and south arcades, two cross streets, two jetties. No paths through walls.
  const waypoints = [
    ...homes,
    [79, 124],
    [128, 124],
    [211, 124],
    [279, 124],
    [356, 124],
    [415, 124],
    [75, 231],
    [128, 231],
    [239, 231],
    [356, 231],
    [415, 231],
    [73, 276],
    [409, 260],
    [169, 124],
    [324, 124],
  ];
  const roads = [
    [0, 8],
    [0, 9],
    [1, 6],
    [2, 11],
    [3, 12],
    [4, 14],
    [5, 16],
    [6, 7],
    [7, 19],
    [19, 8],
    [8, 9],
    [9, 20],
    [20, 10],
    [10, 11],
    [12, 13],
    [13, 14],
    [14, 15],
    [15, 16],
    [7, 13],
    [10, 15],
    [12, 17],
    [16, 18],
  ];
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const roadCache = new Map();
  function path(a, b) {
    const id = String(a) + "/" + b;
    if (roadCache.has(id)) return roadCache.get(id);
    const remain = new Set(waypoints.keys()),
      parent = [],
      costs = waypoints.map(() => Infinity);
    costs[a] = 0;
    while (remain.size) {
      const cur = [...remain].reduce((i, j) => (costs[j] < costs[i] ? j : i));
      remain.delete(cur);
      if (cur === b) break;
      for (const [u, v] of roads) {
        const target = u === cur ? v : v === cur ? u : -1;
        if (!remain.has(target)) continue;
        const next = costs[cur] + distance(waypoints[cur], waypoints[target]);
        if (next < costs[target]) {
          costs[target] = next;
          parent[target] = cur;
        }
      }
    }
    if (!Number.isFinite(costs[b])) throw Error("Disconnected map");
    const out = [b];
    while (out[0] !== a) out.unshift(parent[out[0]]);
    const value = { nodes: out, length: costs[b] };
    roadCache.set(id, value);
    return value;
  }
  function stroll(a, b, amount) {
    const route = path(a, b);
    let dist = amount * route.length;
    for (let j = 1; j < route.nodes.length; j++) {
      const u = waypoints[route.nodes[j - 1]],
        v = waypoints[route.nodes[j]],
        len = distance(u, v);
      if (dist < len)
        return [
          u[0] + ((v[0] - u[0]) * dist) / len,
          u[1] + ((v[1] - u[1]) * dist) / len,
          v[0] < u[0] ? -1 : 1,
        ];
      dist -= len;
    }
    return [...waypoints[b], 1];
  }
  const stops = [
    [20, 8, 19],
    [19, 8, 7],
    [10, 20, 9],
    [17, 13, 12],
    [15, 13, 16],
    [18, 15, 16],
  ];
  function location(i, time, day, prev, quiet = false) {
    let dest = stops[i][day % 3];
    if (prev && prev.to !== "-" && day)
      dest = [8, 6, 11, 12, 14, 16][TownArt.ids.indexOf(prev.to)] ?? dest;
    if (quiet) return [...homes[i], i % 3 === 2 ? -1 : 1, false];
    const seconds = path(i, dest).length / (19 + (i % 3) * 3);
    const duration = seconds * 2 + 6,
      rest = 10 + ((i * 3 + day * 2) % 7);
    const t = (time + 4 * ((i + day) % 3)) % (duration + rest);
    if (t <= rest) return [...homes[i], i % 3 === 2 ? -1 : 1, false];
    const local = t - rest;
    if (local > seconds && local < seconds + 6)
      return [...waypoints[dest], i % 2 ? -1 : 1, false];
    const back = local >= seconds + 6;
    return [
      ...stroll(
        back ? dest : i,
        back ? i : dest,
        (back ? local - seconds - 6 : local) / seconds,
      ),
      true,
    ];
  }
  function rect(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function circle(c, x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function glow(c, x, y, r, alpha = 1) {
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(255,222,119," + 0.65 * alpha + ")");
    grad.addColorStop(0.38, "rgba(255,184,63," + 0.32 * alpha + ")");
    grad.addColorStop(1, "rgba(255,148,30,0)");
    c.fillStyle = grad;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function bird(c, x, y, time, facing = 1, flying = false, scale = 1) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(facing * scale, scale);
    const r = (...a) => rect(c, ...a);
    const bob = Math.round(Math.sin(time * 4) * 1.25);
    c.globalAlpha = 0.27;
    r(-8, -1, 16, 3, ink);
    r(-6, -2, 12, 5, ink);
    c.globalAlpha = 1;
    c.translate(0, bob - 5);
    // Tiny swifts carry their satchel under a brick-red silk scarf.
    r(-13, -9, 10, 6, ink);
    r(-13, -12, 5, 7, ink);
    r(-14, -12, 2, 3, ink);
    r(-12, -10, 3, 4, "#429bdd");
    r(-9, -8, 5, 3, "#3272b3");
    r(-8, -12, 14, 11, ink);
    r(-6, -13, 14, 10, ink);
    r(-6, -10, 12, 7, "#55caff");
    r(-5, -3, 10, 2, ink);
    r(-3, -8, 8, 6, cream);
    r(-5, -2, 3, 2, ink);
    r(2, -2, 3, 2, ink);
    r(-5, -1, 3, 1, "#ee893c");
    r(3, -1, 2, 1, "#ee893c");
    r(-5, -18, 13, 9, ink);
    r(-3, -20, 10, 13, ink);
    r(7, -17, 2, 8, ink);
    r(-7, -22, 6, 3, ink);
    r(-5, -20, 6, 3, ink);
    r(-5, -21, 3, 2, "#59c8f6");
    r(-4, -17, 11, 7, "#4db4f8");
    r(-2, -19, 8, 3, "#4db4f8");
    r(-1, -18, 5, 1, "#b1eaff");
    r(1, -14, 7, 6, cream);
    r(3, -16, 3, 5, ink);
    r(4, -16, 1, 2, "#ffffff");
    r(8, -14, 4, 4, ink);
    r(12, -13, 2, 2, ink);
    r(8, -13, 4, 2, "#ffbb45");
    r(8, -11, 2, 1, "#d97431");
    r(-1, -12, 3, 1, "#fe986e");
    r(-7, -10, 13, 2, ink);
    r(-7, -9, 13, 2, "#e0493e");
    r(-6, -9, 9, 1, "#ff8151");
    r(-12, -10, 7, 2, "#dd3e37");
    r(-13, -11, 4, 2, "#f95b41");
    const flap = Math.sin(time * (flying ? 17 : 7));
    if (flap > 0.2) {
      r(-9, -15, 5, 9, ink);
      r(-11, -17, 5, 5, ink);
      r(-10, -16, 3, 5, "#5dbff1");
      r(-8, -13, 3, 6, "#3384c8");
      r(-7, -10, 3, 3, "#2276bf");
    } else {
      r(-10, -9, 7, 6, ink);
      r(-9, -8, 5, 4, "#308bd8");
      r(-8, -8, 4, 1, "#77d6ff");
    }
    r(-5, -6, 8, 6, ink);
    r(-4, -5, 6, 4, "#ffbe51");
    r(-4, -4, 6, 1, "#d0752e");
    r(-2, -4, 2, 2, "#fff4af");
    c.restore();
  }
  function mail(c, x, y, scale = 1, seal = false) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(scale, scale);
    rect(c, -8, -5, 17, 11, ink);
    rect(c, -7, -4, 15, 9, seal ? "#b7e8ff" : cream);
    for (let k = 0; k < 6; k++) {
      rect(c, -7 + k, -4 + Math.floor(k * 0.7), 2, 1, "#a27452");
      rect(c, 6 - k, -4 + Math.floor(k * 0.7), 2, 1, "#a27452");
    }
    rect(c, -1, -1, 3, 3, seal ? "#2676c0" : "#d34e33");
    c.restore();
  }
  function bulb(c, x, y, lit, t = 0) {
    if (lit) glow(c, x, y, 13, 0.86 + Math.sin(t * 3 + x) * 0.12);
    rect(c, x - 2, y - 5, 5, 11, ink);
    rect(c, x - 3, y - 3, 7, 7, "#633641");
    rect(c, x - 2, y - 3, 5, 7, lit ? "#fff6a3" : "#d07b5f");
    rect(c, x - 3, y - 2, 7, 5, lit ? "#ffb03d" : "#df8b6d");
    rect(c, x - 1, y - 3, 2, 7, lit ? "#fff6af" : "#ffc07e");
    rect(c, x, y + 6, 1, 3, lit ? "#ffd669" : "#ac4b47");
  }
  function sparkle(c, x, y, col, size = 1) {
    rect(c, x - size, y, size * 2 + 1, 1, col);
    rect(c, x, y - size, 1, size * 2 + 1, col);
  }
  function arc(c, p1, p2, z, evidence) {
    const x1 = p1[0],
      y1 = p1[1] - 14,
      x2 = p2[0],
      y2 = p2[1] - 14;
    const mx = (x2 + x1) / 2 + (Math.abs(x2 - x1) < 60 ? 55 : 0),
      my = (y1 + y2) / 2 - 65;
    c.save();
    c.setLineDash([4, 4]);
    c.lineDashOffset = -Math.round(z * 24);
    for (const [w, color] of [
      [3, "#21304d9e"],
      [1.25, evidence ? "#d4faff" : "#ffe6a6"],
    ]) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(mx, my, x2, y2);
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke();
    }
    const f = 1 - z;
    mail(
      c,
      x1 * f * f + 2 * mx * f * z + x2 * z * z,
      y1 * f * f + 2 * my * f * z + y2 * z * z,
      1,
      evidence,
    );
    c.restore();
  }
  function secondBoat(c, t) {
    const x = Math.round(380 + 48 * Math.sin(0.075 * t)),
      y = 286 + Math.round(Math.sin(t * 1.5));
    rect(c, x - 17, y + 3, 37, 1, "#b0e1d7");
    for (let i = 0; i < 4; i++)
      rect(
        c,
        x - 13 + i,
        y + i - 1,
        28 - i * 2,
        1,
        i === 2 ? "#69bbcc" : "#283c59",
      );
    rect(c, x - 9, y - 8, 17, 7, ink);
    rect(c, x - 8, y - 7, 15, 5, cream);
    rect(c, x - 10, y - 9, 19, 2, "#504980");
    for (let k = -7; k < 6; k += 4) rect(c, x + k, y - 6, 3, 3, "#4b809b");
    rect(c, x - 2, y - 13, 6, 4, ink);
    rect(c, x - 1, y - 12, 4, 3, "#ecd48a");
    rect(c, x + 7, y - 16, 1, 7, ink);
    rect(c, x + 8, y - 16, 6, 4, "#8d73bd");
    rect(c, x + 8, y - 16, 5, 1, "#ddabef");
  }
  function sky(c, t, d, night) {
    if (d === 1 && !night) {
      c.save();
      c.globalAlpha = 0.22;
      for (let j = 0; j < 5; j++) {
        const x = ((t * 8 + j * 157) % 740) - 118,
          y = 30 + ((j * 47) % 220);
        for (let z = 0; z < 8; z++)
          rect(c, x + z * 4, y + z * 2, 50 + 20 * (z % 3), 2, "#f5ffe3");
      }
      c.restore();
    }
    for (let j = 0; j < 4; j++) {
      const x = Math.round((t * 9 + j * 89 + 135) % 600) - 40,
        y = Math.round(11 + 3 * Math.sin(t * 0.64 + j * 2) + j * 3);
      const dy = Math.sin(t * 5 + j) > 0.25 ? 1 : -1;
      rect(c, x, y, 4, 2, "#e9f4df");
      rect(c, x + 1, y + 1, 3, 1, "#6a9db6");
      rect(c, x - 1, y + dy, 2, 1, "#e9f4df");
      rect(c, x + 4, y + dy, 3, 1, "#e9f4df");
    }
  }
  function pennants(c, t) {
    for (const [l, r, y] of [
      [35, 128, 92],
      [363, 451, 92],
      [19, 110, 199],
      [374, 456, 199],
    ]) {
      for (let x = l; x < r; x += 1) {
        const dd = Math.round(6 * Math.sin(((x - l) / (r - l)) * Math.PI));
        rect(c, x, y + dd, 1, 1, "#53463e");
        if ((x - l) % 13 === 6)
          for (let dy = 0; dy < 5; dy++)
            rect(
              c,
              x - (2 - (dy >> 1)) + Math.round(dy * 0.2 * Math.sin(t * 3 + x)),
              y + dd + dy + 1,
              5 - 2 * (dy >> 1),
              1,
              ["#e75c4f", "#ffd05f", "#27938b", "#faf3d7"][
                Math.floor((x - l) / 13) % 4
              ],
            );
      }
    }
  }
  function festival(c, time, lights, night, win) {
    const start = 111;
    for (let k = 0; k < 16; k++) {
      const x = start + k * 18,
        y = 246 + Math.round(6 * Math.sin((Math.PI * k) / 5));
      if (k < 15)
        for (let j = 0; j < 18; j++)
          rect(
            c,
            x + j,
            246 + Math.round(6 * Math.sin((Math.PI * (k + j / 18)) / 5)),
            1,
            1,
            "#564459",
          );
      if (k < lights) {
        bulb(c, x, y + 4, true, time);
        if (night)
          for (let h = 0; h < 4; h++)
            rect(
              c,
              x + Math.sin(time * h + k) * 4,
              265 + 4 * h,
              3 + h,
              1,
              "#ffc35b8f",
            );
      } else rect(c, x - 1, y, 3, 4, "#524564");
    }
    for (let k = 16; k < lights && k < 50; k++) {
      const row = Math.floor((k - 16) / 17),
        i = (k - 16) % 17;
      bulb(
        c,
        32 + i * 27,
        18 + row * 18 + Math.round(Math.sin(i * 0.7) * 5),
        true,
        time,
      );
    }
    if (night) {
      for (const [x, y] of [
        [35, 111],
        [128, 111],
        [194, 111],
        [298, 111],
        [363, 111],
        [451, 111],
        [19, 217],
        [110, 217],
        [196, 217],
        [285, 217],
        [374, 217],
        [456, 217],
      ]) {
        glow(c, x, y - 16, 19, 0.75);
        rect(c, x - 2, y - 19, 4, 4, "#ffed99");
      }
      for (const [x, y] of [
        [60, 81],
        [93, 81],
        [224, 81],
        [267, 81],
        [398, 79],
        [432, 79],
        [55, 196],
        [83, 196],
        [218, 193],
        [392, 196],
        [430, 196],
      ]) {
        glow(c, x, y, 18, 0.5);
      }
      for (let j = 0; j < 32; j++) {
        const glowPhase = Math.sin(time * 1.5 + j * 17);
        if (glowPhase > 0)
          rect(
            c,
            ((j * 141 + time * 1.5) % 475) + 10,
            32 + ((j * 37) % 200) + 4 * Math.sin(j + time),
            glowPhase > 0.87 ? 2 : 1,
            1,
            "#ffe08f",
          );
      }
      if (win)
        for (let i = 0; i < 4; i++) {
          const t = (time * 0.63 + i * 0.43) % 1;
          if (t > 0.69) continue;
          const r = 27 * (1 - (1 - t * 1.35) ** 2),
            x = 78 + 104 * i;
          for (let j = 0; j < 16; j++) {
            const a = (j * tau) / 16;
            sparkle(
              c,
              x + (j % 2 ? 0.8 : 1) * r * Math.cos(a),
              43 + r * Math.sin(a) + 25 * t * t,
              ["#ffd869", "#ffa6a6", "#acfcdd", "#e7bdff"][i],
              t < 0.49 ? 1 : 0,
            );
          }
        }
    }
  }
  function paint(c, bg, opt) {
    const {
      t = 0,
      day = 0,
      night = false,
      lights = 0,
      focus = -1,
      holding = [],
      actions = [],
      win = false,
      quiet = false,
      flight = null,
      avatar = null,
    } = opt;
    c.imageSmoothingEnabled = false;
    c.drawImage(bg, 0, 0);
    TownArt.drawWater(c, t);
    secondBoat(c, t);
    pennants(c, t);
    if (day === 1) rect(c, 0, 0, W, H, "#bcddf456");
    if (day === 2 && !night) rect(c, 0, 0, W, H, "#f1995733");
    if (night) rect(c, 0, 0, W, H, day === 3 ? "#10194a9e" : "#25194a91");
    sky(c, t, day, night);
    festival(c, t, lights, night, win);
    for (let j = 0; j < 8; j++) {
      const z = (t * 1.08 + j * 0.13) % 1;
      rect(
        c,
        246 + 12 * (j % 2 ? 1 : -1) * z,
        120 - 25 * z + 38 * z * z,
        1,
        2,
        night ? "#87cdd4" : "#f0fcfb",
      );
    }
    const positions =
      opt.positions ||
      homes.map((p, i) => location(i, t, day, actions[i], quiet || night));
    // Separate foot traffic when two routes share a waypoint.
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < i; j++) {
        if (distance(positions[i], positions[j]) < 19) {
          positions[i][1] += i % 2 ? 10 : -10;
          positions[i][0] += i < 3 ? -9 : 9;
        }
      }
    const order = positions
      .map((p, i) => [p, i])
      .sort((a, b) => a[0][1] - b[0][1]);
    for (const [p, i] of order) {
      const [x, y, dir, moving] = p;
      if (holding[i]) glow(c, x, y - 10, 18, 0.84);
      if (focus === i) {
        c.beginPath();
        c.ellipse(Math.round(x), Math.round(y), 14, 5, 0, 0, tau);
        c.fillStyle = "#fff8cc60";
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = 2.5;
        c.stroke();
        c.strokeStyle = "#ffed9c";
        c.lineWidth = 1.3;
        c.stroke();
      }
      TownArt.actor(c, i, x, y, moving ? Math.floor(t * 6) : 0, 1, dir);
      if (holding[i]) mail(c, x + 8, y - 9, 0.58, true);
      if (focus === i) {
        const yy = Math.round(y - 33 + Math.sin(t * 4));
        for (let q = 0; q < 4; q++)
          rect(c, x - 4 + q, yy + q, 9 - q * 2, 1, "#fff9a4");
      }
    }
    if (flight) {
      const seq = flight.list.filter((a) => a.to !== "-");
      if (seq.length) {
        const k =
          flight.single < 0 ? Math.floor(t * 0.7) % seq.length : flight.single;
        const a = seq[k % seq.length];
        arc(
          c,
          positions[a.from],
          positions[TownArt.ids.indexOf(a.to)],
          quiet ? 0.5 : (t * 0.7) % 1,
          a.job === "copy",
        );
      }
    }
    if (avatar) bird(c, avatar.x, avatar.y, t, avatar.facing, avatar.flying);
    return positions;
  }
  return {
    W,
    H,
    homes,
    roads,
    waypoints,
    path,
    stroll,
    location,
    paint,
    bird,
    bulb,
    mail,
    arc,
    glow,
    sparkle,
    rect,
    distance,
  };
})();
if (typeof module !== "undefined") module.exports = HarborScene;
