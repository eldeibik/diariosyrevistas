import pack from "@/data/grafico-pack.json";
import { searchParts, type Issue } from "@/lib/archive";
import type { FtsRow } from "@/lib/sorted-fts";

const ITEM = "result_202611";

type PackFile = {
  issues: [string, number, string][];
  postings: Record<string, number[]>;
};

const data = pack as unknown as PackFile;
const textCache = new Map<string, string>();

function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function wordsOf(clause: string): { words: string[]; phrases: string[] } {
  const parts = searchParts(clause);
  const phrases = parts.phrases
    .map((phrase) => fold(phrase).replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim())
    .filter((phrase) => phrase.length >= 3);
  const words = [...parts.words.map(fold), ...phrases.flatMap((phrase) => phrase.split(" "))]
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter((word) => word.length >= 3 && word.length <= 24);
  return { words: [...new Set(words)], phrases };
}

function intersect(words: string[]): number[] {
  const known = words.filter((word) => data.postings[word]);
  if (!known.length || known.length !== words.length) return [];
  let current = data.postings[known[0]];
  for (const word of known.slice(1)) {
    const set = new Set(data.postings[word]);
    current = current.filter((index) => set.has(index));
    if (!current.length) return [];
  }
  return current;
}

function pdfUrl(stem: string): string {
  const path = stem.split("/").map((part) => encodeURIComponent(part)).join("/");
  return `https://archive.org/download/${ITEM}/${path}.pdf`;
}

function stemFromPdf(pdf: string): string {
  const match = /^https:\/\/archive\.org\/download\/result_202611\/(.+)\.pdf$/i.exec(pdf);
  if (!match) return "";
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return "";
  }
}

function rowFrom(index: number, score: number): FtsRow {
  const [stem, number, date] = data.issues[index];
  const [year, month, day] = date.split("-").map(Number);
  const id = `pdf:611:${number}`;
  return {
    id,
    score,
    stamp: year * 10000 + month * 100 + day,
    issue: {
      id,
      title: `Nº ${number}`,
      date,
      collections: [],
      pdf: pdfUrl(stem),
      pubSlug: "el-grafico",
      pubName: "El Gráfico",
    },
  };
}

function remember(stem: string, text: string) {
  textCache.delete(stem);
  textCache.set(stem, text);
  while (textCache.size > 96) {
    const oldest = textCache.keys().next().value;
    if (!oldest) break;
    textCache.delete(oldest);
  }
}

async function rawText(stem: string, timeoutMs = 20000): Promise<string> {
  const saved = textCache.get(stem);
  if (saved != null) return saved;
  const path = `${stem.split("/").map((part) => encodeURIComponent(part)).join("/")}_djvu.txt`;
  try {
    const response = await fetch(`https://archive.org/download/${ITEM}/${path}`, {
      headers: { "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
      signal: AbortSignal.timeout(timeoutMs),
      });
    const text = response.ok ? await response.text() : "";
    // Don't remember failures/timeouts as empty text.
    if (response.ok) remember(stem, text);
    return text;
  } catch {
    return "";
  }
}

function flat(text: string): string {
  return fold(text).replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ");
}

async function filterPhrases(indexes: number[], phrases: string[]): Promise<number[]> {
  const kept: number[] = [];
  const deadline = Date.now() + 6000;
  let cursor = 0;
  const workers = Array.from({ length: Math.min(8, indexes.length) }, async () => {
    while (cursor < indexes.length) {
      const index = indexes[cursor];
      cursor += 1;
      if (Date.now() > deadline) {
        kept.push(index);
        continue;
      }
      const text = flat(await rawText(data.issues[index][0], 4000));
      if (!text || phrases.every((phrase) => text.includes(phrase))) kept.push(index);
    }
  });
  if (indexes.length) await Promise.all(workers);
  return kept;
}

const ACCENT: Record<string, string> = {
  a: "aáàäâ",
  e: "eéèëê",
  i: "iíìïî",
  o: "oóòöô",
  u: "uúùüû",
  n: "nñ",
};

function pattern(value: string): string {
  return fold(value)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/[aeioun]/g, (letter) => `[${ACCENT[letter]}]`)
    .replace(/ +/g, "\\s+");
}

function excerptOf(text: string, needles: string[]): string | undefined {
  const body = text.replace(/\s+/g, " ").trim();
  if (!body || !needles.length) return undefined;
  const re = new RegExp(needles.map((needle) => pattern(needle)).join("|"), "i");
  const match = re.exec(body);
  if (!match || match.index == null) return undefined;
  const start = Math.max(0, match.index - 90);
  const end = Math.min(body.length, match.index + match[0].length + 140);
  const slice = body.slice(start, end).replace(new RegExp(re.source, "gi"), "{{{$&}}}");
  return `${start > 0 ? "…" : ""}${slice}${end < body.length ? "…" : ""}`;
}

export async function packRows(clause: string): Promise<FtsRow[]> {
  const { words, phrases } = wordsOf(clause);
  if (!words.length) return [];
  let indexes = intersect(words);
  if (!indexes.length) return [];
  if (phrases.length && indexes.length <= 40) indexes = await filterPhrases(indexes, phrases);
  return indexes.map((index) => rowFrom(index, words.length));
}

// Excerpts are optional: never let slow archive.org downloads hold the results page.
const EXCERPT_BUDGET_MS = 1500;
const EXCERPT_TIMEOUT_MS = 1500;

export async function fillPackExcerpts(items: Issue[], clause: string): Promise<Issue[]> {
  const { words, phrases } = wordsOf(clause);
  const needles = [...phrases, ...words];
  if (!needles.length) return items;
  const out = items.slice();
  const deadline = Date.now() + EXCERPT_BUDGET_MS;
  let cursor = 0;
  const workers = Array.from({ length: Math.min(6, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      const issue = items[index];
      if (Date.now() > deadline) continue;
      if (!issue?.pdf?.includes(`/${ITEM}/`) || issue.excerpt) continue;
      const stem = stemFromPdf(issue.pdf);
      if (!stem) continue;
      if (Date.now() > deadline) continue;
      const excerpt = excerptOf(await rawText(stem, EXCERPT_TIMEOUT_MS), needles);
      if (excerpt) out[index] = { ...issue, excerpt };
    }
  });
  if (items.length) await Promise.all(workers);
  return out;
}
