import * as Schema from "effect/Schema";

import { readLocalStorageValue, writeLocalStorageValue } from "../../hooks/useLocalStorage";

export const UNSPLASH_ACCESS_KEY_STORAGE_KEY = "t3code:unsplash-access-key:v1";
export const UnsplashAccessKeySchema = Schema.String;

const CACHE_STORAGE_KEY = "t3code:unsplash-backgrounds:v1";
const KEYWORDS = ["japan", "new zealand", "alpaca"] as const;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// Unsplash requires attribution links to carry these parameters.
const UTM = "utm_source=t3code&utm_medium=referral";

const UnsplashPhotoSchema = Schema.Struct({
  id: Schema.String,
  rawUrl: Schema.String,
  color: Schema.String,
  alt: Schema.NullOr(Schema.String),
  photographer: Schema.String,
  photographerUrl: Schema.String,
  photoUrl: Schema.String,
  downloadLocation: Schema.String,
});
export type UnsplashPhoto = typeof UnsplashPhotoSchema.Type;

const UnsplashCacheSchema = Schema.Struct({
  fetchedAt: Schema.Number,
  keywords: Schema.String,
  accessKey: Schema.String,
  photos: Schema.Array(UnsplashPhotoSchema),
});
type UnsplashCache = typeof UnsplashCacheSchema.Type;

const SearchResponseSchema = Schema.Struct({
  results: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      color: Schema.NullOr(Schema.String),
      alt_description: Schema.NullOr(Schema.String),
      urls: Schema.Struct({ raw: Schema.String }),
      links: Schema.Struct({ html: Schema.String, download_location: Schema.String }),
      user: Schema.Struct({
        name: Schema.String,
        links: Schema.Struct({ html: Schema.String }),
      }),
    }),
  ),
});
const decodeSearchResponse = Schema.decodeUnknownSync(SearchResponseSchema);

const keywordsKey = KEYWORDS.join(",");

/** Cached photos for this key, or null when there are none or they are a day old. */
export function readFreshUnsplashPhotos(
  accessKey: string,
  now = Date.now(),
): ReadonlyArray<UnsplashPhoto> | null {
  const cache = readLocalStorageValue<UnsplashCache | null, unknown>(
    CACHE_STORAGE_KEY,
    null,
    Schema.NullOr(UnsplashCacheSchema),
  );
  if (
    cache === null ||
    cache.accessKey !== accessKey ||
    cache.keywords !== keywordsKey ||
    now - cache.fetchedAt > CACHE_TTL_MS ||
    cache.photos.length === 0
  ) {
    return null;
  }
  return cache.photos;
}

async function searchKeyword(accessKey: string, keyword: string): Promise<UnsplashPhoto[]> {
  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", keyword);
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("per_page", "30");
  url.searchParams.set("content_filter", "high");
  // A query key, not headers: custom headers need a CORS preflight, which fails from t3code://app.
  url.searchParams.set("client_id", accessKey);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unsplash search failed with ${response.status}`);
  return decodeSearchResponse(await response.json()).results.map((photo) => ({
    id: photo.id,
    rawUrl: photo.urls.raw,
    color: photo.color ?? "#808080",
    alt: photo.alt_description,
    photographer: photo.user.name,
    photographerUrl: `${photo.user.links.html}?${UTM}`,
    photoUrl: `${photo.links.html}?${UTM}`,
    downloadLocation: photo.links.download_location,
  }));
}

let inFlight: { accessKey: string; request: Promise<ReadonlyArray<UnsplashPhoto>> } | null = null;

/** Searches every keyword and caches the combined list for a day; callers share one request. */
export function fetchUnsplashPhotos(accessKey: string): Promise<ReadonlyArray<UnsplashPhoto>> {
  if (inFlight?.accessKey === accessKey) return inFlight.request;
  const request = searchAllKeywords(accessKey).finally(() => {
    if (inFlight?.request === request) inFlight = null;
  });
  inFlight = { accessKey, request };
  return request;
}

async function searchAllKeywords(accessKey: string): Promise<ReadonlyArray<UnsplashPhoto>> {
  const results = await Promise.all(KEYWORDS.map((keyword) => searchKeyword(accessKey, keyword)));
  const seen = new Set<string>();
  const photos = results.flat().filter((photo) => !seen.has(photo.id) && seen.add(photo.id));
  writeLocalStorageValue(
    CACHE_STORAGE_KEY,
    { fetchedAt: Date.now(), keywords: keywordsKey, accessKey, photos },
    null,
    Schema.NullOr(UnsplashCacheSchema),
  );
  return photos;
}

/** Unsplash's guidelines ask apps to report each photo they put to use. */
export function trackUnsplashUse(accessKey: string, photo: UnsplashPhoto): void {
  const url = new URL(photo.downloadLocation);
  url.searchParams.set("client_id", accessKey);
  void fetch(url).catch(() => undefined);
}

export function unsplashImageUrl(photo: UnsplashPhoto, cssWidth: number, dpr: number): string {
  // Width in 400px steps so resizes reuse the CDN's cached renditions.
  const width = Math.min(2400, Math.ceil(cssWidth / 400) * 400);
  return `${photo.rawUrl}&w=${width}&dpr=${Math.min(2, Math.max(1, Math.round(dpr)))}&q=75&auto=format&fit=crop`;
}

export function unsplashThumbnailUrl(photo: UnsplashPhoto, size: number): string {
  return `${photo.rawUrl}&w=${size}&h=${size}&dpr=2&q=60&auto=format&fit=crop`;
}

export function unsplashCreditUrl(): string {
  return `https://unsplash.com/?${UTM}`;
}
