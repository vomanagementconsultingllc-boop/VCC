"use server";

import { refresh } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid, text, type ActionState } from "@/lib/forms";
import type { Database } from "@/lib/database.types";
import { ensureThumb, isAllowedImageUrl, storeThumb } from "@/lib/research/thumbs";
import { videoRef } from "@/lib/research/video-ref";

type Item = Pick<
  Database["public"]["Tables"]["research_items"]["Row"],
  "id" | "source_url" | "platform" | "creator_handle" | "transcript" | "hook_text" | "thumb_path" | "source"
>;
const ITEM_COLUMNS = "id, source_url, platform, creator_handle, transcript, hook_text, thumb_path, source";
const WEEKLY_INSPOS = 12;
const MAX_CAPTION = 2200;

/**
 * Copy research videos into one client's "pick your inspiration" list.
 *
 * Only public facts about each video are copied (link, creator, caption,
 * picture). The research notes on why it worked stay with the team.
 */
async function sendToClient(
  supabase: SupabaseClient<Database>,
  clientId: string,
  items: Item[],
): Promise<{ sent: number; error?: string }> {
  const rows = await Promise.all(
    items.map(async (item) => {
      const { thumbPath, facts } = await ensureThumb(supabase, item);
      const ref = videoRef(item.source_url);
      // A short TikTok share link has no video id in it; use the full link so it can play in the app.
      const sourceUrl =
        ref.platform === "tiktok" && !ref.videoId && facts?.videoId && facts.author
          ? `https://www.tiktok.com/@${facts.author}/video/${facts.videoId}`
          : item.source_url.replace(/^http:\/\//, "https://");
      const caption = facts?.caption || (item.source === "apify" ? item.transcript : "");
      return {
        client_id: clientId,
        research_item_id: item.id,
        source_url: sourceUrl,
        platform: ref.platform === "other" ? item.platform : ref.platform,
        creator_handle: item.creator_handle || facts?.author || "",
        caption: caption.slice(0, MAX_CAPTION),
        hook_text: item.hook_text,
        thumb_path: thumbPath,
      };
    }),
  );
  const { data, error } = await supabase
    .from("client_inspos")
    .upsert(rows, { onConflict: "client_id,source_url", ignoreDuplicates: true })
    .select("id");
  if (error) return { sent: 0, error: "Could not send. Try again." };
  const sent = data?.length ?? 0;
  if (sent > 0) await supabase.rpc("announce_inspos", { p_client_id: clientId });
  return { sent };
}

/** Send one video from the research board to one client. */
export async function sendInspo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const clientId = text(formData, "client_id");
  const itemId = text(formData, "item_id");
  if (!isUuid(clientId)) return { error: "Pick a client." };
  if (!isUuid(itemId)) return { error: "Unknown video." };
  const supabase = await createClient();
  const { data: item } = await supabase.from("research_items").select(ITEM_COLUMNS).eq("id", itemId).maybeSingle();
  if (!item) return { error: "This video is no longer on the board." };
  const result = await sendToClient(supabase, clientId, [item]);
  if (result.error) return { error: result.error };
  refresh();
  return { ok: result.sent ? "Sent. It is on their Plan page to watch." : "They already have this one." };
}

/** Send a client the best videos for their niches that they have not been sent yet. */
export async function sendWeeklyInspos(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const clientId = text(formData, "client_id");
  if (!isUuid(clientId)) return { error: "Unknown client." };
  const supabase = await createClient();
  const { data: client } = await supabase.from("clients").select("niche_tags").eq("id", clientId).maybeSingle();
  if (!client) return { error: "Unknown client." };
  if (client.niche_tags.length === 0) {
    return { error: "This client has no niche tags yet. Add some, or send videos one at a time from Research." };
  }
  const [{ data: items }, { data: already }] = await Promise.all([
    supabase
      .from("research_items")
      .select(ITEM_COLUMNS)
      .overlaps("niche_tags", client.niche_tags)
      .neq("status", "dismissed")
      .order("performance_ratio", { ascending: false, nullsFirst: false })
      .limit(60),
    supabase.from("client_inspos").select("research_item_id").eq("client_id", clientId),
  ]);
  const seen = new Set((already ?? []).map((row) => row.research_item_id));
  const picks = (items ?? []).filter((item) => !seen.has(item.id)).slice(0, WEEKLY_INSPOS);
  if (picks.length === 0) return { error: "No new videos for this client's niches. Find or add more on Research first." };
  const result = await sendToClient(supabase, clientId, picks);
  if (result.error) return { error: result.error };
  refresh();
  return { ok: `Sent ${result.sent} video${result.sent === 1 ? "" : "s"} for them to pick from.` };
}

/** Take a sent video back, as long as the client has not added it. */
export async function unsendInspo(formData: FormData): Promise<void> {
  await requireStaff();
  const id = text(formData, "inspo_id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("client_inspos").delete().eq("id", id).neq("status", "added");
  refresh();
}

/**
 * Set a video's picture from an image link, for platforms that will not hand
 * one over (Instagram). The link must be on one of the platforms' own image
 * servers; anything else is refused.
 */
export async function setThumbFromUrl(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const itemId = text(formData, "item_id");
  const imageUrl = text(formData, "image_url");
  if (!isUuid(itemId)) return { error: "Unknown video." };
  if (!isAllowedImageUrl(imageUrl)) {
    return { error: "That is not a picture link from TikTok, Instagram or YouTube. Copy the image address from the post itself." };
  }
  const supabase = await createClient();
  const path = await storeThumb(supabase, itemId, imageUrl);
  if (!path) return { error: "Could not fetch that picture. Copy the image address again and retry." };
  // Clients who were already sent this video get the picture too.
  await supabase.from("client_inspos").update({ thumb_path: path }).eq("research_item_id", itemId);
  refresh();
  return { ok: "Picture saved." };
}
