"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { motion, useInView } from "framer-motion";
import CountUp from "@/components/CountUp";

interface ProfileData {
  user: {
    id: string; name: string; email: string; role: string;
    bio: string | null; avatar_url: string | null;
    trust_score: number | null; response_time_hours: number | null;
    created_at: string; skills?: string[];
  };
  stats: { orders: number; listings: number; reviews: number };
}

function getRoleMeta(role: string) {
  switch (role) {
    case "admin":  return { label: "Admin",                    color: "text-red-400",      bg: "bg-red-500/10",     border: "border-red-500/20",    dot: "#f87171" };
    case "seller": return { label: "Freelancer",               color: "text-emerald-400",  bg: "bg-emerald-500/10", border: "border-emerald-500/20", dot: "#34d399" };
    case "both":   return { label: "Pro (Buyer + Freelancer)", color: "text-purple-400",   bg: "bg-purple-500/10",  border: "border-purple-500/20",  dot: "#c084fc" };
    default:       return { label: "Buyer",                    color: "text-sky-400",      bg: "bg-sky-500/10",     border: "border-sky-500/20",     dot: "#38bdf8" };
  }
}

// ── Orbital Ring around avatar ───────────────────────────────────────────────
function AvatarOrbit({ initial, dot }: { initial: string; dot: string }) {
  return (
    <div className="relative w-24 h-24 flex-shrink-0">
      {/* Outer orbit ring */}
      <div className="absolute inset-[-12px] rounded-full border border-white/[0.06]" />
      {/* Inner orbit ring */}
      <div className="absolute inset-[-4px] rounded-full border border-white/[0.04]" />
      {/* Avatar */}
      <div
        className="w-24 h-24 rounded-2xl flex items-center justify-center text-white text-4xl font-extrabold shadow-xl"
        style={{
          background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
          boxShadow: "0 0 0 1px rgba(99,102,241,0.2), 0 20px 60px rgba(99,102,241,0.3)",
        }}
      >
        {initial}
      </div>
      {/* Orbiting dot */}
      <motion.div
        className="absolute w-3 h-3 rounded-full pointer-events-none"
        style={{
          background: dot,
          boxShadow: `0 0 12px ${dot}`,
          top: "50%",
          left: "50%",
          marginTop: "-6px",
          marginLeft: "-6px",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
      />
      {/* Verified tick */}
      <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-xl bg-emerald-500 border-2 border-[#04040a] flex items-center justify-center shadow-lg shadow-emerald-500/30">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
    </div>
  );
}

// ── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ value, label, icon, accentColor, index }: { value: number; label: string; icon: string; accentColor: string; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay: index * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card rounded-2xl p-5 text-center border border-white/[0.06] relative overflow-hidden"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-20 rounded-full opacity-20 pointer-events-none"
        style={{ background: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)`, filter: "blur(16px)" }} />
      <p className="text-2xl mb-2">{icon}</p>
      <CountUp target={value} className="stat-number text-3xl text-white block" />
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mt-1">{label}</p>
    </motion.div>
  );
}

// ── Trust Arc ────────────────────────────────────────────────────────────────
function TrustDisplay({ score }: { score: number }) {
  const ref = useRef<SVGCircleElement>(null);
  const inView = useInView(ref as any, { once: true });
  const r = 44; const c = 2 * Math.PI * r;
  const filled = (score / 100) * c;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
        <motion.circle ref={ref} cx="60" cy="60" r={r} fill="none" stroke="url(#trust-full)" strokeWidth="6"
          strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={inView ? { strokeDashoffset: c - filled } : {}}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
          transform="rotate(-90 60 60)" />
        <defs>
          <linearGradient id="trust-full" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" /><stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <text x="60" y="56" textAnchor="middle" fill="white" fontSize="22" fontWeight="800" fontFamily="'Syne',sans-serif">{score}</text>
        <text x="60" y="72" textAnchor="middle" fill="#6b7280" fontSize="10" fontWeight="600">/100</text>
      </svg>
      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Trust Score</p>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user: authUser, isLoading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (authLoading) return;
    if (!authUser) { router.push("/login"); return; }
    api.get("profile").then((data) => setProfile(data)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [authUser, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="space-y-4 text-center">
          <div className="w-10 h-10 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin mx-auto" />
          <p className="text-xs text-gray-600 uppercase tracking-widest animate-pulse">Loading profile…</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-2xl">⚠️</div>
        <p className="text-red-400 text-sm">{error || "Could not load profile."}</p>
        <button onClick={() => window.location.reload()} className="btn-secondary text-sm px-5">Retry</button>
      </div>
    );
  }

  const { user, stats } = profile;
  const isSeller = user.role === "seller" || user.role === "both";
  const roleMeta = getRoleMeta(user.role);
  const joinDate = new Date(user.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="space-y-3">
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-violet">👤 Profile</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.55, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl text-white">
          My <span className="text-gradient-violet">Profile</span>
        </motion.h1>
      </div>

      {/* Hero card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="glass-card noise-texture rounded-3xl border border-white/[0.06] p-8 relative overflow-hidden"
      >
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 opacity-10 pointer-events-none"
          style={{ background: `radial-gradient(circle, ${roleMeta.dot} 0%, transparent 70%)`, filter: "blur(40px)" }} />

        <div className="relative z-10 flex flex-col sm:flex-row items-start gap-7">
          <AvatarOrbit initial={user.name.charAt(0).toUpperCase()} dot={roleMeta.dot} />

          <div className="flex-1 space-y-4 min-w-0">
            <div>
              <h2 className="text-display text-3xl text-white">{user.name}</h2>
              <p className="text-gray-500 text-sm mt-1">{user.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`tag text-[10px] py-1 px-3 rounded-full border font-bold uppercase tracking-wider ${roleMeta.color} ${roleMeta.bg} ${roleMeta.border}`}>
                {roleMeta.label}
              </span>
              {user.trust_score !== null && (
                <span className="tag tag-emerald">🛡️ Trust {Math.round(user.trust_score!)}/100</span>
              )}
              {user.response_time_hours !== null && (
                <span className="tag tag-amber">⚡ Responds ~{user.response_time_hours}h</span>
              )}
            </div>
            {user.bio && (
              <p className="text-gray-400 text-sm leading-relaxed border-t border-white/[0.05] pt-4">{user.bio}</p>
            )}
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/settings" className="btn-secondary text-xs px-4 py-2 flex items-center gap-1.5">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
                Edit Profile
              </Link>
              {isSeller && (
                <Link href={`/sellers/${user.id}`} className="btn-secondary text-xs px-4 py-2 flex items-center gap-1.5">
                  👁️ Public Profile
                </Link>
              )}
              {!isSeller && (
                <Link href="/register" className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5">
                  🧑‍💻 Become a Freelancer
                </Link>
              )}
            </div>
          </div>

          {/* Trust arc — show for sellers */}
          {isSeller && user.trust_score !== null && (
            <div className="hidden md:block flex-shrink-0">
              <TrustDisplay score={Math.round(user.trust_score!)} />
            </div>
          )}
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard value={stats.orders}   label="Orders"   icon="📦" accentColor="#818cf8" index={0} />
        <StatCard value={stats.listings} label="Listings" icon="📋" accentColor="#34d399" index={1} />
        <StatCard value={stats.reviews}  label="Reviews"  icon="⭐" accentColor="#c084fc" index={2} />
      </div>

      {/* Account Details */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="glass-card rounded-3xl border border-white/[0.06] p-6 space-y-5"
      >
        <h3 className="font-bold text-white text-sm flex items-center gap-2 border-b border-white/[0.05] pb-4">
          <span>🗂️</span> Account Details
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { label: "Full Name",     value: user.name },
            { label: "Email",         value: user.email },
            { label: "Account Type",  value: user.role === "seller" ? "Freelancer" : user.role === "both" ? "Buyer & Freelancer" : user.role === "admin" ? "Administrator" : "Buyer" },
            { label: "Member Since",  value: joinDate },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl p-3.5 border border-white/[0.05]" style={{ background: "rgba(255,255,255,0.02)" }}>
              <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-1">{label}</p>
              <p className="text-sm text-white font-medium">{value}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
