import type { WallpaperItem } from "@/wallpaper/types";

function fileUrlForAbsolutePath(absPath: string): string {
  const u = new URL("file:///");
  u.pathname = absPath;
  return u.toString();
}

function dirname(path: string): string {
  const s = path.replace(/\/+$/, "");
  const idx = s.lastIndexOf("/");
  if (idx <= 0) return "/";
  return s.slice(0, idx);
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

function parsePlistStrings(xmlText: string): string[] {
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const strings = Array.from(doc.getElementsByTagName("string"));
  return strings.map((n) => (n.textContent ?? "").trim()).filter(Boolean);
}

function parseMadesktopThumbnailPath(xmlText: string): string | null {
  // .madesktop is a plist dict; we want thumbnailPath's string value.
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const keys = Array.from(doc.getElementsByTagName("key"));
  for (const k of keys) {
    if ((k.textContent ?? "").trim() !== "thumbnailPath") continue;
    let n: Element | null = k;
    while (n && (n = n.nextElementSibling)) {
      if (n.tagName === "string") return (n.textContent ?? "").trim() || null;
      // Skip over whitespace/other nodes until the value.
    }
  }
  return null;
}

function isImageLeaf(name: string): boolean {
  return /\.(heic|jpg|jpeg|png)$/i.test(name);
}

export async function loadMacDesktopPicturesPlaylist(opts: {
  orderedPlistFile: string;
  durationMs: number;
  shuffle?: boolean;
}): Promise<WallpaperItem[]> {
  const orderedPlistFile = opts.orderedPlistFile.trim();
  const durationMs = Math.max(2000, opts.durationMs);
  const baseDir = dirname(orderedPlistFile);
  const orderedUrl = orderedPlistFile.startsWith("file://")
    ? orderedPlistFile
    : orderedPlistFile.startsWith("/")
      ? fileUrlForAbsolutePath(orderedPlistFile)
      : orderedPlistFile;

  const orderedRes = await fetch(orderedUrl, { cache: "no-cache" });
  if (!orderedRes.ok) throw new Error(`Failed to load ordered pictures plist: ${orderedRes.status}`);
  const orderedText = await orderedRes.text();
  const entries = parsePlistStrings(orderedText);

  const items: WallpaperItem[] = [];
  for (const entry of entries) {
    if (isImageLeaf(entry)) {
      items.push({ type: "image", src: fileUrlForAbsolutePath(joinPath(baseDir, entry)), duration: durationMs });
      continue;
    }

    if (/\.madesktop$/i.test(entry)) {
      const abs = joinPath(baseDir, entry);
      const url = fileUrlForAbsolutePath(abs);
      try {
        const res = await fetch(url, { cache: "no-cache" });
        if (!res.ok) continue;
        const text = await res.text();
        const thumb = parseMadesktopThumbnailPath(text);
        if (!thumb) continue;
        const src = thumb.startsWith("/")
          ? fileUrlForAbsolutePath(thumb)
          : fileUrlForAbsolutePath(joinPath(baseDir, thumb));
        items.push({ type: "image", src, duration: durationMs });
      } catch {
        // ignore
      }
    }
  }

  if (opts.shuffle ?? true) shuffleInPlace(items);
  return items;
}

