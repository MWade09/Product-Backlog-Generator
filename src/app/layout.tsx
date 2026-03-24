import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import AppHeader from "@/components/AppHeader";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FeedbackForge — Turn feedback into backlog",
  description:
    "Paste raw customer feedback. Get structured, product-ready backlog items in seconds. Powered by your choice of AI model via OpenRouter.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen flex flex-col">
        <ThemeProvider>
          <AppHeader />
          <div className="flex-1 flex flex-col">
            {children}
          </div>
          <footer style={{ borderTop: '2.5px solid var(--ink)', background: 'var(--paper)' }}>
            <div className="max-w-7xl mx-auto px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
                FeedbackForge — Built with{' '}
                <a
                  href="https://blackbox.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--ink)' }}
                >
                  Blackbox AI
                </a>
              </span>
              <span className="font-mono text-xs" style={{ color: 'var(--rule)' }}>
                Open source · Free to use · No account required
              </span>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
