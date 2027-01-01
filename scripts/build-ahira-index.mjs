import { pathToFileURL } from "node:url";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, openSync, closeSync, writeSync } from "node:fs";
import { join } from "node:path";

export function buildAhiraIndex(root, output) {
  const source = join(root, "src/data/ahira-text");
  const store = JSON.parse(readFileSync(join(root, "src/data/ahira-issues.json"), "utf8"));
  const mags = JSON.parse(readFileSync(join(root, "src/data/ahira-mags.json"), "utf8"));
  rmSync(output, { recursive: true, force: true });
  mkdirSync(join(output, "normalized"), { recursive: true });
  const fd = openSync(join(output, "normalized", "all.txt"), "w");
  
  const mapping = [];
  const slugs = [];
  if (existsSync(source)) {
    for (const mag of mags) {
      const slug = mag.slug;
      const dir = join(source, slug);
      if (slug === "panorama" || !existsSync(dir)) continue;
      const texts = new Map();
      for (const name of readdirSync(dir)) {
        const m = /^(\d+)\.txt$/.exec(name);
        if (!m) continue;
        const text = readFileSync(join(dir, name), "utf8");
        if (text.trim()) texts.set(Number(m[1]), text);
      }
      if (!texts.size) continue;
      slugs.push(slug);
      mkdirSync(join(output, "original", slug), { recursive: true });
      (store[slug] ?? []).forEach((row, index) => {
        const body = texts.get(index) || "";
        if (body) writeFileSync(join(output, "original", slug, `${index}.txt`), body);
        const title = (row.t || mag.name).trim();
        const hay = `${title}\n${row.d || ""}\n${row.s || ""}\n${body}`
          .normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
        const buf = Buffer.from(`${hay}\n`);
        let offset = 0;
        while (offset < buf.length) offset += writeSync(fd, buf, offset, buf.length - offset);
        mapping.push([slug, index]);
      });
    }
  }
  closeSync(fd);
  writeFileSync(join(output, "manifest.json"), JSON.stringify({ slugs, mapping }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildAhiraIndex(process.argv[2], process.argv[3]);
}
