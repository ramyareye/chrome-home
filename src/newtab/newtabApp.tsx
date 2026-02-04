import React, { useEffect, useMemo, useState } from "react";
import type { Settings, Todo } from "@/lib/defaults";
import { defaultSettings } from "@/lib/defaults";
import { loadSettings, loadTodos, onSettingsChanged, saveTodos } from "@/lib/storage";
import { formatTime, greetingForHour, safeUrl, uid } from "@/lib/utils";
import "@/ui/styles.css";

function openOptions(): void {
  try {
    if (typeof chrome !== "undefined" && chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
      return;
    }
  } catch {
    // ignore
  }
  window.location.href = "/options.html";
}

function applyThemeToBody(settings: Settings): void {
  const body = document.body;
  body.classList.remove("theme-clean", "theme-dark", "theme-photo");
  body.classList.add(`theme-${settings.theme}`);
  if (settings.theme === "photo" && settings.photoUrl) {
    const url = safeUrl(settings.photoUrl);
    body.style.setProperty("--bg", url ? `url("${url}")` : "#0b1220");
  } else {
    body.style.removeProperty("--bg");
  }
}

export default function NewtabApp(): React.JSX.Element {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());
  const [todoText, setTodoText] = useState<string>("");
  const [query, setQuery] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [s, t] = await Promise.all([loadSettings(), loadTodos()]);
      if (!mounted) return;
      setSettings(s);
      setTodos(t);
      applyThemeToBody(s);
    })();
    const unsub = onSettingsChanged((next) => {
      setSettings(next);
      applyThemeToBody(next);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const greeting = useMemo(() => greetingForHour(now.getHours()), [now]);
  const displayName = settings.displayName.trim();

  async function persist(next: Todo[]): Promise<void> {
    setTodos(next);
    await saveTodos(next);
  }

  function submitSearch(e: React.FormEvent): void {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const url = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
    window.location.href = url;
  }

  function addTodo(e: React.FormEvent): void {
    e.preventDefault();
    const text = todoText.trim();
    if (!text) return;
    const next: Todo[] = [{ id: uid("t"), text, done: false, createdAt: Date.now() }, ...todos];
    setTodoText("");
    void persist(next);
  }

  function toggleTodo(id: string): void {
    const next = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    void persist(next);
  }

  function deleteTodo(id: string): void {
    const next = todos.filter((t) => t.id !== id);
    void persist(next);
  }

  return (
    <div className="appShell">
      <div className="layout">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <div className="h1">{formatTime(now)}</div>
              <div className="muted">
                {greeting}
                {displayName ? `, ${displayName}` : ""}.
              </div>
            </div>
            <div className="row">
              <button className="btn" onClick={openOptions} type="button" aria-label="Open settings">
                Settings
              </button>
            </div>
          </div>
          <div className="panelBody">
            {settings.showSearch ? (
              <form onSubmit={submitSearch} className="row" style={{ marginBottom: 14 }}>
                <input
                  className="input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Google"
                  autoFocus
                />
                <button className="btn btnPrimary" type="submit">
                  Search
                </button>
              </form>
            ) : null}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div className="muted" style={{ fontWeight: 700 }}>
                Shortcuts
              </div>
              <div className="tiny muted">{settings.links.length} saved</div>
            </div>
            <div style={{ height: 10 }} />
            <div className="gridLinks">
              {settings.links.map((l) => {
                const url = safeUrl(l.url);
                return (
                  <a
                    key={l.id}
                    className="linkCard"
                    href={url || "#"}
                    target={settings.openLinksInNewTab ? "_blank" : "_self"}
                    rel="noreferrer"
                    onClick={(e) => {
                      if (!url) e.preventDefault();
                    }}
                  >
                    <div className="linkTitle">{l.title || "Untitled"}</div>
                    <div className="linkUrl">{url || "Invalid URL"}</div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <div style={{ fontWeight: 800 }}>Todo</div>
              <div className="muted tiny">Stored locally in this browser</div>
            </div>
          </div>
          <div className="panelBody">
            <form onSubmit={addTodo} className="row" style={{ marginBottom: 12 }}>
              <input
                className="input"
                value={todoText}
                onChange={(e) => setTodoText(e.target.value)}
                placeholder="Add a task…"
              />
              <button className="btn btnPrimary" type="submit">
                Add
              </button>
            </form>

            <div className="todoList">
              {todos.length === 0 ? <div className="muted tiny">No todos yet.</div> : null}
              {todos.map((t) => (
                <div key={t.id} className="todoItem">
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => toggleTodo(t.id)}
                    aria-label="Toggle todo"
                    style={{ marginTop: 3 }}
                  />
                  <div className={`todoText ${t.done ? "todoDone" : ""}`}>{t.text}</div>
                  <button className="btn" type="button" onClick={() => deleteTodo(t.id)} aria-label="Delete">
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

