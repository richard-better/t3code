import { T, Var } from "gt-react";
import { useEffect, useState } from "react";

import { useLocalStorage } from "../../hooks/useLocalStorage";
import { cn } from "../../lib/utils";
import {
  fetchUnsplashPhotos,
  readFreshUnsplashPhotos,
  trackUnsplashUse,
  UNSPLASH_ACCESS_KEY_STORAGE_KEY,
  UnsplashAccessKeySchema,
  unsplashCreditUrl,
  unsplashImageUrl,
  type UnsplashPhoto,
} from "./unsplash";

function pickPhoto(photos: ReadonlyArray<UnsplashPhoto> | null): UnsplashPhoto | null {
  if (!photos || photos.length === 0) return null;
  return photos[Math.floor(Math.random() * photos.length)] ?? null;
}

/** A random Unsplash photo behind the new thread page, once an access key is set in Settings. */
export function NewThreadBackground() {
  const [accessKey] = useLocalStorage(UNSPLASH_ACCESS_KEY_STORAGE_KEY, "", UnsplashAccessKeySchema);
  const key = accessKey.trim();
  const [chosen, setChosen] = useState(() => ({
    key,
    photo: key ? pickPhoto(readFreshUnsplashPhotos(key)) : null,
  }));
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  if (chosen.key !== key) {
    setChosen({ key, photo: key ? pickPhoto(readFreshUnsplashPhotos(key)) : null });
  }
  const photo = chosen.photo;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fetches the photo list from Unsplash when the cache is missing or a day old
  useEffect(() => {
    if (!key || photo) return;
    let cancelled = false;
    fetchUnsplashPhotos(key).then(
      (photos) => {
        if (!cancelled) setChosen({ key, photo: pickPhoto(photos) });
      },
      (error: unknown) => console.warn("Could not load Unsplash backgrounds.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [key, photo]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reports the shown photo to Unsplash, as its API guidelines require
  useEffect(() => {
    if (key && photo) trackUnsplashUse(key, photo);
  }, [key, photo]);

  if (!key || !photo) return null;
  const src = unsplashImageUrl(photo, window.innerWidth, window.devicePixelRatio);
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        style={{ backgroundColor: photo.color }}
      >
        <img
          src={src}
          alt=""
          decoding="async"
          onLoad={() => setLoadedUrl(src)}
          className={cn(
            "size-full object-cover transition-opacity duration-500 motion-reduce:transition-none",
            loadedUrl === src ? "opacity-100" : "opacity-0",
          )}
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/35 via-background/55 to-background/80" />
      </div>
      <p className="absolute right-3 bottom-2 z-30 max-w-[60%] truncate text-2xs text-muted-foreground">
        <T>
          Photo by{" "}
          <a
            href={photo.photographerUrl}
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:text-foreground hover:underline"
          >
            <Var>{photo.photographer}</Var>
          </a>{" "}
          on{" "}
          <a
            href={unsplashCreditUrl()}
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:text-foreground hover:underline"
          >
            Unsplash
          </a>
        </T>
      </p>
    </>
  );
}
