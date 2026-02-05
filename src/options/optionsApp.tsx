import React, { useEffect, useMemo, useState } from "react";
import type { QuickLink, Settings, ThemePreset } from "@/lib/defaults";
import { defaultSettings } from "@/lib/defaults";
import { loadSettings, saveSettings } from "@/lib/storage";
import { safeUrl, uid } from "@/lib/utils";
import { ds } from "@/ui/ds";
import { isUnsplashConfigured } from "@/wallpaper/unsplash";
import { loadGithubToken, saveGithubToken } from "@/feed/githubToken";

function applyThemeToBody(theme: ThemePreset, photoUrl: string): void {
  const body = document.body;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
}

export default function OptionsApp(): React.JSX.Element {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [status, setStatus] = useState<string>("");
  const unsplashConfigured = isUnsplashConfigured();
  const [githubToken, setGithubTokenState] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [s, token] = await Promise.all([loadSettings(), loadGithubToken()]);
      if (!mounted) return;
      setSettings(s);
      setGithubTokenState(token);
      applyThemeToBody(s.theme, s.photoUrl);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    applyThemeToBody(settings.theme, settings.photoUrl);
  }, [settings.theme, settings.photoUrl]);

  const canUsePhoto = settings.theme === "photo";
  const validLinks = useMemo(() => settings.links.filter((l) => safeUrl(l.url)), [settings.links]);

  async function persist(next: Settings): Promise<void> {
    setSettings(next);
    await saveSettings(next);
    setStatus("Saved");
    window.setTimeout(() => setStatus(""), 900);
  }

  function updateLink(id: string, patch: Partial<QuickLink>): void {
    const next: Settings = {
      ...settings,
      links: settings.links.map((l) => (l.id === id ? { ...l, ...patch } : l))
    };
    void persist(next);
  }

  function addLink(): void {
    const next: Settings = {
      ...settings,
      links: [...settings.links, { id: uid("l"), title: "New link", url: "https://example.com" }]
    };
    void persist(next);
  }

  function removeLink(id: string): void {
    const next: Settings = { ...settings, links: settings.links.filter((l) => l.id !== id) };
    void persist(next);
  }

  return (
    <div className={`min-h-screen px-6 py-10 ${ds.pageBg}`}>
      <div className="mx-auto w-full max-w-[960px]">
        <section className={`${ds.panel} overflow-hidden`}>
          <header className={`flex items-start justify-between gap-6 border-b px-6 py-5 ${ds.divider}`}>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-[-0.01em] text-textPrimary dark:text-textPrimaryDark">
                Chrome Home Settings
              </div>
              <div className={`${ds.secondary} mt-1 text-[12px]`}>Changes apply to your New Tab instantly.</div>
            </div>
            <div className={`${ds.secondary} shrink-0 text-[12px]`} aria-live="polite">
              {status}
            </div>
          </header>

          <div className="px-6 py-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <div className={`${ds.secondary} text-[12px] font-semibold`}>Display name</div>
                <input
                  className={ds.control}
                  value={settings.displayName}
                  onChange={(e) => void persist({ ...settings, displayName: e.target.value })}
                  placeholder="e.g. Reza"
                />
              </label>

              <label className="grid gap-2">
                <div className={`${ds.secondary} text-[12px] font-semibold`}>Theme</div>
                <select
                  className={ds.control}
                  value={settings.theme}
                  onChange={(e) =>
                    void persist({ ...settings, theme: e.target.value as ThemePreset })
                  }
                >
                  <option value="clean">Clean</option>
                  <option value="dark">Dark</option>
                  <option value="photo">Photo background</option>
                </select>
              </label>
            </div>

            <div className={`mt-4 grid gap-2 ${canUsePhoto ? "" : "opacity-60"}`}>
              <div className={`${ds.secondary} text-[12px] font-semibold`}>Photo URL (only for Photo theme)</div>
              <input
                className={ds.control}
                value={settings.photoUrl}
                disabled={!canUsePhoto}
                onChange={(e) => void persist({ ...settings, photoUrl: e.target.value })}
                placeholder="https://…"
              />
              <div className={`${ds.secondary} text-[12px]`}>
                Tip: use a direct image URL (jpg/png). If it looks blank, try a different host.
              </div>
            </div>

            <div className={`${ds.tile} mt-6 overflow-hidden p-0`}>
              <div className={`flex items-center justify-between gap-6 border-b px-5 py-4 ${ds.divider}`}>
                <div>
                  <div className="text-[15px] font-semibold text-textPrimary dark:text-textPrimaryDark">Dynamic wallpaper</div>
                  <div className={`${ds.secondary} mt-0.5 text-[12px]`}>
                    Use local assets (`public/wallpapers.json`), macOS Desktop Pictures, macOS Aerial videos, or Unsplash (requires `VITE_UNSPLASH_ACCESS_KEY` at build time).
                  </div>
                </div>
              </div>
              <div className="space-y-3 px-5 py-4">
                <label className={`${ds.tile} flex items-center gap-3 px-4 py-3 text-[14px]`}>
                  <input
                    type="checkbox"
                    checked={settings.wallpaperEnabled}
                    onChange={(e) => void persist({ ...settings, wallpaperEnabled: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span className="text-textPrimary dark:text-textPrimaryDark">Enable dynamic wallpaper</span>
                </label>

                <label className={`${ds.tile} flex items-center gap-3 px-4 py-3 text-[14px]`}>
                  <input
                    type="checkbox"
                    checked={settings.wallpaperMotion}
                    onChange={(e) => void persist({ ...settings, wallpaperMotion: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span className="text-textPrimary dark:text-textPrimaryDark">Enable motion (Ken Burns)</span>
                </label>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <label className="grid gap-2">
                    <div className={`${ds.secondary} text-[12px] font-semibold`}>Source</div>
                    <select
                      className={ds.control}
                      value={settings.wallpaperSource}
                      onChange={(e) =>
                        void persist({
                          ...settings,
                          wallpaperSource: e.target.value as Settings["wallpaperSource"]
                        })
                      }
                    >
                      <option value="local">Local playlist (wallpapers.json)</option>
                      <option value="aerial">macOS lock screen videos (Aerial)</option>
                      <option value="desktop">macOS Desktop Pictures</option>
                      <option value="unsplash" disabled={!unsplashConfigured}>
                        Unsplash (random)
                      </option>
                    </select>
                  </label>

                  <label className="grid gap-2">
                    <div className={`${ds.secondary} text-[12px] font-semibold`}>Refresh interval</div>
                    <select
                      className={ds.control}
                      value={String(settings.wallpaperRemoteDurationMs)}
                      onChange={(e) =>
                        void persist({
                          ...settings,
                          wallpaperRemoteDurationMs: Number(e.target.value) || 900000
                        })
                      }
                      disabled={settings.wallpaperSource !== "unsplash"}
                    >
                      <option value="900000">15 min</option>
                      <option value="1800000">30 min</option>
                    </select>
                  </label>
                </div>

                {settings.wallpaperSource === "unsplash" ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className="grid gap-2">
                      <div className={`${ds.secondary} text-[12px] font-semibold`}>Unsplash search</div>
                      <input
                        className={ds.control}
                        value={settings.unsplashQuery}
                        onChange={(e) => void persist({ ...settings, unsplashQuery: e.target.value })}
                        placeholder="e.g. mac wallpaper"
                      />
                    </label>
                    <label className="grid gap-2">
                      <div className={`${ds.secondary} text-[12px] font-semibold`}>Orientation</div>
                      <select
                        className={ds.control}
                        value={settings.unsplashOrientation}
                        onChange={(e) =>
                          void persist({
                            ...settings,
                            unsplashOrientation: e.target.value as Settings["unsplashOrientation"]
                          })
                        }
                      >
                        <option value="landscape">Landscape</option>
                        <option value="portrait">Portrait</option>
                        <option value="squarish">Squarish</option>
                      </select>
                    </label>
                  </div>
                ) : null}

                {settings.wallpaperSource === "aerial" ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className="grid gap-2 md:col-span-2">
                      <div className={`${ds.secondary} text-[12px] font-semibold`}>Aerial entries.json (optional)</div>
                      <input
                        className={ds.control}
                        value={settings.aerialEntriesFile}
                        onChange={(e) => void persist({ ...settings, aerialEntriesFile: e.target.value })}
                        placeholder="/Library/Application Support/com.apple.idleassetsd/Customer/entries.json"
                      />
                      <div className={`${ds.secondary} text-[12px]`}>
                        If this can’t be read via `file://`, we’ll fall back to the bundled `public/aerial/entries.json`.
                      </div>
                    </label>

                    <label className="grid gap-2 md:col-span-2">
                      <div className={`${ds.secondary} text-[12px] font-semibold`}>Video folder (4KSDR240FPS)</div>
                      <input
                        className={ds.control}
                        value={settings.aerialVideoDirectory}
                        onChange={(e) => void persist({ ...settings, aerialVideoDirectory: e.target.value })}
                        placeholder="/Library/Application Support/com.apple.idleassetsd/Customer/4KSDR240FPS"
                      />
                      <div className={`${ds.secondary} text-[12px]`}>
                        Chrome requires enabling “Allow access to file URLs” for this extension in `chrome://extensions`.
                      </div>
                    </label>

                    <label className="grid gap-2">
                      <div className={`${ds.secondary} text-[12px] font-semibold`}>Switch video every</div>
                      <select
                        className={ds.control}
                        value={String(settings.wallpaperVideoDurationMs)}
                        onChange={(e) =>
                          void persist({
                            ...settings,
                            wallpaperVideoDurationMs: Number(e.target.value) || 60000
                          })
                        }
                      >
                        <option value="30000">30s</option>
                        <option value="45000">45s</option>
                        <option value="60000">60s</option>
                        <option value="90000">90s</option>
                        <option value="120000">2 min</option>
                      </select>
                    </label>
                  </div>
                ) : null}

                {settings.wallpaperSource === "desktop" ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className="grid gap-2 md:col-span-2">
                      <div className={`${ds.secondary} text-[12px] font-semibold`}>Ordered pictures plist</div>
                      <input
                        className={ds.control}
                        value={settings.desktopPicturesPlistFile}
                        onChange={(e) => void persist({ ...settings, desktopPicturesPlistFile: e.target.value })}
                        placeholder="/System/Library/Desktop Pictures/.orderedPictures.plist"
                      />
                      <div className={`${ds.secondary} text-[12px]`}>
                        We read this plist and `.madesktop` thumbnails to build a shuffled image playlist (requires “Allow access to file URLs”).
                      </div>
                    </label>
                  </div>
                ) : null}

                {!unsplashConfigured ? (
                  <div className={`${ds.secondary} text-[12px]`}>
                    Unsplash is disabled because `VITE_UNSPLASH_ACCESS_KEY` was not present at build time. Add it to
                    `.env`, run `bun run build`, then reload the extension.
                  </div>
                ) : null}

                <label className={`${ds.tile} flex items-center gap-3 px-4 py-3 text-[14px]`}>
                  <input
                    type="checkbox"
                    checked={settings.wallpaperAttribution}
                    onChange={(e) => void persist({ ...settings, wallpaperAttribution: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span className="text-textPrimary dark:text-textPrimaryDark">Show photo attribution</span>
                </label>

                <label className="grid gap-2">
                  <div className={`${ds.secondary} text-[12px] font-semibold`}>Crossfade</div>
                  <select
                    className={ds.control}
                    value={String(settings.wallpaperCrossfadeMs)}
                    onChange={(e) =>
                      void persist({
                        ...settings,
                        wallpaperCrossfadeMs: Number(e.target.value) || 2000
                      })
                    }
                  >
                    <option value="1200">1.2s</option>
                    <option value="1800">1.8s</option>
                    <option value="2000">2.0s</option>
                    <option value="2500">2.5s</option>
                    <option value="3000">3.0s</option>
                  </select>
                </label>

                <label className="grid gap-2">
                  <div className={`${ds.secondary} text-[12px] font-semibold`}>Motion speed</div>
                  <select
                    className={ds.control}
                    value={String(settings.wallpaperKenBurnsMs)}
                    onChange={(e) =>
                      void persist({
                        ...settings,
                        wallpaperKenBurnsMs: Number(e.target.value) || 45000
                      })
                    }
                  >
                    <option value="30000">Fast (30s)</option>
                    <option value="45000">Normal (45s)</option>
                    <option value="60000">Slow (60s)</option>
                    <option value="90000">Very slow (90s)</option>
                  </select>
                </label>
              </div>
            </div>

            <div className={`${ds.tile} mt-6 overflow-hidden p-0`}>
              <div className={`flex items-center justify-between gap-6 border-b px-5 py-4 ${ds.divider}`}>
                <div>
                  <div className="text-[15px] font-semibold text-textPrimary dark:text-textPrimaryDark">GitHub feed</div>
                  <div className={`${ds.secondary} mt-0.5 text-[12px]`}>
                    Optional token for higher rate limits (stored locally).
                  </div>
                </div>
              </div>
              <div className="space-y-3 px-5 py-4">
                <label className={`${ds.tile} flex items-center gap-3 px-4 py-3 text-[14px]`}>
                  <input
                    type="checkbox"
                    checked={settings.feedEnabled}
                    onChange={(e) => void persist({ ...settings, feedEnabled: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span className="text-textPrimary dark:text-textPrimaryDark">Enable GitHunt feed</span>
                </label>

                <label className="grid gap-2">
                  <div className={`${ds.secondary} text-[12px] font-semibold`}>GitHub token</div>
                  <input
                    className={ds.control}
                    value={githubToken}
                    onChange={(e) => {
                      const v = e.target.value;
                      setGithubTokenState(v);
                      void saveGithubToken(v);
                    }}
                    placeholder="ghp_…"
                  />
                  <div className={`${ds.secondary} text-[12px]`}>
                    If you hit rate limits, create a classic personal access token with no scopes (public data only).
                  </div>
                </label>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className={`${ds.tile} flex items-center gap-3 px-4 py-3 text-[14px]`}>
                <input
                  type="checkbox"
                  checked={settings.showSearch}
                  onChange={(e) => void persist({ ...settings, showSearch: e.target.checked })}
                  className="h-4 w-4"
                />
                <span className="text-textPrimary dark:text-textPrimaryDark">Show Google search</span>
              </label>
              <label className={`${ds.tile} flex items-center gap-3 px-4 py-3 text-[14px]`}>
                <input
                  type="checkbox"
                  checked={settings.openLinksInNewTab}
                  onChange={(e) =>
                    void persist({ ...settings, openLinksInNewTab: e.target.checked })
                  }
                  className="h-4 w-4"
                />
                <span className="text-textPrimary dark:text-textPrimaryDark">Open shortcuts in new tab</span>
              </label>
            </div>

            <div className={`${ds.tile} mt-6 overflow-hidden p-0`}>
              <div className={`flex items-center justify-between gap-6 border-b px-5 py-4 ${ds.divider}`}>
                <div>
                  <div className="text-[15px] font-semibold text-textPrimary dark:text-textPrimaryDark">Shortcuts</div>
                  <div className={`${ds.secondary} mt-0.5 text-[12px]`}>{validLinks.length} valid URLs</div>
                </div>
                <button className={`${ds.btnPrimary} h-10 px-4`} type="button" onClick={addLink}>
                  Add shortcut
                </button>
              </div>
              <div className="space-y-3 px-5 py-4">
                {settings.links.map((l) => {
                  const url = safeUrl(l.url);
                  return (
                    <div
                      key={l.id}
                      className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1.4fr_auto] md:items-center"
                    >
                      <input
                        className={ds.control}
                        value={l.title}
                        onChange={(e) => updateLink(l.id, { title: e.target.value })}
                        placeholder="Title"
                      />
                      <input
                        className={`${ds.control} ${url ? "" : "border-red-500/50"}`}
                        value={l.url}
                        onChange={(e) => updateLink(l.id, { url: e.target.value })}
                        placeholder="https://…"
                      />
                      <button className={`${ds.btn} h-11 w-full md:w-auto`} type="button" onClick={() => removeLink(l.id)}>
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
