import { getSupabase } from "@/lib/supabase";

export type JournalNo = 1 | 2;

const KEY = "tj_journal";

// Which journal the person is looking at (1 = main, 2 = extra Pro journal).
export function getJournal(): JournalNo {
  try {
    return window.localStorage.getItem(KEY) === "2" ? 2 : 1;
  } catch {
    return 1;
  }
}

// Remember the choice and reload so every page shows that journal.
export function setJournal(n: JournalNo): void {
  try {
    window.localStorage.setItem(KEY, String(n));
  } catch {
    // Without storage the choice cannot be remembered.
  }
  window.location.reload();
}

// Quietly go back to the main journal (used when Pro has ended).
export function resetJournal(): void {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // Nothing to do.
  }
}

// The journal a page should load. Journal 2 only opens while Pro is active.
export async function resolveJournal(supabase: ReturnType<typeof getSupabase>, userId: string): Promise<JournalNo> {
  if (getJournal() !== 2) return 1;
  const sub = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", userId).maybeSingle();
  const sd = sub.data as { plan: string; expires_at: string | null } | null;
  if (sd && sd.plan === "pro" && sd.expires_at && new Date(sd.expires_at) > new Date()) return 2;
  const role = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  const rd = role.data as { role: string } | null;
  return rd && rd.role === "admin" ? 2 : 1;
}
