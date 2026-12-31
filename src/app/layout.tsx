import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/context/ThemeContext";
import PrivacyBanner from "@/components/PrivacyBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meteo Nădlac — Prognoză Multi-Sursă",
  description:
    "Monitorizare meteo din multiple surse cu agregare inteligentă și AI",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    // "black-translucent" pune text alb peste antet: ora si bateria nu se vad pe tema deschisa
    statusBarStyle: "default",
    title: "Meteo",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ro" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/icons/icon-192.png" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body className="min-h-screen safe-bottom relative">
        <ThemeProvider>
          <main className="max-w-2xl mx-auto pb-8">{children}</main>
          <PrivacyBanner />
        </ThemeProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js').catch(() => {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
