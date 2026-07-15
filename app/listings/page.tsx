"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { motion, AnimatePresence, useInView } from "framer-motion";
import type { Variants } from "framer-motion";
import MagneticCard from "@/components/MagneticCard";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as any } },
};

const CATEGORIES = ["All", "Frontend", "Backend", "Fullstack", "Mobile", "AI/ML", "Design"];

export default function ListingsPage() {
  const [listings, setListings] = useState<any[]>([]);
  const [need, setNeed] = useState("");
  const [matches, setMatches] = useState<any[] | null>(null);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchFocused, setSearchFocused] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(headerRef, { once: true });

  useEffect(() => {
    api.get("listings").then((d) => setListings(d.listings)).catch(() => {});
  }, []);

  async function handleMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!need.trim()) return;
    setMatching(true);
    setError("");
    try {
      const data = await api.post("ai/match", { need });
      setMatches(data.matches);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setMatching(false);
    }
  }

  const base = matches !== null ? matches : listings;
  const shown = activeCategory === "All" ? base : base.filter((l: any) =>
    l.category?.toLowerCase() === activeCategory.toLowerCase()
  );

  return (
    <div className="space-y-10">
      {/* ── Editorial header ── */}
      <div ref={headerRef} className="space-y-4">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-3"
        >
          <span className="tag tag-violet">🔍 Marketplace</span>
          {matches !== null && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="tag tag-indigo"
            >
              ⚡ AI Results
            </motion.span>
          )}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.05, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="text-display text-5xl md:text-6xl text-white"
        >
          Browse{" "}
          <span className="text-gradient-violet">Services</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="text-gray-500 text-sm max-w-lg leading-relaxed"
        >
          Explore listings from verified professionals or describe your need in plain English — our AI finds the perfect match instantly.
        </motion.p>
      </div>

      {/* ── AI Search ── */}
      <motion.form
        onSubmit={handleMatch}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        <motion.div
          animate={{
            boxShadow: searchFocused
              ? "0 0 0 1px rgba(99,102,241,0.5), 0 0 40px rgba(99,102,241,0.2)"
              : "0 0 0 1px rgba(255,255,255,0.06)",
          }}
          transition={{ duration: 0.3 }}
          className="flex gap-3 rounded-2xl p-2 glass-void"
        >
          {/* AI icon */}
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 self-center ml-1">
            ⚡
          </div>
          <input
            value={need}
            onChange={(e) => setNeed(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder='e.g., "I need a Python crawler to track stock pricing, budget $100"'
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none py-2 pr-2"
          />
          <div className="flex gap-2 flex-shrink-0">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={matching}
              className="btn-primary py-2.5 px-5 disabled:opacity-40 flex items-center gap-2"
            >
              {matching ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Matching…
                </>
              ) : (
                "⚡ AI Match"
              )}
            </motion.button>
            {matches !== null && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                type="button"
                onClick={() => { setMatches(null); setNeed(""); }}
                className="btn-secondary py-2.5 px-4 text-sm"
              >
                Clear
              </motion.button>
            )}
          </div>
        </motion.div>
      </motion.form>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl"
        >
          <span>⚠️</span> {error}
        </motion.div>
      )}

      {/* ── Category filters ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex gap-2 flex-wrap"
      >
        {CATEGORIES.map((cat) => (
          <motion.button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all duration-200 ${
              activeCategory === cat
                ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-400"
                : "bg-white/[0.03] border-white/[0.06] text-gray-500 hover:text-gray-300 hover:border-white/10"
            }`}
          >
            {activeCategory === cat && (
              <motion.span
                layoutId="cat-active"
                className="absolute inset-0 rounded-xl bg-indigo-500/10"
              />
            )}
            {cat}
          </motion.button>
        ))}
      </motion.div>

      {/* ── Results count ── */}
      <AnimatePresence>
        {matches !== null && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-xs text-indigo-400 font-semibold"
          >
            🎯 Found {matches.length} AI-matched listing{matches.length !== 1 ? "s" : ""}
          </motion.p>
        )}
      </AnimatePresence>

      {/* ── Listing Grid ── */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid md:grid-cols-2 gap-5"
      >
        <AnimatePresence mode="popLayout">
          {shown.map((l: any, idx: number) => (
            <motion.div
              key={l.id}
              variants={item}
              layout
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            >
              <MagneticCard className="rounded-2xl h-full" glowColor="rgba(99,102,241,0.12)">
                <Link
                  href={`/listings/${l.id}`}
                  className="glass-card card-shimmer rounded-2xl p-6 flex flex-col justify-between border border-white/[0.06] hover:border-indigo-500/20 transition-colors duration-300 group h-full block"
                >
                  <div className="space-y-3">
                    {/* Category badge */}
                    <div className="flex items-center justify-between gap-3">
                      <span className="tag tag-gray">{l.category}</span>
                      {l.similarity !== undefined && (
                        <span className="tag tag-violet">🎯 {l.similarity}% Match</span>
                      )}
                    </div>

                    <h3 className="font-bold text-white text-lg leading-snug group-hover:text-indigo-300 transition-colors duration-200">
                      {l.title}
                    </h3>
                    <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">{l.description}</p>

                    {/* AI reason */}
                    {l.reason && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-xs bg-indigo-500/[0.07] border border-indigo-500/[0.12] text-indigo-300/80 p-3 rounded-xl leading-relaxed"
                      >
                        ✨ {l.reason}
                      </motion.p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/[0.05] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                        {l.seller_name?.charAt(0)}
                      </div>
                      <span>{l.seller_name}</span>
                      {l.trust_score != null && (
                        <span className="text-emerald-400 font-medium">· 🛡️ {Math.round(l.trust_score)}</span>
                      )}
                    </div>
                    <span className="text-2xl font-extrabold text-white font-display tracking-tight">
                      ${Number(l.price).toFixed(0)}
                    </span>
                  </div>
                </Link>
              </MagneticCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      {shown.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-void rounded-3xl p-16 text-center border border-white/[0.04] space-y-4"
        >
          <p className="text-4xl">🔍</p>
          <p className="text-white font-semibold">No listings found</p>
          <p className="text-sm text-gray-500">Try a different filter or use AI Match to describe your need.</p>
        </motion.div>
      )}
    </div>
  );
}
