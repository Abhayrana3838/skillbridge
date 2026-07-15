"use client";
import { useEffect, useRef, useState } from "react";
import { getSession } from "@/lib/api";
import { motion, useInView } from "framer-motion";
import CountUp from "@/components/CountUp";

export default function AnalyticsPage() {
  const [user, setUser] = useState<any>(null);
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d">("30d");

  useEffect(() => {
    const session = getSession();
    setUser(session?.user || null);
  }, []);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="glass-void rounded-3xl p-12 text-center border border-white/[0.04]">
          <p className="text-3xl mb-3">🔒</p>
          <p className="text-gray-500">Please log in to view analytics.</p>
        </div>
      </div>
    );
  }

  const mockStats = {
    totalPreviews: 1247,
    totalExports: 342,
    totalHires: 89,
    avgGenerationTime: 2.3,
    completionRate: 87,
    topCategories: [
      { name: "Landing Pages", count: 423, percentage: 34 },
      { name: "E-commerce", count: 312, percentage: 25 },
      { name: "Portfolio Sites", count: 245, percentage: 20 },
      { name: "Dashboard Apps", count: 178, percentage: 14 },
      { name: "Other", count: 89, percentage: 7 },
    ],
    previewTrend: [
      { date: "Jan 1", count: 45 },
      { date: "Jan 2", count: 52 },
      { date: "Jan 3", count: 48 },
      { date: "Jan 4", count: 61 },
      { date: "Jan 5", count: 55 },
      { date: "Jan 6", count: 67 },
      { date: "Jan 7", count: 72 },
    ],
    developerPerformance: [
      { name: "Alex Chen", projects: 23, avgRating: 4.9, completionRate: 95 },
      { name: "Sarah Miller", projects: 19, avgRating: 4.8, completionRate: 92 },
      { name: "Emily Rodriguez", projects: 17, avgRating: 4.9, completionRate: 89 },
      { name: "James Wilson", projects: 15, avgRating: 4.7, completionRate: 88 },
      { name: "Michael Brown", projects: 14, avgRating: 4.6, completionRate: 85 },
    ],
  };

  const maxCount = Math.max(...mockStats.previewTrend.map((d) => d.count));

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-3">
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-coral">📊 Stats</motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl text-white">
            Analytics <span className="text-gradient-coral">Dashboard</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-gray-500 text-sm">
            Track AI preview generation performance and platform engagement metrics.
          </motion.p>
        </div>
        <div className="flex-shrink-0">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="px-4 py-2 bg-white/[0.04] border border-white/[0.08] text-white rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all cursor-pointer"
          >
            <option value="7d" className="bg-[#0a0a14]">Last 7 days</option>
            <option value="30d" className="bg-[#0a0a14]">Last 30 days</option>
            <option value="90d" className="bg-[#0a0a14]">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard title="Total Previews" value={mockStats.totalPreviews} change="+12%" trend="up" icon="🎨" accent="rgba(99,102,241,0.8)" index={0} />
        <MetricCard title="Code Exports" value={mockStats.totalExports} change="+8%" trend="up" icon="📥" accent="rgba(168,85,247,0.8)" index={1} />
        <MetricCard title="Developer Hires" value={mockStats.totalHires} change="+15%" trend="up" icon="👨‍💻" accent="rgba(6,182,212,0.8)" index={2} />
        <MetricCard title="Avg Generation Time" value={mockStats.avgGenerationTime} decimals={1} suffix="s" change="-0.3s" trend="down" icon="⚡" accent="rgba(245,158,11,0.8)" index={3} />
      </div>

      {/* Trends & Distribution */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Trend Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}
          className="glass-card rounded-3xl border border-white/[0.06] p-6 space-y-6"
        >
          <h2 className="font-bold text-white text-sm">Preview Generation Trend</h2>
          <div className="h-60 flex items-end gap-2.5 pt-4">
            {mockStats.previewTrend.map((data, i) => {
              const h = (data.count / maxCount) * 100;
              return (
                <div key={data.date} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <div className="relative w-full flex justify-center">
                    {/* Tooltip */}
                    <span className="absolute -top-7 scale-0 group-hover:scale-100 transition-transform bg-indigo-600 text-[10px] text-white font-bold py-1 px-2 rounded-lg z-20 pointer-events-none">
                      {data.count}
                    </span>
                  </div>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${h}%` }}
                    transition={{ delay: i * 0.05, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full bg-gradient-to-t from-indigo-600 to-purple-600 rounded-t-lg transition-colors group-hover:from-indigo-500 group-hover:to-purple-500"
                  />
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-3">{data.date}</span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Categories */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }}
          className="glass-card rounded-3xl border border-white/[0.06] p-6 space-y-5"
        >
          <h2 className="font-bold text-white text-sm">Preview by Category</h2>
          <div className="space-y-4">
            {mockStats.topCategories.map((category) => (
              <div key={category.name} className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-gray-300">{category.name}</span>
                  <span className="text-gray-500">{category.count} ({category.percentage}%)</span>
                </div>
                <div className="w-full bg-white/[0.05] rounded-full h-2 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${category.percentage}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Funnel & Developers */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Funnel */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }}
          className="glass-card rounded-3xl border border-white/[0.06] p-6 space-y-5"
        >
          <h2 className="font-bold text-white text-sm">Conversion Funnel</h2>
          <div className="space-y-4.5">
            {[
              { label: "AI Preview Generated", count: mockStats.totalPreviews, pct: 100, grad: "from-indigo-600 to-indigo-500" },
              { label: "Code Exported", count: mockStats.totalExports, pct: Math.round((mockStats.totalExports / mockStats.totalPreviews) * 100), grad: "from-purple-600 to-purple-500" },
              { label: "Developer Contacted", count: Math.round(mockStats.totalExports * 0.6), pct: Math.round((mockStats.totalExports * 0.6 / mockStats.totalPreviews) * 100), grad: "from-pink-600 to-pink-500" },
              { label: "Project Hired", count: mockStats.totalHires, pct: Math.round((mockStats.totalHires / mockStats.totalPreviews) * 100), grad: "from-emerald-600 to-emerald-500" },
            ].map((step) => (
              <div key={step.label} className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-gray-300">{step.label}</span>
                  <span className="text-gray-500">{step.count} ({step.pct}%)</span>
                </div>
                <div className="w-full bg-white/[0.05] rounded-full h-2.5 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${step.pct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className={`bg-gradient-to-r ${step.grad} h-2.5 rounded-full`}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Top Performers */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.5 }}
          className="glass-card rounded-3xl border border-white/[0.06] p-6 space-y-4"
        >
          <h2 className="font-bold text-white text-sm">Top Performing Developers</h2>
          <div className="space-y-3.5">
            {mockStats.developerPerformance.map((dev, idx) => (
              <div key={dev.name} className="flex items-center gap-4 p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl hover:border-white/[0.08] transition-colors duration-200">
                <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-extrabold text-xs shadow-md">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-white truncate">{dev.name}</p>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-0.5">{dev.projects} projects completed</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-bold text-white">⭐ {dev.avgRating}</p>
                  <p className="text-[10px] text-emerald-400 font-semibold mt-0.5">{dev.completionRate}% completion</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, decimals = 0, suffix = "", change, trend, icon, accent, index }: { title: string; value: number; decimals?: number; suffix?: string; change: string; trend: "up" | "down"; icon: string; accent: string; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card card-shimmer rounded-2xl p-6 border border-white/[0.06] hover:border-white/[0.12] transition-colors duration-300 relative overflow-hidden group"
    >
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity"
        style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 70%)`, filter: "blur(20px)" }} />
      <div className="flex items-center justify-between mb-4">
        <span className="text-2xl">{icon}</span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${trend === "up" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-sky-500/10 text-sky-400 border border-sky-500/20"}`}>
          {change}
        </span>
      </div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mt-1">{title}</p>
      <CountUp target={value} decimals={decimals} suffix={suffix} className="stat-number text-3xl text-white block mt-0.5" />
    </motion.div>
  );
}
