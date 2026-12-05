'use client';

import { DataTableEditor } from './data-table-editor';
import { InputModeToggle } from './input-mode-toggle';
import { PasteInput } from './paste-input';
import type { HypothesisTestState } from '../hooks/use-hypothesis-test';
import type { SetField, useTestForm } from '../hooks/use-test-form';

interface DataInputPanelProps {
    state: HypothesisTestState;
    setField: SetField;
    form: ReturnType<typeof useTestForm>;
}

export function DataInputPanel({ state, setField, form }: DataInputPanelProps) {
    const { inputMode, inputCategory, formColumns, currentFormData, handleFormChangeWithColumns, handleModeSwitch } =
        form;

    return (
        <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="font-semibold text-ink">Input data</h2>
                <InputModeToggle mode={inputMode} onModeChange={handleModeSwitch} />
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
        </div>
    );
}
