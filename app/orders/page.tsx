"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getSession } from "@/lib/api";
import { motion, useInView, AnimatePresence } from "framer-motion";

const STATUS_CONFIG: Record<string, { label: string; cls: string; glow: string; dot: string }> = {
  pending: { label: "Pending Payment", cls: "status-pending", glow: "rgba(107,114,128,0.3)", dot: "#9ca3af" },
  paid: { label: "Paid · Awaiting Start", cls: "status-paid", glow: "rgba(59,130,246,0.3)", dot: "#60a5fa" },
  in_progress: { label: "In Progress", cls: "status-in_progress", glow: "rgba(245,158,11,0.3)", dot: "#fbbf24" },
  completed: { label: "Completed", cls: "status-completed", glow: "rgba(16,185,129,0.3)", dot: "#34d399" },
  cancelled: { label: "Cancelled", cls: "status-cancelled", glow: "rgba(239,68,68,0.3)", dot: "#f87171" },
  refunded: { label: "Refunded", cls: "status-refunded", glow: "rgba(168,85,247,0.3)", dot: "#c084fc" },
};

function OrderRow({ o, user, index }: { o: any; user: any; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const isBuyer = o.buyer_id === user.id;
  const cfg = STATUS_CONFIG[o.status] || { label: o.status, cls: "status-pending", glow: "rgba(255,255,255,0.1)", dot: "#6b7280" };
  const date = new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -20 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ delay: index * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="flex gap-5 group"
    >
      {/* Timeline connector */}
      <div className="flex flex-col items-center flex-shrink-0 pt-1">
        <div
          className="w-2.5 h-2.5 rounded-full ring-2 ring-offset-2 ring-offset-[#04040a] transition-all duration-300 group-hover:scale-125"
          style={{ background: cfg.dot }}
        />
        {index >= 0 && (
          <div className="w-px flex-1 mt-2" style={{ background: `linear-gradient(to bottom, ${cfg.dot}40, transparent)` }} />
        )}
      </div>

      {/* Card */}
      <Link
        href={`/orders/${o.id}`}
        className="flex-1 mb-6 glass-card card-shimmer rounded-2xl p-5 border border-white/[0.06] hover:border-white/[0.12] transition-all duration-300 block group/card"
        style={{ "--hover-glow": cfg.glow } as any}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="space-y-1.5 flex-1 min-w-0">
            <h3 className="font-bold text-white text-sm leading-snug truncate group-hover/card:text-indigo-300 transition-colors">
              {o.listing_title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[8px] font-bold">
                  {isBuyer ? o.seller_name?.charAt(0) : o.buyer_name?.charAt(0)}
                </div>
                <span>{isBuyer ? `Seller: ${o.seller_name}` : `Buyer: ${o.buyer_name}`}</span>
              </div>
              <span>·</span>
              <span className="text-indigo-400 font-semibold">${Number(o.amount).toFixed(0)}</span>
              <span>·</span>
              <span>{date}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <span className={`tag text-[10px] py-1 px-2.5 rounded-full ${cfg.cls}`}>
              <span
                className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 animate-breathe"
                style={{ background: cfg.dot }}
              />
              {cfg.label}
            </span>
            <span className="text-gray-600 group-hover/card:text-indigo-400 transition-colors text-lg">→</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    if (!session) { router.push("/login"); return; }
    setUser(session.user);
    api.get("orders").then((d) => setOrders(d.orders)).catch(() => { });
  }, [router]);

  if (!user) return null;

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="space-y-3">
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-amber">📦 Orders</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.55, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl md:text-6xl text-white">
          Your <span className="text-gradient-coral">Orders</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-gray-500 text-sm max-w-lg">
          Track projects, coordinate with developers, review timelines, and approve completions.
        </motion.p>
      </div>

      {/* Status Legend */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.4 }} className="flex flex-wrap gap-2">
        {Object.entries(STATUS_CONFIG).map(([key, { label, dot }]) => (
          <span key={key} className="flex items-center gap-1.5 text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full" style={{ background: dot }} />{label}
          </span>
        ))}
      </motion.div>

      {/* Orders Timeline */}
      {orders.length === 0 ? (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
          className="glass-void rounded-3xl p-16 text-center border border-white/[0.04] space-y-5"
        >
          <div className="text-5xl animate-float inline-block">📭</div>
          <div className="space-y-2">
            <p className="text-white font-bold text-xl">No orders yet</p>
            <p className="text-sm text-gray-500">Browse services to place your first order.</p>
          </div>
          <Link href="/listings" className="btn-primary inline-flex">Browse Services →</Link>
        </motion.div>
      ) : (
        <div className="max-w-3xl">
          {orders.map((o, i) => (
            <OrderRow key={o.id} o={o} user={user} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
