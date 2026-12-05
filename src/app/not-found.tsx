import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';

export default function NotFound() {
    return (
        <div className="flex min-h-screen flex-col bg-surface">
            <Navbar />
            <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-5 px-6 py-24">
                <h1 className="text-3xl font-semibold tracking-tight text-gray-950">This page does not exist</h1>
                <p className="text-lg text-gray-600">The address may be mistyped, or the tool has moved.</p>
                <div className="flex flex-wrap gap-3">
                    <Link
                        href="/tools"
                        className="inline-flex h-12 items-center rounded-[10px] bg-solid-hover px-6 font-medium text-white transition-colors hover:bg-solid-hover"
                    >
                        Browse all tools
                    </Link>
                    <Link
                        href="/"
                        className="inline-flex h-12 items-center rounded-[10px] border border-gray-200 px-6 font-medium text-gray-950 transition-colors hover:bg-gray-100"
                    >
                        Go home
                    </Link>
                </div>
            </main>
            <Footer />
        </div>
    );
}
