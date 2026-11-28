
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ScrollToTop } from "@/components/common/scroll-to-top";
import { ToolShell } from "@/components/tools/tool-shell";

export default function ToolsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen flex flex-col font-sans bg-gray-50">
            <ScrollToTop />
            <Navbar />
            <main className="flex-1">
                <ToolShell>{children}</ToolShell>
            </main>
            <Footer />
        </div>
    );
}
