import type { Metadata } from "next";
import Link from "next/link";
import { BrollRequestCard } from "@/components/broll-request-card";
import type { BrollState } from "@/components/broll-slot";
import { Guide } from "@/components/guide";
import { Eyebrow, buttonClass } from "@/components/ui";
import { requireOnboardedClient } from "@/lib/portal";

export const metadata: Metadata = { title: "Your b-roll library" };

/**
 * Onboarding, part two: straight after the questionnaire, before the client
 * reaches their week. A standard list of all-purpose clips they film once,
 * so any later video (stories especially) has something to cut to.
 */
export default async function LibraryPage() {
  const { supabase } = await requireOnboardedClient();
  const [{ data: requests }, { data: submissions }] = await Promise.all([
    supabase.from("broll_requests").select("*").eq("library", true).order("sort_order"),
    supabase.from("broll_submissions").select("request_id, check_status, feedback").eq("superseded", false),
  ]);
  const stateFor = (requestId: string): BrollState => {
    const sub = submissions?.find((s) => s.request_id === requestId);
    return sub ? { status: sub.check_status, advice: sub.feedback } : null;
  };
  const todo = (requests ?? []).filter((r) => r.status !== "accepted");
  const total = requests?.length ?? 0;

  return (
    <div className="space-y-5">
      <header>
        <Eyebrow>One more thing before your first week</Eyebrow>
        <h1 className="mt-1 font-display text-4xl text-ink">Your b-roll library</h1>
      </header>

      <Guide mood="cheer" size={96}>
        {todo.length === 0 && total > 0
          ? "Your library is full. That is every clip I need. On to your first week."
          : `These are ${total} short clips of you going about your day. Film them once and I can cut them into any video we make, so you never have to shoot extras again. No talking in any of them. Do them now, or a few at a time.`}
      </Guide>

      {todo.map((r) => (
        <BrollRequestCard key={r.id} request={r} current={stateFor(r.id)} />
      ))}

      <Link href="/portal" className={buttonClass(todo.length === 0 ? "primary" : "secondary", "w-full")}>
        {todo.length === 0 ? "See my first week" : "I'll finish these later. Show me my week"}
      </Link>
    </div>
  );
}
