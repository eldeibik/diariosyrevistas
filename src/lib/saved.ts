export type SavedIssue = {
  id: string;
  title: string;
  slug: string;
  pubName: string;
  image?: string;
  href?: string;
};

const KEY = "kiosco-guardados";
export const SAVED_EVENT = "kiosco-saved";

export function readSaved(): SavedIssue[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedIssue[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.id === "string").slice(0, 200);
  } catch {
    return [];
  }
}

export function isSaved(id: string): boolean {
  return readSaved().some((item) => item.id === id);
}

export function toggleSaved(item: SavedIssue): SavedIssue[] {
  const current = readSaved();
  const next = current.some((entry) => entry.id === item.id)
    ? current.filter((entry) => entry.id !== item.id)
    : [item, ...current].slice(0, 200);
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(SAVED_EVENT));
  return next;
}
