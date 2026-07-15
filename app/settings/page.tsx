"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api, getSession } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";

// ── Animated Toggle Switch ────────────────────────────────────────────────────
function Toggle({ checked, onChange, id }: { checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <button
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors duration-300 focus:outline-none ${checked ? "bg-indigo-600" : "bg-white/10"}`}
    >
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 600, damping: 40 }}
        className="absolute top-0.5 bottom-0.5 aspect-square rounded-full bg-white shadow-md"
        style={{ left: checked ? "calc(100% - 22px - 2px)" : "2px" }}
      />
    </button>
  );
}

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({ title, icon, children, delay = 0 }: { title: string; icon: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card rounded-3xl border border-white/[0.06] overflow-hidden"
    >
      <div className="px-6 pt-5 pb-4 border-b border-white/[0.05] flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-white/[0.05] border border-white/[0.07] flex items-center justify-center text-sm">{icon}</div>
        <h3 className="font-bold text-white text-sm tracking-tight">{title}</h3>
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </motion.div>
  );
}

// ── Field ─────────────────────────────────────────────────────────────────────
function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">{label}</label>
      {children}
      {hint && <p className="text-[10px] text-gray-600">{hint}</p>}
    </div>
  );
}

// ── Row (toggle row) ──────────────────────────────────────────────────────────
function ToggleRow({ label, desc, checked, onChange, id }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <div className="flex items-center justify-between gap-6 py-1">
      <div>
        <p className="text-sm font-semibold text-white">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} id={id} />
    </div>
  );
}

// ── Skill tag ─────────────────────────────────────────────────────────────────
function SkillTag({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-xl"
    >
      {name}
      <button
        onClick={onRemove}
        className="ml-0.5 w-3.5 h-3.5 rounded-full bg-indigo-500/20 hover:bg-red-500/30 text-indigo-300 hover:text-red-300 flex items-center justify-center transition-colors text-[9px] font-bold"
      >
        ✕
      </button>
    </motion.span>
  );
}

// ── Save button states ─────────────────────────────────────────────────────────
function SaveButton({ saving, success }: { saving: boolean; success: string }) {
  return (
    <motion.button
      type="submit"
      disabled={saving}
      whileHover={!saving ? { scale: 1.02 } : {}}
      whileTap={!saving ? { scale: 0.97 } : {}}
      className="btn-primary px-6 py-2.5 flex items-center gap-2 disabled:opacity-60"
    >
      <AnimatePresence mode="wait">
        {saving ? (
          <motion.span key="spin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : success ? (
          <motion.span key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>✓</motion.span>
        ) : (
          <motion.span key="icon" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>💾</motion.span>
        )}
      </AnimatePresence>
      {saving ? "Saving…" : success ? "Saved!" : "Save Changes"}
    </motion.button>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { user: authUser, login, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form state
  const [name, setName] = useState("");
  const [role, setRole] = useState("buyer");
  const [title, setTitle] = useState("");
  const [bio, setBio] = useState("");
  const [hourlyRate, setHourlyRate] = useState(0);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [emailNotif, setEmailNotif] = useState(true);
  const [orderNotif, setOrderNotif] = useState(true);
  const [activeTab, setActiveTab] = useState<"profile" | "notifications" | "account">("profile");

  const TABS = [
    { key: "profile" as const,       label: "Profile",       icon: "👤" },
    { key: "notifications" as const, label: "Notifications", icon: "🔔" },
    { key: "account" as const,       label: "Account",       icon: "🔒" },
  ];

  useEffect(() => {
    if (authLoading) return;
    if (!authUser) { setLoading(false); return; }
    api.get("profile")
      .then((data) => {
        setName(data.user.name || "");
        setRole(data.user.role || "buyer");
        setTitle(data.user.title || "");
        setBio(data.user.bio || "");
        setHourlyRate(Number(data.user.hourly_rate || 0));
        setSkills(data.user.skills || []);
      })
      .catch(() => setError("Failed to load settings."))
      .finally(() => setLoading(false));
  }, [authUser, authLoading]);

  function addSkill(e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent) {
    if ("key" in e && e.key !== "Enter") return;
    e.preventDefault();
    const clean = skillInput.trim();
    if (!clean || skills.includes(clean)) return;
    setSkills([...skills, clean]);
    setSkillInput("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(""); setSuccess("");
    try {
      const payload: any = { name, bio, title };
      if (role === "seller" || role === "both") {
        payload.hourly_rate = hourlyRate;
        payload.skills = skills;
      }
      const data = await api.patch("profile", payload);
      if (data.user && login) {
        const session = getSession();
        login(session?.token || "", data.user);
      }
      setSuccess("Profile updated!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const isSeller = role === "seller" || role === "both";

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin" />
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-gray-400 text-sm">Please log in to access settings.</p>
        <a href="/login" className="btn-primary text-sm px-5">Log In</a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="space-y-3">
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-gray">⚙️ Settings</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl text-white">
          Settings
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-gray-500 text-sm">
          Manage your profile, notifications, and account preferences.
        </motion.p>
      </div>

      {/* Tab strip */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="flex gap-1 p-1.5 rounded-2xl border border-white/[0.06] w-fit"
        style={{ background: "rgba(255,255,255,0.03)" }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors z-10 ${activeTab === tab.key ? "text-white" : "text-gray-500 hover:text-gray-300"}`}
          >
            {activeTab === tab.key && (
              <motion.span
                layoutId="settings-tab-pill"
                className="absolute inset-0 rounded-xl bg-white/[0.07] border border-white/[0.08]"
                transition={{ type: "spring", stiffness: 400, damping: 35 }}
              />
            )}
            <span className="relative z-10">{tab.icon}</span>
            <span className="relative z-10 hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </motion.div>

      {/* Alerts */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl">
            <span>⚠️</span> {error}
          </motion.div>
        )}
        {success && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm px-4 py-3 rounded-xl">
            <span>✓</span> {success}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        {activeTab === "profile" && (
          <motion.div key="profile" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="space-y-5">
            <Section title="Basic Info" icon="📝" delay={0}>
              <Field label="Full Name">
                <input value={name} onChange={(e) => setName(e.target.value)} className="input-premium" placeholder="Your full name" />
              </Field>
              <Field label="Professional Title" hint="Shown on your public profile">
                <input value={title} onChange={(e) => setTitle(e.target.value)} className="input-premium" placeholder="e.g. Senior Full-Stack Developer" />
              </Field>
              <Field label="Bio">
                <textarea value={bio} onChange={(e) => setBio(e.target.value)} className="input-premium resize-none" rows={4} placeholder="Tell clients about yourself, your expertise, and what makes you stand out…" />
              </Field>
            </Section>

            {isSeller && (
              <Section title="Freelancer Details" icon="🧑‍💻" delay={0.08}>
                <Field label="Hourly Rate (USD)">
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-bold">$</span>
                    <input type="number" min="0" max="500" value={hourlyRate} onChange={(e) => setHourlyRate(Number(e.target.value))} className="input-premium pl-8" />
                  </div>
                </Field>
                <Field label="Skills" hint="Press Enter or click Add to add a skill">
                  <div className="flex gap-2">
                    <input
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={addSkill}
                      className="input-premium flex-1"
                      placeholder="e.g. React, Python, Figma"
                    />
                    <button type="button" onClick={addSkill} className="btn-secondary px-4 text-sm flex-shrink-0">Add</button>
                  </div>
                  {skills.length > 0 && (
                    <motion.div layout className="flex flex-wrap gap-2 mt-3">
                      <AnimatePresence>
                        {skills.map((s) => (
                          <SkillTag key={s} name={s} onRemove={() => setSkills(skills.filter((sk) => sk !== s))} />
                        ))}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </Field>
              </Section>
            )}
          </motion.div>
        )}

        {activeTab === "notifications" && (
          <motion.div key="notifs" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
            <Section title="Notification Preferences" icon="🔔" delay={0}>
              <ToggleRow id="emailNotif" label="Email Notifications" desc="Receive important updates via email" checked={emailNotif} onChange={setEmailNotif} />
              <div className="divider-glow" />
              <ToggleRow id="orderNotif" label="Order Updates" desc="Get notified when order status changes" checked={orderNotif} onChange={setOrderNotif} />
              <div className="divider-glow" />
              <ToggleRow id="msgNotif" label="Message Alerts" desc="Be notified of new messages" checked={true} onChange={() => {}} />
              <div className="divider-glow" />
              <ToggleRow id="marketingNotif" label="Platform News" desc="Product updates, feature releases, tips" checked={false} onChange={() => {}} />
            </Section>
          </motion.div>
        )}

        {activeTab === "account" && (
          <motion.div key="account" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="space-y-5">
            <Section title="Account Information" icon="🔒" delay={0}>
              <Field label="Email Address" hint="Contact support to change your email.">
                <input value={authUser.email} disabled className="input-premium opacity-50 cursor-not-allowed" />
              </Field>
              <Field label="Account Type" hint="Contact support to change your account type.">
                <input value={authUser.role === "seller" ? "Freelancer" : authUser.role === "both" ? "Buyer & Freelancer" : authUser.role === "admin" ? "Administrator" : "Buyer"} disabled className="input-premium opacity-50 cursor-not-allowed" />
              </Field>
            </Section>
            <Section title="Danger Zone" icon="⚠️" delay={0.08}>
              <div className="flex items-center justify-between gap-6">
                <div>
                  <p className="text-sm font-semibold text-red-400">Delete Account</p>
                  <p className="text-xs text-gray-500 mt-0.5">Permanently delete your account and all data. This cannot be undone.</p>
                </div>
                <button type="button" className="flex-shrink-0 px-4 py-2 rounded-xl border border-red-500/20 text-red-400 text-sm font-semibold hover:bg-red-500/10 transition-colors">
                  Delete
                </button>
              </div>
            </Section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Save */}
      {activeTab !== "account" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-center justify-between"
        >
          <p className="text-xs text-gray-600">Changes are saved to your profile immediately.</p>
          <SaveButton saving={saving} success={success} />
        </motion.div>
      )}
    </form>
  );
}
