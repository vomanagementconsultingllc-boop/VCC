import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, expectDenied, type Db } from "./harness";
import { cleanup, seed, type Fixture } from "./fixtures";

/**
 * The inspiration picker: videos the team sends a client to watch in the app,
 * and the "Add inspo" button that starts a script from one.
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

const inspos = (user: string | null) =>
  asUser(db, user, (s) => s.query<{ id: string; caption: string }>("select id, caption from public.client_inspos"));

describe("who can see a client's inspiration list", () => {
  it("shows a client only the videos sent to them", async () => {
    const a = await inspos(fx.userA);
    expect(a.map((r) => r.id)).toEqual([fx.inspoA]);
    const b = await inspos(fx.userB);
    expect(b.map((r) => r.id)).toEqual([fx.inspoB]);
    expect(await inspos(fx.team)).toHaveLength(2);
    expect(await inspos(fx.editor)).toHaveLength(0);
    await expectDenied(inspos(null));
  });

  it("gives a client no way to write to the list directly", async () => {
    await expectDenied(
      asUser(db, fx.userA, (s) =>
        s.query(
          "insert into public.client_inspos (client_id, source_url, platform) values ($1, 'https://example.test/mine', 'tiktok')",
          [fx.clientA],
        ),
      ),
    );
    // Updates and deletes match no row a client is allowed to change.
    await asUser(db, fx.userA, (s) => s.query("update public.client_inspos set status = 'added', caption = 'changed'"));
    await asUser(db, fx.userA, (s) => s.query("delete from public.client_inspos"));
    const [row] = await db.query<{ status: string; caption: string }>(
      "select status, caption from public.client_inspos where id = $1",
      [fx.inspoA],
    );
    expect(row).toEqual({ status: "suggested", caption: "PRIVATE pick 1" });
  });

  it("lets a client read only the picture their own video points at", async () => {
    const pictures = (user: string | null) =>
      asUser(db, user, (s) => s.query<{ name: string }>("select name from storage.objects where bucket_id = 'inspo-thumbs'"));
    expect((await pictures(fx.userA)).map((r) => r.name)).toEqual([`${fx.outlier}.jpg`]);
    expect((await pictures(fx.userB)).map((r) => r.name)).toEqual([`${fx.staleOutlier}.jpg`]);
    expect(await pictures(fx.editor)).toHaveLength(0);
    expect((await pictures(fx.team)).length).toBeGreaterThanOrEqual(2);
    await expectDenied(
      asUser(db, fx.userA, (s) => s.query("insert into storage.objects (bucket_id, name) values ('inspo-thumbs', 'mine.jpg')")),
    );
  });
});

describe("Add inspo", () => {
  it("refuses a video that was sent to someone else, and refuses staff", async () => {
    await expectDenied(asUser(db, fx.userA, (s) => s.query("select public.client_add_inspo($1)", [fx.inspoB])));
    await expectDenied(asUser(db, fx.userA, (s) => s.query("select public.client_pass_inspo($1)", [fx.inspoB])));
    await expectDenied(asUser(db, fx.team, (s) => s.query("select public.client_add_inspo($1)", [fx.inspoA])));
    await expectDenied(asUser(db, null, (s) => s.query("select public.client_add_inspo($1)", [fx.inspoA])));
  });

  it("starts a script for the team from the video, once, and tells the team", async () => {
    const add = () =>
      asUser(db, fx.userA, (s) => s.query<{ id: string }>("select public.client_add_inspo($1) as id", [fx.inspoA]));
    const [{ id: scriptId }] = await add();
    const [script] = await db.query<{ client_id: string; stage: string; inspo_url: string; hook: string; week_of: string | null }>(
      "select client_id, stage, inspo_url, hook, week_of::text from public.scripts where id = $1",
      [scriptId],
    );
    expect(script).toMatchObject({
      client_id: fx.clientA,
      stage: "research",
      inspo_url: `https://example.test/v/${fx.tag}-1`,
      hook: "Nobody tells you this",
    });
    expect(script.week_of).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const [internal] = await db.query<{ source_research_item_id: string }>(
      "select source_research_item_id from public.script_internal where script_id = $1",
      [scriptId],
    );
    expect(internal.source_research_item_id).toBe(fx.outlier);

    // The client sees the tick, not the unwritten script.
    const mine = await asUser(db, fx.userA, (s) =>
      s.query<{ status: string; script_id: string }>("select status, script_id from public.client_inspos where id = $1", [fx.inspoA]),
    );
    expect(mine).toEqual([{ status: "added", script_id: scriptId }]);
    const visible = await asUser(db, fx.userA, (s) => s.query("select 1 from public.scripts where id = $1", [scriptId]));
    expect(visible).toHaveLength(0);

    const told = await db.query<{ link: string }>(
      "select link from public.notifications where client_id = $1 and kind = 'inspo_added'",
      [fx.clientA],
    );
    expect(told.map((n) => n.link)).toContain(`/team/scripts/${scriptId}`);

    // Tapping twice does not start a second script.
    const [{ id: again }] = await add();
    expect(again).toBe(scriptId);
    const [{ n }] = await db.query<{ n: number }>(
      "select count(*)::int as n from public.scripts where client_id = $1 and inspo_url = $2 and stage = 'research'",
      [fx.clientA, `https://example.test/v/${fx.tag}-1`],
    );
    expect(n).toBe(1);

    // If the team deletes that script, the video stays on the client's list.
    await db.query("delete from public.scripts where id = $1", [scriptId]);
    const [kept] = await db.query<{ client_id: string; script_id: string | null }>(
      "select client_id, script_id from public.client_inspos where id = $1",
      [fx.inspoA],
    );
    expect(kept).toEqual({ client_id: fx.clientA, script_id: null });
  });

  it("lets a client pass on a video, then change their mind", async () => {
    await asUser(db, fx.userB, (s) => s.query("select public.client_pass_inspo($1)", [fx.inspoB]));
    const [passed] = await db.query<{ status: string }>("select status from public.client_inspos where id = $1", [fx.inspoB]);
    expect(passed.status).toBe("passed");
    const before = await db.query("select 1 from public.scripts where client_id = $1 and stage = 'research'", [fx.clientB]);
    await asUser(db, fx.userB, (s) => s.query("select public.client_add_inspo($1)", [fx.inspoB]));
    const [added] = await db.query<{ status: string }>("select status from public.client_inspos where id = $1", [fx.inspoB]);
    expect(added.status).toBe("added");
    const after = await db.query("select 1 from public.scripts where client_id = $1 and stage = 'research'", [fx.clientB]);
    expect(after.length).toBe(before.length + 1);
  });
});

describe("telling a client new videos are ready", () => {
  it("sends one message per batch, and only staff can send it", async () => {
    const count = async () =>
      (await db.query("select 1 from public.notifications where client_id = $1 and kind = 'inspos_ready'", [fx.clientA])).length;
    const before = await count();
    await asUser(db, fx.team, (s) => s.query("select public.announce_inspos($1)", [fx.clientA]));
    expect(await count()).toBe(before + 1);
    await expectDenied(asUser(db, fx.userA, (s) => s.query("select public.announce_inspos($1)", [fx.clientA])));
    await expectDenied(asUser(db, fx.editor, (s) => s.query("select public.announce_inspos($1)", [fx.clientA])));
    await expectDenied(asUser(db, null, (s) => s.query("select public.announce_inspos($1)", [fx.clientA])));
    expect(await count()).toBe(before + 1);
  });
});
