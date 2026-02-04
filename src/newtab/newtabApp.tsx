import React, { useEffect, useMemo, useState } from "react";
import type { Settings, Todo } from "@/lib/defaults";
import { defaultSettings } from "@/lib/defaults";
import {
  loadSettings,
  loadTodos,
  onSettingsChanged,
  saveTodos,
} from "@/lib/storage";
import {
  formatLockDate,
  formatTime,
  greetingForHour,
  safeUrl,
  uid,
} from "@/lib/utils";
import WallpaperBackground from "@/wallpaper/WallpaperBackground";
import type { WallpaperAttribution } from "@/wallpaper/types";
import FeedPanel from "@/feed/FeedPanel";
import { loadGithubToken } from "@/feed/githubToken";

function applyThemeToBody(settings: Settings): void {
  const body = document.body;
  document.documentElement.classList.toggle("dark", settings.theme === "dark");
  document.documentElement.style.colorScheme =
    settings.theme === "dark" ? "dark" : "light";
}

export default function NewtabApp(): React.JSX.Element {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [todoText, setTodoText] = useState<string>("");
  const [attribution, setAttribution] = useState<WallpaperAttribution | null>(
    null,
  );
  const [githubToken, setGithubToken] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [s, t, token] = await Promise.all([
        loadSettings(),
        loadTodos(),
        loadGithubToken(),
      ]);
      if (!mounted) return;
      setSettings(s);
      setTodos(t);
      applyThemeToBody(s);
      setGithubToken(token);
      setHydrated(true);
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

  function addTodo(e: React.FormEvent): void {
    e.preventDefault();
    const text = todoText.trim();
    if (!text) return;
    const next: Todo[] = [
      { id: uid("t"), text, done: false, createdAt: Date.now() },
      ...todos,
    ];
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

  const photoBg = settings.theme === "photo" ? safeUrl(settings.photoUrl) : "";
  const lockDate = useMemo(() => formatLockDate(now), [now]);

  return (
    <div
      className={`relative min-h-screen ${
        settings.wallpaperEnabled || photoBg
          ? "bg-black"
          : "bg-loginGlow dark:bg-loginGlowDark"
      }`}
    >
      {hydrated ? (
        <WallpaperBackground
          settings={settings}
          onAttributionChange={setAttribution}
        />
      ) : null}
      {hydrated && !settings.wallpaperEnabled && photoBg ? (
        <>
          <img
            className="fixed inset-0 z-0 h-full w-full object-cover"
            src={photoBg}
            alt=""
          />
          <div className="fixed inset-0 z-10 pointer-events-none bg-wallpaperOverlay" />
        </>
      ) : null}

      {/* <div className="relative z-20 flex min-h-screen flex-col items-center justify-center px-6 text-white">
        <div className="text-center drop-shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
          <div className="text-[22px] font-semibold tracking-[-0.01em] text-white/90">
            {lockDate}
          </div>
          <div className="mt-2 text-[108px] font-semibold leading-none tracking-[-0.06em] text-white">
            {formatTime(now)}
          </div>
          <div className="mt-4 text-[14px] text-white/75">
            {greeting}
            {displayName ? `, ${displayName}` : ""}.
          </div>
        </div>
      </div> */}

      <div className="fixed bottom-8 z-30 w-full">
        <div className="flex justify-between gap-4 mx-4">
          <FeedPanel settings={settings} githubToken={githubToken} />

          <div className="flex max-h-[42vh] max-w-96 flex-col overflow-hidden rounded-3xl border border-white/15 bg-black/20 shadow-[0_30px_90px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
              <div>
                <div className="text-[15px] font-semibold text-white/95">
                  Todos
                </div>
                <div className="text-[12px] text-white/70">
                  Stored locally in this browser
                </div>
              </div>
              <div className="text-[12px] text-white/70">
                {todos.length} items
              </div>
            </div>

            <div className="min-h-0 flex-1 px-6 py-5">
              <form onSubmit={addTodo} className="flex items-center gap-3">
                <input
                  className="h-11 w-full rounded-2xl border border-white/15 bg-white/10 px-4 text-[15px] text-white placeholder:text-white/60 shadow-sm outline-none focus:border-white/25 focus:ring-4 focus:ring-white/10"
                  value={todoText}
                  onChange={(e) => setTodoText(e.target.value)}
                  placeholder="Add a task…"
                />
                <button
                  className="inline-flex h-11 w-[90px] items-center justify-center rounded-2xl bg-white/90 text-[15px] font-semibold text-black shadow-sm transition hover:bg-white"
                  type="submit"
                >
                  Add
                </button>
              </form>

              <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-auto pr-1">
                {todos.length === 0 ? (
                  <div className="text-[12px] text-white/70">No todos yet.</div>
                ) : null}
                {todos.slice(0, 50).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start gap-3 rounded-3xl border border-white/10 bg-white/10 px-4 py-3 shadow-sm"
                  >
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={() => toggleTodo(t.id)}
                      aria-label="Toggle todo"
                      className="mt-1 h-4 w-4"
                    />
                    <div
                      className={`min-w-0 flex-1 text-[14px] leading-snug text-white ${
                        t.done ? "line-through opacity-70" : ""
                      }`}
                    >
                      {t.text}
                    </div>
                    <button
                      className="inline-flex h-9 items-center justify-center rounded-2xl border border-white/10 bg-white/10 px-3 text-[14px] font-semibold text-white/90 hover:bg-white/15"
                      type="button"
                      onClick={() => deleteTodo(t.id)}
                      aria-label="Delete"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {todos.length > 50 ? (
                  <div className="text-[12px] text-white/60">
                    Showing 50 of {todos.length}…
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {settings.wallpaperEnabled &&
      settings.wallpaperSource === "unsplash" &&
      settings.wallpaperAttribution &&
      attribution ? (
        <div className="fixed bottom-4 left-4 z-30 text-[12px] text-white/80 drop-shadow">
          <a
            className="underline decoration-white/30 underline-offset-2 hover:text-white"
            href={attribution.photoUrl}
            target="_blank"
            rel="noreferrer"
          >
            Photo
          </a>{" "}
          <span className="text-white/70">by</span>{" "}
          <a
            className="underline decoration-white/30 underline-offset-2 hover:text-white"
            href={attribution.authorUrl}
            target="_blank"
            rel="noreferrer"
          >
            {attribution.authorName}
          </a>{" "}
          <span className="text-white/70">on</span>{" "}
          <a
            className="underline decoration-white/30 underline-offset-2 hover:text-white"
            href={attribution.providerUrl}
            target="_blank"
            rel="noreferrer"
          >
            Unsplash
          </a>
        </div>
      ) : null}
    </div>
  );
}
