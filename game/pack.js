// Export the bundled public recordings only. No access to browser storage or disk.
const TownPack = (() => {
  "use strict";
  const enc = new TextEncoder();
  const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
    return n >>> 0;
  });
  function crc32(bytes) {
    let n = 0xffffffff;
    for (const v of bytes) n = (n >>> 8) ^ crcTable[(n ^ v) & 255];
    return (n ^ 0xffffffff) >>> 0;
  }
  // Standard ZIP32 store records. Fixed time keeps the download reproducible.
  function zip(files) {
    const local = [],
      directory = [];
    let offset = 0,
      length = 0;
    const count = Object.keys(files).length;
    if (count > 65535) throw Error("Too many entries.");
    for (const [key, value] of Object.entries(files)) {
      if (
        !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*(?:\.[a-zA-Z0-9_-]+)*$/.test(key)
      )
        throw Error("Invalid archive path.");
      const name = enc.encode(key),
        body = enc.encode(value),
        sum = crc32(body);
      const header = new Uint8Array(30),
        h = new DataView(header.buffer);
      h.setUint32(0, 0x04034b50, true);
      h.setUint16(4, 20, true);
      h.setUint16(6, 0x800, true);
      h.setUint16(12, 33, true);
      h.setUint32(14, sum, true);
      h.setUint32(18, body.length, true);
      h.setUint32(22, body.length, true);
      h.setUint16(26, name.length, true);
      const entry = new Uint8Array(46),
        d = new DataView(entry.buffer);
      d.setUint32(0, 0x02014b50, true);
      d.setUint16(4, 20, true);
      entry.set(header.subarray(4), 6);
      d.setUint32(42, offset, true);
      local.push(header, name, body);
      directory.push(entry, name);
      offset += header.length + name.length + body.length;
      length += entry.length + name.length;
      if (offset + length > 0xffffffff || name.length > 65535)
        throw Error("Too large for ZIP32.");
    }
    const tail = new Uint8Array(22),
      end = new DataView(tail.buffer);
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, count, true);
    end.setUint16(10, count, true);
    end.setUint32(12, length, true);
    end.setUint32(16, offset, true);
    const out = new Uint8Array(offset + length + 22);
    let at = 0;
    for (const buf of [...local, ...directory, tail]) {
      out.set(buf, at);
      at += buf.length;
    }
    return out;
  }
  function pack(data, lib, days, cuts) {
    const pretty = (obj) => JSON.stringify(obj, null, 2) + "\n";
    const rows = [
      "run,day,first_turn,last_turn,turns,spoken,unheard,letters,all_together,prop_changes,screenings",
    ];
    const files = {
      "README.txt": data.pack.readme,
      LICENSE: data.pack.license,
      "replay_report.py": data.pack.reader,
      "turns.jsonl": lib.jsonl(),
      "playlist.json": pretty(data.clips),
      "takes.json": pretty(
        Object.fromEntries(
          lib.keys.map((k) => {
            const { name, summary, frames, ...manifest } = lib.takes[k];
            return [k, manifest];
          }),
        ),
      ),
    };
    for (const run of lib.keys) {
      files["saves/" + run + ".json"] = pretty(lib.save(run));
      for (const d of days.calendar(lib.runs[run])) {
        rows.push(
          [
            run,
            d.day,
            d.turns[0],
            d.turns.at(-1),
            d.turns.length,
            d.spoken,
            d.misses.length,
            d.letters,
            d.gatherings.length,
            d.props.length,
            d.screenings.length,
          ].join(","),
        );
      }
    }
    files["days.csv"] = rows.join("\r\n") + "\r\n";
    for (const clip of data.clips) {
      for (const lang of ["zh", "en"])
        files["subtitles/" + clip.slug + "." + lang + ".srt"] = cuts.srt(
          clip,
          data,
          lib,
          lang === "zh",
        );
    }
    return zip(files);
  }
  return { zip, pack };
})();
if (typeof module !== "undefined") module.exports = TownPack;
