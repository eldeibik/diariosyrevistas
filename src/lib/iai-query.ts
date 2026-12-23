import { getIaiByPi, iaiTitles } from "@/data/iai";
import type { IaiHit } from "@/lib/iai-search";

const RSS = "https://digital.iai.spk-berlin.de/viewer/api/v1/records/rss/channel.json";
const ALL_PI = iaiTitles.map((title) => title.pi).join(" ");
const parents = new Map<string, string | null>();

const AMP = "\u0026amp;";
const QUOT = "\u0026quot;";
const APOS = "\u0026apos;";
const LT = "\u0026lt;";
const GT = "\u0026gt;";
const NUM_APOS = "\u0026#39;";

export function phraseOf(q: string): string {
  return q
    .replace(/["“”«»\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function decode(text: string): string {
  return text
    .replaceAll(AMP, "\u0026")
    .replaceAll(QUOT, '"')
    .replaceAll(NUM_APOS, "'")
    .replaceAll(APOS, "'")
    .replaceAll(LT, "<")
    .replaceAll(GT, ">");
}

function authorOf(value: unknown): string {
  if (typeof value === "string") return decode(value).trim();
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item === "string")
      .map((item) => decode(item))
      .join(", ");
  }
  return "";
}

export function parseIaiItem(raw: unknown): IaiHit | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as { title?: unknown; link?: unknown; creator?: unknown; description?: { image?: unknown } };
  const link = typeof item.link === "string" ? item.link : "";
  if (!link.startsWith("https://digital.iai.spk-berlin.de/")) return null;
  const title = typeof item.title === "string" ? decode(item.title).replace(/\s+/g, " ").trim() : "";
  const cut = title.indexOf(";");
  const issue = (cut === -1 ? title : title.slice(0, cut)).trim().replace("=", " = ");
  const article = cut === -1 ? "" : title.slice(cut + 1).trim();
  const image = typeof item.description?.image === "string" ? item.description.image : "";
  const page = /\/viewer\/image\/[^/]+\/(\d+)\//.exec(link)?.[1] ?? "";
  return { magazine: "IAI", slug: "", issue, article, author: authorOf(item.creator), image, link, page };
}

function recordId(link: string): string {
  return /\/viewer\/image\/([^/]+)\//.exec(link)?.[1] ?? "";
}

async function parentOf(id: string, signal: AbortSignal): Promise<string | null> {
  if (parents.has(id)) return parents.get(id) ?? null;
  const response = await fetch(
    `https://digital.iai.spk-berlin.de/viewer/api/v1/records/${encodeURIComponent(id)}/manifest/`,
    { signal, headers: { Accept: "application/json" } },
  );
  if (!response.ok || !response.body) {
    if (!signal.aborted) parents.set(id, null);
    return null;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let pi: string | null = null;
  try {
    while (text.length < 65536) {
      const step = await reader.read();
      if (step.done) break;
      text += decoder.decode(step.value, { stream: true });
      const found =
        /"within"\s*:\s*"https:\/\/digital\.iai\.spk-berlin\.de\/viewer\/api\/v1\/records\/([0-9A-Za-z]+)\/manifest/.exec(
          text,
        );
      if (found) {
        pi = found[1];
        break;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  parents.set(id, pi);
  return pi;
}

async function nameHits(items: IaiHit[], signal: AbortSignal, scoped?: string) {
  if (scoped) {
    const title = getIaiByPi(scoped);
    for (const item of items) {
      item.magazine = title?.titulo || "IAI";
      item.slug = title?.slug || "";
    }
    return;
  }
  const ids = [...new Set(items.map((item) => recordId(item.link)).filter(Boolean))];
  for (let index = 0; index < ids.length; index += 6) {
    if (signal.aborted) break;
    await Promise.all(
      ids.slice(index, index + 6).map(async (id) => {
        try {
          await parentOf(id, signal);
        } catch {
          if (!parents.has(id) && !signal.aborted) parents.set(id, null);
        }
      }),
    );
  }
  for (const item of items) {
    const pi = parents.get(recordId(item.link));
    const title = pi ? getIaiByPi(pi) : undefined;
    item.magazine = title?.titulo || "IAI";
    item.slug = title?.slug || "";
  }
}

export async function searchIaiDirect(q: string, pi: string, signal: AbortSignal): Promise<IaiHit[]> {
  const phrase = phraseOf(q);
  if (phrase.length < 2) return [];
  const scope = pi.trim();
  if (scope && !getIaiByPi(scope)) return [];
  const query = `+"${phrase}" +PI_ANCHOR:(${scope || ALL_PI})`;
  const response = await fetch(`${RSS}?query=${encodeURIComponent(query)}&max=50`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`IAI ${response.status}`);
  const data = (await response.json()) as { items?: unknown };
  if (!Array.isArray(data.items)) throw new Error("IAI sin items");
  const items = data.items.map(parseIaiItem).filter((item): item is IaiHit => item !== null);
  try {
    await nameHits(items, signal, scope || undefined);
  } catch {
    // The pages are already here. A missing magazine name is not a failed search.
  }
  return items;
}
