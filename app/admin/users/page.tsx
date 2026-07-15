"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSession } from "@/lib/api";

type User = {
  id: string; name: string; email: string; role: string;
  suspended: boolean; trust_score: number | null;
  listing_count: number; order_count: number; created_at: string;
};

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.role !== "admin") { router.push("/"); return; }
  }, [router]);

  useEffect(() => {
    loadUsers();
  }, [page, search]);

  async function loadUsers() {
    setLoading(true);
    try {
      const data = await api.get(`admin/users?page=${page}&search=${encodeURIComponent(search)}`);
      setUsers(data.users);
      setTotal(data.total);
      setPages(data.pages);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function toggleSuspend(userId: string, currentlySupended: boolean) {
    setActionId(userId);
    try {
      await api.patch(`admin/users/${userId}`, { suspended: !currentlySupended });
      setUsers((prev) =>
        prev.map((u) => u.id === userId ? { ...u, suspended: !currentlySupended } : u)
      );
    } catch (e: any) {
      alert(e.message);
    } finally {
      setActionId(null);
    }
  }

  async function changeRole(userId: string, role: string) {
    setActionId(userId);
    try {
      await api.patch(`admin/users/${userId}`, { role });
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role } : u));
    } catch (e: any) {
      alert(e.message);
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-500 text-sm mt-1">{total} total users</p>
        </div>
        <a href="/admin" className="text-sm text-indigo-600 hover:underline">← Admin Dashboard</a>
      </div>

      {/* Search */}
      <input
        type="search"
        placeholder="Search by name or email..."
        value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
      />

      {/* Table */}
      <div className="bg-white border rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["User", "Role", "Listings", "Orders", "Trust Score", "Joined", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
            ) : users.map((u) => (
              <tr key={u.id} className={`hover:bg-gray-50 transition-colors ${u.suspended ? "opacity-60" : ""}`}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900">{u.name}</p>
                  <p className="text-xs text-gray-400">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    disabled={actionId === u.id}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="text-xs border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-300"
                  >
                    {["buyer", "seller", "both", "admin"].map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-gray-600">{u.listing_count}</td>
                <td className="px-4 py-3 text-gray-600">{u.order_count}</td>
                <td className="px-4 py-3">
                  {u.trust_score !== null ? (
                    <span className={`font-semibold ${u.trust_score >= 80 ? "text-emerald-600" : u.trust_score >= 60 ? "text-amber-600" : "text-red-500"}`}>
                      {u.trust_score}/100
                    </span>
                  ) : <span className="text-gray-300">—</span>}
                </td>
                <td className="px-4 py-3 text-gray-400 text-xs">
                  {new Date(u.created_at).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleSuspend(u.id, u.suspended)}
                    disabled={actionId === u.id}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 ${
                      u.suspended
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                        : "bg-red-100 text-red-700 hover:bg-red-200"
                    }`}
                  >
                    {actionId === u.id ? "..." : u.suspended ? "Unsuspend" : "Suspend"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                p === page ? "bg-indigo-600 text-white" : "border hover:bg-gray-50"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
