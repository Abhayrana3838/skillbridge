"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSession, clearSession } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function NavBar() {
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    setUser(session?.user || null);
  }, []);

  function logout() {
    clearSession();
    setUser(null);
    router.push("/");
  }

  return (
    <header className="border-b bg-white sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="font-bold text-lg text-brand">Skillbridge</Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/listings" className="hover:text-brand">Browse</Link>
          {user ? (
            <>
              <Link href="/dashboard" className="hover:text-brand">Dashboard</Link>
              <Link href="/orders" className="hover:text-brand">Orders</Link>
              <span className="text-gray-400">|</span>
              <span className="text-gray-600">Hi, {user.name}</span>
              <button onClick={logout} className="text-red-600 hover:underline">Logout</button>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-brand">Login</Link>
              <Link href="/register" className="bg-brand text-white px-3 py-1.5 rounded-md hover:bg-brand-dark">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
