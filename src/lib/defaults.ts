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
  wallpaperEnabled: boolean;
  wallpaperMotion: boolean;
  wallpaperSource: "local" | "unsplash" | "aerial" | "desktop";
  wallpaperRemoteDurationMs: number;
  wallpaperKenBurnsMs: number;
  wallpaperCrossfadeMs: number;
  wallpaperVideoDurationMs: number;
  wallpaperAttribution: boolean;
  unsplashQuery: string;
  unsplashOrientation: "landscape" | "portrait" | "squarish";
  aerialEntriesFile: string;
  aerialVideoDirectory: string;
  desktopPicturesPlistFile: string;
  feedEnabled: boolean;
  feedLanguage: string;
  feedRange: "daily" | "weekly" | "monthly";
  feedItems: number;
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

export const defaultTodos: Todo[] = [
  {
    id: "todo-github-home-feed-widget",
    text: "Add https://github.com/ personal homepage feed widget",
    done: false,
    createdAt: 1770249600000
  },
  {
    id: "todo-macos-desktop-pictures-research",
    text: "Research /System/Library/Desktop Pictures structure (.orderedPictures.plist, .madesktop, .wallpapers) for better wallpaper support",
    done: false,
    createdAt: 1770249600000
  }
];

export const defaultSettings: Settings = {
  displayName: "",
  theme: "clean",
  photoUrl: "",
  showSearch: true,
  openLinksInNewTab: true,
  wallpaperEnabled: true,
  wallpaperMotion: true,
  wallpaperSource: "local",
  wallpaperRemoteDurationMs: 900000,
  wallpaperKenBurnsMs: 45000,
  wallpaperCrossfadeMs: 2000,
  wallpaperVideoDurationMs: 60000,
  wallpaperAttribution: true,
  unsplashQuery: "mac wallpaper",
  unsplashOrientation: "landscape",
  aerialEntriesFile: "/Library/Application Support/com.apple.idleassetsd/Customer/entries.json",
  aerialVideoDirectory: "/Library/Application Support/com.apple.idleassetsd/Customer/4KSDR240FPS",
  desktopPicturesPlistFile: "/System/Library/Desktop Pictures/.orderedPictures.plist",
  feedEnabled: true,
  feedLanguage: "",
  feedRange: "weekly",
  feedItems: 10,
  links: [
    { id: "google", title: "Google", url: "https://www.google.com" },
    { id: "gmail", title: "Gmail", url: "https://mail.google.com" },
    { id: "youtube", title: "YouTube", url: "https://www.youtube.com" },
    { id: "github", title: "GitHub", url: "https://github.com" }
  ]
};
