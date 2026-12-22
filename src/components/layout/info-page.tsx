import type { ReactNode } from 'react';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { PageHeader } from '@/components/shared/page-header';

interface InfoPageProps {
    title: string;
    intro: ReactNode;
    children: ReactNode;
}

/** The frame of every page that is not a tool: navigation, sky, content on paper, footer. */
export function InfoPage({ title, intro, children }: InfoPageProps) {
    return (
        <div className="flex min-h-screen flex-col bg-washi">
            <Navbar />
            <main className="flex-1 overflow-x-clip">
                <PageHeader title={title}>{intro}</PageHeader>
                <div className="relative mx-auto flex w-full max-w-[74rem] flex-col gap-16 px-4 pb-16 sm:px-8">
                    {children}
                </div>
            </main>
            <Footer />
        </div>
    );
}
