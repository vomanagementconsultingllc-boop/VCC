/**
 * Turn a link to a short video into what the app needs to show it without
 * sending anyone to another site: which platform it is on and the address of
 * that platform's own embeddable player.
 *
 * Only the three platforms' official player addresses are ever produced, and
 * `isEmbedUrl` checks an address against the same list before it is put in a
 * page, so a stored link can never make the app frame an arbitrary site.
 */
export type Platform = "tiktok" | "instagram" | "youtube" | "other";

export type VideoRef = { platform: Platform; videoId: string | null; embedUrl: string | null };

function parse(url: string): URL | null {
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

const host = (u: URL) => u.hostname.toLowerCase().replace(/^(www|m|vm|vt)\./, "");

export function tiktokEmbed(videoId: string): string {
  return `https://www.tiktok.com/player/v1/${videoId}?rel=0&music_info=0&description=0`;
}

export function videoRef(url: string): VideoRef {
  const u = parse(url);
  if (!u) return { platform: "other", videoId: null, embedUrl: null };
  const h = host(u);
  const path = u.pathname;

  if (h === "tiktok.com") {
    // Full links carry the id; short share links (vm.tiktok.com/abc) do not.
    const id = path.match(/\/(?:video|photo|v)\/(\d{6,25})/)?.[1] ?? null;
    return { platform: "tiktok", videoId: id, embedUrl: id ? tiktokEmbed(id) : null };
  }
  if (h === "instagram.com") {
    const code = path.match(/\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]{5,20})/)?.[1] ?? null;
    return {
      platform: "instagram",
      videoId: code,
      embedUrl: code ? `https://www.instagram.com/reel/${code}/embed/` : null,
    };
  }
  if (h === "youtube.com" || h === "youtu.be" || h === "youtube-nocookie.com") {
    const id =
      (h === "youtu.be" ? path.match(/^\/([A-Za-z0-9_-]{11})/)?.[1] : null) ??
      path.match(/\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/)?.[1] ??
      (/^[A-Za-z0-9_-]{11}$/.test(u.searchParams.get("v") ?? "") ? u.searchParams.get("v") : null) ??
      null;
    return {
      platform: "youtube",
      videoId: id,
      embedUrl: id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1` : null,
    };
  }
  return { platform: "other", videoId: null, embedUrl: null };
}

const EMBED_PATTERNS = [
  /^https:\/\/www\.tiktok\.com\/player\/v1\/\d{6,25}\?[a-z0-9_=&]*$/,
  /^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]{5,20}\/embed\/$/,
  /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}\?[a-z0-9_=&]*$/,
];

/** True only for an address this module could have produced. */
export function isEmbedUrl(url: string): boolean {
  return EMBED_PATTERNS.some((pattern) => pattern.test(url));
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  other: "Video",
};
