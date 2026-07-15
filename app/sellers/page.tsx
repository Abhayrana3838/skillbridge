"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { motion, AnimatePresence, useInView } from "framer-motion";
import MagneticCard from "@/components/MagneticCard";
import CountUp from "@/components/CountUp";

const POPULAR_SKILLS = ["React", "Next.js", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Node.js", "React Native", "Tailwind CSS"];

// ── Circular Trust Score ────────────────────────────────────────────────────
function TrustArc({ score }: { score: number }) {
  const ref = useRef<SVGCircleElement>(null);
  const inView = useInView(ref as any, { once: true });
  const r = 18, c = 2 * Math.PI * r;
  const filled = (score / 100) * c;

  return (
    <svg width="48" height="48" viewBox="0 0 48 48" className="flex-shrink-0">
      <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
      <motion.circle
        ref={ref}
        cx="24" cy="24" r={r}
        fill="none"
        stroke="url(#trust-grad)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={inView ? { strokeDashoffset: c - filled } : {}}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        transform="rotate(-90 24 24)"
      />
      <defs>
        <linearGradient id="trust-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <text x="24" y="28" textAnchor="middle" fill="white" fontSize="10" fontWeight="800" fontFamily="'Syne',sans-serif">
        {score}
      </text>
    </svg>
  );
}

// ── Seller Card ─────────────────────────────────────────────────────────────
function SellerCard({ s, index }: { s: any; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <MagneticCard className="rounded-2xl" glowColor="rgba(99,102,241,0.1)">
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 28, filter: "blur(6px)" }}
        animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
        transition={{ delay: index * 0.06, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="glass-card card-shimmer rounded-2xl border border-white/[0.06] p-6 flex gap-5 hover:border-indigo-500/20 transition-colors duration-300 group relative overflow-hidden"
      >
        {/* High-trust glow */}
        {s.trust_score >= 95 && (
          <div className="absolute top-0 right-0 w-32 h-32 pointer-events-none"
            style={{ background: "radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)", filter: "blur(20px)" }} />
        )}

        {/* Avatar */}
        <div className="flex-shrink-0 flex flex-col items-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xl font-extrabold shadow-lg shadow-indigo-500/15 group-hover:shadow-indigo-500/30 transition-all duration-300">
            {s.name.charAt(0).toUpperCase()}
          </div>
          {s.trust_score != null && <TrustArc score={Math.round(s.trust_score)} />}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-white text-base leading-none group-hover:text-indigo-300 transition-colors">{s.name}</h3>
              <p className="text-xs text-indigo-400 font-semibold mt-1">{s.title || "Freelance Developer"}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-white font-extrabold text-lg font-display">
                ${Number(s.hourly_rate || 0).toFixed(0)}
                <span className="text-gray-500 text-xs font-normal">/hr</span>
              </p>
              {s.response_time_hours != null && (
                <p className="text-[10px] text-amber-400 mt-0.5">⚡ ~{s.response_time_hours}h response</p>
              )}
            </div>
          </div>

          <p className="text-gray-500 text-xs leading-relaxed line-clamp-2">{s.bio || "No profile bio yet."}</p>

          {/* Skills */}
          {s.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {s.skills.map((sk: string) => (
                <span key={sk} className="tag tag-gray">{sk}</span>
              ))}
            </div>
          )}

          {/* AI match */}
          {s.similarity !== undefined && (
            <div className="flex items-center gap-2">
              <span className="tag tag-violet">🎯 {s.similarity}% Match</span>
              {s.reason && <p className="text-[10px] text-indigo-300/70 italic truncate">{s.reason}</p>}
            </div>
          )}

          <div className="pt-1 flex justify-end">
            <Link href={`/sellers/${s.id}`} className="btn-secondary text-xs px-4 py-2">
              View Profile →
            </Link>
          </div>
        </div>
      </motion.div>
    </MagneticCard>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function SellersSearchPage() {
  const [sellers, setSellers] = useState<any[]>([]);
  const [need, setNeed] = useState("");
  const [matches, setMatches] = useState<any[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [maxRate, setMaxRate] = useState<number>(150);
  const [minTrust, setMinTrust] = useState<number>(80);
  const [selectedSkill, setSelectedSkill] = useState<string>("");
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    api.get("sellers").then((d) => setSellers(d.sellers || [])).catch(console.error).finally(() => setLoading(false));
  }, []);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!need.trim()) return;
    setSearching(true);
    setError("");
    try {
      const data = await api.post("ai/match-talents", { need });
      setMatches(data.matches || []);
    } catch (err: any) {
      setError(err.message || "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  function handleClear() {
    setMatches(null); setNeed(""); setMaxRate(150); setMinTrust(80); setSelectedSkill("");
  }

  const sourceList = matches !== null ? matches : sellers;
  const filteredSellers = sourceList.filter((s) => {
    const rateMatch = Number(s.hourly_rate || 0) <= maxRate;
    const trustMatch = s.trust_score !== null ? Number(s.trust_score) >= minTrust : true;
    const skillMatch = selectedSkill ? (s.skills || []).some((sk: string) => sk.toLowerCase() === selectedSkill.toLowerCase()) : true;
    return rateMatch && trustMatch && skillMatch;
  });

  return (
    <div className="space-y-10">
      {/* ── Header ── */}
      <div className="space-y-4">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex items-center gap-3">
          <span className="tag tag-cyan">👥 Talent Hub</span>
          {matches !== null && <span className="tag tag-violet">⚡ AI Results</span>}
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.55, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl md:text-6xl text-white">
          Find{" "}<span className="text-gradient-emerald">Talent</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-gray-500 text-sm max-w-xl leading-relaxed">
          Search our elite developer community with natural language or filter by skill, rate, and trust score.
        </motion.p>
      </div>

      {/* ── Search ── */}
      <motion.form onSubmit={handleSearch} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5 }}>
        <motion.div
          animate={{ boxShadow: searchFocused ? "0 0 0 1px rgba(6,182,212,0.5), 0 0 40px rgba(6,182,212,0.15)" : "0 0 0 1px rgba(255,255,255,0.06)" }}
          transition={{ duration: 0.3 }}
          className="flex gap-3 rounded-2xl p-2 glass-void"
        >
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 self-center ml-1">👥</div>
          <input
            value={need}
            onChange={(e) => setNeed(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder='e.g., "Next.js developer for dashboard charts, under $80/hr"'
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none py-2 pr-2"
          />
          <div className="flex gap-2 flex-shrink-0">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} type="submit" disabled={searching}
              className="btn-primary py-2.5 px-5 disabled:opacity-40 flex items-center gap-2"
              style={{ background: "linear-gradient(135deg, #06b6d4, #6366f1)" }}
            >
              {searching ? (<><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Matching…</>) : "⚡ AI Search"}
            </motion.button>
            {(matches !== null || need) && (
              <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} type="button" onClick={handleClear} className="btn-secondary py-2.5 px-4 text-sm">Reset</motion.button>
            )}
          </div>
        </motion.div>
      </motion.form>

      {error && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2 items-center bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl"><span>⚠️</span>{error}</motion.div>}

      {/* ── Main Grid ── */}
      <div className="grid lg:grid-cols-4 gap-8">
        {/* Filters */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, duration: 0.5 }} className="glass-void rounded-3xl border border-white/[0.05] p-6 h-fit space-y-6">
          <h3 className="font-bold text-white text-sm border-b border-white/[0.05] pb-3 flex items-center gap-2">
            <span>⚙️</span> Filters
          </h3>

          <div className="space-y-3">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-gray-500 uppercase tracking-wider">Max Rate</span>
              <span className="text-indigo-400 font-bold">${maxRate}/hr</span>
            </div>
            <input type="range" min="20" max="150" step="5" value={maxRate} onChange={(e) => setMaxRate(Number(e.target.value))} className="w-full accent-indigo-500 cursor-pointer" />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-gray-500 uppercase tracking-wider">Min Trust</span>
              <span className="text-emerald-400 font-bold">{minTrust}+</span>
            </div>
            <input type="range" min="50" max="98" step="1" value={minTrust} onChange={(e) => setMinTrust(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>

          <div className="space-y-3">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Skill</span>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_SKILLS.map((skill) => {
                const active = selectedSkill.toLowerCase() === skill.toLowerCase();
                return (
                  <button key={skill} type="button" onClick={() => setSelectedSkill(active ? "" : skill)}
                    className={`tag transition-all ${active ? "tag-indigo" : "tag-gray hover:tag-indigo"}`}
                  >{skill}</button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-5">
          <div className="flex items-center justify-between text-xs text-gray-600">
            <span>Showing <span className="text-white font-semibold">{filteredSellers.length}</span> candidate{filteredSellers.length !== 1 ? "s" : ""}</span>
            {matches !== null && <span className="tag tag-violet">AI Search Active</span>}
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : filteredSellers.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-void rounded-3xl p-16 text-center border border-white/[0.04] space-y-4">
              <p className="text-4xl">🔍</p>
              <p className="text-white font-semibold">No candidates match your filters</p>
              <button onClick={handleClear} className="btn-secondary text-xs px-5 mt-2">Clear All Filters</button>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {filteredSellers.map((s, i) => <SellerCard key={s.id} s={s} index={i} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
