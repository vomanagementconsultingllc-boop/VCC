import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, expectDenied, type Db } from "./harness";
import { brollPath, cleanup, footagePath, seed, type Fixture } from "./fixtures";

/**
 * A client who skips the app and talks to the database directly must not be
 * able to record a file path that points outside their own folder, an endless
 * list of review frames, a file that is not a video, or a made-up audit entry.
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

async function errorCode(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
    return undefined;
  } catch (err) {
    return (err as { code?: string }).code;
  }
}

const upload = (user: string, bucket: string, name: string) =>
  asUser(db, user, (s) => s.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]));

describe("file names", () => {
  it("only lets a client store a video, or a review still, under the app's own naming", async () => {
    const id = randomUUID();
    const box = `${fx.clientA}/${fx.brollOpenA}`;
    for (const name of [`${box}/${id}.exe`, `${box}/${id}.mp4.html`, `${box}/notes.mp4`, `${box}/${id}-f7.jpg`, `${box}/${id}-f1.png`]) {
      await expectDenied(upload(fx.userA, "broll", name));
    }
    await upload(fx.userA, "broll", `${box}/${id}.mov`);
    await upload(fx.userA, "broll", `${box}/${id}-f6.jpg`);

    const shot = `${fx.clientA}/${fx.shootA}/${fx.shotA1}`;
    for (const name of [`${shot}/${id}.exe`, `${shot}/clip.mp4`, `${shot}/${id}.MP4.js`]) {
      await expectDenied(upload(fx.userA, "footage", name));
    }
    await upload(fx.userA, "footage", footagePath(fx.clientA, fx.shootA, fx.shotA1, id));
  });

  it("refuses to record footage under a name the app would never choose", async () => {
    const path = `${fx.clientA}/${fx.shootA}/${fx.shotA1}/../../../${fx.clientB}/x.mp4`;
    await db.query("insert into storage.objects (bucket_id, name) values ('footage', $1)", [path]);
    const code = await errorCode(
      asUser(db, fx.userA, (s) =>
        s.query("insert into public.footage_uploads (script_id, shot_id, client_id, storage_path) values ($1, $2, $3, $4)", [
          fx.shootA,
          fx.shotA1,
          fx.clientA,
          path,
        ]),
      ),
    );
    expect(code).toBe("23514");
  });
});

describe("b-roll review frames", () => {
  const submit = (clip: string, frames: string[]) =>
    asUser(db, fx.userA, (s) =>
      s.query(
        "insert into public.broll_submissions (id, request_id, client_id, storage_path, frame_paths) values ($1, $2, $3, $4, $5)",
        [clip, fx.brollOpenA, fx.clientA, brollPath(fx.clientA, fx.brollOpenA, clip), frames],
      ),
    );

  it("cannot be pointed at another client's file, another clip, or an endless list", async () => {
    const clip = randomUUID();
    await db.query("insert into storage.objects (bucket_id, name) values ('broll', $1)", [
      brollPath(fx.clientA, fx.brollOpenA, clip),
    ]);
    const own = `${fx.clientA}/${fx.brollOpenA}`;
    const theirs = brollPath(fx.clientB, fx.brollOpenB, randomUUID(), "-f1.jpg");

    // Climbing out of the folder with ".." (the server reads frames with the secret key).
    expect(await errorCode(submit(clip, [`${own}/../../${theirs}`]))).toBe("23514");
    expect(await errorCode(submit(clip, [`${own}/${clip}-f1.jpg/../../../${theirs}`]))).toBe("23514");
    expect(await errorCode(submit(clip, [`${own}/../../../footage/${clip}-f1.jpg`]))).toBe("23514");
    // A frame that belongs to a different clip, or is not a still at all.
    expect(await errorCode(submit(clip, [`${own}/${randomUUID()}-f1.jpg`]))).toBe("23514");
    expect(await errorCode(submit(clip, [`${own}/${clip}.mp4`]))).toBe("23514");
    // More frames than the app ever takes.
    const seven = [1, 2, 3, 4, 5, 6, 1].map((n) => `${own}/${clip}-f${n}.jpg`);
    expect(await errorCode(submit(clip, seven))).toBe("23514");

    const six = [1, 2, 3, 4, 5, 6].map((n) => `${own}/${clip}-f${n}.jpg`);
    await submit(clip, six);
    const [row] = await db.query<{ frame_paths: string[] }>("select frame_paths from public.broll_submissions where id = $1", [clip]);
    expect(row.frame_paths).toEqual(six);
  });
});

describe("the audit log", () => {
  it("only lets a client or editor record that they opened a file", async () => {
    const record = randomUUID();
    await expectDenied(
      asUser(db, fx.userA, (s) => s.query("select public.log_event($1, 'clients', $2, 'exported')", [fx.clientA, fx.clientA])),
    );
    await expectDenied(
      asUser(db, fx.userA, (s) => s.query("select public.log_event($1, 'profiles', $2, 'view_link')", [fx.clientA, record])),
    );
    await expectDenied(
      asUser(db, fx.editor, (s) => s.query("select public.log_event($1, 'edit_jobs', $2, 'deleted')", [fx.clientA, record])),
    );

    await asUser(db, fx.userA, (s) =>
      s.query("select public.log_event($1, 'deliverables', $2, 'download_link', $3::jsonb)", [
        fx.clientA,
        record,
        JSON.stringify({ note: "approved by Nathan", via: "access_key" }),
      ]),
    );
    const [entry] = await db.query<{ action: string; details: unknown; actor_role: string }>(
      "select action, details, actor_role from public.audit_log where record_id = $1",
      [record],
    );
    // Recorded, but without the free text the caller tried to attach.
    expect(entry).toEqual({ action: "download_link", details: {}, actor_role: "client" });
  });

  it("still lets staff record anything", async () => {
    const record = randomUUID();
    await asUser(db, fx.admin, (s) =>
      s.query("select public.log_event($1, 'clients', $2, 'exported', $3::jsonb)", [fx.clientA, record, JSON.stringify({ files: 3 })]),
    );
    const [entry] = await db.query<{ action: string; details: unknown }>(
      "select action, details from public.audit_log where record_id = $1",
      [record],
    );
    expect(entry).toEqual({ action: "exported", details: { files: 3 } });
  });
});
