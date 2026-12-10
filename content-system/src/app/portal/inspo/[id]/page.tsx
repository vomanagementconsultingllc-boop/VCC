import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Guide } from "@/components/guide";
import { InspoPlayer } from "@/components/inspo-player";
import { Eyebrow, buttonClass } from "@/components/ui";
import { isUuid } from "@/lib/forms";
import { requireOnboardedClient } from "@/lib/portal";
import { PLATFORM_LABELS, type Platform } from "@/lib/research/video-ref";
import { addInspo, passInspo } from "../../actions";

export const metadata: Metadata = { title: "Watch" };

/**
 * One inspiration video: watch it here, read its caption, then say whether
 * you want your own version. Nothing on this page sends the person elsewhere
 * unless they choose the small "open the original" link.
 */
export default async function InspoPage({ params }: PageProps<"/portal/inspo/[id]">) {
  const { supabase } = await requireOnboardedClient();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  // Row level security only returns videos that were sent to this client.
  const { data: inspo } = await supabase
    .from("client_inspos")
    .select("id, source_url, platform, creator_handle, caption, status")
    .eq("id", id)
    .maybeSingle();
  if (!inspo) notFound();

  const { count: left } = await supabase
    .from("client_inspos")
    .select("id", { count: "exact", head: true })
    .eq("status", "suggested");
  const platform = PLATFORM_LABELS[inspo.platform as Platform] ?? "Video";

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <Link href="/portal" className="text-sm font-semibold text-ink-2 hover:text-ink">
          ← All videos
        </Link>
        {inspo.status === "suggested" && left != null && left > 1 && (
          <Eyebrow className="text-ink-2">{left} to look at</Eyebrow>
        )}
      </header>

      <InspoPlayer url={inspo.source_url} title={`Video from @${inspo.creator_handle || "this creator"}`} />

      <div className="mx-auto w-full max-w-[380px] space-y-4">
        {inspo.status === "suggested" ? (
          <div className="space-y-2">
            <ActionForm action={addInspo}>
              <input type="hidden" name="inspo_id" value={inspo.id} />
              <SubmitButton className="w-full" pendingLabel="Adding…">
                Add inspo
              </SubmitButton>
            </ActionForm>
            <ActionForm action={passInspo}>
              <input type="hidden" name="inspo_id" value={inspo.id} />
              <SubmitButton variant="ghost" className="w-full" pendingLabel="One moment…">
                Not for me
              </SubmitButton>
            </ActionForm>
          </div>
        ) : inspo.status === "added" ? (
          <Guide mood="cheer">Added. I am writing your version of this one. It will show up on Plan when it is ready.</Guide>
        ) : (
          <ActionForm action={addInspo}>
            <input type="hidden" name="inspo_id" value={inspo.id} />
            <SubmitButton variant="secondary" className="w-full" pendingLabel="Adding…">
              Changed my mind. Add inspo
            </SubmitButton>
          </ActionForm>
        )}

        <section className="panel border border-ink/10 p-5">
          <Eyebrow className="text-ink-2">
            @{inspo.creator_handle || "creator"} · {platform}
          </Eyebrow>
          {inspo.caption ? (
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{inspo.caption}</p>
          ) : (
            <p className="mt-2 text-sm text-ink-2">No caption on this one.</p>
          )}
        </section>

        <p className="text-center">
          <a
            href={inspo.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass("ghost", "text-xs")}
          >
            Open the original on {platform} ↗
          </a>
        </p>
      </div>
    </div>
  );
}
