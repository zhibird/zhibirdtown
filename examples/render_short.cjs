// Export a portrait cut from the public archive. No browser, API or private saves.
// node examples/render_short.cjs --clip song --out song.mp4
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { parseArgs } = require("node:util");
const portrait = require("../game/portrait.js");
const { library } = require("../game/demo.js");
const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function getClip(values) {
  const doc = read("demo.html");
  const data = JSON.parse(doc.split('id="archive">')[1].split("</script>")[0]);
  const lib = library(data);
  if (values.clip && values.mix) throw Error("Choose one of --clip or --mix.");
  const index = values.mix
    ? lib.edit(values.mix)
    : data.clips.findIndex((c) => c.slug === (values.clip || "song"));
  if (index < 0)
    throw Error(
      "Unknown cut. Use a slug from game/playlist.json or a valid mix.",
    );
  return { data, lib, clip: lib.clips[index] };
}
function loadCanvas() {
  try {
    return require("@napi-rs/canvas").createCanvas;
  } catch {
    throw Error("Install @napi-rs/canvas to use this optional exporter.");
  }
}
function prepare(values) {
  if (values.lang && !["zh", "en"].includes(values.lang))
    throw Error("Use --lang zh or en.");
  const inputs = getClip(values),
    create = loadCanvas();
  // Only evaluate the game's own drawing sources, never CLI input or recording text.
  const [art, scene, reel] = vm.runInNewContext(
    ["web/island.js", "game/scene.js", "game/reel.js"].map(read).join("\n") +
      "\n;[TownArt, HarborScene, HarborReel]",
  );
  const screen = create(portrait.width, portrait.height);
  const film = portrait.make({
    ...inputs,
    screen,
    create,
    art,
    scene,
    reel,
    zh: values.lang !== "en",
  });
  return { film, screen };
}
async function main() {
  const { values } = parseArgs({
    options: {
      clip: { type: "string" },
      mix: { type: "string" },
      out: { type: "string" },
      lang: { type: "string" },
      stills: { type: "string" },
    },
  });
  if (!!values.out === !!values.stills)
    throw Error("Supply --out FILE.mp4 or --stills NEW_FOLDER.");
  const { film, screen } = prepare(values);
  if (values.stills) {
    const out = path.resolve(values.stills);
    fs.mkdirSync(out);
    for (const [k, s] of film.shots.entries()) {
      film.paint(s.start + s.duration * 0.68);
      fs.writeFileSync(
        path.join(out, String(k + 1).padStart(2, "0") + ".png"),
        screen.toBuffer("image/png"),
        { flag: "wx" },
      );
    }
    fs.writeFileSync(
      path.join(out, "timeline.json"),
      JSON.stringify({ ms: film.ms, shots: film.shots }, null, 2) + "\n",
      { flag: "wx" },
    );
    return;
  }
  const file = path.resolve(values.out);
  if (!file.endsWith(".mp4") || fs.existsSync(file))
    throw Error("Choose a new .mp4 filename.");
  const fps = 20;
  const child = spawn(
    process.env.FFMPEG || "ffmpeg",
    [
      "-v",
      "error",
      "-n",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-s",
      portrait.width + "x" + portrait.height,
      "-framerate",
      String(fps),
      "-i",
      "pipe:0",
      "-an",
      "-c:v",
      "libx264",
      "-threads",
      "2",
      "-preset",
      "veryfast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      file,
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const finished = once(child, "close");
  finished.catch(() => {});
  child.stdin.on("error", () => {});
  try {
    await once(child, "spawn");
    for (let m = 0; m < film.ms; m += 1000 / fps) {
      film.paint(m);
      if (child.stdin.destroyed) throw Error("FFmpeg closed the input early.");
      if (!child.stdin.write(screen.data())) await once(child.stdin, "drain");
    }
  } finally {
    child.stdin.end();
  }
  const [code] = await finished;
  if (code !== 0) throw Error("Could not write the movie.");
  console.log("Saved", film.shots.length, "shots,", film.ms / 1000, "s.");
}
if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { getClip, prepare };
