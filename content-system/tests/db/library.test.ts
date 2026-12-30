import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, expectDenied, type Db } from "./harness";
import { cleanup, seed, type Fixture } from "./fixtures";

/**
 * The b-roll library a client gets during onboarding, the look that travels
 * to the editor, and the research breakdown that stays on the team's side.
 */
let db: Db;
let fx: Fixture;

beforeAll(async () => {
  db = await createTestDb();
  fx = await seed(db);
}, 120_000);

afterAll(async () => {
  if (db) {
    if (db.mode === "postgres") await cleanup(db, fx);
    await db.close();
  }
});

const submit = (user: string) =>
  asUser(db, user, (s) => s.query("select public.submit_intake($1::jsonb)", [JSON.stringify({ locations: "Front counter" })]));

describe("the b-roll library", () => {
  it("is created once, when the client answers the questionnaire, without a notification per clip", async () => {
    const before = await db.query("select 1 from public.notifications where client_id = $1 and kind = 'broll_added'", [fx.clientA]);
    await submit(fx.userA);
    const mine = await asUser(db, fx.userA, (s) =>
      s.query<{ title: string; status: string; instructions: string }>(
        "select title, status, instructions from public.broll_requests where library order by sort_order",
      ),
    );
    expect(mine).toHaveLength(12);
    expect(mine[0].title).toBe("Working on your laptop");
    expect(mine.every((r) => r.status === "open" && r.instructions.length > 40)).toBe(true);

    // Answering again (they changed an answer) does not add a second set.
    await submit(fx.userA);
    const [{ n }] = await db.query<{ n: number }>(
      "select count(*)::int as n from public.broll_requests where client_id = $1 and library",
      [fx.clientA],
    );
    expect(n).toBe(12);
    const after = await db.query("select 1 from public.notifications where client_id = $1 and kind = 'broll_added'", [fx.clientA]);
    expect(after.length).toBe(before.length);
  });

  it("belongs to that client only", async () => {
    const theirs = await asUser(db, fx.userB, (s) => s.query("select id from public.broll_requests where library"));
    expect(theirs).toHaveLength(0);
    await expectDenied(asUser(db, fx.userA, (s) => s.query("select private.seed_broll_library($1)", [fx.clientB])));
    await expectDenied(asUser(db, fx.team, (s) => s.query("select private.seed_broll_library($1)", [fx.clientB])));
  });
});

describe("the client's look", () => {
  it("is the team's to read and write, and travels to the editor only on a job", async () => {
    await asUser(db, fx.team, (s) =>
      s.query(
        "update public.client_edit_kits set fonts = 'Montserrat', hard_nevers = 'No emojis on screen', preferences = 'Warm grade' where client_id = $1",
        [fx.clientA],
      ),
    );
    for (const user of [fx.userA, fx.userB, fx.editor]) {
      const rows = await asUser(db, user, (s) => s.query("select client_id from public.client_edit_kits"));
      expect(rows).toHaveLength(0);
      // Nothing they send changes it either.
      await asUser(db, user, (s) => s.query("update public.client_edit_kits set fonts = 'Comic Sans' where client_id = $1", [fx.clientB]));
      await expectDenied(
        asUser(db, user, (s) => s.query("insert into public.client_edit_kits (client_id, fonts) values (gen_random_uuid(), 'Comic Sans')")),
      );
    }

    await db.query("update public.scripts set stage = 'footage_received' where id = $1", [fx.shootA]);
    const [{ id }] = await asUser(db, fx.team, (s) =>
      s.query<{ id: string }>("select public.create_edit_job($1, $2, null) as id", [fx.shootA, fx.editor]),
    );
    const [job] = await asUser(db, fx.editor, (s) =>
      s.query<{ house_kit: string }>("select house_kit from public.edit_jobs where id = $1", [id]),
    );
    expect(job.house_kit).toContain("NEVER, whatever the inspiration does:\nNo emojis on screen");
    expect(job.house_kit).toContain("Fonts: Montserrat");
    expect(job.house_kit).toContain("Warm grade");
    // Empty fields leave no empty headings behind.
    expect(job.house_kit).not.toContain("Colours:");
    expect(job.house_kit).not.toContain("Graphics:");
    const [b] = await db.query<{ fonts: string }>("select fonts from public.client_edit_kits where client_id = $1", [fx.clientB]);
    expect(b.fonts).toBe("Font B");
  });
});

describe("the research breakdown", () => {
  it("is saved on the research item and stays with the team", async () => {
    const [{ id }] = await asUser(db, fx.team, (s) =>
      s.query<{ id: string }>(
        `insert into public.research_items (source_url, platform, view_count, why_it_works, filming_notes, editing_notes, analyzed_at)
         values ('https://example.test/breakdown-' || gen_random_uuid(), 'tiktok', 1000, 'Opens on a pain', 'One propped close shot', 'Fast cuts', now())
         returning id`,
      ),
    );
    for (const user of [fx.userA, fx.editor]) {
      const rows = await asUser(db, user, (s) => s.query("select id from public.research_items where id = $1", [id]));
      expect(rows).toHaveLength(0);
    }
    if (db.mode === "postgres") await db.query("delete from public.research_items where id = $1", [id]);
  });
});
