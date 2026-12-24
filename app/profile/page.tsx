"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PageShell from "@/components/PageShell";

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [qualification, setQualification] = useState("");
  const [occupation, setOccupation] = useState("");
  const [about, setAbout] = useState("");
  const [journalName, setJournalName] = useState("");
  const [isPro, setIsPro] = useState(false);
  const [avatarPath, setAvatarPath] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  function show(text: string, error: boolean) {
    setMsg(text);
    setIsError(error);
  }

  async function signed(path: string) {
    if (!path) {
      setAvatarUrl("");
      return;
    }
    const res = await getSupabase().storage.from("avatars").createSignedUrl(path, 3600);
    setAvatarUrl(res.data && res.data.signedUrl ? res.data.signedUrl : "");
  }

  useEffect(() => {
    async function init() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      setUserId(u.user.id);
      setEmail(u.user.email ?? "");
      const subRes = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", u.user.id).maybeSingle();
      const sd = subRes.data as { plan: string; expires_at: string | null } | null;
      const roleRes = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      const rd = roleRes.data as { role: string } | null;
      setIsPro((!!sd && sd.plan === "pro" && !!sd.expires_at && new Date(sd.expires_at) > new Date()) || (!!rd && rd.role === "admin"));
      const meta = (u.user.user_metadata ?? {}) as Record<string, unknown>;
      const metaName = typeof meta.full_name === "string" ? meta.full_name : "";
      const res = await supabase.from("user_profiles").select("full_name,qualification,occupation,about,avatar_path,second_journal_name").eq("user_id", u.user.id).maybeSingle();
      if (res.error) {
        show("Could not load your profile: " + res.error.message, true);
      } else if (res.data) {
        const r = res.data as Record<string, string | null>;
        setFullName(r.full_name ?? metaName);
        setJournalName(r.second_journal_name ?? "");
        setQualification(r.qualification ?? "");
        setOccupation(r.occupation ?? "");
        setAbout(r.about ?? "");
        setAvatarPath(r.avatar_path ?? "");
        await signed(r.avatar_path ?? "");
      } else {
        setFullName(metaName);
      }
      setLoading(false);
    }
    init();
  }, []);

  async function saveRow(path: string) {
    const supabase = getSupabase();
    return supabase.from("user_profiles").upsert(
      {
        user_id: userId,
        full_name: fullName.trim() || null,
        qualification: qualification.trim() || null,
        occupation: occupation.trim() || null,
        about: about.trim() || null,
        second_journal_name: journalName.trim() || null,
        avatar_path: path || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  }

  async function save() {
    show("", false);
    setBusy(true);
    const res = await saveRow(avatarPath);
    setBusy(false);
    if (res.error) return show(res.error.message.includes("JOURNAL2_PRO_ONLY") ? "The extra journal is a Pro feature. Upgrade to Pro to use it." : "Could not save your profile: " + res.error.message, true);
    show("Profile saved.", false);
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    show("", false);
    const ext = TYPES[file.type];
    if (!ext) return show("Only JPG, PNG or WebP images are allowed.", true);
    if (file.size > MAX_BYTES) return show("The photo is too large. The maximum size is 2 MB.", true);
    setBusy(true);
    const supabase = getSupabase();
    const path = userId + "/avatar-" + Date.now() + "." + ext;
    const up = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) {
      setBusy(false);
      return show("Upload failed: " + up.error.message, true);
    }
    const old = avatarPath;
    const res = await saveRow(path);
    if (res.error) {
      await supabase.storage.from("avatars").remove([path]);
      setBusy(false);
      return show("Could not save your photo: " + res.error.message, true);
    }
    if (old) await supabase.storage.from("avatars").remove([old]);
    setAvatarPath(path);
    await signed(path);
    setBusy(false);
    show("Photo updated.", false);
  }

  async function removePhoto() {
    if (!avatarPath || !window.confirm("Remove your photo?")) return;
    setBusy(true);
    const supabase = getSupabase();
    const res = await saveRow("");
    if (res.error) {
      setBusy(false);
      return show("Could not remove the photo: " + res.error.message, true);
    }
    await supabase.storage.from("avatars").remove([avatarPath]);
    setAvatarPath("");
    setAvatarUrl("");
    setBusy(false);
    show("Photo removed.", false);
  }

  if (loading) return <PageShell active="profile"><p className="muted">Loading...</p></PageShell>;

  const letter = (fullName || email || "?").trim().charAt(0).toUpperCase();

  return (
    <PageShell active="profile">
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <div className="page-head rise">
          <div>
            <h1>My profile</h1>
            <p>Everything here is optional. Only you can see your profile.</p>
          </div>
        </div>

        <div className="card rise" style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="Your photo" width={84} height={84} style={{ width: 84, height: 84, borderRadius: "50%", objectFit: "cover" }} />
            ) : (
              <span style={{ width: 84, height: 84, borderRadius: "50%", background: "var(--brand-tint)", color: "var(--brand-ink)", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 34 }}>{letter}</span>
            )}
            <div>
              <label className="btn btn-sm" style={{ cursor: "pointer" }}>
                {avatarUrl ? "Change photo" : "Add photo"}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={onPhoto} style={{ display: "none" }} />
              </label>
              {avatarUrl ? <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={removePhoto} style={{ color: "var(--loss)" }}>Remove</button> : null}
              <p className="muted" style={{ fontSize: 12.5, margin: "8px 0 0" }}>JPG, PNG or WebP, up to 2 MB.</p>
            </div>
          </div>
        </div>

        <div className="card rise" style={{ marginBottom: 14, borderColor: isPro ? undefined : "var(--brand)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>My journals</h2>
            <span className="tag" style={{ background: "var(--brand-tint)", color: "var(--brand-ink)" }}>Pro: 1 extra journal</span>
          </div>
          <p className="muted" style={{ fontSize: 14, margin: "6px 0 12px" }}>
            Keep your trades from another account (for example a second broker or a prop firm) in a separate journal. Each journal has its own dashboard and analysis.
          </p>
          <label className="fl">Journal 1</label>
          <input className="f" value="Main journal" readOnly style={{ background: "var(--soft)", color: "var(--muted)" }} />
          <label className="fl" style={{ marginTop: 14 }}>Journal 2 name</label>
          <input
            className="f"
            value={journalName}
            maxLength={40}
            disabled={!isPro}
            onChange={(e) => setJournalName(e.target.value)}
            placeholder={isPro ? "e.g. Prop firm, Second broker" : "Pro feature"}
          />
          {isPro ? (
            <p className="muted" style={{ fontSize: 12.5, margin: "8px 0 0" }}>Press Save profile below to keep the name. You will find a switcher at the top of Dashboard, Trades, Analyse and Export.</p>
          ) : (
            <div style={{ marginTop: 12 }}>
              <a href="/upgrade" className="btn btn-primary btn-sm">Get Pro to add a second journal</a>
            </div>
          )}
        </div>

        <div className="card rise" style={{ marginBottom: 14 }}>
          <label className="fl">Email</label>
          <input className="f" value={email} readOnly style={{ background: "var(--soft)", color: "var(--muted)" }} />
          <label className="fl" style={{ marginTop: 14 }}>Full name</label>
          <input className="f" value={fullName} maxLength={80} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
          <label className="fl" style={{ marginTop: 14 }}>Qualification</label>
          <input className="f" value={qualification} maxLength={120} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. B.Com, MBA" />
          <label className="fl" style={{ marginTop: 14 }}>What do you do?</label>
          <input className="f" value={occupation} maxLength={120} onChange={(e) => setOccupation(e.target.value)} placeholder="e.g. Full-time trader, student, engineer" />
          <label className="fl" style={{ marginTop: 14 }}>About you</label>
          <textarea className="f" rows={5} value={about} maxLength={600} onChange={(e) => setAbout(e.target.value)} placeholder="Write a few lines about yourself and your trading." />
          <div className="muted" style={{ fontSize: 12, textAlign: "right" }}>{about.length} / 600</div>

          {msg ? <p className={isError ? "neg" : "pos"} style={{ fontSize: 14 }}>{msg}</p> : null}
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-primary" style={{ opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={save}>{busy ? "Saving..." : "Save profile"}</button>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
