import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { planWeek } from "../../../research/actions";
import { sendWeeklyInspos, unsendInspo } from "../../../research/inspo-actions";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { FORMATS, STAGES, STAGE_NOW, formatDate } from "@/lib/labels";
import { isUuid } from "@/lib/forms";
import { createScript } from "../../../scripts/actions";
import { ClientTabs } from "../client-tabs";

export const metadata: Metadata = { title: "Videos" };

export default async function ClientScriptsPage({ params }: PageProps<"/team/clients/[id]/scripts">) {
  await requireStaff();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const [{ data: client }, { data: scripts }, { data: inspos }] = await Promise.all([
    supabase.from("clients").select("id, name, business").eq("id", id).maybeSingle(),
    supabase
      .from("scripts")
      .select("id, title, stage, format, version, updated_at")
      .eq("client_id", id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("client_inspos")
      .select("id, creator_handle, platform, hook_text, status, script_id, source_url")
      .eq("client_id", id)
      .order("created_at", { ascending: false })
      .limit(40),
  ]);
  if (!client) notFound();

  return (
    <>
      <PageHeader
        title={client.business || client.name}
        subtitle="Videos"
        back={{ href: "/team", label: "Clients" }}
        actions={
          <form action={createScript}>
            <input type="hidden" name="client_id" value={client.id} />
            <SubmitButton pendingLabel="Creating…">New video</SubmitButton>
          </form>
        }
      />
      <ClientTabs clientId={client.id} />
      <ActionForm action={planWeek} className="panel mb-5 border border-ink/10 p-5">
        <input type="hidden" name="client_id" value={client.id} />
        <p className="font-semibold text-ink">Plan this week</p>
        <p className="mb-3 mt-1 text-sm text-ink-2">
          Picks the seven best hooks this client has not used and starts a video for each, with its inspiration link.
          Write each script (or let AI draft it), check it, and send it. The client sees them under Plan.
        </p>
        <SubmitButton variant="secondary" pendingLabel="Planning…">
          Plan 7 videos for this week
        </SubmitButton>
      </ActionForm>
      <div className="panel mb-5 border border-ink/10 p-5">
        <ActionForm action={sendWeeklyInspos}>
          <input type="hidden" name="client_id" value={client.id} />
          <p className="font-semibold text-ink">Let them pick their inspiration</p>
          <p className="mb-3 mt-1 text-sm text-ink-2">
            Sends the 12 best research videos for this client&rsquo;s niches that they have not seen. They watch each
            one in the app and tap Add inspo on the ones they want. Each one they add starts a video here for you to
            write. To send a single video, use Send as inspo on Research.
          </p>
          <SubmitButton variant="secondary" pendingLabel="Sending…">
            Send videos to pick from
          </SubmitButton>
        </ActionForm>
        {inspos?.length ? (
          <details className="mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-ink">
              Sent so far: {inspos.filter((i) => i.status === "added").length} added ·{" "}
              {inspos.filter((i) => i.status === "suggested").length} waiting ·{" "}
              {inspos.filter((i) => i.status === "passed").length} passed
            </summary>
            <ul className="mt-2 divide-y divide-line text-sm">
              {inspos.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className="min-w-0 flex-1 truncate">
                    <a href={i.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline">
                      @{i.creator_handle || "creator"}
                    </a>
                    <span className="text-ink-2"> · {i.hook_text || i.platform}</span>
                  </span>
                  {i.status === "added" && i.script_id ? (
                    <Link href={`/team/scripts/${i.script_id}`} className="font-semibold text-gold-hover underline">
                      Added. Write it
                    </Link>
                  ) : (
                    <>
                      <Badge tone="neutral">{i.status === "passed" ? "Passed" : "Waiting"}</Badge>
                      <form action={unsendInspo}>
                        <input type="hidden" name="inspo_id" value={i.id} />
                        <SubmitButton variant="ghost" pendingLabel="Removing…">
                          Take back
                        </SubmitButton>
                      </form>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
      {!scripts?.length ? (
        <EmptyState title="No videos yet">Plan a week above, or start a single video with New video.</EmptyState>
      ) : (
        <ul className="divide-y divide-line panel border border-ink/[0.06]">
          {scripts.map((s) => (
            <li key={s.id}>
              <Link href={`/team/scripts/${s.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-surface-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{s.title}</span>
                  <span className="text-sm text-ink-2">
                    {FORMATS[s.format]} · v{s.version} · updated {formatDate(s.updated_at)}
                  </span>
                </span>
                <Badge tone={STAGES[s.stage].waitingOn === "team" ? "gold" : "neutral"}>{STAGE_NOW[s.stage]}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
