'use client';

import { usePasswordGenerator } from '@/features/password-generator/hooks/use-password-generator';
import { PasswordDisplay } from '@/features/password-generator/components/password-display';
import { ConfigPanel } from '@/features/password-generator/components/config-panel';
import { HistorySidebar } from '@/features/password-generator/components/history-sidebar';

export default function PasswordGeneratorClient() {
    const { config, updateConfig, password, strength, history, generate } = usePasswordGenerator();

    return (
        <div className="space-y-10">
            <PasswordDisplay password={password} strength={strength} onGenerate={generate} />
            <div className="grid gap-10 md:grid-cols-2">
                <ConfigPanel config={config} updateConfig={updateConfig} />
                <HistorySidebar history={history} />
            </div>
        </div>
    );
}
