"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { motion, useInView, AnimatePresence } from "framer-motion";
import type { Variants } from "framer-motion";
import CountUp from "@/components/CountUp";
import MarqueeBar from "@/components/MarqueeBar";
import MagneticCard from "@/components/MagneticCard";

// ─── Types ──────────────────────────────────────────────────────────────────

interface DashStats {
  totalOrders: number;
  pendingOrders: number;
  totalListings: number;
  totalEarnings?: number;
  totalSpent?: number;
}

// ─── Stagger Variants ────────────────────────────────────────────────────────

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as any } },
};

// ─── Stat Card ───────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  sub,
  accentColor,
  index = 0,
}: {
  icon: string;
  label: string;
  value: number | string;
  sub?: string;
  accentColor: string;
  index?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });

  return (
    <MagneticCard glowColor={accentColor.replace("1)", "0.12)")} className="rounded-2xl">
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 30 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: index * 0.08, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="glass-card card-shimmer relative overflow-hidden rounded-2xl p-6 border border-white/[0.06] group"
      >
        {/* Accent corner glow */}
        <div
          className="absolute top-0 right-0 w-28 h-28 rounded-full pointer-events-none -z-0 opacity-30 group-hover:opacity-60 transition-opacity duration-500"
          style={{ background: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)`, filter: "blur(20px)" }}
        />
        {/* Icon */}
        <div
          className="relative z-10 w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-4 border"
          style={{ background: accentColor.replace("0.8)", "0.12)"), borderColor: accentColor.replace("0.8)", "0.2)") }}
        >
          {icon}
        </div>
        {/* Value */}
        <div className="relative z-10 space-y-1">
          {typeof value === "number" ? (
            <CountUp
              target={value}
              className="stat-number text-3xl text-white block"
              decimals={value % 1 !== 0 ? 2 : 0}
            />
          ) : (
            <p className="stat-number text-3xl text-white">{value}</p>
          )}
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500">{label}</p>
          {sub && <p className="text-[10px] text-gray-600 pt-0.5">{sub}</p>}
        </div>
      </motion.div>
    </MagneticCard>
  );
}

// ─── Action Card ─────────────────────────────────────────────────────────────

function ActionCard({
  icon, title, desc, href, btnLabel, btnStyle = "primary", badge, index = 0,
}: {
  icon: string; title: string; desc: string; href: string;
  btnLabel: string; btnStyle?: "primary" | "secondary"; badge?: string; index?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <MagneticCard className="rounded-2xl">
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 24 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.05 + index * 0.06, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="glass-card card-shimmer rounded-2xl p-6 border border-white/[0.06] flex flex-col justify-between space-y-5 group hover:border-indigo-500/20 transition-colors duration-300 h-full"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <span className="text-2xl group-hover:scale-110 transition-transform duration-300 inline-block">{icon}</span>
            {badge && (
              <span className="tag tag-violet">{badge}</span>
            )}
          </div>
          <h3 className="font-bold text-white text-base group-hover:text-indigo-300 transition-colors duration-200">{title}</h3>
          <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
        </div>
        <Link href={href} className={btnStyle === "primary" ? "btn-primary w-full text-sm text-center" : "btn-secondary w-full text-sm text-center"}>
          {btnLabel}
        </Link>
      </motion.div>
    </MagneticCard>
  );
}

// ─── Buyer Dashboard ─────────────────────────────────────────────────────────

function BuyerDashboard({ user, stats }: { user: any; stats: DashStats | null }) {
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon="📦" label="Active Orders" value={stats?.totalOrders ?? 0} sub={stats?.pendingOrders ? `${stats.pendingOrders} pending` : undefined} accentColor="rgba(99,102,241,0.8)" index={0} />
        <StatCard icon="💸" label="Total Spent" value={stats?.totalSpent != null ? `$${Number(stats.totalSpent).toFixed(0)}` : "—"} accentColor="rgba(168,85,247,0.8)" index={1} />
        <StatCard icon="🔍" label="AI Matches" value="∞" sub="Semantic search active" accentColor="rgba(16,185,129,0.8)" index={2} />
      </div>
      <div>
        <motion.h2 initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.4 }} className="text-xs font-bold uppercase tracking-widest text-gray-600 mb-5">Quick Actions</motion.h2>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          <ActionCard icon="🔍" title="Find Developers" desc="Browse verified freelancers or use AI match to describe exactly what you need." href="/listings" btnLabel="Browse Services" btnStyle="secondary" index={0} />
          <ActionCard icon="⚡" title="AI Match Engine" desc="Describe your project in plain English — our semantic AI finds the best-fit developers ranked by relevance." href="/listings" btnLabel="Try AI Match" badge="AI" btnStyle="primary" index={1} />
          <ActionCard icon="✨" title="AI Website Builder" desc="Generate a premium website design in seconds. Visualise your project before hiring." href="/" btnLabel="Build Preview" badge="New" btnStyle="primary" index={2} />
          <ActionCard icon="📦" title="My Orders" desc="Track active purchases, message developers, view milestones, and approve completions." href="/orders" btnLabel="View Orders" btnStyle="secondary" index={3} />
          <ActionCard icon="❤️" title="Saved Listings" desc="Your bookmarked freelancers and services. Quick-access your shortlist." href="/saved" btnLabel="View Saved" btnStyle="secondary" index={4} />
          <ActionCard icon="👤" title="My Profile" desc="Edit your profile, view your order history, and manage account settings." href="/profile" btnLabel="View Profile" btnStyle="secondary" index={5} />
        </div>
      </div>
    </div>
  );
}

// ─── Seller Dashboard ─────────────────────────────────────────────────────────

function SellerDashboard({ user, stats }: { user: any; stats: DashStats | null }) {
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon="📋" label="My Listings" value={stats?.totalListings ?? 0} accentColor="rgba(99,102,241,0.8)" index={0} />
        <StatCard icon="📦" label="Active Orders" value={stats?.totalOrders ?? 0} sub={stats?.pendingOrders ? `${stats.pendingOrders} need action` : undefined} accentColor="rgba(245,158,11,0.8)" index={1} />
        <StatCard icon="💰" label="Total Earned" value={stats?.totalEarnings != null ? `$${Number(stats.totalEarnings).toFixed(0)}` : "—"} accentColor="rgba(16,185,129,0.8)" index={2} />
        <StatCard icon="🛡️" label="Trust Score" value={user.trust_score != null ? `${Math.round(user.trust_score)}/100` : "N/A"} sub="AI-computed rating" accentColor="rgba(168,85,247,0.8)" index={3} />
      </div>
      <div>
        <motion.h2 initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.4 }} className="text-xs font-bold uppercase tracking-widest text-gray-600 mb-5">Freelancer Tools</motion.h2>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          <ActionCard icon="➕" title="Create New Listing" desc="List a new service. Our AI Copilot writes a compelling description that gets clicks." href="/listings/new" btnLabel="Create Listing" badge="AI Copilot" btnStyle="primary" index={0} />
          <ActionCard icon="🗂️" title="Manage Listings" desc="Edit, activate, or pause your service listings. See view counts and conversion rates." href="/listings/manage" btnLabel="Manage Listings" btnStyle="secondary" index={1} />
          <ActionCard icon="📦" title="Incoming Orders" desc="View and respond to orders. Message clients, update milestones, and mark completions." href="/orders" btnLabel="View Orders" btnStyle="secondary" index={2} />
          <ActionCard icon="📈" title="Analytics" desc="Listing impressions, conversion rates, earnings breakdown, and buyer demographics." href="/dashboard/analytics" btnLabel="View Analytics" badge="Pro" btnStyle="primary" index={3} />
          <ActionCard icon="💬" title="Messages" desc="Respond to client inquiries fast. Fast replies improve your trust score and ranking." href="/messages" btnLabel="Open Messages" btnStyle="secondary" index={4} />
          <ActionCard icon="👤" title="Public Profile" desc="Preview how buyers see your profile. Optimise your bio, portfolio, and rating display." href={`/sellers/${user.id}`} btnLabel="View Profile" btnStyle="secondary" index={5} />
        </div>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

const MARQUEE_STATS = [
  { label: "Active Freelancers", value: "500+", color: "#818cf8" },
  { label: "Projects Completed", value: "2,400+", color: "#34d399" },
  { label: "AI Matches Today", value: "1,200", color: "#f59e0b" },
  { label: "Platform Uptime", value: "99.98%", color: "#06b6d4" },
  { label: "Avg. Delivery Time", value: "3.2 days", color: "#c084fc" },
  { label: "Avg. Trust Score", value: "94/100", color: "#f43f5e" },
];

export default function DashboardPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<DashStats | null>(null);
  const [activeMode, setActiveMode] = useState<"buyer" | "seller">("buyer");

  useEffect(() => {
    if (isLoading) return;
    if (!user) { router.push("/login"); return; }
    api.get("orders").then((data) => {
      const orders = data.orders || [];
      const pending = orders.filter((o: any) => ["pending", "paid", "in_progress"].includes(o.status));
      const spent = orders.filter((o: any) => o.buyer_id === user.id).reduce((s: number, o: any) => s + Number(o.amount), 0);
      const earned = orders.filter((o: any) => o.seller_id === user.id && o.status === "completed").reduce((s: number, o: any) => s + Number(o.amount), 0);
      setStats({ totalOrders: orders.length, pendingOrders: pending.length, totalListings: 0, totalEarnings: earned, totalSpent: spent });
    }).catch(() => {});
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="space-y-4 text-center">
          <div className="w-10 h-10 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin mx-auto" />
          <p className="text-xs text-gray-600 tracking-widest uppercase animate-pulse">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  const isBoth = user.role === "both";
  const isSeller = user.role === "seller" || user.role === "both";
  const firstName = user.name.split(" ")[0];
  const roleLabel = user.role === "seller" ? "Freelancer" : user.role === "buyer" ? "Buyer" : user.role === "both" ? "Pro Account" : "Admin";

  return (
    <div className="space-y-12">
      {/* ── Marquee ── */}
      <div className="-mx-8">
        <MarqueeBar items={MARQUEE_STATS} />
      </div>

      {/* ── Hero Header ── */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-3"
      >
        <motion.div variants={item} className="flex items-center gap-3">
          <span className="tag tag-indigo">👋 Welcome back</span>
          <span className="tag tag-gray">{roleLabel}</span>
        </motion.div>

        <motion.h1 variants={item} className="text-display text-5xl md:text-7xl text-white leading-[1]">
          Hey,{" "}
          <span className="text-gradient-violet">{firstName}.</span>
        </motion.h1>

        <motion.p variants={item} className="text-gray-500 text-base max-w-xl leading-relaxed">
          {isSeller
            ? "Your freelance command centre — listings, orders, earnings, and analytics all in one place."
            : "Find world-class developers, track your projects, and build faster with AI."}
        </motion.p>

        {/* Mode toggle for "both" */}
        {isBoth && (
          <motion.div variants={item} className="flex gap-1 p-1 bg-white/[0.04] border border-white/[0.08] rounded-2xl w-fit">
            {(["buyer", "seller"] as const).map((mode) => (
              <motion.button
                key={mode}
                onClick={() => setActiveMode(mode)}
                className="relative px-5 py-2 text-sm font-semibold rounded-xl transition-colors z-10"
                style={{ color: activeMode === mode ? "white" : "#6b7280" }}
              >
                {activeMode === mode && (
                  <motion.span
                    layoutId="mode-pill"
                    className="absolute inset-0 rounded-xl"
                    style={{
                      background: mode === "buyer"
                        ? "linear-gradient(135deg, #0ea5e9, #6366f1)"
                        : "linear-gradient(135deg, #10b981, #06b6d4)",
                    }}
                    transition={{ type: "spring", stiffness: 400, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{mode === "buyer" ? "🛒 Buyer" : "🧑‍💻 Freelancer"}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </motion.div>

      {/* ── Dashboard content ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeMode}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          {isBoth ? (
            activeMode === "seller" ? (
              <SellerDashboard user={user} stats={stats} />
            ) : (
              <BuyerDashboard user={user} stats={stats} />
            )
          ) : isSeller ? (
            <SellerDashboard user={user} stats={stats} />
          ) : (
            <BuyerDashboard user={user} stats={stats} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
