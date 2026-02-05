import type { WallpaperAttribution, WallpaperItem } from "@/wallpaper/types";

type UnsplashPhoto = {
  id: string;
  description?: string | null;
  alt_description?: string | null;
  links: { html: string; download_location: string };
  urls: { raw: string; full: string; regular: string; small: string };
  user: { name: string; links: { html: string } };
  location?: {
    name?: string | null;
    city?: string | null;
    country?: string | null;
  } | null;
};

function getAccessKey(): string {
  return (import.meta as any).env?.VITE_UNSPLASH_ACCESS_KEY ?? "";
}

export function isUnsplashConfigured(): boolean {
  return Boolean(getAccessKey());
}

function withUtm(url: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", "chrome_home");
  u.searchParams.set("utm_medium", "referral");
  return u.toString();
}

function buildImageUrl(photo: UnsplashPhoto): string {
  const u = new URL(photo.urls.raw);
  u.searchParams.set("auto", "format");
  u.searchParams.set("fit", "crop");
  u.searchParams.set("q", "100");
  u.searchParams.set("w", "3024");
  return u.toString();
}

export async function fetchUnsplashRandomImage(params: {
  query: string;
  orientation: "landscape" | "portrait" | "squarish";
  durationMs: number;
}): Promise<{ item: WallpaperItem; attribution: WallpaperAttribution } | null> {
  const key = getAccessKey();
  if (!key) return null;

  const url = new URL("https://api.unsplash.com/photos/random");
  url.searchParams.set("query", params.query || "wallpaper");
  url.searchParams.set("orientation", params.orientation);
  url.searchParams.set("content_filter", "high");

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Client-ID ${key}`,
      "Accept-Version": "v1"
    }
  });
  if (!res.ok) return null;

  const photo = (await res.json()) as UnsplashPhoto;
  if (!photo?.urls?.raw || !photo?.user?.name) return null;

  // Trigger download tracking (recommended by Unsplash guidelines).
  try {
    const dl = new URL(photo.links.download_location);
    dl.searchParams.set("client_id", key);
    void fetch(dl.toString()).catch(() => {});
  } catch {
    // ignore
  }

  const imageUrl = buildImageUrl(photo);
  const description = (photo.description ?? photo.alt_description ?? "").trim();
  const locationName = (photo.location?.name ?? "").trim();
  const locationCity = (photo.location?.city ?? "").trim();
  const locationCountry = (photo.location?.country ?? "").trim();
  const attribution: WallpaperAttribution = {
    providerName: "Unsplash",
    photoUrl: withUtm(photo.links.html),
    authorName: photo.user.name,
    authorUrl: withUtm(photo.user.links.html),
    providerUrl: withUtm("https://unsplash.com"),
    description: description || undefined,
    locationName: locationName || undefined,
    locationCity: locationCity || undefined,
    locationCountry: locationCountry || undefined
  };

  const item: WallpaperItem = {
    type: "image",
    src: imageUrl,
    duration: Math.max(5000, params.durationMs)
  };

  return { item, attribution };
}
