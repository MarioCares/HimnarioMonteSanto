import {
	createPublicReadCache,
	type OpenPublicReadCache,
	PUBLIC_READ_CACHE_CONTROL,
	PUBLIC_READ_CACHE_TTL_SECONDS,
	type PublicReadCacheStore,
} from "@/shared/backend/http/public-read-cache";
export const HYMN_CACHE_TTL_SECONDS = PUBLIC_READ_CACHE_TTL_SECONDS;
export const HYMN_PUBLIC_CACHE_CONTROL = PUBLIC_READ_CACHE_CONTROL;
export type HymnCacheStore = PublicReadCacheStore;
export type OpenHymnCache = OpenPublicReadCache;
export function createHymnReadCache(
	options: { openCache?: OpenHymnCache } = {},
) {
	return createPublicReadCache({
		...options,
		cacheName: "hymn-reads-v1",
		namespace: "hymn-cache",
		header: "X-Hymn-Cache",
	});
}
export type HymnReadCache = ReturnType<typeof createHymnReadCache>;
