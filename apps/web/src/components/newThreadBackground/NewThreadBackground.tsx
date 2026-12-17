import { T, useGT, Var } from "gt-react";
import { ImageOffIcon } from "lucide-react";
import { useEffect, useState } from "react";
import * as Schema from "effect/Schema";

import { readLocalStorageValue, useLocalStorage } from "../../hooks/useLocalStorage";
import { cn } from "../../lib/utils";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import {
  fetchUnsplashPhotos,
  readFreshUnsplashPhotos,
  trackUnsplashUse,
  UNSPLASH_ACCESS_KEY_STORAGE_KEY,
  UnsplashAccessKeySchema,
  unsplashCreditUrl,
  unsplashImageUrl,
  unsplashThumbnailUrl,
  type UnsplashPhoto,
} from "./unsplash";

const HIDDEN_STORAGE_KEY = "t3code:new-thread-background-hidden:v1";
const PICKER_SIZE = 4;

function shuffle(photos: ReadonlyArray<UnsplashPhoto>): UnsplashPhoto[] {
  const shuffled = [...photos];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other]!, shuffled[index]!];
  }
  return shuffled;
}

const backgroundUrl = (photo: UnsplashPhoto) =>
  unsplashImageUrl(photo, window.innerWidth, window.devicePixelRatio);

// The next visit's photo is chosen and downloaded ahead of time, so the page opens on it.
const loadedUrls = new Set<string>();
let upcoming: UnsplashPhoto | null = null;

function preload(photo: UnsplashPhoto) {
  const url = backgroundUrl(photo);
  if (loadedUrls.has(url)) return;
  const image = new Image();
  image.onload = () => loadedUrls.add(url);
  image.src = url;
}

function prepareUpcoming(key: string, current: UnsplashPhoto | null = null) {
  const choose = (photos: ReadonlyArray<UnsplashPhoto>) => {
    upcoming = shuffle(photos).find((photo) => photo.id !== current?.id) ?? null;
    if (upcoming) preload(upcoming);
  };
  const photos = readFreshUnsplashPhotos(key);
  if (photos) choose(photos);
  else void fetchUnsplashPhotos(key).then(choose, () => undefined);
}

if (typeof window !== "undefined") {
  const key = readLocalStorageValue(UNSPLASH_ACCESS_KEY_STORAGE_KEY, "", UnsplashAccessKeySchema);
  if (key.trim()) prepareUpcoming(key.trim());
}

/** The upcoming photo first, then random others, so the picker always offers a change. */
function pickPhotos(photos: ReadonlyArray<UnsplashPhoto> | null): UnsplashPhoto[] {
  if (!photos || photos.length === 0) return [];
  const lead = upcoming && photos.some((photo) => photo.id === upcoming?.id) ? [upcoming] : [];
  const rest = shuffle(photos.filter((photo) => photo.id !== upcoming?.id));
  return [...lead, ...rest].slice(0, PICKER_SIZE);
}

/** A random Unsplash photo behind the new thread page, once an access key is set in Settings. */
export function NewThreadBackground() {
  const gt = useGT();
  const [accessKey] = useLocalStorage(UNSPLASH_ACCESS_KEY_STORAGE_KEY, "", UnsplashAccessKeySchema);
  const [hidden, setHidden] = useLocalStorage(HIDDEN_STORAGE_KEY, false, Schema.Boolean);
  const key = accessKey.trim();
  const initialOptions = () => (key ? pickPhotos(readFreshUnsplashPhotos(key)) : []);
  const [state, setState] = useState(() => {
    const options = initialOptions();
    return { key, options, photo: options[0] ?? null };
  });
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  if (state.key !== key) {
    const options = initialOptions();
    setState({ key, options, photo: options[0] ?? null });
  }
  const { photo, options } = state;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fetches the photo list from Unsplash when the cache is missing or a day old
  useEffect(() => {
    if (!key || photo) return;
    let cancelled = false;
    fetchUnsplashPhotos(key).then(
      (photos) => {
        if (cancelled) return;
        const next = pickPhotos(photos);
        setState({ key, options: next, photo: next[0] ?? null });
      },
      (error: unknown) => console.warn("Could not load Unsplash backgrounds.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [key, photo]);

  const shownPhoto = hidden ? null : photo;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reports the shown photo to Unsplash, as its API guidelines require, and downloads the next visit's photo
  useEffect(() => {
    if (!key || !shownPhoto) return;
    trackUnsplashUse(key, shownPhoto);
    prepareUpcoming(key, shownPhoto);
  }, [key, shownPhoto]);

  if (!key || options.length === 0) return null;
  const src = shownPhoto ? backgroundUrl(shownPhoto) : null;
  const imageReady = src !== null && (loadedUrl === src || loadedUrls.has(src));
  return (
    <>
      {shownPhoto && src ? (
        <div
          aria-hidden
          data-new-thread-photo
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          style={{ backgroundColor: shownPhoto.color }}
        >
          <img
            src={src}
            alt=""
            decoding="async"
            onLoad={() => {
              loadedUrls.add(src);
              setLoadedUrl(src);
            }}
            className={cn(
              "size-full object-cover transition-opacity duration-500 motion-reduce:transition-none",
              imageReady ? "opacity-100" : "opacity-0",
            )}
          />
          {/* Just enough shade for the white headline on a bright sky. */}
          <div className="absolute inset-0 bg-linear-to-b from-black/20 via-black/5 to-black/25" />
        </div>
      ) : null}
      {shownPhoto ? (
        <p className="absolute start-3 bottom-3 z-30 max-w-[40%] truncate text-2xs text-white/80 text-shadow-sm">
          <T>
            Photo by{" "}
            <a
              href={shownPhoto.photographerUrl}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-2 hover:text-white hover:underline"
            >
              <Var>{shownPhoto.photographer}</Var>
            </a>{" "}
            on{" "}
            <a
              href={unsplashCreditUrl()}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-2 hover:text-white hover:underline"
            >
              Unsplash
            </a>
          </T>
        </p>
      ) : null}
      <div
        role="group"
        aria-label={gt`New thread background`}
        className="surface-glass absolute end-3 bottom-3 z-30 flex items-center gap-1 rounded-xl border border-white/30 p-1 shadow-sm"
      >
        {options.map((option) => {
          const selected = shownPhoto?.id === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              aria-label={option.alt ?? gt`Photo by ${{ name: option.photographer }}`}
              onClick={() => {
                setHidden(false);
                setState((current) => ({ ...current, photo: option }));
              }}
              className={cn(
                "size-8 cursor-pointer overflow-hidden rounded-lg bg-cover bg-center outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                selected ? "ring-2 ring-inset ring-white" : "opacity-85 hover:opacity-100",
              )}
              style={{
                backgroundColor: option.color,
                backgroundImage: `url("${unsplashThumbnailUrl(option, 32)}")`,
              }}
            />
          );
        })}
        <SharedTooltipTrigger
          render={
            <button
              type="button"
              aria-pressed={hidden}
              aria-label={gt`No background`}
              onClick={() => setHidden(true)}
              className={cn(
                "flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-black/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring dark:hover:bg-white/10",
                hidden && "bg-black/5 text-foreground dark:bg-white/10",
              )}
            />
          }
          label={gt`No background`}
          side="top"
        >
          <ImageOffIcon className="size-4" aria-hidden />
        </SharedTooltipTrigger>
      </div>
    </>
  );
}
