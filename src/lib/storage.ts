import {
  SETTINGS_KEY,
  TODOS_KEY,
  defaultSettings,
  defaultTodos
} from "@/lib/defaults";
import type { Settings, Todo } from "@/lib/defaults";

function hasChromeStorage(): boolean {
  return (
    typeof chrome !== "undefined" &&
    typeof chrome.storage !== "undefined" &&
    typeof chrome.storage.sync !== "undefined" &&
    typeof chrome.storage.local !== "undefined"
  );
}

function getFromChrome<T>(
  area: "sync" | "local",
  key: string
): Promise<T | undefined> {
  return new Promise((resolve) => {
    chrome.storage[area].get([key], (result) => resolve(result[key] as T));
  });
}

function setInChrome<T>(
  area: "sync" | "local",
  key: string,
  value: T
): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage[area].set({ [key]: value }, () => resolve());
  });
}

function getFromLocalStorage<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function setInLocalStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export async function loadSettings(): Promise<Settings> {
  if (hasChromeStorage()) {
    const value = await getFromChrome<Settings>("sync", SETTINGS_KEY);
    return { ...defaultSettings, ...(value ?? {}) };
  }
  const value = getFromLocalStorage<Settings>(SETTINGS_KEY);
  return { ...defaultSettings, ...(value ?? {}) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  if (hasChromeStorage()) {
    await setInChrome("sync", SETTINGS_KEY, settings);
    return;
  }
  setInLocalStorage(SETTINGS_KEY, settings);
}

export async function loadTodos(): Promise<Todo[]> {
  if (hasChromeStorage()) {
    const value = await getFromChrome<Todo[]>("local", TODOS_KEY);
    return value === undefined ? defaultTodos : value;
  }
  const value = getFromLocalStorage<Todo[]>(TODOS_KEY);
  return value === undefined ? defaultTodos : value;
}

export async function saveTodos(todos: Todo[]): Promise<void> {
  if (hasChromeStorage()) {
    await setInChrome("local", TODOS_KEY, todos);
    return;
  }
  setInLocalStorage(TODOS_KEY, todos);
}

export function onSettingsChanged(cb: (next: Settings) => void): () => void {
  if (hasChromeStorage()) {
    const handler: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (
      changes,
      areaName
    ) => {
      if (areaName !== "sync") return;
      const next = changes[SETTINGS_KEY]?.newValue as Settings | undefined;
      if (!next) return;
      cb({ ...defaultSettings, ...next });
    };
    chrome.storage.onChanged.addListener(handler);
    return () => chrome.storage.onChanged.removeListener(handler);
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== SETTINGS_KEY) return;
    cb({ ...defaultSettings, ...(getFromLocalStorage<Settings>(SETTINGS_KEY) ?? {}) });
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}
