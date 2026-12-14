import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { FileHandoff } from '@/components/tools/file-handoff';
import { LeaveGuard } from '@/components/tools/leave-guard';
import { ToolShell } from '@/components/tools/tool-shell';

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen flex flex-col font-sans bg-washi">
            <Navbar />
            <main className="flex-1">
                <ToolShell>{children}</ToolShell>
                <LeaveGuard />
                <FileHandoff />
            </main>
            <Footer />
        </div>
    );
}
