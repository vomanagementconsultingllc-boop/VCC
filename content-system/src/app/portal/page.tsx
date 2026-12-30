import type { Metadata } from "next";
import Link from "next/link";
import { Guide } from "@/components/guide";
import { InspoWatch } from "@/components/inspo-player";
import { Eyebrow, buttonClass } from "@/components/ui";
import { firstName, requireOnboardedClient, weekLabel } from "@/lib/portal";
import { signedThumbs } from "@/lib/research/thumbs";
import { PLATFORM_LABELS, type Platform } from "@/lib/research/video-ref";

export const metadata: Metadata = { title: "Step 1: Plan" };

/**
 * Step 1. Two things can be waiting here, and nothing else is shown:
 * scripts to say yes to, and videos to pick as inspiration.
 */
export default async function PlanPage() {
  const { user, supabase } = await requireOnboardedClient();
  const [{ data: scripts }, { data: inspoRows }] = await Promise.all([
    supabase
      .from("scripts")
      .select("id, title, hook, stage, inspo_url, week_of, sent_at")
      .order("week_of", { ascending: false, nullsFirst: false })
      .order("sent_at", { ascending: false }),
    supabase
      .from("client_inspos")
      .select("id, platform, creator_handle, hook_text, caption, thumb_path, status, created_at")
      .in("status", ["suggested", "added"])
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

  const toApprove = (scripts ?? []).filter((s) => s.stage === "sent_to_client");
  const toShoot = (scripts ?? []).filter((s) => s.stage === "awaiting_footage").length;
  const name = firstName(user.fullName);
  // Ones still to look at come first; ones already added stay as a tick.
  const inspos = [...(inspoRows ?? [])].sort((a, b) => Number(a.status === "added") - Number(b.status === "added"));
  const toPick = inspos.filter((i) => i.status === "suggested").length;
  const thumbs = await signedThumbs(supabase, inspos.map((i) => i.thumb_path));

  return (
    <div className="space-y-5">
      <header>
        <Eyebrow>Step 1 of 3</Eyebrow>
        <h1 className="mt-1 font-display text-4xl text-ink">Plan your week</h1>
      </header>

      {toApprove.length > 0 ? (
        <Guide mood="happy">
          {name ? `${name}, ` : ""}I found {toApprove.length === 1 ? "a video" : `${toApprove.length} videos`} for you this
          week. Each one opens with a hook that is already working for someone like you. Watch the inspiration, read
          your version, and say yes to the ones you want to shoot.
        </Guide>
      ) : toPick > 0 ? (
        <Guide mood="happy">
          {name ? `${name}, ` : ""}I found {toPick === 1 ? "a video" : `${toPick} videos`} that {toPick === 1 ? "is" : "are"} working
          for people like you. Tap one to watch it. If you want your own version, tap Add inspo.
        </Guide>
      ) : (
        <Guide mood={toShoot > 0 ? "cheer" : "think"}>
          {toShoot > 0
            ? `All planned. You have ${toShoot} ready to film. Head to step 2.`
            : inspos.length > 0
              ? "Got your picks. I am writing your versions now, and I will email you the moment they are ready."
              : "I am out finding your next videos. New ones land every week, and I will email you the moment they are here."}
        </Guide>
      )}

      <ol className="space-y-4">
        {toApprove.map((script, index) => (
          <li key={script.id} className="panel border border-ink/10 p-5">
            <Eyebrow className="text-ink-2">
              Video {index + 1} of {toApprove.length}
              {script.week_of ? ` · ${weekLabel(script.week_of)}` : ""}
            </Eyebrow>
            <p className="mt-2 font-display text-2xl leading-snug text-ink">“{script.hook || script.title}”</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/portal/scripts/${script.id}`} className={buttonClass("primary")}>
                Read my version
              </Link>
            </div>
            {script.inspo_url && (
              <div className="mt-3">
                <InspoWatch url={script.inspo_url} />
              </div>
            )}
          </li>
        ))}
      </ol>

      {inspos.length > 0 && (
        <section aria-labelledby="inspo-heading">
          <Eyebrow id="inspo-heading" className="text-ink-2">
            {toPick > 0 ? "Pick your inspiration" : "Your picks"}
          </Eyebrow>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {inspos.map((inspo) => {
              const thumb = inspo.thumb_path ? thumbs.get(inspo.thumb_path) : undefined;
              const added = inspo.status === "added";
              return (
                <li key={inspo.id}>
                  <Link
                    href={`/portal/inspo/${inspo.id}`}
                    className="group relative block aspect-[9/16] overflow-hidden rounded-2xl border border-ink/10 bg-surface-2"
                    aria-label={`Watch the video from @${inspo.creator_handle || "this creator"}${added ? " (added)" : ""}`}
                  >
                    {thumb ? (
                      // A short-lived signed link to a private file, so the image optimiser is not used.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-surface-2 to-black/60 p-3 text-center font-display text-lg leading-snug text-ink">
                        {inspo.hook_text ? `“${inspo.hook_text.slice(0, 90)}”` : PLATFORM_LABELS[inspo.platform as Platform] ?? "Video"}
                      </span>
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" aria-hidden />
                    {!added && (
                      <span
                        className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-lg text-white backdrop-blur-sm transition group-hover:scale-110"
                        aria-hidden
                      >
                        ▶
                      </span>
                    )}
                    {added && (
                      <span className="absolute right-2 top-2 rounded-full bg-gold px-2.5 py-1 text-xs font-semibold text-on-gold">
                        ✓ Added
                      </span>
                    )}
                    <span className="absolute inset-x-2 bottom-2 truncate text-xs font-semibold text-white">
                      @{inspo.creator_handle || "creator"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {toApprove.length === 0 && toShoot > 0 && (
        <Link href="/portal/shoot" className={buttonClass("primary", "w-full")}>
          Go to step 2: Shoot
        </Link>
      )}
    </div>
  );
}
