import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Settings } from "@/lib/defaults";
import type { FeedRange, RepoItem } from "@/feed/types";
import { fetchTrendingRepos } from "@/feed/github";
import { loadFeedCache, saveFeedCache } from "@/feed/cache";
import { saveSettings } from "@/lib/storage";

const RANGE_LABEL: Record<FeedRange, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

const LANGUAGES = [
  "",
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "Swift",
  "Kotlin",
];

function formatNumber(n: number): string {
  try {
    return new Intl.NumberFormat(undefined, { notation: "compact" }).format(n);
  } catch {
    return String(n);
  }
}

function relativeDays(iso: string): string {
  const created = new Date(iso).getTime();
  if (!Number.isFinite(created)) return "";
  const days = Math.floor((Date.now() - created) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function prefetchAvatars(urls: string[], limit = 12): HTMLImageElement[] {
  const imgs: HTMLImageElement[] = [];
  for (const url of urls.slice(0, limit)) {
    if (!url) continue;
    const img = new Image();
    img.decoding = "async";
    img.loading = "eager";
    img.referrerPolicy = "no-referrer";
    img.src = url;
    imgs.push(img);
  }
  return imgs;
}

export default function FeedPanel({
  settings,
  githubToken,
}: {
  settings: Settings;
  githubToken: string;
}): React.JSX.Element | null {
  const [items, setItems] = useState<RepoItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [rateLimited, setRateLimited] = useState<boolean>(false);
  const avatarPrefetchRef = useRef<HTMLImageElement[]>([]);

  const perPage = Math.max(5, Math.min(20, settings.feedItems));
  const language = settings.feedLanguage;
  const range = settings.feedRange;

  const title = useMemo(() => {
    const lang = language ? language : "All Languages";
    return `${lang} · ${RANGE_LABEL[range]}`;
  }, [language, range]);

  useEffect(() => {
    if (!settings.feedEnabled) return;
    let cancelled = false;
    const maxAgeMs = 12 * 60 * 60 * 1000;

    void (async () => {
      setError("");
      setRateLimited(false);
      setLoading(true);
      try {
        const cached = await loadFeedCache({ language, range });
        if (!cancelled && cached?.items?.length) {
          setItems(cached.items.slice(0, perPage));
          const ageMs = Date.now() - cached.fetchedAt;
          if (ageMs < maxAgeMs) {
            setLoading(false);
            return;
          }
        }

        const fresh = await fetchTrendingRepos({
          language,
          range,
          perPage,
          token: githubToken,
        });
        if (cancelled) return;
        setItems(fresh);
        await saveFeedCache({
          fetchedAt: Date.now(),
          language,
          range,
          items: fresh,
        });
      } catch (e) {
        if (cancelled) return;
        const anyErr = e as any;
        setRateLimited(Boolean(anyErr?.rateLimited));
        setError(e instanceof Error ? e.message : "Failed to load feed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [githubToken, language, perPage, range, settings.feedEnabled]);

  useEffect(() => {
    avatarPrefetchRef.current = prefetchAvatars(
      items.map((i) => i.ownerAvatarUrl),
      12,
    );
  }, [items]);

  if (!settings.feedEnabled) return null;

  async function updateSettings(patch: Partial<Settings>): Promise<void> {
    await saveSettings({ ...settings, ...patch });
  }

  return (
    <div className="flex max-h-[42vh] max-w-96 flex-col overflow-hidden rounded-3xl border border-white/15 bg-black/20 shadow-[0_30px_90px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-white/95">GitHunt</div>
          <div className="truncate text-[12px] text-white/70">{title}</div>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="h-9 rounded-2xl border border-white/10 bg-white/10 px-3 text-[12px] text-white/90 outline-none"
            value={language}
            onChange={(e) =>
              void updateSettings({ feedLanguage: e.target.value })
            }
            aria-label="Language"
          >
            {LANGUAGES.map((l) => (
              <option key={l || "all"} value={l} className="text-black">
                {l || "All"}
              </option>
            ))}
          </select>
          <select
            className="h-9 rounded-2xl border border-white/10 bg-white/10 px-3 text-[12px] text-white/90 outline-none"
            value={range}
            onChange={(e) =>
              void updateSettings({ feedRange: e.target.value as FeedRange })
            }
            aria-label="Range"
          >
            <option value="daily" className="text-black">
              Daily
            </option>
            <option value="weekly" className="text-black">
              Weekly
            </option>
            <option value="monthly" className="text-black">
              Monthly
            </option>
          </select>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-6 py-5">
        {loading && items.length === 0 ? (
          <div className="text-[12px] text-white/70">Loading…</div>
        ) : null}
        {error ? (
          <div className="text-[12px] text-white/70">⚠ {error}</div>
        ) : null}

        <div className="mt-2 divide-y divide-white/10">
          {items.slice(0, perPage).map((r) => (
            <a
              key={r.id}
              href={r.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="group flex gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-semibold text-white/95 group-hover:underline">
                  {r.fullName}
                </div>
                <div className="mt-1 line-clamp-2 text-[12px] text-white/70">
                  {r.description || "No description given."}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/60">
                  {r.language ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-white/50" />
                      {r.language}
                    </span>
                  ) : null}
                  <span>★ {formatNumber(r.stars)}</span>
                  <span>⑂ {formatNumber(r.forks)}</span>
                  <span>⚑ {formatNumber(r.openIssues)}</span>
                  <span>· {relativeDays(r.createdAt)}</span>
                </div>
              </div>
              {r.ownerAvatarUrl ? (
                <img
                  className="h-12 w-12 shrink-0 rounded-full border border-white/10 object-cover"
                  src={r.ownerAvatarUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                />
              ) : null}
            </a>
          ))}
        </div>

        {!githubToken.trim() ? (
          <div
            className={`mt-4 text-[12px] ${rateLimited ? "text-amber-200/90" : "text-white/60"}`}
          >
            Tip: add a GitHub token in Options to avoid rate limits.
          </div>
        ) : null}
      </div>
    </div>
  );
}
