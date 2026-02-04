export type ThemePreset = "clean" | "dark" | "photo";

export type QuickLink = {
  id: string;
  title: string;
  url: string;
};

export type Settings = {
  displayName: string;
  theme: ThemePreset;
  photoUrl: string;
  showSearch: boolean;
  openLinksInNewTab: boolean;
  links: QuickLink[];
};

export type Todo = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
};

export const SETTINGS_KEY = "settings_v1";
export const TODOS_KEY = "todos_v1";

export const defaultSettings: Settings = {
  displayName: "",
  theme: "clean",
  photoUrl: "",
  showSearch: true,
  openLinksInNewTab: true,
  links: [
    { id: "google", title: "Google", url: "https://www.google.com" },
    { id: "gmail", title: "Gmail", url: "https://mail.google.com" },
    { id: "youtube", title: "YouTube", url: "https://www.youtube.com" },
    { id: "github", title: "GitHub", url: "https://github.com" }
  ]
};

