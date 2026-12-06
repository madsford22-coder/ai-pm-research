import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { getThemesSummary } from "@/lib/content/themes";
import Search from "@/components/Search";
import ThemeToggle from "@/components/ThemeToggle";
import Footer from "@/components/Footer";
import VisitBeacon from "@/components/VisitBeacon";
import { NavProvider, MenuButton } from "@/components/NavContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://madisoncford.com"),
  title: {
    default: "Madison's Morning Memo",
    template: "%s · Madison's Morning Memo",
  },
  description: "Daily AI product news and analysis for product managers building with AI. Madison's Morning Memo is a daily AI product management newsletter by Madison Ford.",
  openGraph: {
    title: "Madison's Morning Memo",
    description: "Daily AI product updates for PMs and builders, by Madison Ford.",
    url: "https://madisoncford.com",
    siteName: "Madison's Morning Memo",
    type: "website",
    images: [
      {
        url: "/og-card.png",
        width: 1200,
        height: 627,
        alt: "Madison's Morning Memo, a daily AI research digest built with Claude",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Madison's Morning Memo",
    description: "Daily AI product updates for PMs and builders, by Madison Ford.",
    images: ["/og-card.png"],
  },
  verification: {
    google: "VG9-eubeZA-I1tFBr-6RfrwkAr5gHeSMyaJSh0l_Svo",
  },
  alternates: {
    canonical: "/",
    types: {
      'application/rss+xml': '/rss.xml',
    },
  },
};

function sidebarThemes() {
  const s = getThemesSummary();
  if (!s) return null;
  const themes = [...s.themes].sort((a, b) => b.count - a.count).slice(0, 8);
  return { year: s.year, total: s.total, themes };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <NavProvider>
        {/* overflow-x: clip (not hidden) so the sticky top bar keeps working */}
        <div className="flex min-h-screen bg-[#faf8f5] dark:bg-[#18160f] [overflow-x:clip]">
          <VisitBeacon />
          <Sidebar themes={sidebarThemes()} />
          <main className="flex-1 lg:ml-64 min-w-0">
            <div className="sticky top-0 z-20 bg-[#faf8f5]/90 dark:bg-[#18160f]/90 backdrop-blur-xl border-b border-[#e7e3dd] dark:border-[#2e2b24] px-4 sm:px-6 lg:px-8 py-3 lg:py-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 sm:gap-4">
                <MenuButton />
                <Link
                  href="/"
                  className="lg:hidden flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg text-[#57534e] dark:text-[#a8a29e] hover:bg-[#f0ede8] dark:hover:bg-[#2e2b24] hover:text-[#1c1917] dark:hover:text-[#f5f0ea] transition-colors"
                  aria-label="Home"
                  title="Home"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </Link>
                <div className="flex-1 max-w-2xl min-w-0">
                  <Search />
                </div>
                <ThemeToggle />
              </div>
            </div>
            <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
              {children}
            </div>
            <Footer />
          </main>
        </div>
        </NavProvider>
      </body>
    </html>
  );
}

