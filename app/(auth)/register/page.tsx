"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import dynamic from "next/dynamic";

const InteractiveFluidAurora = dynamic(() => import("@/components/InteractiveFluidAurora"), { ssr: false });

const ROLE_OPTIONS = [
  {
    value: "buyer",
    icon: "🛒",
    title: "Hire Talent",
    desc: "Find world-class freelancers",
    gradient: "from-blue-500/20 to-cyan-500/20",
    border: "border-blue-500/40",
  },
  {
    value: "seller",
    icon: "🧑‍💻",
    title: "Freelancer",
    desc: "Sell your skills & services",
    gradient: "from-violet-500/20 to-purple-500/20",
    border: "border-violet-500/40",
  },
  {
    value: "both",
    icon: "⚡",
    title: "Both",
    desc: "Hire and sell in one account",
    gradient: "from-indigo-500/20 to-pink-500/20",
    border: "border-indigo-500/40",
  },
];

const stepVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 40 : -40,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({
    x: dir > 0 ? -40 : 40,
    opacity: 0,
  }),
};

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "buyer" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [step, setStep] = useState(0); // 0 = credentials, 1 = role
  const [dir, setDir] = useState(1);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const router = useRouter();
  const { login } = useAuth();

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = 0.7;
  }, []);

  function goNext(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return;
    setDir(1);
    setStep(1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.post("auth/register", form);
      login(data.token, data.user);
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.message);
      setStep(0);
    } finally {
      setLoading(false);
    }
  }

  const passwordStrength = (() => {
    const p = form.password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8) score++;
    if (p.length >= 12) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return score;
  })();

  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"];
  const strengthColors = ["", "#ef4444", "#f97316", "#eab308", "#22c55e", "#10b981"];

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center py-6">
      {/* ── Video Background ── */}
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        onCanPlay={() => setVideoReady(true)}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${videoReady ? "opacity-100" : "opacity-0"}`}
        style={{ zIndex: 0 }}
      >
        <source src="/background-video.mp4" type="video/mp4" />
      </video>

      {/* ── Overlay ── */}
      <div
        className="absolute inset-0"
        style={{
          zIndex: 1,
          background:
            "linear-gradient(135deg, rgba(5,4,15,0.85) 0%, rgba(13,6,40,0.9) 50%, rgba(5,22,28,0.85) 100%)",
        }}
      />

      {/* ── Ambient orbs ── */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.25, 0.45, 0.25] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-15%] right-[-10%] w-[700px] h-[700px] rounded-full"
        style={{
          zIndex: 1,
          background: "radial-gradient(circle, rgba(168,85,247,0.3) 0%, transparent 70%)",
          filter: "blur(80px)",
        }}
      />
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 3 }}
        className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full"
        style={{
          zIndex: 1,
          background: "radial-gradient(circle, rgba(99,102,241,0.3) 0%, transparent 70%)",
          filter: "blur(70px)",
        }}
      />

      {/* ── Interactive WebGL Canvas Fluid Aurora ── */}
      <InteractiveFluidAurora />

      {/* ── Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md px-4"
        style={{ zIndex: 10 }}
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="flex justify-center mb-5"
        >
          <div className="relative">
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
              className="absolute inset-[-6px] rounded-full"
              style={{
                background: "conic-gradient(from 0deg, #a855f7, #6366f1, #06b6d4, #a855f7)",
                borderRadius: "9999px",
              }}
            />
            <div className="relative w-20 h-20 rounded-full bg-black/80 backdrop-blur-xl border border-white/10 flex items-center justify-center">
              <span className="text-4xl select-none">✨</span>
            </div>
          </div>
        </motion.div>

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="text-center mb-6"
        >
          <h1 className="text-4xl font-black text-white tracking-tight mb-1.5">
            Join{" "}
            <span
              style={{
                backgroundImage: "linear-gradient(90deg, #c084fc, #818cf8, #38bdf8)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundSize: "200% auto",
                animation: "shimmer 3s linear infinite",
              }}
            >
              Skillbridge
            </span>
          </h1>
          <p className="text-sm text-gray-400">The AI-powered freelance marketplace</p>
        </motion.div>

        {/* Step dots */}
        <div className="flex items-center justify-center gap-2 mb-5">
          {[0, 1].map((s) => (
            <motion.div
              key={s}
              animate={{
                width: step === s ? 28 : 8,
                backgroundColor: step === s ? "#6366f1" : "rgba(255,255,255,0.15)",
              }}
              transition={{ duration: 0.3 }}
              className="h-2 rounded-full"
            />
          ))}
        </div>

        {/* Glass card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="rounded-3xl overflow-hidden shadow-2xl"
          style={{
            background: "rgba(8, 8, 20, 0.65)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow:
              "0 0 0 1px rgba(168,85,247,0.1), 0 24px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2.5 bg-red-500/10 border-b border-red-500/20 text-red-400 text-sm px-6 py-3"
              >
                <span>⚠️</span>
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="p-7">
            {/* ── Step 0: Credentials ── */}
            <AnimatePresence mode="wait" custom={dir}>
              {step === 0 ? (
                <motion.form
                  key="step0"
                  custom={dir}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  onSubmit={goNext}
                  className="space-y-4"
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4">
                    Step 1 — Your Details
                  </p>

                  {/* Name */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">👤</span>
                      <input
                        id="reg-name"
                        type="text"
                        placeholder="Jane Doe"
                        required
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full pl-10 pr-4 py-3.5 rounded-xl text-sm text-white placeholder-gray-600 outline-none transition-all"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                        onFocus={(e) => {
                          e.currentTarget.style.border = "1px solid rgba(168,85,247,0.6)";
                          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(168,85,247,0.12)";
                          e.currentTarget.style.background = "rgba(168,85,247,0.05)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)";
                          e.currentTarget.style.boxShadow = "none";
                          e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                        }}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">
                      Email Address
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">✉</span>
                      <input
                        id="reg-email"
                        type="email"
                        placeholder="you@example.com"
                        required
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full pl-10 pr-4 py-3.5 rounded-xl text-sm text-white placeholder-gray-600 outline-none transition-all"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                        onFocus={(e) => {
                          e.currentTarget.style.border = "1px solid rgba(168,85,247,0.6)";
                          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(168,85,247,0.12)";
                          e.currentTarget.style.background = "rgba(168,85,247,0.05)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)";
                          e.currentTarget.style.boxShadow = "none";
                          e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                        }}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">
                      Password
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">🔒</span>
                      <input
                        id="reg-password"
                        type={showPass ? "text" : "password"}
                        placeholder="Min. 8 characters"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="w-full pl-10 pr-14 py-3.5 rounded-xl text-sm text-white placeholder-gray-600 outline-none transition-all"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                        onFocus={(e) => {
                          e.currentTarget.style.border = "1px solid rgba(168,85,247,0.6)";
                          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(168,85,247,0.12)";
                          e.currentTarget.style.background = "rgba(168,85,247,0.05)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)";
                          e.currentTarget.style.boxShadow = "none";
                          e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 text-[10px] font-bold uppercase tracking-wider transition-colors"
                      >
                        {showPass ? "HIDE" : "SHOW"}
                      </button>
                    </div>

                    {/* Strength meter */}
                    {form.password && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-1.5 mt-1"
                      >
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <div
                              key={i}
                              className="h-1 flex-1 rounded-full transition-all duration-300"
                              style={{
                                backgroundColor:
                                  i <= passwordStrength ? strengthColors[passwordStrength] : "rgba(255,255,255,0.08)",
                              }}
                            />
                          ))}
                        </div>
                        <p
                          className="text-[11px] font-semibold"
                          style={{ color: strengthColors[passwordStrength] || "transparent" }}
                        >
                          {strengthLabels[passwordStrength]}
                        </p>
                      </motion.div>
                    )}
                  </div>

                  <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} className="mt-1 rounded-xl overflow-hidden">
                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2"
                      style={{
                        background: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)",
                        boxShadow: "0 0 24px rgba(168,85,247,0.35), 0 4px 16px rgba(0,0,0,0.4)",
                        cursor: "pointer",
                      }}
                    >
                      Continue →
                    </button>
                  </motion.div>
                </motion.form>
              ) : (
                /* ── Step 1: Role Selection ── */
                <motion.form
                  key="step1"
                  custom={dir}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <button
                      type="button"
                      onClick={() => { setDir(-1); setStep(0); }}
                      className="text-gray-500 hover:text-white transition-colors text-sm"
                    >
                      ← Back
                    </button>
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
                      Step 2 — Choose Your Role
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {ROLE_OPTIONS.map((opt) => (
                      <motion.div
                        key={opt.value}
                        whileHover={{ scale: 1.02, x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        className="rounded-2xl overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, role: opt.value })}
                          className="relative w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all duration-200 overflow-hidden"
                          style={{
                            background: form.role === opt.value
                              ? "linear-gradient(135deg, rgba(99,102,241,0.18), rgba(168,85,247,0.18))"
                              : "rgba(255,255,255,0.02)",
                            border: form.role === opt.value
                              ? "1px solid rgba(99,102,241,0.5)"
                              : "1px solid rgba(255,255,255,0.06)",
                            boxShadow: form.role === opt.value ? "0 0 16px rgba(99,102,241,0.15)" : "none",
                            cursor: "pointer",
                          }}
                        >
                          {form.role === opt.value && (
                            <motion.div
                              layoutId="roleHighlight"
                              className="absolute inset-0 rounded-2xl"
                              style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.1), rgba(168,85,247,0.1))" }}
                            />
                          )}
                          <span className="text-2xl relative z-10">{opt.icon}</span>
                          <div className="relative z-10 flex-1">
                            <p className={`font-bold text-sm ${form.role === opt.value ? "text-white" : "text-gray-300"}`}>
                              {opt.title}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
                          </div>
                          {form.role === opt.value && (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="relative z-10 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                              style={{ background: "linear-gradient(135deg, #6366f1, #a855f7)" }}
                            >
                              ✓
                            </motion.span>
                          )}
                        </button>
                      </motion.div>
                    ))}
                  </div>

                  <motion.div
                    whileHover={{ scale: loading ? 1 : 1.01 }}
                    whileTap={{ scale: loading ? 1 : 0.98 }}
                    className="mt-2 rounded-xl overflow-hidden"
                  >
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2"
                      style={{
                        backgroundImage: loading
                          ? "linear-gradient(rgba(168,85,247,0.4), rgba(168,85,247,0.4))"
                          : "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)",
                        boxShadow: loading ? "none" : "0 0 24px rgba(168,85,247,0.35), 0 4px 16px rgba(0,0,0,0.4)",
                        cursor: loading ? "not-allowed" : "pointer",
                      }}
                    >
                      {loading ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Creating your account…
                        </>
                      ) : (
                        <>Create My Account ✨</>
                      )}
                    </button>
                  </motion.div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Sign in link */}
            <p className="text-center text-sm text-gray-500 mt-5">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-transparent bg-clip-text"
                style={{ backgroundImage: "linear-gradient(90deg, #818cf8, #c084fc)" }}
              >
                Sign in →
              </Link>
            </p>
          </div>
        </motion.div>

        {/* Trust row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="flex items-center justify-center gap-6 mt-6 text-[11px] text-gray-600"
        >
          <span className="flex items-center gap-1.5">🔐 Encrypted</span>
          <span className="flex items-center gap-1.5">🛡️ Privacy First</span>
          <span className="flex items-center gap-1.5">🤖 AI-Verified</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
