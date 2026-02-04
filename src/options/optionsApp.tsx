import React, { useEffect, useMemo, useState } from "react";
import type { QuickLink, Settings, ThemePreset } from "@/lib/defaults";
import { defaultSettings } from "@/lib/defaults";
import { loadSettings, saveSettings } from "@/lib/storage";
import { safeUrl, uid } from "@/lib/utils";
import "@/ui/app.css";

function applyThemeToBody(theme: ThemePreset, photoUrl: string): void {
  const body = document.body;
  body.classList.remove("theme-clean", "theme-dark", "theme-photo");
  body.classList.add(`theme-${theme}`);
  document.documentElement.classList.toggle("dark", theme === "dark");
  if (theme === "photo" && photoUrl) {
    const url = safeUrl(photoUrl);
    body.style.setProperty("--bg-image", url ? `url("${url}")` : "none");
  } else {
    body.style.removeProperty("--bg-image");
  }
}

export default function OptionsApp(): React.JSX.Element {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const s = await loadSettings();
      if (!mounted) return;
      setSettings(s);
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
    <div className="min-h-full px-6 py-10">
      <div className="mx-auto w-full max-w-[960px]">
        <section className="glass-panel overflow-hidden">
          <header className="flex items-start justify-between gap-6 border-b border-black/5 px-6 py-5 dark:border-white/10">
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-[-0.01em]">Chrome Home Settings</div>
              <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                Changes apply to your New Tab instantly.
              </div>
            </div>
            <div className="shrink-0 text-[12px] text-slate-500 dark:text-slate-400" aria-live="polite">
              {status}
            </div>
          </header>

          <div className="px-6 py-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <div className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                  Display name
                </div>
                <input
                  className="control"
                  value={settings.displayName}
                  onChange={(e) => void persist({ ...settings, displayName: e.target.value })}
                  placeholder="e.g. Reza"
                />
              </label>

              <label className="grid gap-2">
                <div className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                  Theme
                </div>
                <select
                  className="control"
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
              <div className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                Photo URL (only for Photo theme)
              </div>
              <input
                className="control"
                value={settings.photoUrl}
                disabled={!canUsePhoto}
                onChange={(e) => void persist({ ...settings, photoUrl: e.target.value })}
                placeholder="https://…"
              />
              <div className="text-[12px] text-slate-500 dark:text-slate-400">
                Tip: use a direct image URL (jpg/png). If it looks blank, try a different host.
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="flex items-center gap-3 rounded-3xl border border-black/10 bg-white/40 px-4 py-3 text-[14px] shadow-sm dark:border-white/10 dark:bg-white/5">
                <input
                  type="checkbox"
                  checked={settings.showSearch}
                  onChange={(e) => void persist({ ...settings, showSearch: e.target.checked })}
                  className="h-4 w-4 accent-blue-500"
                />
                <span>Show Google search</span>
              </label>
              <label className="flex items-center gap-3 rounded-3xl border border-black/10 bg-white/40 px-4 py-3 text-[14px] shadow-sm dark:border-white/10 dark:bg-white/5">
                <input
                  type="checkbox"
                  checked={settings.openLinksInNewTab}
                  onChange={(e) =>
                    void persist({ ...settings, openLinksInNewTab: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-500"
                />
                <span>Open shortcuts in new tab</span>
              </label>
            </div>

            <div className="mt-6 overflow-hidden rounded-3xl border border-black/10 bg-white/35 shadow-sm dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between gap-6 border-b border-black/5 px-5 py-4 dark:border-white/10">
                <div>
                  <div className="text-[15px] font-semibold">Shortcuts</div>
                  <div className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                    {validLinks.length} valid URLs
                  </div>
                </div>
                <button className="btn btn-primary h-10 px-4" type="button" onClick={addLink}>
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
                        className="control"
                        value={l.title}
                        onChange={(e) => updateLink(l.id, { title: e.target.value })}
                        placeholder="Title"
                      />
                      <input
                        className={`control ${url ? "" : "border-red-500/50"}`}
                        value={l.url}
                        onChange={(e) => updateLink(l.id, { url: e.target.value })}
                        placeholder="https://…"
                      />
                      <button className="btn h-11 w-full md:w-auto" type="button" onClick={() => removeLink(l.id)}>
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
