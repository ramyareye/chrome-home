import type { RepoItem } from "@/feed/types";

const KEY = "feed_read_v1";

function hasChromeLocal(): boolean {
  return (
    typeof chrome !== "undefined" &&
    typeof chrome.storage !== "undefined" &&
    typeof chrome.storage.local !== "undefined"
  );
}

function getFromChrome<T>(key: string): Promise<T | undefined> {
  return new Promise((resolve) => {
    chrome.storage.local.get([key], (result) => resolve(result[key] as T));
  });
}

function setInChrome<T>(key: string, value: T): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, () => resolve());
  });
}

function getFromLocalStorage<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function setInLocalStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export async function loadReadIds(): Promise<Set<number>> {
  const raw = hasChromeLocal()
    ? await getFromChrome<number[]>(KEY)
    : getFromLocalStorage<number[]>(KEY);
  if (!Array.isArray(raw)) return new Set();
  return new Set(raw.filter((id) => Number.isFinite(id)));
}

export async function saveReadIds(ids: Set<number>): Promise<void> {
  const payload = Array.from(ids);
  if (hasChromeLocal()) {
    await setInChrome(KEY, payload);
    return;
  }
  setInLocalStorage(KEY, payload);
}

export function filterUnreadItems(
  items: RepoItem[],
  readIds: Set<number>,
): RepoItem[] {
  if (readIds.size === 0) return items;
  return items.filter((item) => !readIds.has(item.id));
}
