import { CopyButton } from "@/components/copy-button";
import { Guide } from "@/components/guide";
import { Teleprompter } from "@/components/teleprompter";
import { Card, CardTitle, Eyebrow, buttonClass } from "@/components/ui";

const SCRIPT = `You are probably brushing your teeth wrong, and it is costing you enamel that never grows back.

[pause 2 seconds]

Most people scrub hard, like they are cleaning a pan, because it feels like that is what gets them clean. But that pressure is what wears the enamel away, which means the harder you try, the worse it gets.

So here is what I tell every patient. Hold the brush like a pen, because you cannot press hard that way, and then make small circles for two minutes.

[hold up the toothbrush]

And if your bristles splay out after a month, that is your sign you are still pressing too hard. Be kind to your teeth, because they are the only set you get.`;

/** Demo of step 2: one video. The script to paste, how to film it, and one box to send it in. */
export default function DemoShoot() {
  return (
    <>
      <header>
        <Eyebrow>Step 2 of 3</Eyebrow>
        <h1 className="mt-1 font-display text-4xl text-ink">Shoot</h1>
      </header>
      <Guide mood="happy">
        One video to film today. Copy the script, film it in one go the way I describe below, and drop the clip in.
      </Guide>
      <Card flush>
        <div className="px-5 pt-5">
          <CardTitle action={<CopyButton text={SCRIPT} label="Copy script" />}>Your script</CardTitle>
          <p className="-mt-2 mb-3 text-sm text-ink-2">
            Copy it into your teleprompter app, or read it here: tap the text to start and pause. Words in [square
            brackets] are for you to do, not say.
          </p>
        </div>
        <Teleprompter text={SCRIPT} className="rounded-t-none" />
      </Card>
      <Card>
        <CardTitle>How to film it</CardTitle>
        <p className="text-ink">
          Front desk, facing the window. Prop the phone upright at eye level about an arm&apos;s length away, so we see
          you from the chest up, like the inspiration. Look into the lens the whole time and film it in one take.
        </p>
        <p className="mt-2 text-sm text-ink-2">Phone upright · at least 30 seconds</p>
        <span className={buttonClass("primary", "mt-4 w-full")}>Record or choose video</span>
      </Card>
      <div className="panel flex items-center justify-between gap-3 border border-ink/10 p-5">
        <span>
          <span className="block font-semibold text-ink">Extra clips to film</span>
          <span className="text-sm text-ink-2">4 short clips for your library and this week&apos;s videos</span>
        </span>
        <span aria-hidden className="text-2xl text-ink-2">
          ›
        </span>
      </div>
    </>
  );
}
