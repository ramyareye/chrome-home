import type { FeedRange, RepoItem } from "@/feed/types";

type GithubSearchResponse = {
  items: Array<{
    id: number;
    full_name: string;
    html_url: string;
    description: string | null;
    language: string | null;
    stargazers_count: number;
    forks_count: number;
    open_issues_count: number;
    created_at: string;
    owner: { login: string; avatar_url: string };
  }>;
};

function isoDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function daysForRange(range: FeedRange): number {
  if (range === "daily") return 1;
  if (range === "weekly") return 7;
  return 30;
}

export function buildGithubSearchUrl(params: {
  language: string;
  range: FeedRange;
  perPage: number;
}): string {
  const since = isoDateDaysAgo(daysForRange(params.range));
  const qParts = [`created:>=${since}`];
  if (params.language.trim()) qParts.push(`language:${params.language.trim()}`);
  const q = qParts.join(" ");

  const url = new URL("https://api.github.com/search/repositories");
  url.searchParams.set("q", q);
  url.searchParams.set("sort", "stars");
  url.searchParams.set("order", "desc");
  url.searchParams.set("per_page", String(Math.max(1, Math.min(25, params.perPage))));
  return url.toString();
}

export async function fetchTrendingRepos(params: {
  language: string;
  range: FeedRange;
  perPage: number;
  token?: string;
}): Promise<RepoItem[]> {
  const url = buildGithubSearchUrl({
    language: params.language,
    range: params.range,
    perPage: params.perPage
  });

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json"
  };
  if (params.token?.trim()) headers.Authorization = `Bearer ${params.token.trim()}`;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    const reset = res.headers.get("x-ratelimit-reset");

    let message = `GitHub search failed: ${res.status}`;
    if (res.status === 403 && remaining === "0") {
      message = "GitHub rate limit hit. Add a token in Options to avoid this.";
    }

    const err = new Error(message) as Error & {
      status?: number;
      rateLimited?: boolean;
      rateLimitResetMs?: number;
    };
    err.status = res.status;
    err.rateLimited = res.status === 403 && remaining === "0";
    err.rateLimitResetMs = reset ? Number(reset) * 1000 : undefined;
    throw err;
  }

  const json = (await res.json()) as GithubSearchResponse;
  return (json.items ?? []).map((r) => ({
    id: r.id,
    fullName: r.full_name,
    htmlUrl: r.html_url,
    description: r.description ?? "",
    language: r.language ?? "",
    stars: r.stargazers_count ?? 0,
    forks: r.forks_count ?? 0,
    openIssues: r.open_issues_count ?? 0,
    createdAt: r.created_at,
    ownerLogin: r.owner?.login ?? "",
    ownerAvatarUrl: r.owner?.avatar_url ?? ""
  }));
}
