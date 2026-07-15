"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { motion, AnimatePresence } from "framer-motion";

// ─── Nav items ───────────────────────────────────────────────────────────────

const publicItems = [
  { icon: "🏠", label: "Home",            href: "/" },
  { icon: "🔍", label: "Browse Services", href: "/listings" },
  { icon: "👥", label: "AI Talent Search", href: "/sellers" },
  { icon: "📁", label: "Categories",      href: "/categories" },
];

const buyerItems = [
  { icon: "📊", label: "Dashboard",      href: "/dashboard" },
  { icon: "📦", label: "My Orders",      href: "/orders" },
  { icon: "💬", label: "Messages",       href: "/messages" },
  { icon: "❤️", label: "Saved Listings", href: "/saved" },
  { icon: "🤖", label: "AI Builder",     href: "/dashboard/ai-builder" },
  { icon: "👤", label: "My Profile",     href: "/profile" },
  { icon: "⚙️", label: "Settings",      href: "/settings" },
];

const sellerItems = [
  { icon: "📊", label: "Dashboard",    href: "/dashboard" },
  { icon: "🗂️", label: "My Listings",  href: "/listings/manage", sellerOnly: true },
  { icon: "📦", label: "Orders",        href: "/orders" },
  { icon: "💬", label: "Messages",      href: "/messages" },
  { icon: "📈", label: "Analytics",     href: "/dashboard/analytics", sellerOnly: true },
  { icon: "🤖", label: "AI Builder",    href: "/dashboard/ai-builder" },
  { icon: "👤", label: "My Profile",    href: "/profile" },
  { icon: "⚙️", label: "Settings",     href: "/settings" },
];

const adminItems = [
  { icon: "🛡️", label: "Admin Control", href: "/admin", adminOnly: true },
];

function getRoleMeta(role: string) {
  switch (role) {
    case "buyer":  return { label: "Buyer",      color: "text-sky-400",     bg: "bg-sky-500/10",     border: "border-sky-500/20",    dot: "#38bdf8" };
    case "seller": return { label: "Freelancer", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", dot: "#34d399" };
    case "both":   return { label: "Pro",         color: "text-purple-400",  bg: "bg-purple-500/10",  border: "border-purple-500/20",  dot: "#c084fc" };
    case "admin":  return { label: "Admin",       color: "text-red-400",     bg: "bg-red-500/10",     border: "border-red-500/20",     dot: "#f87171" };
    default:       return { label: role,          color: "text-gray-400",    bg: "bg-gray-500/10",    border: "border-gray-500/20",    dot: "#9ca3af" };
  }
}

// ─── NavLink ─────────────────────────────────────────────────────────────────

function NavLink({
  item,
  isActive,
  isCollapsed,
  index,
}: {
  item: { icon: string; label: string; href: string; sellerOnly?: boolean; adminOnly?: boolean };
  isActive: boolean;
  isCollapsed: boolean;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        href={item.href}
        title={isCollapsed ? item.label : undefined}
        className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-sm group overflow-hidden ${
          isActive
            ? "text-indigo-300 font-semibold"
            : "text-gray-500 hover:text-gray-200"
        }`}
      >
        {/* Active indicator pill */}
        {isActive && (
          <motion.span
            layoutId="nav-active-pill"
            className="absolute inset-0 rounded-xl"
            style={{
              background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.08))",
              border: "1px solid rgba(99,102,241,0.2)",
            }}
            transition={{ type: "spring", stiffness: 400, damping: 35 }}
          />
        )}

        {/* Hover bg */}
        {!isActive && (
          <span className="absolute inset-0 rounded-xl bg-white/0 group-hover:bg-white/[0.04] transition-colors duration-200" />
        )}

        {/* Icon */}
        <span className={`relative z-10 text-base w-5 text-center flex-shrink-0 transition-transform duration-200 ${isActive ? "" : "group-hover:scale-110"}`}>
          {item.icon}
        </span>

        {/* Label */}
        {!isCollapsed && (
          <span className="relative z-10 font-medium tracking-wide truncate flex-1">{item.label}</span>
        )}

        {/* Admin badge */}
        {item.adminOnly && !isCollapsed && (
          <span className="relative z-10 ml-auto text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded-md font-bold tracking-wider">
            ADM
          </span>
        )}

        {/* Active left glow strip */}
        {isActive && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-indigo-500" />
        )}
      </Link>
    </motion.div>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const router = useRouter();

  const isSeller = user?.role === "seller" || user?.role === "both";
  const isAdmin  = user?.role === "admin";

  let authItems: typeof buyerItems = [];
  if (user) {
    if (isAdmin) {
      authItems = [...buyerItems, ...adminItems];
    } else if (user.role === "both") {
      const merged = [...buyerItems];
      sellerItems.forEach((si) => {
        if (!merged.find((bi) => bi.href === si.href)) merged.push(si);
      });
      authItems = merged;
    } else if (isSeller) {
      authItems = sellerItems;
    } else {
      authItems = buyerItems;
    }
  }

  const allPublic = publicItems;
  const roleMeta  = user ? getRoleMeta(user.role) : null;

  function handleLogout() {
    logout(false);
    router.push("/");
  }

  return (
    <motion.aside
      animate={{ width: isCollapsed ? 72 : 256 }}
      transition={{ type: "spring", stiffness: 350, damping: 35 }}
      className="fixed left-0 top-0 h-screen z-50 flex flex-col overflow-hidden"
      style={{
        background: "rgba(4,4,10,0.85)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderRight: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      {/* ── Logo ── */}
      <div className="px-4 py-4 border-b border-white/[0.05] flex items-center justify-between min-h-[64px] flex-shrink-0">
        <AnimatePresence mode="wait">
          {!isCollapsed ? (
            <motion.div
              key="logo-full"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Link href="/" className="font-extrabold text-base tracking-tight flex items-center gap-2" style={{ fontFamily: "'Syne', sans-serif" }}>
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-sm shadow-lg shadow-indigo-500/25">⚡</span>
                <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">Skillbridge</span>
              </Link>
            </motion.div>
          ) : (
            <motion.div key="logo-mini" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Link href="/" className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-sm shadow-lg shadow-indigo-500/25 mx-auto">⚡</Link>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 hover:bg-white/[0.06] rounded-lg transition-colors text-gray-600 hover:text-gray-300 flex-shrink-0"
        >
          <motion.svg
            animate={{ rotate: isCollapsed ? 180 : 0 }}
            transition={{ duration: 0.3 }}
            width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </motion.svg>
        </button>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        {/* Public */}
        {!isCollapsed && (
          <p className="px-3 pb-2 text-[9px] uppercase tracking-[0.14em] font-bold text-gray-700">Explore</p>
        )}
        {allPublic.map((item, i) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return <NavLink key={item.href} item={item} isActive={isActive} isCollapsed={isCollapsed} index={i} />;
        })}

        {/* Auth */}
        {user && (
          <>
            <div className="my-3 mx-1 border-t border-white/[0.05]" />
            {!isCollapsed && (
              <p className="px-3 pb-2 text-[9px] uppercase tracking-[0.14em] font-bold text-gray-700">
                {user.role === "seller" ? "Freelancer" : user.role === "both" ? "Pro Account" : user.role === "admin" ? "Admin" : "My Account"}
              </p>
            )}
            {authItems.map((item, i) => {
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return <NavLink key={item.href} item={item} isActive={isActive} isCollapsed={isCollapsed} index={allPublic.length + i} />;
            })}
          </>
        )}
      </nav>

      {/* ── User footer ── */}
      <div className="p-3 border-t border-white/[0.05] flex-shrink-0">
        {user ? (
          <div className="space-y-2">
            <AnimatePresence>
              {!isCollapsed && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <div className="px-3 py-3 rounded-2xl border space-y-2" style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.06)" }}>
                    <div className="flex items-center gap-2.5">
                      {/* Avatar with pulse ring */}
                      <div className="relative flex-shrink-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-sm shadow-md shadow-indigo-500/20">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span
                          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#04040a] animate-breathe"
                          style={{ background: roleMeta?.dot || "#6366f1" }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-white text-sm truncate leading-tight">{user.name}</p>
                        <p className="text-[10px] text-gray-600 truncate">{user.email}</p>
                      </div>
                    </div>
                    {roleMeta && (
                      <span className={`inline-flex items-center text-[9px] border px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${roleMeta.color} ${roleMeta.bg} ${roleMeta.border}`}>
                        {roleMeta.label}
                      </span>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleLogout}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-400/80 hover:text-red-400 hover:bg-red-500/[0.08] border border-transparent hover:border-red-500/15 transition-all text-sm font-medium ${isCollapsed ? "justify-center" : ""}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              {!isCollapsed && <span>Log Out</span>}
            </motion.button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Link href="/login" className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-500 hover:text-white hover:bg-white/[0.05] border border-transparent transition-all text-sm font-medium ${isCollapsed ? "justify-center" : ""}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              {!isCollapsed && <span>Log In</span>}
            </Link>
            <Link href="/register" className={`flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-semibold shadow-lg shadow-indigo-500/20 transition-all ${isCollapsed ? "justify-center" : ""}`}>
              <span className="text-base flex-shrink-0">✨</span>
              {!isCollapsed && <span>Sign Up Free</span>}
            </Link>
          </div>
        )}
      </div>
    </motion.aside>
  );
}
