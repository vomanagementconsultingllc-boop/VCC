import type { Metadata } from "next";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BrollRequestCard } from "@/components/broll-request-card";
import type { BrollState } from "@/components/broll-slot";
import { Guide } from "@/components/guide";
import { Eyebrow } from "@/components/ui";

export const metadata: Metadata = { title: "B-roll" };

/** The client's b-roll: only the clips still to film, each with how to shoot it and a box to send it in. */
export default async function PortalBrollPage() {
  await requireClient();
  const supabase = await createClient();
  // Row level security: only this client's own list and clips come back.
  const [{ data: requests }, { data: submissions }] = await Promise.all([
    supabase.from("broll_requests").select("*").order("library").order("sort_order").order("created_at"),
    supabase.from("broll_submissions").select("request_id, check_status, feedback").eq("superseded", false),
  ]);

  const stateFor = (requestId: string): BrollState => {
    const sub = submissions?.find((s) => s.request_id === requestId);
    return sub ? { status: sub.check_status, advice: sub.feedback } : null;
  };
  const todo = (requests ?? []).filter((r) => r.status !== "accepted");
  const forVideos = todo.filter((r) => !r.library);
  const library = todo.filter((r) => r.library);
  const done = (requests ?? []).length - todo.length;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-4xl text-ink">Extra clips</h1>
      </header>

      <Guide mood={todo.length === 0 ? "cheer" : "happy"}>
        {todo.length === 0
          ? "Every clip is in. Nothing to film here right now."
          : `${todo.length} short clip${todo.length === 1 ? "" : "s"} to film. No talking, one clip per box. I check each one and tell you straight away if it needs another go.`}
      </Guide>

      {forVideos.length > 0 && (
        <section className="space-y-4">
          <Eyebrow className="text-ink-2">For this week&apos;s videos</Eyebrow>
          {forVideos.map((r) => (
            <BrollRequestCard key={r.id} request={r} current={stateFor(r.id)} />
          ))}
        </section>
      )}

      {library.length > 0 && (
        <section className="space-y-4">
          <Eyebrow className="text-ink-2">Your library · film once, used in any video</Eyebrow>
          {library.map((r) => (
            <BrollRequestCard key={r.id} request={r} current={stateFor(r.id)} />
          ))}
        </section>
      )}

      {done > 0 && (
        <p className="text-center text-sm text-ink-2">
          {done} clip{done === 1 ? " is" : "s are"} already in.
        </p>
      )}
    </div>
  );
}
