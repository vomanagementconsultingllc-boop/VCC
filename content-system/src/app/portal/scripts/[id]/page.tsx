import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CopyButton } from "@/components/copy-button";
import { Guide } from "@/components/guide";
import { Teleprompter } from "@/components/teleprompter";
import { UploadSlot, type SlotUpload } from "@/components/upload-slot";
import { describeFlag } from "@/lib/footage/checks";
import { Badge, Card, CardTitle, Field, Textarea } from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/labels";
import { isUuid } from "@/lib/forms";
import { addClientComment, approveScript, requestChanges } from "../../actions";

export const metadata: Metadata = { title: "Script" };

export default async function PortalScriptPage({ params }: PageProps<"/portal/scripts/[id]">) {
  await requireClient();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  // Row level security only returns this client's own, already-sent scripts.
  const supabase = await createClient();
  const { data: script } = await supabase
    .from("scripts")
    .select("id, title, hook, body, stage, version, inspo_url")
    .eq("id", id)
    .maybeSingle();
  if (!script) notFound();

  const [{ data: shots }, { data: brief }, { data: comments }, { data: uploads }] = await Promise.all([
    supabase.from("shots").select("*").eq("script_id", id).order("shot_number"),
    supabase.from("shooting_briefs").select("reference_url, notes, due_date").eq("script_id", id).maybeSingle(),
    supabase
      .from("script_comments")
      .select("id, body, kind, created_at, author_id")
      .eq("script_id", id)
      .order("created_at"),
    supabase
      .from("footage_uploads")
      .select("shot_id, check_status, flags, duration_seconds")
      .eq("script_id", id)
      .eq("superseded", false),
  ]);

  // The current clip for each shot, with any problems spelled out.
  const slotFor = new Map<string, SlotUpload>();
  for (const shot of shots ?? []) {
    const upload = uploads?.find((u) => u.shot_id === shot.id);
    if (!upload) continue;
    slotFor.set(shot.id, {
      status: upload.check_status,
      durationSeconds: upload.duration_seconds,
      problems: upload.flags.map((flag) =>
        describeFlag(
          flag,
          {
            orientation: shot.orientation,
            minDurationSeconds: shot.min_duration_seconds,
          },
          { durationSeconds: upload.duration_seconds },
        ),
      ),
    });
  }
  const footageOpen = script.stage === "awaiting_footage";
  const showSlots = !["sent_to_client", "approved"].includes(script.stage);
  const toReshoot = (shots ?? []).filter((shot) => slotFor.get(shot.id)?.status === "failed");
  const missing = (shots ?? []).filter((shot) => !slotFor.has(shot.id));

  const spoken = [script.hook, script.body].filter((part) => part.trim()).join("\n\n");
  const waitingForApproval = script.stage === "sent_to_client";

  return (
    <div className="space-y-5">
      <header>
        <Link href="/portal" className="text-sm text-ink-2">
          ← Back
        </Link>
        <h1 className="mt-1 font-display text-3xl text-ink">{script.title}</h1>
      </header>

      {waitingForApproval && (
        <Card className="border-gold">
          <Guide mood="happy" size={64} className="mb-3">
            Does this sound like you? Watch the inspiration, read your version, then say yes or tell me what to change.
          </Guide>
          {script.inspo_url && (
            <a
              href={script.inspo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-4 inline-flex min-h-11 items-center rounded-full border border-ink/15 px-5 text-sm font-semibold text-ink"
            >
              Watch the inspiration ↗
            </a>
          )}
          <p className="mb-5 whitespace-pre-wrap text-lg leading-relaxed text-ink" data-testid="script-to-approve">
            {spoken}
          </p>
          <ActionForm action={approveScript}>
            <input type="hidden" name="script_id" value={script.id} />
            <SubmitButton pendingLabel="Approving…" className="w-full">
              Approve this script
            </SubmitButton>
          </ActionForm>
          <details className="mt-4">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink">
              I would like changes
            </summary>
            <ActionForm action={requestChanges} className="mt-2">
              <input type="hidden" name="script_id" value={script.id} />
              <Field label="What should we change?">
                <Textarea
                  name="comment"
                  required
                  placeholder="I would never open with a question. Start with the story."
                />
              </Field>
              <div className="mt-3">
                <SubmitButton variant="secondary" pendingLabel="Sending…">
                  Send back for changes
                </SubmitButton>
              </div>
            </ActionForm>
          </details>
        </Card>
      )}

      {footageOpen && (
        <Card className="border-gold">
          <CardTitle>Time to record</CardTitle>
          {toReshoot.length > 0 ? (
            <p className="text-sm text-danger" role="alert">
              {toReshoot.length === 1
                ? `Shot ${toReshoot[0].shot_number} needs to be recorded again.`
                : `Shots ${toReshoot.map((s) => s.shot_number).join(", ")} need to be recorded again.`}{" "}
              The reason is shown on each one below.
            </p>
          ) : (
            <p className="text-sm text-ink-2">
              {missing.length === 0
                ? "All clips are in. We are checking them now."
                : `Read from the teleprompter, then upload one clip per shot below. ${missing.length} of ${shots?.length ?? 0} still to go.`}
            </p>
          )}
        </Card>
      )}
      {script.stage === "footage_received" && (
        <Card className="border-success">
          <p className="font-semibold text-success">All your footage is in. Thank you.</p>
          <p className="mt-1 text-sm text-ink-2">We will let you know when your video is ready.</p>
        </Card>
      )}

      {footageOpen && (
        <Card flush>
          <div className="px-5 pt-5">
            <CardTitle action={<CopyButton text={spoken} label="Copy script" />}>Your script</CardTitle>
            <p className="-mt-2 mb-3 text-sm text-ink-2">
              Copy it into your teleprompter app, or read it here: tap the text to start and pause. Words in [square
              brackets] are for you to do, not say.
            </p>
          </div>
          <Teleprompter text={spoken} className="rounded-t-none" />
        </Card>
      )}

      {!waitingForApproval && (
        <Card>
          <CardTitle>{footageOpen ? (shots?.length === 1 ? "How to film it" : "Your shots") : "Your clips"}</CardTitle>
          {brief?.due_date && (
            <p className="mb-3 text-sm">
              <Badge tone="warning">Footage due {formatDate(brief.due_date)}</Badge>
            </p>
          )}
          {brief?.notes && <p className="mb-4 whitespace-pre-wrap text-sm text-ink">{brief.notes}</p>}
          {brief?.reference_url && (
            <p className="mb-4 text-sm">
              <a
                href={brief.reference_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-gold underline"
              >
                Watch the example video
              </a>
            </p>
          )}
          <ol className="space-y-4">
            {shots?.map((shot) => (
              <li key={shot.id} className="rounded-2xl border border-ink/[0.07] p-4" data-testid="portal-shot">
                <p className="font-semibold text-ink">
                  Shot {shot.shot_number}
                  {shot.instruction ? `: ${shot.instruction}` : ""}
                </p>
                {shot.lines && (shots?.length ?? 0) > 1 && (
                  <p className="mt-2 whitespace-pre-wrap text-ink">“{shot.lines}”</p>
                )}
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-ink-3">Hold phone</dt>
                  <dd className="capitalize">
                    {shot.orientation === "portrait" ? "Upright (portrait)" : "Sideways (landscape)"}
                  </dd>
                  <dt className="text-ink-3">Length</dt>
                  <dd>At least {shot.min_duration_seconds} seconds</dd>
                  {shot.framing && (
                    <>
                      <dt className="text-ink-3">Framing</dt>
                      <dd>{shot.framing}</dd>
                    </>
                  )}
                  {shot.where_to_look && (
                    <>
                      <dt className="text-ink-3">Look</dt>
                      <dd>{shot.where_to_look}</dd>
                    </>
                  )}
                  {shot.lighting_notes && (
                    <>
                      <dt className="text-ink-3">Lighting</dt>
                      <dd>{shot.lighting_notes}</dd>
                    </>
                  )}
                </dl>
                {showSlots && (
                  <UploadSlot
                    shot={{
                      id: shot.id,
                      number: shot.shot_number,
                      orientation: shot.orientation,
                      minDurationSeconds: shot.min_duration_seconds,
                    }}
                    current={slotFor.get(shot.id) ?? null}
                    canUpload={footageOpen}
                  />
                )}
              </li>
            ))}
          </ol>
        </Card>
      )}

      <details className="panel border border-ink/10 p-5" open={Boolean(comments?.length)}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-ink">Ask a question</summary>
        <div className="mt-3">
          {comments?.length ? (
            <ul className="mb-4 space-y-3">
              {comments.map((c) => (
                <li key={c.id} className="rounded-2xl bg-surface-2 px-3 py-2 text-sm">
                  <p className="whitespace-pre-wrap text-ink">{c.body}</p>
                  <p className="mt-1 text-xs text-ink-3">{formatDateTime(c.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : null}
          <ActionForm action={addClientComment} resetOnSuccess>
            <input type="hidden" name="script_id" value={script.id} />
            <Textarea name="body" required className="min-h-20" placeholder="Ask the team anything about this script" />
            <div className="mt-3">
              <SubmitButton variant="secondary" pendingLabel="Sending…">
                Send
              </SubmitButton>
            </div>
          </ActionForm>
        </div>
      </details>
    </div>
  );
}
