import type { WallpaperAttribution, WallpaperItem } from "@/wallpaper/types";

type UnsplashCacheRecord = {
  fetchedAt: number;
  query: string;
  orientation: "landscape" | "portrait" | "squarish";
  src: string;
  attribution: WallpaperAttribution;
};

const KEY = "unsplash_cache_v1";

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

export async function loadUnsplashCache(params: {
  query: string;
  orientation: "landscape" | "portrait" | "squarish";
}): Promise<UnsplashCacheRecord | null> {
  const record = hasChromeLocal()
    ? await getFromChrome<UnsplashCacheRecord>(KEY)
    : getFromLocalStorage<UnsplashCacheRecord>(KEY);

  if (!record || typeof record !== "object") return null;
  if (record.query !== params.query) return null;
  if (record.orientation !== params.orientation) return null;
  if (!record.src || !record.attribution) return null;
  if (typeof record.fetchedAt !== "number" || !Number.isFinite(record.fetchedAt)) return null;
  return record;
}

export async function saveUnsplashCache(record: UnsplashCacheRecord): Promise<void> {
  if (hasChromeLocal()) {
    await setInChrome(KEY, record);
    return;
  }
  setInLocalStorage(KEY, record);
}

export function cacheToResolved(cache: UnsplashCacheRecord, durationMs: number): {
  item: WallpaperItem;
  attribution: WallpaperAttribution;
} {
  return {
    item: {
      type: "image",
      src: cache.src,
      duration: durationMs
    },
    attribution: cache.attribution
  };
}

