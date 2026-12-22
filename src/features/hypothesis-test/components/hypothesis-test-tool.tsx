'use client';

import { useState } from 'react';
import { ErrorSlip } from '@/components/tools/spread';
import { Worksheet } from '@/components/tools/worksheet';
import { useHypothesisTest } from '../hooks/use-hypothesis-test';
import { useTestForm } from '../hooks/use-test-form';
import { SettingsPanel } from './settings-panel';
import { DataInputPanel } from './data-input-panel';
import { ResultReceipt } from './result-receipt';
import { PValueLine, ResultTables } from './results-panel';

export function HypothesisTestTool() {
    const { state, updateConfig, setField, calculate, reset } = useHypothesisTest();
    const { config, result, error } = state;
    const [showDesc, setShowDesc] = useState(true);
    const form = useTestForm({ state, setField, reset });

    return (
        <div className="space-y-8">
            <Worksheet aside={<ResultReceipt result={result} />}>
                <div className="space-y-6">
                    <SettingsPanel config={config} updateConfig={updateConfig} />
                    <DataInputPanel state={state} setField={setField} form={form} />
                    <div className="flex flex-wrap items-center gap-5">
                        <button type="button" onClick={calculate} className="btn-primary">
                            Calculate
                        </button>
                        <button type="button" onClick={form.handleReset} className="link-action">
                            Empty the data
                        </button>
                    </div>
                    {error && <ErrorSlip>{error}</ErrorSlip>}
                    {result && <PValueLine pValue={result.pValue} alpha={result.alpha} />}
                </div>
            </Worksheet>
            {result && <ResultTables result={result} showDesc={showDesc} onToggleDesc={() => setShowDesc((v) => !v)} />}
        </div>
    );
}
