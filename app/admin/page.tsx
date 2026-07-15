"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSession } from "@/lib/api";

function StatCard({ label, value, sub, color = "indigo" }: { label: string; value: string | number; sub?: string; color?: string }) {
  const colors: Record<string, string> = {
    indigo: "from-indigo-500 to-indigo-600",
    purple: "from-purple-500 to-purple-600",
    emerald: "from-emerald-500 to-emerald-600",
    amber: "from-amber-500 to-amber-600",
  };
  return (
    <div className={`bg-gradient-to-br ${colors[color]} rounded-2xl p-6 text-white`}>
      <p className="text-white/70 text-sm font-medium">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
      {sub && <p className="text-white/60 text-xs mt-1">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getSession();
    if (!session) { router.push("/login"); return; }
    if (session.user.role !== "admin") { router.push("/dashboard"); return; }

    api.get("admin/stats")
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) return <div className="text-red-600 p-4 bg-red-50 rounded-xl">{error}</div>;
  if (!stats) return null;

  const { stats: s, recent_users, recent_orders } = stats;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Platform overview and management</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={s.users.total} sub={`${s.users.suspended} suspended`} color="indigo" />
        <StatCard label="Active Listings" value={s.listings.active} sub={`${s.listings.total} total`} color="purple" />
        <StatCard label="Orders" value={s.orders.total} sub={`${s.orders.completed} completed`} color="emerald" />
        <StatCard label="GMV" value={`$${Number(s.gmv).toLocaleString("en-US", { minimumFractionDigits: 2 })}`} sub="gross merchandise value" color="amber" />
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3">
        <a href="/admin/users" className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors text-sm">
          👥 Manage Users
        </a>
        <a href="/admin/orders" className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl font-medium hover:bg-gray-50 transition-colors text-sm text-gray-700">
          📦 View All Orders
        </a>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Users */}
        <div className="bg-white border rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="font-semibold text-gray-900">Recent Signups</h2>
          </div>
          <div className="divide-y">
            {recent_users.map((u: any) => (
              <div key={u.id} className="px-6 py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-gray-900">{u.name}</p>
                  <p className="text-xs text-gray-500">{u.email}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  u.role === "admin" ? "bg-red-100 text-red-700" :
                  u.role === "seller" || u.role === "both" ? "bg-indigo-100 text-indigo-700" :
                  "bg-gray-100 text-gray-600"
                }`}>{u.role}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white border rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="font-semibold text-gray-900">Recent Orders</h2>
          </div>
          <div className="divide-y">
            {recent_orders.map((o: any) => (
              <div key={o.id} className="px-6 py-3">
                <div className="flex justify-between items-start">
                  <p className="font-medium text-sm text-gray-900 line-clamp-1">{o.listing_title}</p>
                  <span className="font-bold text-indigo-600 text-sm">${Number(o.amount).toFixed(2)}</span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {o.buyer_name} → {o.seller_name} ·{" "}
                  <span className={`font-medium ${
                    o.status === "completed" ? "text-emerald-600" :
                    o.status === "cancelled" ? "text-red-500" : "text-amber-600"
                  }`}>{o.status}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
