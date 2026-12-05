'use client';

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Info } from '@phosphor-icons/react/dist/ssr';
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
                <Label className="text-sm font-medium text-gray-700">Contingency table</Label>
                <Textarea
                    placeholder={
                        'Paste from Excel (rows = category A, columns = category B)\nExample 2x3:\n10\t20\t30\n15\t25\t10'
                    }
                    value={state.contingencyInput}
                    onChange={(e) => setField('contingencyInput', e.target.value)}
                    className="mt-1.5 font-mono text-sm min-h-[100px] resize-y"
                    rows={5}
                />
            </div>
        );
    }

    if (needsObsExp) {
        return (
            <>
                <div>
                    <Label className="text-sm font-medium text-gray-700">Observed frequency (O)</Label>
                    <Textarea
                        placeholder="Example: 20 30 15 35"
                        value={state.observedInput}
                        onChange={(e) => setField('observedInput', e.target.value)}
                        className="mt-1.5 font-mono text-sm"
                        rows={3}
                    />
                </div>
                <div>
                    <Label className="text-sm font-medium text-gray-700">Expected frequency (E)</Label>
                    <Textarea
                        placeholder="Example: 25 25 25 25"
                        value={state.expectedInput}
                        onChange={(e) => setField('expectedInput', e.target.value)}
                        className="mt-1.5 font-mono text-sm"
                        rows={3}
                    />
                </div>
            </>
        );
    }

    if (needsAnova) {
        return (
            <div>
                <Label className="text-sm font-medium text-gray-700">Data (each column = one group)</Label>
                <Textarea
                    placeholder={
                        'Paste from Excel, each column = one group (tab-separated)\nExample 3 groups:\n12\t15\t10\n14\t18\t11\n13\t16\t9'
                    }
                    value={state.anovaInput}
                    onChange={(e) => setField('anovaInput', e.target.value)}
                    className="mt-1.5 font-mono text-sm min-h-[120px] resize-y"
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
                <Label htmlFor="data-first" className="text-sm font-medium text-gray-700">
                    {isPairedOrCorr
                        ? 'Data (2 columns: before & after / X & Y)'
                        : needsGroup2
                          ? 'Group 1 data'
                          : 'Sample data'}
                </Label>
                <Textarea
                    id="data-first"
                    placeholder={isPairedOrCorr ? PASTE_HINT_COLS : PASTE_HINT}
                    value={state[first]}
                    onChange={(e) => setField(first, e.target.value)}
                    className="mt-1.5 font-mono text-sm min-h-[100px] resize-y"
                    rows={5}
                />
                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                    <Info className="w-3 h-3" weight="duotone" />
                    {isPairedOrCorr
                        ? 'Paste 2 columns, or one list here and one below'
                        : 'Use . for decimals; a decimal comma works in tab or semicolon separated data'}
                </p>
            </div>
            {(needsGroup2 || isPairedOrCorr) && (
                <div>
                    <Label htmlFor="data-second" className="text-sm font-medium text-gray-700">
                        {testType === 'paired-t'
                            ? 'After data (optional if already pasted 2 columns)'
                            : testType === 'pearson-correlation'
                              ? 'Y data (optional if already pasted 2 columns)'
                              : 'Group 2 data (optional if already pasted 2 columns)'}
                    </Label>
                    <Textarea
                        id="data-second"
                        placeholder={PASTE_HINT}
                        value={state[second]}
                        onChange={(e) => setField(second, e.target.value)}
                        className="mt-1.5 font-mono text-sm min-h-[80px] resize-y"
                        rows={4}
                    />
                </div>
            )}
        </>
    );
}
