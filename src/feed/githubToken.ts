const KEY = "github_token_v1";

function hasChromeLocal(): boolean {
  return (
    typeof chrome !== "undefined" &&
    typeof chrome.storage !== "undefined" &&
    typeof chrome.storage.local !== "undefined"
  );
}

function getFromChrome(key: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    chrome.storage.local.get([key], (result) => resolve(result[key] as string));
  });
}

function setInChrome(key: string, value: string): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, () => resolve());
  });
}

function getFromLocalStorage(key: string): string | undefined {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

function setInLocalStorage(key: string, value: string): void {
  localStorage.setItem(key, value);
}

export async function loadGithubToken(): Promise<string> {
  if (hasChromeLocal()) return (await getFromChrome(KEY)) ?? "";
  return getFromLocalStorage(KEY) ?? "";
}

export async function saveGithubToken(token: string): Promise<void> {
  const t = token.trim();
  if (hasChromeLocal()) {
    await setInChrome(KEY, t);
    return;
  }
  setInLocalStorage(KEY, t);
}

