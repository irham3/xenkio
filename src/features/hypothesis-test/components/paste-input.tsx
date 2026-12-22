'use client';

import { PASTE_HINT_COLS, PASTE_HINT } from '../constants';
import type { SetField } from '../hooks/use-test-form';
import type { HypothesisTestState } from '../hooks/use-hypothesis-test';
import { getTestFlags } from '../lib/test-flags';

interface PasteInputProps {
    state: HypothesisTestState;
    setField: SetField;
}

export function PasteInput({ state, setField }: PasteInputProps) {
    const { testType } = state.config;
    const { needsGroup2, needsContingency, needsObsExp, needsAnova, isPairedOrCorr } = getTestFlags(testType);

    if (needsContingency) {
        return (
            <div>
                <label htmlFor="data-table" className="block font-medium text-ink">
                    Contingency table
                </label>
                <textarea
                    id="data-table"
                    placeholder={
                        'Paste from Excel (rows = category A, columns = category B)\nExample 2x3:\n10\t20\t30\n15\t25\t10'
                    }
                    value={state.contingencyInput}
                    onChange={(e) => setField('contingencyInput', e.target.value)}
                    className="field mt-1 font-mono"
                    rows={5}
                />
            </div>
        );
    }

    if (needsObsExp) {
        return (
            <>
                <div>
                    <label htmlFor="data-observed" className="block font-medium text-ink">
                        Observed frequency (O)
                    </label>
                    <textarea
                        id="data-observed"
                        placeholder="Example: 20 30 15 35"
                        value={state.observedInput}
                        onChange={(e) => setField('observedInput', e.target.value)}
                        className="field mt-1 font-mono"
                        rows={3}
                    />
                </div>
                <div>
                    <label htmlFor="data-expected" className="block font-medium text-ink">
                        Expected frequency (E)
                    </label>
                    <textarea
                        id="data-expected"
                        placeholder="Example: 25 25 25 25"
                        value={state.expectedInput}
                        onChange={(e) => setField('expectedInput', e.target.value)}
                        className="field mt-1 font-mono"
                        rows={3}
                    />
                </div>
            </>
        );
    }

    if (needsAnova) {
        return (
            <div>
                <label htmlFor="data-groups" className="block font-medium text-ink">
                    Data (each column = one group)
                </label>
                <textarea
                    id="data-groups"
                    placeholder={
                        'Paste from Excel, each column = one group (tab-separated)\nExample 3 groups:\n12\t15\t10\n14\t18\t11\n13\t16\t9'
                    }
                    value={state.anovaInput}
                    onChange={(e) => setField('anovaInput', e.target.value)}
                    className="field mt-1 font-mono"
                    rows={6}
                />
            </div>
        );
    }

    // Standard data input (t-tests, z-tests, pearson)
    const first = isPairedOrCorr ? 'paired1' : 'data1';
    const second = isPairedOrCorr ? 'paired2' : 'data2';
    return (
        <>
            <div>
                <label htmlFor="data-first" className="block font-medium text-ink">
                    {isPairedOrCorr
                        ? 'Data (2 columns: before & after / X & Y)'
                        : needsGroup2
                          ? 'Group 1 data'
                          : 'Sample data'}
                </label>
                <textarea
                    id="data-first"
                    placeholder={isPairedOrCorr ? PASTE_HINT_COLS : PASTE_HINT}
                    value={state[first]}
                    onChange={(e) => setField(first, e.target.value)}
                    className="field mt-1 font-mono"
                    rows={5}
                />
                <p className="mt-1 text-gray-600">
                    {isPairedOrCorr
                        ? 'Paste 2 columns, or one list here and one below'
                        : 'Use . for decimals; a decimal comma works in tab or semicolon separated data'}
                </p>
            </div>
            {(needsGroup2 || isPairedOrCorr) && (
                <div>
                    <label htmlFor="data-second" className="block font-medium text-ink">
                        {testType === 'paired-t'
                            ? 'After data (optional if already pasted 2 columns)'
                            : testType === 'pearson-correlation'
                              ? 'Y data (optional if already pasted 2 columns)'
                              : 'Group 2 data (optional if already pasted 2 columns)'}
                    </label>
                    <textarea
                        id="data-second"
                        placeholder={PASTE_HINT}
                        value={state[second]}
                        onChange={(e) => setField(second, e.target.value)}
                        className="field mt-1 font-mono"
                        rows={4}
                    />
                </div>
            )}
        </>
    );
}
