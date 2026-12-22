'use client';

import { Choices } from '@/components/tools/spread';
import { DataTableEditor } from './data-table-editor';
import { PasteInput } from './paste-input';
import type { HypothesisTestState } from '../hooks/use-hypothesis-test';
import type { SetField, useTestForm } from '../hooks/use-test-form';

const MODES = [
    { value: 'form', label: 'Type in a table' },
    { value: 'paste', label: 'Paste text' },
] as const;

interface DataInputPanelProps {
    state: HypothesisTestState;
    setField: SetField;
    form: ReturnType<typeof useTestForm>;
}

export function DataInputPanel({ state, setField, form }: DataInputPanelProps) {
    const { inputMode, inputCategory, formColumns, currentFormData, handleFormChangeWithColumns, handleModeSwitch } =
        form;

    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-x-6">
                <h2 className="text-xl font-semibold text-ink">Input data</h2>
                <Choices
                    legend="How to enter data"
                    name="data-mode"
                    value={inputMode}
                    options={MODES}
                    onChange={handleModeSwitch}
                />
            </div>

            {inputMode === 'form' ? (
                <DataTableEditor
                    columns={formColumns}
                    data={currentFormData}
                    onChange={handleFormChangeWithColumns}
                    allowAddColumns={inputCategory === 'contingency' || inputCategory === 'anova'}
                    minRows={inputCategory === 'contingency' ? 2 : 1}
                    minCols={inputCategory === 'contingency' ? 2 : inputCategory === 'anova' ? 2 : undefined}
                />
            ) : (
                <PasteInput state={state} setField={setField} />
            )}
        </section>
    );
}
