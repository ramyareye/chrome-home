import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Settings } from "@/lib/defaults";
import type { MotionParams, WallpaperAttribution, WallpaperItem } from "@/wallpaper/types";
import {
  createEngineConfig,
  loadWallpaperPlaylist,
  preloadWallpaper,
  resolveWallpaperSrc
} from "@/wallpaper/engine";
import { fetchUnsplashRandomImage } from "@/wallpaper/unsplash";
import { cacheToResolved, loadUnsplashCache, saveUnsplashCache } from "@/wallpaper/unsplashCache";

type LayerState = {
  item: WallpaperItem | null;
  motion: MotionParams | null;
  attribution: WallpaperAttribution | null;
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomMotion(): MotionParams {
  const fromScale = randomBetween(1.0, 1.02);
  const toScale = randomBetween(1.10, 1.14);

  const aX = randomBetween(-2.5, 2.5);
  const aY = randomBetween(-2.5, 2.5);
  const bX = randomBetween(-2.5, 2.5);
  const bY = randomBetween(-2.5, 2.5);

  return {
    fromScale,
    toScale,
    fromX: `${aX.toFixed(2)}%`,
    fromY: `${aY.toFixed(2)}%`,
    toX: `${bX.toFixed(2)}%`,
    toY: `${bY.toFixed(2)}%`
  };
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function Media({
  item,
  motionEnabled,
  kenBurnsMs,
  motion
}: {
  item: WallpaperItem;
  motionEnabled: boolean;
  kenBurnsMs: number;
  motion: MotionParams | null;
}): React.JSX.Element {
  const src = resolveWallpaperSrc(item.src);

  const style = useMemo(() => {
    if (!motionEnabled || !motion) return undefined;
    return {
      ["--kb-from-scale" as any]: String(motion.fromScale),
      ["--kb-to-scale" as any]: String(motion.toScale),
      ["--kb-from-x" as any]: motion.fromX,
      ["--kb-from-y" as any]: motion.fromY,
      ["--kb-to-x" as any]: motion.toX,
      ["--kb-to-y" as any]: motion.toY,
      ["--kb-duration" as any]: `${kenBurnsMs}ms`
    } as React.CSSProperties;
  }, [kenBurnsMs, motion, motionEnabled]);

  return (
    <img
      className={`h-full w-full object-cover will-change-transform ${motionEnabled ? "animate-kenburns" : ""}`}
      style={style}
      src={src}
      alt=""
    />
  );
}

type Props = {
  settings: Settings;
  onAttributionChange?: (attribution: WallpaperAttribution | null) => void;
};

type Resolved = { item: WallpaperItem; attribution: WallpaperAttribution | null };

export default function WallpaperBackground({ settings, onAttributionChange }: Props): React.JSX.Element | null {
  const [playlist, setPlaylist] = useState<WallpaperItem[]>([]);
  const [fallback, setFallback] = useState<WallpaperItem[]>([]);
  const [active, setActive] = useState<"a" | "b">("a");
  const [fadeMs, setFadeMs] = useState<number>(0);
  const [layerA, setLayerA] = useState<LayerState>({ item: null, motion: null, attribution: null });
  const [layerB, setLayerB] = useState<LayerState>({ item: null, motion: null, attribution: null });

  const timers = useRef<number[]>([]);
  const indexRef = useRef<number>(0);
  const activeRef = useRef<"a" | "b">("a");
  const initializedRef = useRef<boolean>(false);
  const unsplashCacheRef = useRef<Map<number, { item: WallpaperItem; attribution: WallpaperAttribution }>>(
    new Map()
  );

  const motionEnabled = settings.wallpaperMotion && !prefersReducedMotion();
  const crossfadeMs = clamp(settings.wallpaperCrossfadeMs, 600, 5000);
  const kenBurnsMs = clamp(settings.wallpaperKenBurnsMs, 15000, 120000);
  const refreshMs = clamp(settings.wallpaperRemoteDurationMs, 60_000, 3_600_000);

  useEffect(() => {
    let mounted = true;
    const cfg = createEngineConfig();
    void (async () => {
      try {
        const raw = await loadWallpaperPlaylist(cfg.playlistPath);
        if (!mounted) return;
        setFallback(raw);
      } catch {
        if (!mounted) return;
        setFallback([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (settings.wallpaperSource !== "local") {
      setPlaylist([]);
      return () => {
        mounted = false;
      };
    }

    void (async () => {
      try {
        const cfg = createEngineConfig();
        const raw = await loadWallpaperPlaylist(cfg.playlistPath);
        if (!mounted) return;
        setPlaylist(raw);
      } catch {
        if (!mounted) return;
        setPlaylist([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [settings.wallpaperSource]);

  useEffect(() => {
    // Reset Unsplash cache whenever query/orientation changes.
    if (settings.wallpaperSource !== "unsplash") return;
    unsplashCacheRef.current = new Map();
  }, [settings.wallpaperSource, settings.unsplashQuery, settings.unsplashOrientation]);

  useEffect(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];

    const setAttribution = (a: WallpaperAttribution | null) => {
      if (!settings.wallpaperAttribution) {
        onAttributionChange?.(null);
        return;
      }
      onAttributionChange?.(a);
    };

    const isLocal = settings.wallpaperSource === "local";

    if (
      !settings.wallpaperEnabled ||
      (isLocal && playlist.length === 0) ||
      (!isLocal && fallback.length === 0 && settings.wallpaperSource === "unsplash")
    ) {
      setLayerA({ item: null, motion: null, attribution: null });
      setLayerB({ item: null, motion: null, attribution: null });
      setAttribution(null);
      return;
    }

    let cancelled = false;

    const getResolved = async (index: number): Promise<Resolved | null> => {
      if (isLocal) {
        const item = playlist[index % playlist.length];
        if (!item) return null;
        return { item, attribution: null };
      }
      const cachedMem = unsplashCacheRef.current.get(index);
      if (cachedMem) return { item: cachedMem.item, attribution: cachedMem.attribution };

      const res = await fetchUnsplashRandomImage({
        query: settings.unsplashQuery,
        orientation: settings.unsplashOrientation,
        durationMs: refreshMs
      });
      if (!res) return null;
      unsplashCacheRef.current.set(index, { item: res.item, attribution: res.attribution });
      return { item: res.item, attribution: res.attribution };
    };

    const start = async (): Promise<void> => {
      if (isLocal) {
        const firstResolved = await getResolved(indexRef.current);
        if (cancelled || !firstResolved) return;

        setFadeMs(crossfadeMs);
        activeRef.current = "a";
        setActive("a");
        setLayerA({ item: firstResolved.item, motion: randomMotion(), attribution: firstResolved.attribution });
        setLayerB({ item: null, motion: null, attribution: null });
        setAttribution(firstResolved.attribution);

        void preloadWallpaper(firstResolved.item);

        const scheduleNext = (currentIndex: number, current: Resolved) => {
          const nextIndex = currentIndex + 1;

          const preloadLead = Math.min(5000, Math.max(0, current.item.duration - crossfadeMs - 250));
          const preloadTimer = window.setTimeout(() => {
            void (async () => {
              const nextResolved = await getResolved(nextIndex);
              if (cancelled || !nextResolved) return;
              void preloadWallpaper(nextResolved.item);
            })();
          }, preloadLead);
          timers.current.push(preloadTimer);

          const switchTimer = window.setTimeout(() => {
            void (async () => {
              const nextResolved = await getResolved(nextIndex);
              if (cancelled || !nextResolved) return;

              const nextLayer = activeRef.current === "a" ? "b" : "a";
              if (nextLayer === "a")
                setLayerA({ item: nextResolved.item, motion: randomMotion(), attribution: nextResolved.attribution });
              else
                setLayerB({ item: nextResolved.item, motion: randomMotion(), attribution: nextResolved.attribution });

              requestAnimationFrame(() => {
                if (cancelled) return;
                setFadeMs(crossfadeMs);
                activeRef.current = nextLayer;
                setActive(nextLayer);
                setAttribution(nextResolved.attribution);
              });

              indexRef.current = nextIndex;
              scheduleNext(nextIndex, nextResolved);
            })();
          }, current.item.duration);
          timers.current.push(switchTimer);
        };

        scheduleNext(indexRef.current, firstResolved);
        return;
      }

      // Unsplash: show `wallpapers.json` once as a placeholder on first load, then swap to cached/loaded remote.
      const query = settings.unsplashQuery;
      const orientation = settings.unsplashOrientation;

      let placeholderTimer: number | null = null;
      const showPlaceholder = () => {
        const placeholder = fallback[indexRef.current % fallback.length] ?? null;
        if (!placeholder) return;
        activeRef.current = "a";
        setActive("a");
        setLayerA({ item: placeholder, motion: randomMotion(), attribution: null });
        setLayerB({ item: null, motion: null, attribution: null });
        setAttribution(null);
        void preloadWallpaper(placeholder);
      };

      if (!initializedRef.current) {
        // If cache read is slow, avoid a blank screen on the first paint.
        placeholderTimer = window.setTimeout(showPlaceholder, 150);
        initializedRef.current = true;
      }

      const cached = await loadUnsplashCache({ query, orientation });
      const now = Date.now();
      if (cached && now - cached.fetchedAt < refreshMs) {
        if (placeholderTimer !== null) window.clearTimeout(placeholderTimer);
        const resolved = cacheToResolved(cached, refreshMs);
        await preloadWallpaper(resolved.item);
        const nextLayer = activeRef.current === "a" ? "b" : "a";
        if (nextLayer === "a")
          setLayerA({ item: resolved.item, motion: randomMotion(), attribution: resolved.attribution });
        else
          setLayerB({ item: resolved.item, motion: randomMotion(), attribution: resolved.attribution });

        requestAnimationFrame(() => {
          if (cancelled) return;
          setFadeMs(0);
          activeRef.current = nextLayer;
          setActive(nextLayer);
          setAttribution(resolved.attribution);
          requestAnimationFrame(() => {
            if (cancelled) return;
            setFadeMs(crossfadeMs);
          });
        });

        const untilRefresh = Math.max(1000, refreshMs - (now - cached.fetchedAt));
        const t = window.setTimeout(() => {
          indexRef.current += 1;
          void start();
        }, untilRefresh);
        timers.current.push(t);
        return;
      }

      // No fresh cache: fetch now, but don't show a blank screen.
      if (placeholderTimer !== null) {
        window.clearTimeout(placeholderTimer);
        placeholderTimer = null;
      }
      if (!initializedRef.current) {
        showPlaceholder();
        initializedRef.current = true;
      }

      const fetched = await getResolved(indexRef.current);
      if (cancelled || !fetched) {
        const retry = window.setTimeout(() => {
          indexRef.current += 1;
          void start();
        }, 60_000);
        timers.current.push(retry);
        return;
      }

      await preloadWallpaper(fetched.item);

      if (fetched.attribution) {
        await saveUnsplashCache({
          fetchedAt: Date.now(),
          query,
          orientation,
          src: fetched.item.src,
          attribution: fetched.attribution
        });
      }

      const nextLayer = activeRef.current === "a" ? "b" : "a";
      if (nextLayer === "a") setLayerA({ item: fetched.item, motion: randomMotion(), attribution: fetched.attribution });
      else setLayerB({ item: fetched.item, motion: randomMotion(), attribution: fetched.attribution });

      requestAnimationFrame(() => {
        if (cancelled) return;
        setFadeMs(crossfadeMs);
        activeRef.current = nextLayer;
        setActive(nextLayer);
        setAttribution(fetched.attribution);
      });

      const refreshTimer = window.setTimeout(() => {
        indexRef.current += 1;
        void start();
      }, refreshMs);
      timers.current.push(refreshTimer);
    };

    void start();

    return () => {
      cancelled = true;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    playlist,
    fallback,
    settings.wallpaperEnabled,
    settings.wallpaperAttribution,
    settings.wallpaperSource,
    settings.unsplashQuery,
    settings.unsplashOrientation,
    crossfadeMs,
    kenBurnsMs,
    motionEnabled
  ]);

  if (!settings.wallpaperEnabled || (layerA.item === null && layerB.item === null)) return null;

  return (
    <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        className={`absolute inset-0 transition-opacity ease will-change-opacity ${
          active === "a" ? "opacity-100" : "opacity-0"
        }`}
        style={{ transitionDuration: `${fadeMs}ms` }}
      >
        {layerA.item ? (
          <Media item={layerA.item} motionEnabled={motionEnabled} kenBurnsMs={kenBurnsMs} motion={layerA.motion} />
        ) : null}
      </div>
      <div
        className={`absolute inset-0 transition-opacity ease will-change-opacity ${
          active === "b" ? "opacity-100" : "opacity-0"
        }`}
        style={{ transitionDuration: `${fadeMs}ms` }}
      >
        {layerB.item ? (
          <Media item={layerB.item} motionEnabled={motionEnabled} kenBurnsMs={kenBurnsMs} motion={layerB.motion} />
        ) : null}
      </div>

      <div className="absolute inset-0 z-10 pointer-events-none bg-wallpaperOverlay" />
    </div>
  );
}
