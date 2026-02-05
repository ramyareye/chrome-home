import type { WallpaperItem } from "@/wallpaper/types";

type AerialEntries = {
  assets?: Array<Record<string, unknown>>;
};

function extensionUrl(path: string): string {
  try {
    if (typeof chrome !== "undefined" && chrome.runtime?.getURL) return chrome.runtime.getURL(path);
  } catch {
    // ignore
  }
  return new URL(path, window.location.origin).toString();
}

function fileUrlForAbsolutePath(absPath: string): string {
  // The URL constructor takes care of encoding spaces, etc.
  const u = new URL("file:///");
  u.pathname = absPath;
  return u.toString();
}

function joinPath(dir: string, leaf: string): string {
  const a = dir.replace(/\/+$/, "");
  const b = leaf.replace(/^\/+/, "");
  return `${a}/${b}`;
}

function shuffleInPlace<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

export async function loadAerialPlaylist(opts: {
  entriesPath?: string;
  entriesFile?: string;
  videoDirectory: string;
  durationMs: number;
}): Promise<WallpaperItem[]> {
  const { videoDirectory, durationMs } = opts;
  const entriesPath = opts.entriesPath ?? "aerial/entries.json";

  const tryFetchJson = async (url: string): Promise<AerialEntries> => {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Failed to load Aerial entries: ${res.status}`);
    return (await res.json()) as AerialEntries;
  };

  let entries: AerialEntries | null = null;
  if (opts.entriesFile) {
    const raw = opts.entriesFile.trim();
    const url = raw.startsWith("file://") ? raw : raw.startsWith("/") ? fileUrlForAbsolutePath(raw) : raw;
    try {
      entries = await tryFetchJson(url);
    } catch {
      entries = null;
    }
  }

  if (!entries) {
    const url = extensionUrl(entriesPath.replace(/^\/+/, ""));
    entries = await tryFetchJson(url);
  }

  const assets = Array.isArray(entries.assets) ? entries.assets : [];

  const items: WallpaperItem[] = [];
  for (const a of assets) {
    const id = typeof a.id === "string" ? a.id : null;
    if (!id) continue;

    // Follow Apple's intent when possible; fallback to including everything.
    const includeInShuffle = typeof a.includeInShuffle === "boolean" ? a.includeInShuffle : true;
    if (!includeInShuffle) continue;

    const abs = joinPath(videoDirectory, `${id}.mov`);
    items.push({ type: "video", src: fileUrlForAbsolutePath(abs), duration: Math.max(2000, durationMs) });
  }

  shuffleInPlace(items);
  return items;
}
