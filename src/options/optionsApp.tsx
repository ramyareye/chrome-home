import React, { useEffect, useMemo, useState } from "react";
import type { QuickLink, Settings, ThemePreset } from "@/lib/defaults";
import { defaultSettings } from "@/lib/defaults";
import { loadSettings, saveSettings } from "@/lib/storage";
import { safeUrl, uid } from "@/lib/utils";
import "@/ui/styles.css";

function applyThemeToBody(theme: ThemePreset, photoUrl: string): void {
  const body = document.body;
  body.classList.remove("theme-clean", "theme-dark", "theme-photo");
  body.classList.add(`theme-${theme}`);
  if (theme === "photo" && photoUrl) {
    const url = safeUrl(photoUrl);
    body.style.setProperty("--bg", url ? `url("${url}")` : "#0b1220");
  } else {
    body.style.removeProperty("--bg");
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
    <div className="appShell">
      <div style={{ width: "min(960px, 100%)" }}>
        <section className="panel">
          <div className="panelHeader">
            <div>
              <div style={{ fontWeight: 900, fontSize: 18 }}>Chrome Home Settings</div>
              <div className="muted tiny">Changes apply to your New Tab instantly.</div>
            </div>
            <div className="row">
              <div className="tiny muted" aria-live="polite">
                {status}
              </div>
            </div>
          </div>
          <div className="panelBody" style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <div className="tiny muted" style={{ fontWeight: 800 }}>
                  Display name
                </div>
                <input
                  className="input"
                  value={settings.displayName}
                  onChange={(e) => void persist({ ...settings, displayName: e.target.value })}
                  placeholder="e.g. Reza"
                />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <div className="tiny muted" style={{ fontWeight: 800 }}>
                  Theme
                </div>
                <select
                  className="input"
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

            <label style={{ display: "grid", gap: 6, opacity: canUsePhoto ? 1 : 0.55 }}>
              <div className="tiny muted" style={{ fontWeight: 800 }}>
                Photo URL (only for Photo theme)
              </div>
              <input
                className="input"
                value={settings.photoUrl}
                disabled={!canUsePhoto}
                onChange={(e) => void persist({ ...settings, photoUrl: e.target.value })}
                placeholder="https://…"
              />
              <div className="tiny muted">
                Tip: use a direct image URL (jpg/png). If it looks blank, try a different host.
              </div>
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={settings.showSearch}
                  onChange={(e) => void persist({ ...settings, showSearch: e.target.checked })}
                />
                <span>Show Google search</span>
              </label>
              <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={settings.openLinksInNewTab}
                  onChange={(e) =>
                    void persist({ ...settings, openLinksInNewTab: e.target.checked })
                  }
                />
                <span>Open shortcuts in new tab</span>
              </label>
            </div>

            <div className="panel" style={{ boxShadow: "none" }}>
              <div className="panelHeader">
                <div>
                  <div style={{ fontWeight: 900 }}>Shortcuts</div>
                  <div className="tiny muted">{validLinks.length} valid URLs</div>
                </div>
                <button className="btn btnPrimary" type="button" onClick={addLink}>
                  Add shortcut
                </button>
              </div>
              <div className="panelBody" style={{ display: "grid", gap: 10 }}>
                {settings.links.map((l) => {
                  const url = safeUrl(l.url);
                  return (
                    <div
                      key={l.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1.4fr auto",
                        gap: 10,
                        alignItems: "center"
                      }}
                    >
                      <input
                        className="input"
                        value={l.title}
                        onChange={(e) => updateLink(l.id, { title: e.target.value })}
                        placeholder="Title"
                      />
                      <input
                        className="input"
                        value={l.url}
                        onChange={(e) => updateLink(l.id, { url: e.target.value })}
                        placeholder="https://…"
                        style={{
                          borderColor: url ? undefined : "rgba(239, 68, 68, 0.6)"
                        }}
                      />
                      <button className="btn" type="button" onClick={() => removeLink(l.id)}>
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

