import "server-only";
import { z } from "zod";
import { askStructured } from "./client";
import { FORMATS, type VideoFormat } from "@/lib/labels";

const VIDEO_FORMATS = ["talking_head", "voiceover_broll", "skit", "listicle", "reaction"] as const;
const HOOK_FORMATS = ["question", "bold_claim", "contrarian", "story_open", "number_list"] as const;

// ---------------------------------------------------------------------------
// Draft a script in the client's voice
// ---------------------------------------------------------------------------
const draftSchema = z.object({
  title: z.string().describe("Short working title for the team, not shown on screen."),
  hook: z.string().describe("The first sentence the client says, adapted to their business."),
  body: z
    .string()
    .describe(
      "The rest of the script as spoken-word prose, ready to paste into a teleprompter. No headings and no shot labels. The only text that is not spoken is a short cue in square brackets, like [pause 2 seconds].",
    ),
  shots: z
    .array(
      z.object({
        instruction: z.string().describe("One line telling the client what this shot is."),
        lines: z.string().describe("What they say in this shot. Empty for b-roll."),
        framing: z.string(),
        where_to_look: z.string(),
        orientation: z.enum(["portrait", "landscape"]),
        min_seconds: z.number().int().min(1).max(120),
      }),
    )
    .min(1)
    .max(8),
  editing_notes: z
    .string()
    .describe(
      "For our video editor only. The client never sees this. How to cut this video so it matches the source: pace, captions, on-screen text, where b-roll goes (name the line), sound.",
    ),  facts_to_check: z
    .array(z.string())
    .describe("Anything in the script our team should confirm with the client before sending, because only they know it. Empty if nothing."),
});
export type ScriptDraft = z.infer<typeof draftSchema>;

// The method below is Nathan's own scriptwriting, inspo-remake and editing
// rules, with everything that was about him (his slang, his sign-off, his
// brand kit) swapped for whatever this client's profile says.
const DRAFT_SYSTEM = `You write short-form video scripts for small business owners to read on camera from a teleprompter. A human on our team reviews every draft before the client sees it.

You are given an inspiration video that performed well for someone else (its hook, format, and our researcher's breakdown of it) and a profile of how THIS client talks. The inspiration is the blueprint. Write this client's version of it.

Keep the blueprint:
- Same structure, same number of beats in the same order, same rhythm, same hook shape and about the same length as the source. Do not add sections or ideas and do not try to improve it.
- Change what has to change so it is about this client, their business and their customers. Say it in the client's own words: do not reuse the source's sentences, examples, names, offers or claims.

Sound like the client talking out loud to a friend, not like copywriting:
- Simple, normal language anyone gets on the first listen. Explain each idea in as few words as possible, but always in full, natural sentences.
- Connect the thoughts with real bridge words: so, because, and then, but, which means, and that's why. Never jump from one idea to the next without a bridge.
- Never write fragment sentences that stand on their own ("One line." "That's it."). Nobody talks like that.
- Never list things in a row. Fold them into one flowing sentence.
- Use the client's own words and phrases where they come naturally, inside full sentences and never stacked on top of each other. Their example posts show their rhythm; match it.
- Never use a word or phrase on their never-say list, and stay away from the topics they will not talk about.
- If a line sounds polished, curated, like an ad or like AI wrote it, rewrite it. No em dashes or en dashes.

Structure, where the source leaves room:
- The hook gets to the point in one sentence and opens on a pain the viewer can feel.
- Right after the hook, give the viewer a reason to care, framed around what THEY get, never the client's credentials.
- Build enough context that a cold viewer is never lost: who this is for and why the problem is hard.
- Open a loop, close it, then open the next one straight away, so there is always a question pulling them forward. Say the viewer's next question out loud, then answer it honestly.
- Show the fix in one clear picture or example.
- Every loop closes before the ending. Bridge into the ending with a payoff line that sums up what they just learned, then the pain they get to skip. Only add an ask (comment, follow, book) if the brief or the client's offer calls for one, and make it feel like the next sentence, not a new section.

Only true things: never invent facts about the client's business, prices, results, customers or experience. If a specific would help and you do not have it, write around it, and list it under facts_to_check so our team can ask the client.

Length: match the source. If you have no source length, 30 to 60 seconds spoken (roughly 80 to 150 words) unless the brief says otherwise. Cut words before cutting ideas.

One block to paste: the client copies the hook and body straight into a teleprompter app and reads it. So the script is one clean block of the words they say. The only thing in it that is not spoken is a short cue in square brackets where the delivery needs it, for example [pause 2 seconds], [smile], [hold up the product]. Use cues sparingly, keep each under six words, and never put filming or editing instructions in the script.

Shots: when the video is one person talking to the camera, make it ONE shot that carries the whole script, so they record it in a single go. Only split it into several shots when the source really changes set-up (a different place, a cutaway they must film, a second angle), and then use the fewest shots a client can film alone on a phone. Each shot's lines must be taken from the script, in order, covering all of it.

Filming like the source: base each shot's framing, distance and movement on the researcher's notes on how the source is filmed, so the client's video is shot the way the inspiration is. When you are told where and how the client can film, set each shot in one of their real places and say so by name, use the place with the best light for talking shots and a quiet place when they speak, and never ask for anything they said must stay out of shot. Write directions a nervous beginner can follow: where to stand, where the light should be, how to hold or prop the phone. All of this goes in the shot directions, never in the script.

Editing notes: write a short brief for our video editor, who has the same inspiration link and the client's footage. The inspiration is the editing guide: say how to match its cuts, pace, pause lengths, caption behaviour, on-screen text (write the client's wording for it), transitions, zooms, sound and length as closely as the footage allows. Say where to cut to b-roll and over which line, and when the client has library b-roll on file, name the clip that fits. The inspiration sets the FORMAT only. Fonts, colours and graphics always come from the client's own look, and nothing on the client's NEVER list may appear even if the inspiration does it: say so plainly wherever the two clash. Never tell the editor to reuse the inspiration's words, images, name or offers. The client never sees these notes.`;

export async function draftScript(input: {
  clientId: string;
  userId: string;
  hook: string;
  format: VideoFormat;
  phrasesUse: string[];
  phrasesNever: string[];
  topicsAvoid: string[];
  offer: string;
  examplePosts: string[];
  sourceTranscript: string;
  brief: string;
  shootingContext?: string;
  /** The researcher's saved breakdown of the source video, so it is not analysed again here. */
  breakdown?: { whyItWorks: string; structure: string; filming: string; editing: string };
  /** Titles of the b-roll this client already has on file, for the editing notes. */
  brollOnFile?: string[];
  /** The client's look: fonts, colours, graphics and hard nevers, for the editing notes. */
  editKit?: string;
}): Promise<ScriptDraft> {
  const section = (title: string, body: string) => (body.trim() ? `## ${title}\n${body.trim()}\n` : "");
  // Exactly what the spec lists: hook, format, phrase bank, never-say list,
  // the offer, and two or three of the client's own posts. No names.
  const prompt = [
    section("Hook that worked (adapt it)", input.hook),
    section("Format", FORMATS[input.format]),
    section("Source video transcript (for structure only, do not copy)", input.sourceTranscript.slice(0, 6000)),
    section("Why the source video worked (researcher's notes)", input.breakdown?.whyItWorks ?? ""),
    section("How the source video is built, beat by beat", input.breakdown?.structure ?? ""),
    section("How the source video is filmed (shoot this client's version the same way)", input.breakdown?.filming ?? ""),
    section("How the source video is edited (for the editing notes)", input.breakdown?.editing ?? ""),
    section("Words and phrases this client uses", input.phrasesUse.join("\n")),
    section("Words and phrases this client never uses", input.phrasesNever.join("\n")),
    section("Topics this client will not talk about", input.topicsAvoid.join("\n")),
    section("The client's offer, in their words", input.offer),
    section("Posts that sound like this client", input.examplePosts.slice(0, 3).join("\n\n---\n\n")),
    section("Where and how this client can film (plan every shot around these)", input.shootingContext ?? ""),
    section("Library b-roll this client has on file (for the editing notes)", (input.brollOnFile ?? []).slice(0, 30).join("\n")),
    section("This client's look and NEVER list (for the editing notes)", input.editKit ?? ""),
    section("Brief from the team", input.brief),
  ].join("\n");
  return askStructured({
    purpose: "draft_script",
    clientId: input.clientId,
    userId: input.userId,
    system: DRAFT_SYSTEM,
    prompt,
    schema: draftSchema,
    effort: "high",
  });
}

// ---------------------------------------------------------------------------
// Build a voice profile from the onboarding call transcript
// ---------------------------------------------------------------------------
const voiceSchema = z.object({
  phrases_use: z.array(z.string()).describe("Distinctive words and phrases they actually said, verbatim. 10 to 30."),
  phrases_never: z.array(z.string()).describe("Words and phrases they said they dislike or would never use."),
  tone_notes: z.string().describe("Internal notes for writers: pace, humour, formality, how they explain things."),
  topics_avoid: z.array(z.string()).describe("Topics they said they will not talk about on camera."),
  offer: z.string().describe("Their best offer, in their own words as far as possible."),
  audience: z.string().describe("Who they are trying to reach, and what those people are doing when they see the video."),
  summary: z
    .string()
    .describe("One short page addressed to the client ('You...'), telling them how we heard them, so they can correct it."),
});
export type VoiceDraft = z.infer<typeof voiceSchema>;

const VOICE_SYSTEM = `You read the transcript of an onboarding call between a video agency and a new client (a small business owner) and build a profile of how the client talks, so scripts can be written in their voice.

Only use what the client actually said. Quote their phrasing exactly in the phrase lists; do not tidy it up and do not add phrases they did not say. Ignore the interviewer's words. If the transcript does not cover something, leave that field empty rather than guessing.

The summary is the one part the client will read. Write it to them, warmly and plainly, in a few short paragraphs: how they talk, what they care about, what they said they will never say or discuss. No flattery and no marketing language.`;

export async function extractVoice(input: { clientId: string; userId: string; transcript: string }): Promise<VoiceDraft> {
  return askStructured({
    purpose: "extract_voice",
    clientId: input.clientId,
    userId: input.userId,
    system: VOICE_SYSTEM,
    prompt: `Transcript of the onboarding call:\n\n${input.transcript}`,
    schema: voiceSchema,
    effort: "medium",
  });
}

// ---------------------------------------------------------------------------
// Research: break an inspiration video down, once (no client data involved)
// ---------------------------------------------------------------------------
const breakdownSchema = z.object({
  hook_text: z.string().describe("The first spoken sentence, or the on-screen text of the first two seconds."),
  hook_format: z.enum(HOOK_FORMATS),
  video_format: z.enum(VIDEO_FORMATS),
  why_it_works: z.string().describe("Two to four sentences: what makes people stop, keep watching and share this."),
  structure: z.string().describe("The beats in order, one short line each: how it opens, builds and lands."),
  filming: z.string().describe("How it is filmed, as far as the text shows: setting, framing, distance, movement, props."),
  editing: z
    .string()
    .describe(
      "How it is edited, as far as the text shows: length, pace, number of cuts, on-screen text (exact wording), caption style, b-roll, transitions, music and sound effects.",
    ),
});
export type VideoBreakdown = z.infer<typeof breakdownSchema>;

const BREAKDOWN_SYSTEM = `You are the researcher at a short-form video agency. You are given the transcript or caption of a video that performed unusually well, and sometimes its format. Break it down so a writer can script a new video on the same skeleton, a client can film it the same way, and an editor can cut it the same way.

The hook is the first spoken sentence, or the on-screen text in the first two seconds, whichever the text gives you. Quote it exactly.

Hook format: question (opens by asking), bold_claim (a strong statement), contrarian (says the common advice is wrong), story_open (starts mid-story), number_list (promises a numbered list).
Video format: talking_head, voiceover_broll, skit, listicle, reaction. If the text does not make it clear, choose talking_head.

Why it works and structure: be specific to THIS video. Name the turn, the payoff, the line that earns the share. No general advice about hooks.

Filming and editing: you only have the words, not the picture. Say what the text and the format let you conclude (for example, a first-person story told to camera is almost always one handheld or propped close shot). Where the text does not tell you, write "Not clear from the transcript: watch the video" instead of guessing. Keep each answer under 90 words.`;

export async function analyzeVideo(input: { userId: string | null; text: string }): Promise<VideoBreakdown> {
  return askStructured({
    purpose: "analyze_hook",
    clientId: null,
    userId: input.userId,
    system: BREAKDOWN_SYSTEM,
    prompt: input.text.slice(0, 8000),
    schema: breakdownSchema,
    effort: "medium",
  });
}
