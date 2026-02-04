export type FeedRange = "daily" | "weekly" | "monthly";

export type RepoItem = {
  id: number;
  fullName: string;
  htmlUrl: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  openIssues: number;
  createdAt: string;
  ownerLogin: string;
  ownerAvatarUrl: string;
};

