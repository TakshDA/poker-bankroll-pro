import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { Toaster } from "sonner";
import { RecoveryHashForwarder } from "@/components/recovery-hash-forwarder";
import { TooltipProvider } from "@/components/ui/tooltip";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Poker Bankroll Pro", template: "%s · Poker Bankroll Pro" },
  description: "Private bankroll management for live and online poker.",
  robots: { index: false, follow: false },
  applicationName: "Bankroll",
  // Installed from Safari's "Add to Home Screen": open full screen, no browser bars.
  appleWebApp: { capable: true, title: "Bankroll", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e12" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="en" data-theme={theme} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <RecoveryHashForwarder />
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster theme={theme} position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
