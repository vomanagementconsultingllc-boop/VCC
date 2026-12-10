import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Badge, ButtonLink, Card, CardTitle, EmptyState, Field, Input, PageHeader, Select, Textarea, buttonClass } from "@/components/ui";
import { FORMATS, formatDate } from "@/lib/labels";
import { OUTLIER_RATIO } from "@/lib/research/metrics";
import { signedThumbs } from "@/lib/research/thumbs";
import { addResearchItem, breakDownResearchItem, pullNiche, saveHook, setResearchStatus, turnIntoScript } from "./actions";
import { sendInspo, setThumbFromUrl } from "./inspo-actions";

export const metadata: Metadata = { title: "Research" };

const compact = (n: number | null) => (n == null ? "?" : Intl.NumberFormat("en", { notation: "compact" }).format(n));

export default async function ResearchPage({ searchParams }: PageProps<"/team/research">) {
  await requireStaff();
  const params = await searchParams;
  const niche = typeof params.niche === "string" ? params.niche.toLowerCase() : "";
  const show = typeof params.show === "string" ? params.show : "open";
  const sort = params.sort === "recent" ? "recent" : "ratio";

  const supabase = await createClient();
  let query = supabase.from("research_items").select("*").limit(100);
  if (niche) query = query.contains("niche_tags", [niche]);
  if (show === "open") query = query.neq("status", "dismissed");
  else if (show === "worth_copying" || show === "dismissed") query = query.eq("status", show);
  query =
    sort === "recent"
      ? query.order("posted_at", { ascending: false, nullsFirst: false })
      : query.order("performance_ratio", { ascending: false, nullsFirst: false });

  const [{ data: items }, { data: clients }] = await Promise.all([
    query,
    supabase.from("clients").select("id, name, business, niche_tags").neq("status", "offboarded").order("business"),
  ]);
  const thumbs = await signedThumbs(supabase, (items ?? []).map((item) => item.thumb_path));
  // Niches come from client tags only: research is pulled per niche, never per client.
  const niches = [...new Set((clients ?? []).flatMap((c) => c.niche_tags))].sort();

  return (
    <>
      <PageHeader
        title="Research"
        subtitle={`Videos that did far better than normal for their creator: ${OUTLIER_RATIO} times their usual views or more. Save the best openings as hooks.`}
        actions={<ButtonLink href="/team/hooks" variant="secondary">Hook library</ButtonLink>}
      />

      <details className="mb-5" open={Boolean(niche) || show !== "open" || sort !== "ratio"}>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink-2">Filter and sort</summary>
      <form className="mt-2 flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Niche</span>
          <Select name="niche" defaultValue={niche} className="min-w-44">
            <option value="">All niches</option>
            {niches.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Show</span>
          <Select name="show" defaultValue={show}>
            <option value="open">Everything not hidden</option>
            <option value="worth_copying">Shortlisted</option>
            <option value="dismissed">Hidden</option>
            <option value="all">Everything</option>
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Sort</span>
          <Select name="sort" defaultValue={sort}>
            <option value="ratio">Biggest win first</option>
            <option value="recent">Newest first</option>
          </Select>
        </label>
        <button type="submit" className={buttonClass("secondary")}>
          Apply
        </button>
      </form>
      </details>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {!items?.length ? (
            <EmptyState title="No videos here yet">Use “Find new videos”, or add one yourself.</EmptyState>
          ) : (
            items.map((item) => {
              const ratio = item.performance_ratio == null ? null : Number(item.performance_ratio);
              return (
                <Card key={item.id}>
                  <div className="flex gap-4">
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative hidden aspect-[9/16] w-24 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-surface-2 sm:block"
                      aria-label="Watch the video"
                    >
                      {item.thumb_path && thumbs.get(item.thumb_path) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumbs.get(item.thumb_path)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center p-2 text-center text-xs text-ink-3">No picture yet</span>
                      )}
                    </a>
                    <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">
                        @{item.creator_handle || "unknown"} <span className="font-normal text-ink-3">· {item.platform}</span>
                      </p>
                      <p className="text-sm text-ink-2">
                        {compact(item.view_count)} views · they usually get {compact(item.creator_median_views)}
                        {item.posted_at && ` · ${formatDate(item.posted_at)}`}
                        {item.format_label && ` · ${FORMATS[item.format_label]}`}
                      </p>
                    </div>
                    <span className="flex flex-wrap gap-1.5">
                      {ratio != null ? (
                        <Badge tone={ratio >= OUTLIER_RATIO ? "success" : "neutral"}>{ratio}x their usual</Badge>
                      ) : (
                        <Badge tone="warning">Not enough data yet</Badge>
                      )}
                      {item.status === "worth_copying" && <Badge tone="gold">Shortlisted</Badge>}
                      {item.status === "dismissed" && <Badge>Hidden</Badge>}
                    </span>
                  </div>
                  {item.hook_text && <p className="mt-3 font-display text-lg text-ink">“{item.hook_text}”</p>}
                  <p className="mt-2 text-sm">
                    <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-gold-hover underline">
                      Watch the video
                    </a>
                    <span className="text-ink-3"> · {item.niche_tags.join(", ") || "no niche"}</span>
                  </p>
                  {item.analyzed_at ? (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-semibold text-ink">Why it worked</summary>
                      <dl className="mt-2 space-y-2 text-sm">
                        {(
                          [
                            ["Why it works", item.why_it_works],
                            ["How it is built", item.structure_notes],
                            ["How it is filmed", item.filming_notes],
                            ["How it is edited", item.editing_notes],
                          ] as const
                        ).map(([label, value]) =>
                          value ? (
                            <div key={label}>
                              <dt className="font-semibold text-ink">{label}</dt>
                              <dd className="whitespace-pre-wrap text-ink-2">{value}</dd>
                            </div>
                          ) : null,
                        )}
                      </dl>
                    </details>
                  ) : item.transcript ? (
                    <ActionForm action={breakDownResearchItem} className="mt-2">
                      <input type="hidden" name="item_id" value={item.id} />
                      <SubmitButton variant="secondary" pendingLabel="Reading it…">
                        Break it down
                      </SubmitButton>
                    </ActionForm>
                  ) : null}
                  {item.transcript && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-semibold text-ink">Transcript or caption</summary>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-ink-2">{item.transcript}</p>
                    </details>
                  )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                    <ActionForm action={sendInspo} className="space-y-2">
                      <input type="hidden" name="item_id" value={item.id} />
                      <Select name="client_id" aria-label="Client" defaultValue="">
                        <option value="" disabled>
                          Let a client pick it…
                        </option>
                        {clients?.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.business || c.name}
                          </option>
                        ))}
                      </Select>
                      <SubmitButton variant="secondary" pendingLabel="Sending…">
                        Send as inspo
                      </SubmitButton>
                    </ActionForm>
                    {!item.thumb_path && (
                      <ActionForm action={setThumbFromUrl} className="space-y-2">
                        <input type="hidden" name="item_id" value={item.id} />
                        <Input
                          name="image_url"
                          type="url"
                          aria-label="Picture link"
                          placeholder="Picture link (copy image address from the post)"
                        />
                        <SubmitButton variant="secondary" pendingLabel="Saving…">
                          Add picture
                        </SubmitButton>
                      </ActionForm>
                    )}
                    <ActionForm action={turnIntoScript} className="space-y-2">
                      <input type="hidden" name="item_id" value={item.id} />
                      <Select name="client_id" aria-label="Client" defaultValue="">
                        <option value="" disabled>
                          Make a video for…
                        </option>
                        {clients?.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.business || c.name}
                          </option>
                        ))}
                      </Select>
                      <SubmitButton pendingLabel="Creating…">Start the video</SubmitButton>
                    </ActionForm>
                    <ActionForm action={saveHook} className="space-y-2">
                      <input type="hidden" name="item_id" value={item.id} />
                      <Input name="text" aria-label="Hook text" defaultValue={item.hook_text} placeholder="The opening line, word for word" />
                      <div className="flex flex-wrap gap-2">
                        <Select name="format_type" aria-label="Hook type" className="w-auto flex-1" defaultValue="bold_claim">
                          <option value="question">Question</option>
                          <option value="bold_claim">Bold claim</option>
                          <option value="contrarian">Contrarian</option>
                          <option value="story_open">Story open</option>
                          <option value="number_list">Number list</option>
                        </Select>
                        <SubmitButton variant="secondary">Save hook</SubmitButton>
                      </div>
                    </ActionForm>
                  </div>
                  <form action={setResearchStatus} className="mt-3 flex flex-wrap gap-2">
                    <input type="hidden" name="item_id" value={item.id} />
                    {item.status !== "worth_copying" && (
                      <button type="submit" name="status" value="worth_copying" className={buttonClass("ghost")}>
                        Shortlist
                      </button>
                    )}
                    {item.status !== "dismissed" ? (
                      <button type="submit" name="status" value="dismissed" className={buttonClass("ghost")}>
                        Hide
                      </button>
                    ) : (
                      <button type="submit" name="status" value="new" className={buttonClass("ghost")}>
                        Bring back
                      </button>
                    )}
                  </form>
                </Card>
              );
            })
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <CardTitle>Find new videos</CardTitle>
            <p className="mb-3 text-sm text-ink-2">
              Searches one niche for videos that did unusually well. This also runs by itself every week. Only the
              niche keyword is sent out, never a client name or script.
            </p>
            <ActionForm action={pullNiche} className="space-y-3">
              <Select name="niche" aria-label="Niche" defaultValue={niche || niches[0] || ""}>
                {niches.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
              <SubmitButton variant="secondary" pendingLabel="Searching… this can take a minute">
                Search now
              </SubmitButton>
            </ActionForm>
          </Card>
          <Card>
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center font-display text-[22px] leading-tight text-ink">
                Add a video yourself
              </summary>
            <ActionForm action={addResearchItem} resetOnSuccess className="mt-3 space-y-3">
              <Field label="Link">
                <Input name="source_url" type="url" required placeholder="https://www.tiktok.com/@…" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Platform">
                  <Select name="platform" defaultValue="tiktok">
                    <option value="tiktok">TikTok</option>
                    <option value="instagram">Instagram</option>
                    <option value="youtube">YouTube</option>
                    <option value="other">Other</option>
                  </Select>
                </Field>
                <Field label="Creator">
                  <Input name="creator_handle" placeholder="@handle" />
                </Field>
                <Field label="Views">
                  <Input name="view_count" inputMode="numeric" required />
                </Field>
                <Field label="Their usual views" hint="Middle of their last 20 posts.">
                  <Input name="creator_median_views" inputMode="numeric" />
                </Field>
                <Field label="Followers">
                  <Input name="follower_count" inputMode="numeric" />
                </Field>
                <Field label="Posted">
                  <Input name="posted_at" type="date" />
                </Field>
              </div>
              <Field label="Niche tags" hint="Comma separated.">
                <Input name="niche_tags" defaultValue={niche} />
              </Field>
              <Field label="Opening line" hint="First thing said or shown. Leave blank and it is read from the transcript.">
                <Input name="hook_text" />
              </Field>
              <Field label="Transcript or caption">
                <Textarea name="transcript" />
              </Field>
              <SubmitButton pendingLabel="Adding…">Add it</SubmitButton>
            </ActionForm>
            </details>
          </Card>
        </aside>
      </div>
    </>
  );
}
