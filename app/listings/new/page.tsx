"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSession } from "@/lib/api";

export default function NewListingPage() {
  const [roughIdea, setRoughIdea] = useState("");
  const [form, setForm] = useState({ title: "", description: "", category: "Other", tags: "", price: "" });
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleGenerate() {
    if (!roughIdea.trim()) return;
    setGenerating(true);
    setError("");
    try {
      const data = await api.post("ai/generate-listing", { roughIdea });
      const s = data.suggestion;
      setForm({
        title: s.title || "",
        description: s.description || "",
        category: s.category || "Other",
        tags: (s.tags || []).join(", "),
        price: String(s.suggestedPrice || ""),
      });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!getSession()) return router.push("/login");
    setSaving(true);
    setError("");
    try {
      await api.post("listings", {
        title: form.title,
        description: form.description,
        category: form.category,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        price: parseFloat(form.price),
      });
      router.push("/listings");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-white">Create a Service Listing</h1>
        <p className="text-gray-400 text-sm mt-1">
          Offer your skills to the marketplace. You can fill out fields manually or describe it roughly and let AI write a polished copy.
        </p>
      </div>

      {/* AI generator block */}
      <div className="glass-card rounded-2xl p-6 border border-white/5 space-y-4 shadow-xl">
        <label className="text-sm font-semibold uppercase tracking-wider text-gray-500 block">
          Describe your service roughly — AI Copilot will polish it
        </label>
        <textarea
          value={roughIdea}
          onChange={(e) => setRoughIdea(e.target.value)}
          placeholder='e.g., "I review resumes for tech jobs, 2 years experience helping students get internship placements"'
          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all h-24 resize-none"
        />
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating || !roughIdea.trim()}
          className="btn-primary inline-flex items-center gap-1.5"
        >
          {generating ? "AI is polishing details..." : "✨ Generate Details with AI Copilot"}
        </button>
      </div>

      {error && (
        <p className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded-xl">
          {error}
        </p>
      )}

      {/* Manual Input / Editing form */}
      <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 md:p-8 border border-white/5 space-y-4 shadow-xl">
        <div className="space-y-1">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Service Title</label>
          <input
            placeholder="e.g. Next.js Refactoring & Optimization Audit"
            required
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Description</label>
          <textarea
            placeholder="Provide detail on what is included, deliverables, timelines, and tools used..."
            required
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all h-36"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Category</label>
            <input
              placeholder="e.g. Development"
              required
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Price (USD)</label>
            <input
              type="number"
              step="0.01"
              placeholder="100.00"
              required
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Tags (comma separated)</label>
          <input
            placeholder="e.g. React, Nextjs, Speed, Audit"
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full btn-primary py-3.5 mt-4"
        >
          {saving ? "Publishing listing details..." : "⚡ Publish Listing"}
        </button>
      </form>
    </div>
  );
}
