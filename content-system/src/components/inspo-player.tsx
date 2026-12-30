import { PLATFORM_LABELS, isEmbedUrl, videoRef } from "@/lib/research/video-ref";

/**
 * Plays an inspiration video inside the app, using the platform's own player
 * in a frame. The frame is sandboxed without pop-ups or top-level navigation,
 * so tapping around inside it cannot carry the person off to another site.
 */
export function InspoPlayer({ url, title }: { url: string; title?: string }) {
  const ref = videoRef(url);
  const src = ref.embedUrl && isEmbedUrl(ref.embedUrl) ? ref.embedUrl : null;

  return (
    <div className="mx-auto w-full max-w-[380px]">
      <div className="relative aspect-[9/16] overflow-hidden rounded-3xl border border-ink/10 bg-black">
        {src ? (
          <iframe
            src={src}
            title={title || `${PLATFORM_LABELS[ref.platform]} video`}
            loading="lazy"
            allow="fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white/80">
            This one cannot be played here. Use the link below to watch it.
          </div>
        )}
      </div>
    </div>
  );
}

/** A closed "Watch the inspiration" row that opens the player in place. */
export function InspoWatch({ url, label = "Watch the inspiration" }: { url: string; label?: string }) {
  if (!url) return null;
  return (
    <details className="group w-full">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <span aria-hidden>▶</span>
        {label}
      </summary>
      <div className="mt-3">
        <InspoPlayer url={url} />
      </div>
    </details>
  );
}
