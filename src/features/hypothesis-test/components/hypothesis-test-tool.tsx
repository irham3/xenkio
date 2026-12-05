'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { WarningCircle, ArrowCounterClockwise, Flask } from '@phosphor-icons/react/dist/ssr';
import { useHypothesisTest } from '../hooks/use-hypothesis-test';
import { useTestForm } from '../hooks/use-test-form';
import { TestPicker } from './test-picker';
import { SettingsPanel } from './settings-panel';
import { DataInputPanel } from './data-input-panel';
import { ResultsPanel } from './results-panel';

// ── Main Component ─────────────────────────────────────────────────────────

export function HypothesisTestTool() {
    const { state, updateConfig, setField, calculate, reset } = useHypothesisTest();
    const { config, result, error } = state;
    const [showDesc, setShowDesc] = useState(true);
    const form = useTestForm({ state, setField, reset });

    return (
        <div className="space-y-6">
            {/* ── Test selector ── */}
            <TestPicker testType={config.testType} updateConfig={updateConfig} />

            {/* ── Configuration & Data ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <SettingsPanel config={config} updateConfig={updateConfig} />
                <DataInputPanel state={state} setField={setField} form={form} />
            </div>

            {/* ── Action buttons ── */}
            <div className="flex gap-3 justify-end">
                <Button variant="outline" onClick={form.handleReset} className="gap-2">
                    <ArrowCounterClockwise className="w-4 h-4" weight="duotone" />
                    Reset
                </Button>
                <Button onClick={calculate} className="gap-2 px-6">
                    <Flask className="w-4 h-4" weight="duotone" />
                    Calculate
                </Button>
            </div>

            {/* ── Error ── */}
            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 bg-error-50 border border-red-200 rounded-xl p-4 text-sm text-error-600"
                >
                    <WarningCircle className="w-4 h-4 mt-0.5 shrink-0" weight="duotone" />
                    <span>{error}</span>
                </div>
            )}

            {/* ── Results ── */}
            {result && <ResultsPanel result={result} showDesc={showDesc} onToggleDesc={() => setShowDesc((v) => !v)} />}
        </div>
    );
}
