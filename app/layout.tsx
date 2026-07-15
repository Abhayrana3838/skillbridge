import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import ConditionalLayout from "@/components/ConditionalLayout";
import InactivityToast from "@/components/InactivityToast";

export const metadata: Metadata = {
  title: "AI Web Dev Marketplace — Instant Website Previews",
  description: "Describe your website, see it built instantly by AI, then hire expert developers to finish it properly.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#05040f] text-[#c5c6c7]">
        <AuthProvider>
          <ConditionalLayout>{children}</ConditionalLayout>
          <InactivityToast />
        </AuthProvider>
      </body>
    </html>
  );
}
