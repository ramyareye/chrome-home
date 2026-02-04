import React, { useEffect, useMemo, useState } from "react";
import type { Settings, Todo } from "@/lib/defaults";
import { defaultSettings } from "@/lib/defaults";
import { loadSettings, loadTodos, onSettingsChanged, saveTodos } from "@/lib/storage";
import { formatTime, greetingForHour, safeUrl, uid } from "@/lib/utils";
import "@/ui/app.css";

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
  document.documentElement.classList.toggle("dark", settings.theme === "dark");
  if (settings.theme === "photo" && settings.photoUrl) {
    const url = safeUrl(settings.photoUrl);
    body.style.setProperty("--bg-image", url ? `url("${url}")` : "none");
  } else {
    body.style.removeProperty("--bg-image");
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
    <div className="min-h-full px-6 py-10">
      <div className="mx-auto grid w-full max-w-[1100px] grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.85fr]">
        <section className="glass-panel overflow-hidden">
          <header className="flex items-start justify-between gap-6 border-b border-black/5 px-6 py-5 dark:border-white/10">
            <div className="min-w-0">
              <div className="text-[40px] font-semibold tracking-[-0.04em] leading-none">
                {formatTime(now)}
              </div>
              <div className="mt-1 text-[15px] text-slate-600 dark:text-slate-300">
                {greeting}
                {displayName ? `, ${displayName}` : ""}.
              </div>
            </div>
            <button className="btn shrink-0" onClick={openOptions} type="button" aria-label="Open settings">
              Settings
            </button>
          </header>

          <div className="px-6 py-5">
            {settings.showSearch ? (
              <form onSubmit={submitSearch} className="flex items-center gap-3">
                <input
                  className="control"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Google"
                  autoFocus
                />
                <button className="btn btn-primary w-[110px]" type="submit">
                  Search
                </button>
              </form>
            ) : null}

            <div className="mt-5 flex items-center justify-between">
              <div className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                Shortcuts
              </div>
              <div className="text-[12px] text-slate-500 dark:text-slate-400">
                {settings.links.length} saved
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {settings.links.map((l) => {
                const url = safeUrl(l.url);
                return (
                  <a
                    key={l.id}
                    href={url || "#"}
                    target={settings.openLinksInNewTab ? "_blank" : "_self"}
                    rel="noreferrer"
                    onClick={(e) => {
                      if (!url) e.preventDefault();
                    }}
                    className="group rounded-3xl border border-black/10 bg-white/50 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-black/15 hover:bg-white/60 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <div className="truncate text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                      {l.title || "Untitled"}
                    </div>
                    <div className="mt-0.5 truncate text-[12px] text-slate-500 dark:text-slate-400">
                      {url || "Invalid URL"}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        <section className="glass-panel overflow-hidden">
          <header className="border-b border-black/5 px-6 py-5 dark:border-white/10">
            <div className="text-[15px] font-semibold">Todo</div>
            <div className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
              Stored locally in this browser
            </div>
          </header>
          <div className="px-6 py-5">
            <form onSubmit={addTodo} className="flex items-center gap-3">
              <input
                className="control"
                value={todoText}
                onChange={(e) => setTodoText(e.target.value)}
                placeholder="Add a task…"
              />
              <button className="btn btn-primary w-[90px]" type="submit">
                Add
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {todos.length === 0 ? (
                <div className="text-[12px] text-slate-500 dark:text-slate-400">No todos yet.</div>
              ) : null}
              {todos.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start gap-3 rounded-3xl border border-black/10 bg-white/40 px-4 py-3 shadow-sm dark:border-white/10 dark:bg-white/5"
                >
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => toggleTodo(t.id)}
                    aria-label="Toggle todo"
                    className="mt-1 h-4 w-4 accent-blue-500"
                  />
                  <div
                    className={`min-w-0 flex-1 text-[14px] leading-snug ${
                      t.done ? "line-through opacity-70" : ""
                    }`}
                  >
                    {t.text}
                  </div>
                  <button
                    className="btn h-9 rounded-2xl px-3 text-[14px]"
                    type="button"
                    onClick={() => deleteTodo(t.id)}
                    aria-label="Delete"
                  >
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
