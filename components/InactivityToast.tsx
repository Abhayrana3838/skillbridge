"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";

export default function InactivityToast() {
  const { sessionExpiredToast, dismissToast } = useAuth();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (sessionExpiredToast) {
      setVisible(true);
      setProgress(100);

      // Shrink progress bar over 5 seconds then auto-dismiss
      const interval = setInterval(() => {
        setProgress((p) => {
          if (p <= 0) {
            clearInterval(interval);
            return 0;
          }
          return p - 2; // 50 steps × 100ms = 5 seconds
        });
      }, 100);

      const timer = setTimeout(() => {
        setVisible(false);
        dismissToast();
      }, 5000);

      return () => {
        clearInterval(interval);
        clearTimeout(timer);
      };
    } else {
      setVisible(false);
    }
  }, [sessionExpiredToast, dismissToast]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] w-80 overflow-hidden"
      style={{ animation: "slideInUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
    >
      <style>{`
        @keyframes slideInUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="bg-[#12131c] border border-amber-500/30 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden">
        {/* Progress bar */}
        <div
          className="h-0.5 bg-amber-500 transition-all duration-100 ease-linear"
          style={{ width: `${progress}%` }}
        />

        <div className="p-4 flex gap-3 items-start">
          {/* Icon */}
          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-lg">
            ⏱️
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white">Session Expired</p>
            <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
              You were logged out after 1 hour of inactivity.
            </p>
          </div>

          {/* Dismiss */}
          <button
            onClick={() => {
              setVisible(false);
              dismissToast();
            }}
            className="flex-shrink-0 text-gray-500 hover:text-gray-300 transition-colors text-lg leading-none"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
