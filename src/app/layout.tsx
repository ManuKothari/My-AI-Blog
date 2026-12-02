import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import ThemeProvider from "./components/ThemeProvider";
import ThemeToggle from "./components/ThemeToggle";
import SearchDialog from "./components/SearchDialog";
import ChatBot from "./components/ChatBot";
import Footer from "./components/Footer";
import Link from "next/link";
import "./globals.css";
import "katex/dist/katex.min.css";

// Fonts are vendored so `next build` works offline; the static TTFs beside
// them are reused by ImageResponse, which cannot read woff2.
const geistSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Manu Kothari — ML Engineer & RAG Specialist",
    template: "%s — Manu Kothari",
  },
  description:
    "Notes on shipping production AI: RAG, multimodal models, and LLM systems.",
  authors: [{ name: "Manu Kothari", url: "https://github.com/ManuKothari" }],
  creator: "Manu Kothari",
  openGraph: {
    type: "website",
    siteName: "Manu Kothari",
    title: "Manu Kothari — ML Engineer & RAG Specialist",
    description:
      "Notes on shipping production AI: RAG, multimodal models, and LLM systems.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@ManuKothari",
    title: "Manu Kothari — ML Engineer & RAG Specialist",
    description:
      "Notes on shipping production AI: RAG, multimodal models, and LLM systems.",
  },
  alternates: { canonical: "/" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <nav className="max-w-5xl mx-auto w-full px-6 py-4 flex items-center justify-between">
            <Link href="/" className="font-semibold text-lg">
              MK
            </Link>
            <div className="flex items-center gap-6">
              <Link
                href="/blog"
                className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                Blog
              </Link>
              <Link
                href="/demos"
                className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                Demos
              </Link>
              <Link
                href="/about"
                className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                About
              </Link>
              <SearchDialog />
              <a
                href="/rss.xml"
                className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                RSS
              </a>
              <ThemeToggle />
            </div>
          </nav>
          <div className="flex-1">{children}</div>
          <Footer />
          <ChatBot />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
