"use client";
import { usePathname } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const InteractiveFluidAurora = dynamic(() => import("@/components/InteractiveFluidAurora"), { ssr: false });

const AUTH_PATHS = ["/login", "/register"];

const pageVariants: Variants = {
  initial: { opacity: 0, y: 18, filter: "blur(4px)" },
  enter: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as any },
  },
  exit: {
    opacity: 0,
    y: -12,
    filter: "blur(3px)",
    transition: { duration: 0.25, ease: [0.4, 0, 1, 1] as any },
  },
};

export default function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuth = AUTH_PATHS.includes(pathname);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 0.5;
    }
  }, [isAuth]);

  if (isAuth) {
    return <>{children}</>;
  }

  return (
    <div className="relative min-h-screen text-[#f1f0fe] overflow-x-hidden" style={{ background: "#04040a" }}>
      {/* ── Ambient video layer ── */}
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        onCanPlay={() => setVideoReady(true)}
        className={`fixed inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-1000 -z-50 ${
          videoReady ? "opacity-[0.18]" : "opacity-0"
        }`}
      >
        <source src="/background-video.mp4" type="video/mp4" />
      </video>

      {/* ── Mesh gradient base ── */}
      <div
        className="fixed inset-0 pointer-events-none -z-40"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(124,58,237,0.08) 0%, transparent 60%)," +
            "radial-gradient(ellipse 60% 50% at 0% 100%, rgba(6,182,212,0.06) 0%, transparent 60%)," +
            "linear-gradient(180deg, #04040a 0%, #07070f 50%, #04040a 100%)",
        }}
      />

      {/* ── Floating ambient orbs ── */}
      <motion.div
        animate={{ scale: [1, 1.12, 1], opacity: [0.15, 0.28, 0.15] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="fixed top-[-15%] right-[-8%] w-[600px] h-[600px] rounded-full pointer-events-none -z-30"
        style={{
          background: "radial-gradient(circle, rgba(124,58,237,0.16) 0%, transparent 70%)",
          filter: "blur(80px)",
        }}
      />
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.1, 0.2, 0.1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut", delay: 4 }}
        className="fixed bottom-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full pointer-events-none -z-30"
        style={{
          background: "radial-gradient(circle, rgba(6,182,212,0.14) 0%, transparent 70%)",
          filter: "blur(90px)",
        }}
      />

      {/* ── Interactive WebGL Aurora ── */}
      <InteractiveFluidAurora />

      {/* ── App Shell ── */}
      <div className="flex relative z-10">
        <Sidebar />
        <div className="flex-1 min-h-screen flex flex-col" style={{ marginLeft: 256 }}>
          <main className="flex-1 max-w-[1200px] w-full mx-auto px-8 py-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                variants={pageVariants}
                initial="initial"
                animate="enter"
                exit="exit"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="border-t border-white/[0.04] py-8">
            <div className="max-w-[1200px] mx-auto px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-base">⚡</span>
                <span className="text-xs font-bold text-white tracking-tight">Skillbridge</span>
                <span className="text-xs text-gray-600 ml-2">© {new Date().getFullYear()}</span>
              </div>
              <p className="text-xs text-gray-600">
                Built by{" "}
                <span className="text-gray-400 font-semibold">Abhay Singh Rana</span>
                {" · "}
                <a href="https://github.com/abhaysinghrana" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-400 transition-colors underline">GitHub</a>
                {" · "}
                <a href="https://linkedin.com/in/abhaysinghrana" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-400 transition-colors underline">LinkedIn</a>
              </p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
