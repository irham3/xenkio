'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Flask } from '@phosphor-icons/react/dist/ssr';
import { TEST_CATEGORIES } from '../hooks/use-hypothesis-test';
import type { HypothesisTestConfig, TestType } from '../types';

interface TestPickerProps {
    testType: TestType;
    updateConfig: (patch: Partial<HypothesisTestConfig>) => void;
}

export function TestPicker({ testType, updateConfig }: TestPickerProps) {
    return (
        <div className="panel p-5">
            <h2 className="font-semibold text-ink mb-4 flex items-center gap-2">
                <Flask className="w-4 h-4 text-primary-500"  weight="duotone"/>
                Select hypothesis test type
            </h2>
            <Tabs
                value={TEST_CATEGORIES.find((c) => c.tests.some((t) => t.id === testType))?.label ?? TEST_CATEGORIES[0].label}
                onValueChange={(label) => {
                    const category = TEST_CATEGORIES.find((c) => c.label === label);
                    if (category) updateConfig({ testType: category.tests[0].id });
                }}
            >
                <TabsList className="grid grid-cols-2 sm:grid-cols-4 w-full mb-4 h-auto gap-1 rounded-3xl sm:rounded-full">
                    {TEST_CATEGORIES.map((cat) => (
                        <TabsTrigger
                            key={cat.label}
                            value={cat.label}
                            className="text-xs py-1.5"
                        >
                            {cat.label}
                        </TabsTrigger>
                    ))}
                </TabsList>
                {TEST_CATEGORIES.map((cat) => (
                    <TabsContent key={cat.label} value={cat.label} className="mt-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {cat.tests.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => updateConfig({ testType: t.id })}
                                    aria-pressed={testType === t.id}
                                    className={`text-left p-3 rounded-xl border-2 transition-colors ${
                                        testType === t.id
                                            ? 'border-primary-500 bg-primary-50'
                                            : 'border-gray-200 bg-white hover:border-primary-200 hover:bg-primary-50/40'
                                    }`}
                                >
                                    <div className="font-medium text-sm text-ink">{t.label}</div>
                                    <div className="text-xs text-gray-600 mt-0.5 leading-snug">{t.description}</div>
                                </button>
                            ))}
                        </div>
                    </TabsContent>
                ))}
            </Tabs>
        </div>
    );
}
