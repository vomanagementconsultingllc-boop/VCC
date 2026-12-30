import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Card, CardTitle, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { isUuid } from "@/lib/forms";
import { EDITING_RULES } from "@/lib/editing-rules";
import { saveEditKit } from "../../actions";
import { ClientTabs } from "../client-tabs";

export const metadata: Metadata = { title: "Look" };

/**
 * What stays the same in every one of this client's videos. The inspiration
 * decides the format of each video; this decides the fonts, colours and
 * graphics, and what the editor must never do.
 */
export default async function LookPage({ params }: PageProps<"/team/clients/[id]/look">) {
  await requireStaff();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const [{ data: client }, { data: kit }] = await Promise.all([
    supabase.from("clients").select("id, name, business").eq("id", id).maybeSingle(),
    supabase.from("client_edit_kits").select("*").eq("client_id", id).maybeSingle(),
  ]);
  if (!client) notFound();

  return (
    <>
      <PageHeader
        title={client.business || client.name}
        subtitle="Their look: what stays the same in every video, whatever it is modelled on."
        back={{ href: "/team", label: "Clients" }}
      />
      <ClientTabs clientId={client.id} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>The look</CardTitle>
          <ActionForm action={saveEditKit} className="space-y-4">
            <input type="hidden" name="client_id" value={client.id} />
            <Field label="Never" hint="One per line. The editor may not break these, even to match an inspiration.">
              <Textarea name="hard_nevers" defaultValue={kit?.hard_nevers ?? ""} placeholder={"No emojis on screen\nNever show the front desk\nNo music with lyrics"} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Fonts">
                <Input name="fonts" defaultValue={kit?.fonts ?? ""} placeholder="Montserrat for captions" />
              </Field>
              <Field label="Colours">
                <Input name="colors" defaultValue={kit?.colors ?? ""} placeholder="White text, navy #1B2A4A callouts" />
              </Field>
            </div>
            <Field label="Graphics" hint="Logo, callout boxes, arrows, stickers: what is allowed on screen.">
              <Textarea name="graphics" defaultValue={kit?.graphics ?? ""} className="min-h-20" />
            </Field>
            <Field label="Preferences" hint="Things they like. The inspiration wins if they clash.">
              <Textarea name="preferences" defaultValue={kit?.preferences ?? ""} className="min-h-20" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Videos they like" hint="One link per line.">
                <Textarea name="good_references" defaultValue={kit?.good_references ?? ""} className="min-h-20" />
              </Field>
              <Field label="Videos they do not want to look like" hint="One link per line.">
                <Textarea name="bad_references" defaultValue={kit?.bad_references ?? ""} className="min-h-20" />
              </Field>
            </div>
            <SubmitButton pendingLabel="Saving…">Save the look</SubmitButton>
          </ActionForm>
        </Card>

        <Card>
          <CardTitle>How it is used</CardTitle>
          <p className="text-sm text-ink-2">
            The script draft reads this when it writes the editing notes, and a copy goes to the editor with every
            new edit job for this client. Changing it does not change jobs already sent.
          </p>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold text-ink">Rules every edit follows</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">
              {EDITING_RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </details>
        </Card>
      </div>
    </>
  );
}
