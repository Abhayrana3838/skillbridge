"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSession } from "@/lib/api";
import { motion, AnimatePresence, useInView } from "framer-motion";
import CountUp from "@/components/CountUp";

function Bar({ value, max, color = "bg-indigo-500" }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <div className="w-full bg-white/[0.06] rounded-full h-2.5 overflow-hidden">
      <motion.div
        ref={ref}
        initial={{ width: 0 }}
        animate={inView ? { width: `${pct}%` } : {}}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className={`h-full ${color} rounded-full`}
      />
    </div>
  );
}

export default function SellerAnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getSession();
    if (!session) { router.push("/login"); return; }
    if (session.user.role !== "seller" && session.user.role !== "both") {
      router.push("/dashboard"); return;
    }

    api.get("sellers/analytics")
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="space-y-4 text-center">
          <div className="w-10 h-10 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin mx-auto" />
          <p className="text-xs text-gray-600 uppercase tracking-widest animate-pulse">Loading analytics…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-2xl">⚠️</div>
        <p className="text-red-400 text-sm">{error}</p>
        <button onClick={() => window.location.reload()} className="btn-secondary text-xs px-5">Retry</button>
      </div>
    );
  }

  if (!data) return null;

  const { listings, summary, ai_suggestions } = data;
  const maxViews = Math.max(...listings.map((l: any) => l.view_count), 1);
  const maxOrders = Math.max(...listings.map((l: any) => l.order_count), 1);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="space-y-3">
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-indigo">📈 Analytics</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl text-white">
          Seller <span className="text-gradient-violet">Analytics</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-gray-500 text-sm max-w-lg">
          Performance metrics, revenue stats, and AI-driven optimization feedback for your freelance listings.
        </motion.p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {[
          { label: "Total Revenue", value: Number(summary.totalRevenue), prefix: "$", icon: "💰", accentColor: "rgba(16,185,129,0.8)", borderClass: "hover:border-emerald-500/20" },
          { label: "Total Orders", value: Number(summary.totalOrders), icon: "📦", accentColor: "rgba(99,102,241,0.8)", borderClass: "hover:border-indigo-500/20" },
          { label: "Total Views", value: Number(summary.totalViews), icon: "👁", accentColor: "rgba(168,85,247,0.8)", borderClass: "hover:border-purple-500/20" },
        ].map(({ label, value, prefix = "", icon, accentColor, borderClass }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={`glass-card card-shimmer rounded-2xl p-6 border border-white/[0.06] ${borderClass} transition-colors duration-300 relative overflow-hidden group`}
          >
            <div className="absolute top-0 right-0 w-24 h-24 rounded-full pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity"
              style={{ background: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)`, filter: "blur(20px)" }} />
            <p className="text-2xl mb-3">{icon}</p>
            <CountUp target={value} prefix={prefix} className="stat-number text-3xl text-white block" />
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mt-1">{label}</p>
          </motion.div>
        ))}
      </div>

      {/* AI Suggestions */}
      {ai_suggestions?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="glass-card rounded-2xl p-6 border border-indigo-500/25 relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.05) 0%, rgba(139,92,246,0.02) 100%)" }}
        >
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none opacity-20"
            style={{ background: "radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)", filter: "blur(30px)" }} />

          <h2 className="font-bold text-white text-sm flex items-center gap-2 mb-4">
            <span className="text-base">✨</span> AI Growth Suggestions
          </h2>
          <div className="space-y-3">
            {ai_suggestions.map((s: string, i: number) => (
              <div key={i} className="flex gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                <span className="text-indigo-400 font-extrabold text-sm flex-shrink-0">{i + 1}.</span>
                <p className="text-gray-400 text-sm leading-relaxed">{s}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Per-listing breakdown */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500">Listing Performance</h2>
        {listings.length === 0 ? (
          <div className="glass-void rounded-2xl p-12 text-center border border-white/[0.04]">
            <p className="text-gray-500 text-sm">No listings yet. <a href="/listings/new" className="text-indigo-400 hover:underline">Create your first listing →</a></p>
          </div>
        ) : (
          <div className="space-y-4">
            {listings.map((l: any, idx: number) => (
              <motion.div
                key={l.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + idx * 0.05, duration: 0.5 }}
                className="glass-card rounded-2xl p-6 border border-white/[0.06] hover:border-white/[0.12] transition-colors"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-5">
                  <div>
                    <h3 className="font-bold text-white text-base leading-snug">{l.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">{l.category} · ${Number(l.price).toFixed(0)}</p>
                  </div>
                  <div className="sm:text-right flex-shrink-0">
                    <p className="text-lg font-extrabold text-emerald-400 font-display">${Number(l.revenue).toFixed(0)}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mt-0.5">revenue generated</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-500">Views</span>
                      <span className="text-white">{l.view_count}</span>
                    </div>
                    <Bar value={l.view_count} max={maxViews} color="bg-indigo-500" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-500">Orders</span>
                      <span className="text-white">{l.order_count}</span>
                    </div>
                    <Bar value={l.order_count} max={maxOrders} color="bg-emerald-500" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-500">Conversion Rate</span>
                      <span className="text-white">{l.conversion_rate}%</span>
                    </div>
                    <Bar value={l.conversion_rate} max={100} color="bg-amber-500" />
                  </div>
                </div>

                {l.review_count > 0 && (
                  <div className="mt-5 pt-4 border-t border-white/[0.04] flex items-center gap-2 text-xs text-gray-500">
                    <span className="text-amber-400">★</span>
                    <span>{Number(l.avg_rating).toFixed(1)} average rating from {l.review_count} review{l.review_count !== 1 ? "s" : ""}</span>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
