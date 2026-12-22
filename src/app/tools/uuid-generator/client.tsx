'use client';

import { CopyButton } from '@/components/shared';
import { Leaf, Spread } from '@/components/tools/spread';
import { useUUIDGenerator } from '@/features/uuid-generator/hooks/use-uuid-generator';
import { GeneratorSettings } from '@/features/uuid-generator/components/generator-settings';
import { GeneratedList } from '@/features/uuid-generator/components/generated-list';
import { HistorySidebar } from '@/features/uuid-generator/components/history-sidebar';

export default function UUIDGeneratorClient() {
    const { config, uuids, history, generate, updateConfig, clearHistory } = useUUIDGenerator();

    return (
        <Spread>
            <Leaf title="Settings">
                <GeneratorSettings config={config} updateConfig={updateConfig} onGenerate={generate} />
            </Leaf>
            <Leaf
                title="Your UUIDs"
                actions={uuids.length > 1 && <CopyButton value={uuids.join('\n')} label="Copy all" />}
            >
                {uuids.length === 0 ? (
                    <p className="text-gray-600">Press Generate and your IDs are printed here</p>
                ) : (
                    <GeneratedList uuids={uuids} />
                )}
                <HistorySidebar history={history} onClear={clearHistory} />
            </Leaf>
        </Spread>
    );
}
