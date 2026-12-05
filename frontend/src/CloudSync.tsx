import { useEffect, useState, type FormEvent } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import { Cloud } from "lucide-react";
import { parseWorkspace, type Workspace } from "./planner";

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const client = url && publishableKey ? createClient(url, publishableKey) : null;

type Props = {
  workspace: Workspace;
  onRestore: (workspace: Workspace) => void;
};

export default function CloudSync({ workspace, onRestore }: Props) {
  const t = (en: string, bn: string) => workspace.language === "bn" ? bn : en;
  const [session, setSession] = useState<Session | null>(null);
  const [revision, setRevision] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!client || !session?.user.id) return;
    const userId = session.user.id;
    let active = true;
    client.from("hobbyfund_workspaces").select("revision").eq("user_id", userId).maybeSingle().then(({ data, error }) => {
      if (active && !error) setRevision(data?.revision ?? 0);
    });
    return () => { active = false; };
  }, [session?.user.id]);

  async function emailLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    try {
      const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
      setMessage(error ? t("Could not send the sign-in link. Try again shortly.", "সাইন-ইন লিংক পাঠানো যায়নি।") : t("Check your email for a sign-in link.", "সাইন-ইন লিংকের জন্য ইমেইল দেখুন।"));
    } finally {
      setBusy(false);
    }
  }

  async function sync(mode: "download" | "upload") {
    if (!client || !session) return;
    const question = mode === "upload"
      ? t("Save this browser workspace to your account? This replaces the current cloud copy.", "এই ব্রাউজারের তথ্য ক্লাউড কপির জায়গায় সংরক্ষণ করবেন?")
      : t("Replace this browser workspace with the cloud copy?", "এই ব্রাউজারের তথ্য ক্লাউড কপি দিয়ে বদলাবেন?");
    if (!window.confirm(question)) return;
    setBusy(true);
    try {
      const table = client.from("hobbyfund_workspaces");
      const userId = session.user.id;
      if (mode === "download") {
        const { data, error } = await table.select("revision, workspace").eq("user_id", userId).maybeSingle();
        if (error) throw error;
        if (!data) {
          setRevision(0);
          setMessage(t("Your account has no saved workspace yet.", "আপনার অ্যাকাউন্টে এখনো কোনো সংরক্ষিত তথ্য নেই।"));
          return;
        }
        onRestore(parseWorkspace(data.workspace));
        setRevision(data.revision);
        setMessage(t("Cloud copy loaded.", "ক্লাউড কপি লোড হয়েছে।"));
      } else if (revision !== null) {
        const result = revision === 0
          ? await table.insert({ user_id: userId, workspace, revision: 1 }).select("revision").maybeSingle()
          : await table.update({ workspace, revision: revision + 1 }).eq("user_id", userId).eq("revision", revision).select("revision").maybeSingle();
        if (result.error?.code === "23505" || (!result.error && !result.data)) {
          setMessage(t("Another device updated the cloud copy. Export a backup before loading the latest copy.", "অন্য ডিভাইস ক্লাউড তথ্য বদলেছে। নতুন কপি লোডের আগে ব্যাকআপ রাখুন।"));
          return;
        }
        if (result.error) throw result.error;
        if (result.data) setRevision(result.data.revision);
        setMessage(t("Workspace saved to your account.", "অ্যাকাউন্টে তথ্য সংরক্ষিত হয়েছে।"));
      }
    } catch {
      setMessage(t("Sync failed. This browser copy is still available.", "সিঙ্ক ব্যর্থ হয়েছে। ব্রাউজারের কপি আছে।"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="sync" className="panel scroll-mt-24 rounded-2xl p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Cloud size={20} className="text-violet-300" />{t("Account sync", "অ্যাকাউন্ট সিঙ্ক")}</h2>
      {!client && <p className="mt-2 text-sm text-[#aeb0c4]">{t("Cloud sync is unavailable on this deployment. Use the backup tools to move your workspace between devices.", "এই সাইটে ক্লাউড সিঙ্ক চালু নেই। ডিভাইস বদলাতে ব্যাকআপ ব্যবহার করুন।")}</p>}
      {client && !session && <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={emailLink}>
        <label className="w-full text-sm sm:w-auto">{t("Email", "ইমেইল")}<input className="planner-input" name="email" type="email" autoComplete="email" required /></label>
        <button className="planner-button planner-primary" disabled={busy}>{t("Email me a sign-in link", "সাইন-ইন লিংক পাঠান")}</button>
      </form>}
      {client && session && <>
        <p className="mt-2 text-sm text-[#aeb0c4]">{session.user.email}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="planner-button planner-primary" disabled={busy || revision === null} onClick={() => void sync("upload")}>{t("Save browser copy to cloud", "ব্রাউজারের কপি ক্লাউডে রাখুন")}</button>
          <button className="planner-button" disabled={busy} onClick={() => void sync("download")}>{t("Load cloud copy", "ক্লাউড কপি লোড করুন")}</button>
          <button className="planner-button" disabled={busy} onClick={async () => {
            setBusy(true);
            try {
              const { error } = await client.auth.signOut();
              if (error) setMessage(t("Could not sign out.", "সাইন আউট করা যায়নি।"));
              else {
                setRevision(null);
                setMessage(t("Signed out. Your browser copy remains available.", "সাইন আউট হয়েছে। ব্রাউজারের কপি আছে।"));
              }
            } finally {
              setBusy(false);
            }
          }}>{t("Sign out", "সাইন আউট")}</button>
        </div>
      </>}
      {message && <p role="status" className="mt-3 text-sm text-violet-200">{message}</p>}
    </section>
  );
}
