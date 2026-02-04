import type { WallpaperItem } from "@/wallpaper/types";

export type WallpaperEngineConfig = {
  playlistPath: string;
};

function isHttpUrl(src: string): boolean {
  return /^https?:\/\//i.test(src);
}

function extensionUrl(path: string): string {
  try {
    if (typeof chrome !== "undefined" && chrome.runtime?.getURL) return chrome.runtime.getURL(path);
  } catch {
    // ignore
  }
  return new URL(path, window.location.origin).toString();
}

export function resolveWallpaperSrc(src: string): string {
  if (isHttpUrl(src)) return src;
  return extensionUrl(src.replace(/^\/+/, ""));
}

export async function loadWallpaperPlaylist(path: string): Promise<WallpaperItem[]> {
  const url = extensionUrl(path.replace(/^\/+/, ""));
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Failed to load wallpapers: ${res.status}`);
  const json = (await res.json()) as unknown;
  if (!Array.isArray(json)) return [];

  const items: WallpaperItem[] = [];
  for (const raw of json) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const type = r.type;
    const src = r.src;
    const duration = r.duration;
    if (type !== "image" || typeof src !== "string") continue;
    const d = typeof duration === "number" && Number.isFinite(duration) ? duration : 45000;
    items.push({ type, src, duration: Math.max(2000, d) });
  }
  return items;
}

export function createEngineConfig(overrides?: Partial<WallpaperEngineConfig>): WallpaperEngineConfig {
  return {
    playlistPath: "wallpapers.json",
    ...overrides
  };
}

export async function preloadWallpaper(item: WallpaperItem, timeoutMs = 6000): Promise<void> {
  const src = resolveWallpaperSrc(item.src);
  await new Promise<void>((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = done;
    img.onerror = done;
    img.src = src;
    window.setTimeout(done, timeoutMs);
  });
}
