"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { motion, AnimatePresence } from "framer-motion";
import MagneticCard from "@/components/MagneticCard";

export default function ManageListingsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) { router.push("/login"); return; }
    if (user.role !== "seller" && user.role !== "both") {
      router.push("/dashboard"); return;
    }

    // Fetch seller detailed profile which includes their listings
    api.get(`sellers/${user.id}`)
      .then((data) => setListings(data.listings || []))
      .catch((e) => setError("Failed to fetch your listings."))
      .finally(() => setLoading(false));
  }, [user, isLoading, router]);

  async function toggleActive(id: string, currentStatus: boolean) {
    try {
      const data = await api.patch(`listings/${id}`, { active: !currentStatus });
      setListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, active: data.listing.active } : l))
      );
    } catch (e: any) {
      alert(e.message || "Failed to update status.");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this listing permanently?")) return;
    setDeletingId(id);
    try {
      await api.del(`listings/${id}`);
      setListings((prev) => prev.filter((l) => l.id !== id));
    } catch (e: any) {
      alert(e.message || "Failed to delete listing.");
    } finally {
      setDeletingId(null);
    }
  }

  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="space-y-4 text-center">
          <div className="w-10 h-10 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin mx-auto" />
          <p className="text-xs text-gray-600 uppercase tracking-widest animate-pulse">Loading your listings…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-3">
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-indigo">🗂️ Manage</motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl text-white">
            My <span className="text-gradient-violet">Listings</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-gray-500 text-sm max-w-lg">
            Create, edit, toggle status, or remove your professional service offerings.
          </motion.p>
        </div>
        <div className="flex-shrink-0">
          <Link href="/listings/new" className="btn-primary flex items-center gap-1.5 text-xs py-3 px-5">
            <span>➕</span> Create New Listing
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex gap-2 items-center bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl">
          <span>⚠️</span> {error}
        </div>
      )}

      {/* Grid */}
      <div className="grid md:grid-cols-2 gap-5">
        <AnimatePresence mode="popLayout">
          {listings.map((l, i) => (
            <motion.div
              key={l.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: i * 0.05, duration: 0.4 }}
              layout
            >
              <MagneticCard className="rounded-2xl h-full" glowColor="rgba(99,102,241,0.08)">
                <div className="glass-card card-shimmer rounded-2xl p-6 border border-white/[0.06] hover:border-white/[0.12] transition-colors flex flex-col justify-between h-full gap-5">
                  <div className="space-y-3.5">
                    <div className="flex justify-between items-start gap-4">
                      <span className="tag tag-gray">{l.category}</span>
                      <span className={`tag ${l.active ? "tag-emerald" : "tag-gray"}`}>
                        {l.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <h3 className="font-bold text-white text-base leading-snug">{l.title}</h3>
                    <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">{l.description}</p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.04] flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-extrabold text-white">${Number(l.price).toFixed(0)}</p>
                      <p className="text-[10px] text-gray-600 font-bold uppercase tracking-wider mt-0.5">Price</p>
                    </div>

                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => toggleActive(l.id, l.active)}
                        className={`text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded-xl border transition-all ${
                          l.active
                            ? "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20"
                            : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20"
                        }`}
                      >
                        {l.active ? "Pause" : "Activate"}
                      </button>
                      <button
                        disabled={deletingId === l.id}
                        onClick={() => handleDelete(l.id)}
                        className="text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 disabled:opacity-40 transition-all"
                      >
                        {deletingId === l.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              </MagneticCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {listings.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-void rounded-3xl p-16 text-center border border-white/[0.04] space-y-4"
        >
          <p className="text-4xl">🗂️</p>
          <p className="text-white font-bold">You don't have any listings yet</p>
          <p className="text-sm text-gray-500 max-w-sm mx-auto">Create a listing to offer your freelancing services to our community.</p>
          <Link href="/listings/new" className="btn-primary inline-flex text-xs">Create Your First Listing</Link>
        </motion.div>
      )}
    </div>
  );
}
