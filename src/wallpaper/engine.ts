import type { WallpaperItem } from "@/wallpaper/types";

export type WallpaperEngineConfig = {
  playlistPath: string;
};

function isHttpUrl(src: string): boolean {
  return /^https?:\/\//i.test(src);
}

function isFileUrl(src: string): boolean {
  return /^file:\/\//i.test(src);
}

function isBlobUrl(src: string): boolean {
  return /^blob:\/\//i.test(src);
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
  if (isHttpUrl(src) || isFileUrl(src) || isBlobUrl(src)) return src;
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
    if ((type !== "image" && type !== "video") || typeof src !== "string") continue;
    const d = typeof duration === "number" && Number.isFinite(duration) ? duration : 45000;
    const clamped = Math.max(2000, d);
    if (type === "image") {
      items.push({ type, src, duration: clamped });
      continue;
    }

    const poster = typeof r.poster === "string" ? r.poster : undefined;
    items.push({ type, src, duration: clamped, poster });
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

  if (item.type === "video") {
    await new Promise<void>((resolve) => {
      const video = document.createElement("video");
      const done = () => resolve();
      // Autoplay isn't necessary for preloading, and can be blocked.
      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;
      video.onloadeddata = done;
      video.onloadedmetadata = done;
      video.onerror = done;
      video.src = src;
      try {
        video.load();
      } catch {
        // ignore
      }
      window.setTimeout(done, timeoutMs);
    });
    return;
  }

  await new Promise<void>((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = done;
    img.onerror = done;
    img.src = src;
    window.setTimeout(done, timeoutMs);
  });
}
