/**
 * The rules every edit follows, whoever the client is. They come from
 * Nathan's own editing playbook with the parts that were about his brand
 * taken out: those now live in each client's look (their fonts, colours,
 * graphics and NEVER list), which travels on the edit job.
 */
export const EDITING_RULES = [
  "The inspiration is the editing guide. Match its cuts, pace, pause lengths, caption behaviour, on-screen text placement, transitions, zooms, sound and length as closely as the footage allows. Never cut tighter than the inspiration itself.",
  "The inspiration sets the format only. Fonts, colours and graphics always come from the client's look.",
  "Anything on the client's NEVER list stays out, even when the inspiration does it.",
  "Never reuse the inspiration's content: its words, images, name or offers. Everything on screen is the client's.",
  "Cut repeated words, false starts and dead air, and keep pauses tight.",
  "Check the audio from start to finish: no word clipped at the start, at a cut, or under overlapping sound.",
  "Real footage and real images only: the client's clips, their b-roll library, real screenshots. Nothing AI-generated.",
  "Convert HDR footage to normal colour before you export.",
  "If you could not match something in the inspiration, say which part in your notes instead of guessing.",
] as const;
