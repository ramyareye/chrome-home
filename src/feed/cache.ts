import type { FeedRange, RepoItem } from "@/feed/types";

type FeedCacheRecord = {
  fetchedAt: number;
  language: string;
  range: FeedRange;
  items: RepoItem[];
};

const KEY = "feed_cache_v1";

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

export async function loadFeedCache(params: {
  language: string;
  range: FeedRange;
}): Promise<FeedCacheRecord | null> {
  const record = hasChromeLocal()
    ? await getFromChrome<FeedCacheRecord>(KEY)
    : getFromLocalStorage<FeedCacheRecord>(KEY);

  if (!record) return null;
  if (record.language !== params.language) return null;
  if (record.range !== params.range) return null;
  if (typeof record.fetchedAt !== "number") return null;
  if (!Array.isArray(record.items)) return null;
  return record;
}

export async function saveFeedCache(record: FeedCacheRecord): Promise<void> {
  if (hasChromeLocal()) {
    await setInChrome(KEY, record);
    return;
  }
  setInLocalStorage(KEY, record);
}
