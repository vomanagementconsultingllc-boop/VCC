import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  // This device only. The default would also sign the person out of their
  // phone when they sign out on their laptop.
  await supabase.auth.signOut({ scope: "local" });
  // Relative redirect: stays on whatever host the visitor used.
  return new Response(null, { status: 303, headers: { Location: "/login" } });
}
