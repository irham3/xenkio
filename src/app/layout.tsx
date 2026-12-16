import type { Metadata } from 'next';
import { Gabarito, JetBrains_Mono } from 'next/font/google';
import 'lenis/dist/lenis.css';
import './globals.css';
import { Providers } from './providers';
import { OfflineMode } from '@/components/offline-mode';
import { PwaRegister } from '@/components/pwa-register';
import { REPO_URL } from '@/data/site';
import { THEME_SCRIPT } from '@/lib/theme-script';

// Self-hosted at build time by next/font; no runtime font CDN.
const fontSans = Gabarito({ subsets: ['latin', 'latin-ext'], variable: '--font-gabarito', display: 'swap' });
const fontMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

const SITE_DESCRIPTION =
    'Free, open source tools for PDFs, images, video and code. Your files are processed on your device: no upload, no sign-up, no daily limit, no ads.';

export const metadata: Metadata = {
    metadataBase: new URL('https://xenkio.com'),
    title: {
        default: 'Xenkio: free browser tools for PDFs, images and code',
        template: '%s | Xenkio',
    },
    description: SITE_DESCRIPTION,
    authors: [{ name: 'Altruis' }],
    openGraph: {
        type: 'website',
        locale: 'en_US',
        // Relative URLs resolve against each route, so every page points at itself.
        url: './',
        siteName: 'Xenkio',
        images: [
            {
                url: '/og-image.jpg?v=4',
                width: 1200,
                height: 630,
                alt: 'Xenkio: your files stay on your device',
                type: 'image/jpeg',
            },
        ],
    },
    twitter: { card: 'summary_large_image', images: ['/og-image.jpg?v=4'] },
    robots: { index: true, follow: true },
    alternates: { canonical: './' },
    applicationName: 'Xenkio',
    appleWebApp: { title: 'Xenkio', statusBarStyle: 'default', capable: true },
    icons: {
        icon: [
            { url: '/favicon.ico', sizes: '48x48' },
            { url: '/favicon.svg', type: 'image/svg+xml' },
        ],
        apple: '/apple-touch-icon.png',
    },
};

export const viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#0284C7' },
        { media: '(prefers-color-scheme: dark)', color: '#0B141D' },
    ],
    width: 'device-width',
    initialScale: 1,
};

const SITE_SCHEMA = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'Organization',
            '@id': 'https://xenkio.com/#organization',
            name: 'Xenkio',
            url: 'https://xenkio.com',
            logo: 'https://xenkio.com/icon-512.png',
            sameAs: [REPO_URL],
        },
        {
            '@type': 'WebSite',
            '@id': 'https://xenkio.com/#website',
            name: 'Xenkio',
            url: 'https://xenkio.com',
            description: SITE_DESCRIPTION,
            publisher: { '@id': 'https://xenkio.com/#organization' },
        },
    ],
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning className={`${fontSans.variable} ${fontMono.variable}`}>
            <head>
                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
                <link rel="preconnect" href="https://static.cloudflareinsights.com" />
            </head>
            <body suppressHydrationWarning>
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_SCHEMA) }} />
                <Providers>
                    {children}
                    <PwaRegister />
                    <OfflineMode />
                </Providers>
            </body>
        </html>
    );
}
