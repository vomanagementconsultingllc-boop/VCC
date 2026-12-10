import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { BUCKETS } from "@/lib/storage";
import { videoRef } from "./video-ref";

/**
 * Thumbnails for research videos.
 *
 * Platforms hand out picture links that stop working after a few hours, so a
 * copy is kept in the private "inspo-thumbs" bucket. PRIVACY: the only thing
 * sent to a platform here is the public link of the video itself. No client
 * name, script or niche goes with it.
 *
 * The server only ever fetches from the addresses below. A link pasted by a
 * person is checked against the same list, so this cannot be pointed at an
 * internal address.
 */
const IMAGE_HOST_SUFFIXES = [
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokcdn-eu.com",
  "ttwstatic.com",
  "ytimg.com",
  "cdninstagram.com",
  "fbcdn.net",
];
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 7000;
const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

type Fetch = typeof fetch;
export type VideoFacts = { imageUrl: string | null; caption: string; author: string; videoId: string | null };

export function isAllowedImageUrl(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
  const h = u.hostname.toLowerCase();
  return IMAGE_HOST_SUFFIXES.some((suffix) => h === suffix || h.endsWith(`.${suffix}`));
}

/**
 * Ask the platform's public "oEmbed" address about one video: its picture,
 * caption and creator. TikTok and YouTube answer without a login. Instagram
 * does not, so it returns nothing and the picture is added by hand.
 */
export async function lookupVideo(sourceUrl: string, fetchImpl: Fetch = fetch): Promise<VideoFacts | null> {
  const ref = videoRef(sourceUrl);
  if (ref.platform === "youtube" && ref.videoId) {
    const facts: VideoFacts = {
      imageUrl: `https://i.ytimg.com/vi/${ref.videoId}/hqdefault.jpg`,
      caption: "",
      author: "",
      videoId: ref.videoId,
    };
    const data = await oembed(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(sourceUrl)}`, fetchImpl);
    if (data) {
      facts.caption = str(data.title);
      facts.author = str(data.author_name);
    }
    return facts;
  }
  if (ref.platform === "tiktok") {
    const data = await oembed(`https://www.tiktok.com/oembed?url=${encodeURIComponent(sourceUrl)}`, fetchImpl);
    if (!data) return null;
    const id = str(data.embed_product_id);
    return {
      imageUrl: str(data.thumbnail_url) || null,
      caption: str(data.title),
      author: str(data.author_unique_id) || str(data.author_name),
      videoId: /^\d{6,25}$/.test(id) ? id : ref.videoId,
    };
  }
  return null;
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");

async function oembed(url: string, fetchImpl: Fetch): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetchImpl(url, {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Download one picture from an allowed address. Null if it is not a small image. */
export async function fetchImage(
  url: string,
  fetchImpl: Fetch = fetch,
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  if (!isAllowedImageUrl(url)) return null;
  try {
    // No redirects: a redirect could lead somewhere that is not on the list.
    const res = await fetchImpl(url, { redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!EXTENSIONS[contentType]) return null;
    const declared = Number(res.headers.get("content-length") ?? "0");
    if (declared > MAX_BYTES) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) return null;
    return { bytes, contentType };
  } catch {
    return null;
  }
}

/** Save a picture for one research video and record where it is. Returns the stored name. */
export async function storeThumb(
  supabase: SupabaseClient<Database>,
  researchItemId: string,
  imageUrl: string,
  fetchImpl: Fetch = fetch,
): Promise<string | null> {
  const image = await fetchImage(imageUrl, fetchImpl);
  if (!image) return null;
  const path = `${researchItemId}.${EXTENSIONS[image.contentType]}`;
  const { error } = await supabase.storage
    .from(BUCKETS.inspoThumbs)
    .upload(path, image.bytes, { contentType: image.contentType, upsert: true });
  if (error) return null;
  await supabase.from("research_items").update({ thumb_path: path }).eq("id", researchItemId);
  return path;
}

/**
 * Make sure a research video has a stored picture, fetching one if the
 * platform offers it. Best effort: a video without a picture still works,
 * it just shows a plain card.
 */
export async function ensureThumb(
  supabase: SupabaseClient<Database>,
  item: { id: string; source_url: string; thumb_path: string | null },
  fetchImpl: Fetch = fetch,
): Promise<{ thumbPath: string | null; facts: VideoFacts | null }> {
  const facts = await lookupVideo(item.source_url, fetchImpl);
  if (item.thumb_path) return { thumbPath: item.thumb_path, facts };
  if (!facts?.imageUrl) return { thumbPath: null, facts };
  return { thumbPath: await storeThumb(supabase, item.id, facts.imageUrl, fetchImpl), facts };
}

/** Short-lived links for a set of stored pictures, keyed by stored name. */
export async function signedThumbs(
  supabase: SupabaseClient<Database>,
  paths: (string | null)[],
): Promise<Map<string, string>> {
  const wanted = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  const out = new Map<string, string>();
  if (wanted.length === 0) return out;
  const { data } = await supabase.storage.from(BUCKETS.inspoThumbs).createSignedUrls(wanted, 60 * 60);
  for (const row of data ?? []) {
    if (row.path && row.signedUrl) out.set(row.path, row.signedUrl);
  }
  return out;
}
