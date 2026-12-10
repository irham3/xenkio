import type { Metadata } from 'next';
import { HeroSection } from '@/components/home/hero-section';
import { MostUsed } from '@/components/home/most-used';
import { OnDeviceTools } from '@/components/home/on-device-tools';
import { SavedTools } from '@/components/home/saved-tools';
import { Shelves } from '@/components/home/shelves';
import { WhyXenkio } from '@/components/home/why-xenkio';
import { FileFinder } from '@/components/home/file-finder';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { CATEGORIES } from '@/data/categories';

export const metadata: Metadata = {
    title: { absolute: 'Xenkio: free browser tools for PDFs, images and code' },
    description:
        'Edit and redact PDFs, remove backgrounds, trim video and format JSON on your own device. Free, open source, no upload, no daily limit, no ads.',
};

const CATEGORY_SCHEMA = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: CATEGORIES.map((category, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: category.name,
        url: `https://xenkio.com/tools#${category.id}`,
    })),
};

export default function Home() {
    return (
        <div className="flex min-h-screen flex-col bg-washi">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(CATEGORY_SCHEMA) }} />
            <Navbar />
            <main className="flex-1">
                <HeroSection />
                <MostUsed />
                <SavedTools />
                <FileFinder />
                <OnDeviceTools />
                <WhyXenkio />
                <Shelves />
            </main>
            <Footer />
        </div>
    );
}
