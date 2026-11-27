import type { Metadata } from "next";
import { Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { PwaRegister } from "@/components/pwa-register";

// Self-hosted at build time by next/font; no runtime font CDN.
const fontSans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });
const fontMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://xenkio.com"),
  title: {
    default: "Xenkio | Free Browser-Based Tools. No Uploads, No Limits.",
    template: "%s | Xenkio"
  },
  description: "Free online tools for PDFs, images, and developer utilities | everything runs locally in your browser. Your files never leave your device. No sign-up, no limits. GDPR compliant by design.",
  keywords: ["browser-based tools", "local processing", "privacy tools", "pdf tools", "image compressor", "no upload", "free online tools", "offline tools", "xenkio", "GDPR compliant tools", "client-side processing", "no server upload", "data protection"],
  authors: [{ name: "Altruis" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://xenkio.com",
    title: "Xenkio | Free Browser-Based Tools. No Uploads, No Limits.",
    description: "Process files locally in your browser. No uploads to servers, no file size limits, no sign-up. GDPR compliant by design | your files never leave your device.",
    siteName: "Xenkio",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Xenkio | Free Browser-Based Tools",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Xenkio | Free Browser-Based Tools",
    description: "Your files never leave your device. Free tools for PDFs, images, and more | processed 100% in your browser.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://xenkio.com",
  },
  applicationName: "Xenkio",
  appleWebApp: {
    title: "Xenkio",
    statusBarStyle: "default",
    capable: true,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${fontSans.variable} ${fontMono.variable}`}>
      <head>
        <link rel="preconnect" href="https://static.cloudflareinsights.com" />
      </head>
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "Xenkio",
              "alternateName": ["Xenkio Tools", "Xenkio Online"],
              "url": "https://xenkio.com",
              "description": "Free browser-based tools for PDFs, images, and developer utilities. Everything runs locally | your files never leave your device.",
              "potentialAction": {
                "@type": "SearchAction",
                "target": "https://xenkio.com/tools?q={search_term_string}",
                "query-input": "required name=search_term_string"
              }
            })
          }}
        />
        <Providers>
          {children}
          <PwaRegister />
        </Providers>
      </body>
    </html>
  );
}
