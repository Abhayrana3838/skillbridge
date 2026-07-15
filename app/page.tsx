"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { motion } from "framer-motion";

// ─── AI Builder Component ──────────────────────────────────────────────────

function AIBuilder() {
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState<string | null>(null);
  const [progressMsg, setProgressMsg] = useState("");
  const [error, setError] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const PROGRESS_STEPS = [
    "🎨 Crafting color palette and typography...",
    "🏗️ Designing layout structure and grid...",
    "⚡ Building hero section and animations...",
    "🧩 Assembling feature components...",
    "✨ Polishing interactions and hover states...",
    "🚀 Rendering premium website preview...",
  ];

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || generating) return;

    setGenerating(true);
    setGeneratedHtml(null);
    setError("");

    // Cycle through progress messages
    let stepIdx = 0;
    setProgressMsg(PROGRESS_STEPS[0]);
    const progressInterval = setInterval(() => {
      stepIdx = (stepIdx + 1) % PROGRESS_STEPS.length;
      setProgressMsg(PROGRESS_STEPS[stepIdx]);
    }, 900);

    try {
      const res = await fetch("/api/ai/generate-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to generate preview");
      }

      const contentType = res.headers.get("Content-Type") || "";

      if (contentType.includes("text/event-stream")) {
        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let fullContent = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content || "";
              fullContent += delta;
            } catch {
              // ignore parse errors
            }
          }
        }

        if (fullContent) {
          const clean = fullContent
            .replace(/^```html\n?/i, "")
            .replace(/\n?```$/i, "")
            .trim();
          setGeneratedHtml(clean);
        } else {
          throw new Error("No content generated. Please try a different prompt.");
        }
      } else {
        const data = await res.json();
        if (data.html) setGeneratedHtml(data.html);
        else throw new Error(data.error || "No HTML generated.");
      }
    } catch (err: any) {
      setError(err.message || "Generation failed.");
    } finally {
      clearInterval(progressInterval);
      setGenerating(false);
    }
  }

  useEffect(() => {
    if (generatedHtml && iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(generatedHtml);
        doc.close();
      }
    }
  }, [generatedHtml]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.6 }}
      className="max-w-5xl mx-auto"
    >
      <div className="glass-card rounded-3xl border border-white/5 p-6 md:p-8 space-y-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/5 rounded-full blur-[60px] -z-10 pointer-events-none" />

        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">✨</span>
            <h2 className="text-2xl font-extrabold text-white">AI Website Builder</h2>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full">
              Beta
            </span>
          </div>
          <p className="text-sm text-gray-400">
            Describe any website — our AI generates a complete, premium design in seconds.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g. "A crypto trading dashboard with dark theme and live charts"'
            disabled={generating}
            className="flex-1 bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 outline-none transition-all disabled:opacity-50"
          />
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={generating || !prompt.trim()}
            className="btn-primary flex items-center justify-center gap-2 px-6 flex-shrink-0 disabled:opacity-40"
          >
            {generating ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Building…
              </>
            ) : (
              <>⚡ Generate Site</>
            )}
          </motion.button>
        </form>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
            <span>⚠️</span> {error}
          </div>
        )}

        {generating && (
          <div className="bg-black/30 rounded-2xl border border-white/5 flex flex-col items-center justify-center py-12 space-y-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-xl">✨</div>
            </div>
            <p className="text-sm text-indigo-300 font-mono tracking-wide text-center max-w-xs animate-pulse">
              {progressMsg}
            </p>
          </div>
        )}

        {generatedHtml && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-3"
          >
            <div className="border border-white/10 rounded-2xl overflow-hidden shadow-2xl bg-[#0a0b0f]">
              <div className="bg-[#161821] px-4 py-2.5 border-b border-white/5 flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                  <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                </div>
                <div className="flex-1 bg-black/40 rounded-md px-3 py-1 text-[11px] text-gray-500 font-mono truncate">
                  https://skillbridge.ai/ai-preview/{Math.random().toString(36).slice(2, 8)}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Preview
                </div>
              </div>

              <iframe
                ref={iframeRef}
                title="AI Generated Website Preview"
                sandbox="allow-scripts allow-same-origin"
                className="w-full border-0"
                style={{ height: "500px" }}
              />
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
              <p className="text-xs text-gray-500">
                💡 Want this built by a real developer? Find expert matches instantly.
              </p>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={() => { setGeneratedHtml(null); setPrompt(""); }}
                  className="btn-secondary text-xs px-4 py-2"
                >
                  Clear
                </button>
                <Link href="/listings" className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5">
                  Find Developer Matches →
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.section>
  );
}

// ─── Platform Features ─────────────────────────────────────────────────────

const PLATFORM_FEATURES = [
  {
    icon: "🎯",
    color: "indigo",
    title: "pgvector Match Engine",
    desc: "Find exactly who you need via cosine similarity embeddings. Semantic search indexes every listing for instant, hyper-relevant matches.",
  },
  {
    icon: "🛡️",
    color: "emerald",
    title: "AI Trust Scores",
    desc: "Seller ratings compiled from AI sentiment analysis, completion rates, and responsiveness. Know who to hire before you commit.",
  },
  {
    icon: "💳",
    color: "purple",
    title: "Razorpay Payments",
    desc: "Secure checkout, escrow-style milestones, and instant payment validation. Funds release automatically when work is approved.",
  },
];

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function HomePage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin w-8 h-8 border-[3px] border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const isSeller = user?.role === "seller" || user?.role === "both";

  return (
    <div className="space-y-20">
      {/* ── Hero ── */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Video Background */}
        <div className="absolute inset-0 w-full h-full">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src="/347311_medium.mp4" type="video/mp4" />
          </video>
          {/* Dark Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/80" />
        </div>

        {/* Content */}
        <div className="relative z-10 text-center space-y-7 max-w-4xl mx-auto pt-8 px-4">
          {user ? (
            /* Logged-in hero */
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-6"
            >
              <motion.span
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 inline-block uppercase tracking-wider backdrop-blur-sm"
              >
                👋 Welcome back
              </motion.span>
              <motion.h1
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-tight"
              >
                Hey, {user.name.split(" ")[0]}!<br />
                <span className="text-gradient-indigo">
                  {isSeller ? "Ready to earn more today?" : "Find your perfect developer."}
                </span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="text-gray-300 text-base md:text-lg max-w-2xl mx-auto leading-relaxed"
              >
                {isSeller
                  ? "You have an active freelancer account. Create listings, manage orders, and track your earnings — all in your dashboard."
                  : "Browse top freelancers, use AI matching to find the perfect developer, or try our AI website builder to visualise your project."}
              </motion.p>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="flex flex-wrap justify-center gap-3 pt-2"
              >
                {isSeller ? (
                  <>
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Link href="/dashboard" className="btn-primary">
                        Go to Dashboard
                      </Link>
                    </motion.div>
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Link href="/listings/manage" className="btn-secondary">
                        Manage Listings
                      </Link>
                    </motion.div>
                  </>
                ) : (
                  <>
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Link href="/listings" className="btn-primary">
                        Browse Services
                      </Link>
                    </motion.div>
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Link href="/dashboard" className="btn-secondary">
                        My Dashboard
                      </Link>
                    </motion.div>
                  </>
                )}
              </motion.div>
            </motion.div>
          ) : (
            /* Guest hero */
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-6"
            >
              <motion.span
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 inline-block uppercase tracking-wider backdrop-blur-sm"
              >
                🚀 Next-Generation AI Freelance Marketplace
              </motion.span>
              <motion.h1
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-tight"
              >
                Hire real freelancers,<br />
                <span className="text-gradient-indigo">matched instantly by AI.</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="text-gray-300 text-base md:text-lg max-w-2xl mx-auto leading-relaxed"
              >
                Describe what you need in plain English. Our semantic AI matches your project to verified developers — or generate a full website design in seconds.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="flex flex-wrap justify-center gap-3 pt-2"
              >
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link href="/register" className="btn-primary">
                    Get Started Free
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link href="/listings" className="btn-secondary">
                    Browse Services
                  </Link>
                </motion.div>
              </motion.div>

              {/* Social proof */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-gray-400"
              >
                <span className="flex items-center gap-1.5"><span className="text-emerald-400">✓</span> No credit card required</span>
                <span className="flex items-center gap-1.5"><span className="text-emerald-400">✓</span> 500+ verified freelancers</span>
                <span className="flex items-center gap-1.5"><span className="text-emerald-400">✓</span> AI-matched in seconds</span>
              </motion.div>
            </motion.div>
          )}
        </div>
      </section>

      {/* ── AI Builder ── */}
      <AIBuilder />

      {/* ── Platform Features ── */}
      <section className="space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold text-white">Platform Capabilities</h2>
          <p className="text-sm text-gray-400 max-w-md mx-auto">
            Skillbridge uses premium AI algorithms for semantic matching, seller analytics, and secure billing.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {PLATFORM_FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }}
              className="glass-card rounded-3xl p-6 space-y-4 border border-white/5 cursor-pointer relative overflow-hidden group"
              style={{
                boxShadow: "0 4px 30px rgba(0, 0, 0, 0.4)",
              }}
            >
              <div className={`w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center text-xl`}>
                {f.icon}
              </div>
              <h3 className="font-bold text-white text-lg group-hover:text-indigo-400 transition-colors">{f.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      {!user && (
        <motion.section
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center space-y-5 py-10 relative"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(99,102,241,0.08),transparent_70%)] -z-10" />
          <h2 className="text-3xl font-extrabold text-white">Ready to get started?</h2>
          <p className="text-gray-400 max-w-md mx-auto text-sm">
            Join thousands of buyers and freelancers already using Skillbridge to connect, build, and grow.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/register" className="btn-primary">
              Create Free Account →
            </Link>
            <Link href="/listings" className="btn-secondary">
              Browse Services
            </Link>
          </div>
        </motion.section>
      )}
    </div>
  );
}