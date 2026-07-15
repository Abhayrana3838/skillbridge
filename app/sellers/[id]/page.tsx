"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= Math.round(rating) ? "text-amber-400" : "text-white/10"}>
          ★
        </span>
      ))}
    </div>
  );
}

function TrustBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  const color =
    score >= 80 ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
    score >= 60 ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
    "bg-rose-500/10 text-rose-400 border-rose-500/20";
  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${color}`}>
      🛡️ Trust Score: {Math.round(score)}/100
    </span>
  );
}

export default function SellerProfilePage() {
  const params = useParams();
  const sellerId = params.id as string;

  const [data, setData] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`sellers/${sellerId}`),
      api.get(`reviews?seller_id=${sellerId}`),
    ])
      .then(([profile, reviewData]) => {
        setData(profile);
        setReviews(reviewData.reviews || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sellerId]);

  async function loadSummary() {
    setSummaryLoading(true);
    try {
      const res = await api.post("ai/summarize-reviews", { sellerId });
      setSummary(res.summary);
    } catch (e) {
      setSummary("Could not generate summary at this time.");
    } finally {
      setSummaryLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin w-8 h-8 border-[3px] border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-md mx-auto my-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-2xl mx-auto">
          🔍
        </div>
        <h2 className="text-xl font-bold text-white">Freelancer Not Found</h2>
        <p className="text-sm text-gray-400">The developer profile you are trying to view does not exist or has been deactivated.</p>
        <Link href="/sellers" className="btn-primary text-xs px-4 py-2 inline-block">
          Back to Talent Search
        </Link>
      </div>
    );
  }

  const { seller, listings, stats } = data;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Back button */}
      <div>
        <Link href="/sellers" className="text-xs font-semibold text-gray-500 hover:text-indigo-400 transition-colors flex items-center gap-1.5 w-fit">
          ← Back to Talent Search
        </Link>
      </div>

      {/* Header Profile Card */}
      <div className="glass-card rounded-3xl border border-white/5 p-6 md:p-8 shadow-xl relative overflow-hidden space-y-6">
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-[60px] pointer-events-none" />

        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-3xl font-extrabold shadow-lg shadow-indigo-500/20 flex-shrink-0">
            {seller.name.charAt(0).toUpperCase()}
          </div>
          {/* Info */}
          <div className="flex-1 text-center md:text-left min-w-0 space-y-2">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-white leading-tight">{seller.name}</h1>
                <p className="text-sm text-indigo-400 font-semibold mt-0.5">{seller.title || "Freelance Developer"}</p>
              </div>
              <div className="text-right flex flex-col items-center md:items-end flex-shrink-0">
                <span className="text-white font-extrabold text-2xl">${Number(seller.hourly_rate || 0).toFixed(2)}<span className="text-gray-500 text-xs font-normal">/hr</span></span>
                <span className="text-[10px] text-gray-500 font-medium">Standard rate</span>
              </div>
            </div>

            {seller.bio && <p className="text-sm text-gray-400 leading-relaxed pt-1">{seller.bio}</p>}

            {/* Skills */}
            {seller.skills && seller.skills.length > 0 && (
              <div className="flex flex-wrap justify-center md:justify-start gap-1.5 pt-2">
                {seller.skills.map((skill: string) => (
                  <span
                    key={skill}
                    className="bg-white/[0.03] border border-white/5 text-gray-400 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-3 flex flex-wrap justify-center md:justify-start gap-2.5">
              <TrustBadge score={seller.trust_score} />
              <span className="inline-flex items-center text-xs font-semibold border px-3 py-1 rounded-full bg-white/5 border-white/10 text-gray-400">
                Member since {new Date(seller.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </span>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-white/5">
          {[
            { label: "Completed Orders", value: stats.completed_orders },
            { label: "Completion Rate", value: stats.completion_rate !== null ? `${stats.completion_rate}%` : "—" },
            { label: "Average Rating", value: stats.avg_rating ? `★ ${stats.avg_rating}` : "—" },
            { label: "Client Reviews", value: stats.review_count },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 text-center">
              <p className="text-xl font-extrabold text-indigo-400">{value}</p>
              <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider mt-1">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* AI Review Summary */}
      {reviews.length > 0 && (
        <div className="glass-card rounded-3xl border border-white/5 p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>✨</span> AI Review Analysis
            </h2>
            {!summary && (
              <button
                onClick={loadSummary}
                disabled={summaryLoading}
                className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5"
              >
                {summaryLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>Analyze Reviews</>
                )}
              </button>
            )}
          </div>
          {summary ? (
            <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-4">
              <p className="text-indigo-200 text-sm leading-relaxed italic">"{summary}"</p>
              <p className="text-[10px] text-indigo-400 font-semibold tracking-wider mt-2.5 uppercase">
                Generated from {reviews.length} actual customer reviews
              </p>
            </div>
          ) : (
            <p className="text-gray-400 text-xs">
              Let AI scan and summarize this developer's reviews to analyze their performance and soft skills themes.
            </p>
          )}
        </div>
      )}

      {/* Active Listings Grid */}
      {listings.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">Active Services Offered ({listings.length})</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {listings.map((l: any) => (
              <Link
                key={l.id}
                href={`/listings/${l.id}`}
                className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between border border-white/5 group"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="font-bold text-white group-hover:text-indigo-400 transition-colors leading-snug">{l.title}</h3>
                    <span className="text-indigo-400 font-extrabold text-base">${Number(l.price).toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{l.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                  <span className="bg-white/5 border border-white/5 px-2 py-0.5 rounded text-gray-400">{l.category}</span>
                  <span className="normal-case font-normal text-gray-600">👁 {l.view_count} views</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Reviews Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          Client Feedback
          {stats.avg_rating && (
            <span className="text-amber-400 font-semibold text-sm bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">★ {stats.avg_rating} Avg</span>
          )}
        </h2>
        
        {reviews.length === 0 ? (
          <div className="glass-card rounded-3xl p-8 text-center border border-white/5">
            <p className="text-sm text-gray-500 font-medium">No reviews have been left for this developer yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((r: any) => (
              <div key={r.id} className="glass-card rounded-2xl border border-white/5 p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-xs">
                      {r.reviewer_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-bold text-white text-sm block leading-none">{r.reviewer_name}</span>
                      <span className="text-[10px] text-gray-500 font-medium mt-0.5 inline-block">Verified Client</span>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <StarDisplay rating={r.rating} />
                    <span className="text-[10px] text-gray-500 font-mono block">
                      {new Date(r.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                {r.comment && <p className="text-gray-300 text-xs leading-relaxed">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
