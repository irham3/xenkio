'use client';

import { useState, useMemo, useCallback } from 'react';
import { formDataToText, toGrid, createEmptyFormData } from '../components/data-table-editor';
import { InputMode, readCells, pairRows } from '../lib/input';
import { getTestFlags } from '../lib/test-flags';
import type { HypothesisTestState, useHypothesisTest } from './use-hypothesis-test';

export type SetField = ReturnType<typeof useHypothesisTest>['setField'];

interface UseTestFormArgs {
    state: HypothesisTestState;
    setField: SetField;
    reset: () => void;
}

export function useTestForm({ state, setField, reset }: UseTestFormArgs) {
    const [inputMode, setInputMode] = useState<InputMode>('form');

    // ── Form data state (2D string arrays for each input slot) ──
    const [formData1, setFormData1] = useState<string[][]>(createEmptyFormData(5, 1));
    const [formData2, setFormData2] = useState<string[][]>(createEmptyFormData(5, 1));
    const [formPaired, setFormPaired] = useState<string[][]>(createEmptyFormData(5, 2));
    const [formObsExp, setFormObsExp] = useState<string[][]>(createEmptyFormData(4, 2));
    const [formContingency, setFormContingency] = useState<string[][]>(createEmptyFormData(3, 3));
    const [formAnova, setFormAnova] = useState<string[][]>(createEmptyFormData(5, 3));

    const { testType } = state.config;
    const { needsGroup2, needsContingency, needsObsExp, needsAnova, isPairedOrCorr } = getTestFlags(testType);

    // ── Determine which form data to show based on testType ──
    const inputCategory = useMemo(() => {
        if (needsContingency) return 'contingency' as const;
        if (needsObsExp) return 'observed-expected' as const;
        if (needsAnova) return 'anova' as const;
        if (isPairedOrCorr) return 'paired' as const;
        if (needsGroup2) return 'dual' as const;
        return 'single' as const;
    }, [needsContingency, needsObsExp, needsAnova, isPairedOrCorr, needsGroup2]);

    // ── Column definitions per variant ──
    const formColumns = useMemo(() => {
        switch (inputCategory) {
            case 'single':
                return [{ label: 'Sample data', placeholder: 'value' }];
            case 'dual':
                return [
                    { label: 'Group 1', placeholder: 'value' },
                    { label: 'Group 2', placeholder: 'value' },
                ];
            case 'paired':
                return testType === 'paired-t'
                    ? [
                          { label: 'Before', placeholder: 'value' },
                          { label: 'After', placeholder: 'value' },
                      ]
                    : [
                          { label: 'X', placeholder: 'value' },
                          { label: 'Y', placeholder: 'value' },
                      ];
            case 'observed-expected':
                return [
                    { label: 'Observed (O)', placeholder: 'freq' },
                    { label: 'Expected (E)', placeholder: 'freq' },
                ];
            case 'contingency':
                return Array.from({ length: formContingency[0]?.length ?? 3 }, (_, i) => ({
                    label: `Col ${i + 1}`,
                    placeholder: 'freq',
                }));
            case 'anova':
                return Array.from({ length: formAnova[0]?.length ?? 3 }, (_, i) => ({
                    label: `Group ${i + 1}`,
                    placeholder: 'value',
                }));
        }
    }, [inputCategory, testType, formContingency, formAnova]);

    // ── Get/set form data for the current input category ──
    const currentFormData = useMemo(() => {
        switch (inputCategory) {
            case 'single':
                return formData1;
            case 'dual': {
                // Merge dual columns into a unified 2-col grid
                const maxLen = Math.max(formData1.length, formData2.length, 1);
                return Array.from({ length: maxLen }, (_, i) => [formData1[i]?.[0] ?? '', formData2[i]?.[0] ?? '']);
            }
            case 'paired':
                return formPaired;
            case 'observed-expected':
                return formObsExp;
            case 'contingency':
                return formContingency;
            case 'anova':
                return formAnova;
        }
    }, [inputCategory, formData1, formData2, formPaired, formObsExp, formContingency, formAnova]);

    // ── Sync form data → paste text fields ──
    const syncFormToPaste = useCallback(
        (category: typeof inputCategory, newData: string[][]) => {
            switch (category) {
                case 'single': {
                    setFormData1(newData);
                    setField('data1', formDataToText(newData));
                    break;
                }
                case 'dual': {
                    // Split 2-col data into separate group fields
                    const g1 = newData.map((r) => [r[0] ?? '']);
                    const g2 = newData.map((r) => [r[1] ?? '']);
                    setFormData1(g1);
                    setFormData2(g2);
                    setField('data1', formDataToText(g1));
                    setField('data2', formDataToText(g2));
                    break;
                }
                case 'paired': {
                    setFormPaired(newData);
                    setField('paired1', formDataToText(newData));
                    setField('paired2', '');
                    break;
                }
                case 'observed-expected': {
                    setFormObsExp(newData);
                    const filled = newData.filter((r) => r.some((v) => v.trim() !== ''));
                    // Comma-joined so that a gap stays visible to the parser.
                    const list = (col: number) => filled.map((r) => r[col].replace(',', '.')).join(',');
                    setField('observedInput', list(0));
                    setField('expectedInput', list(1));
                    break;
                }
                case 'contingency': {
                    setFormContingency(newData);
                    setField('contingencyInput', formDataToText(newData));
                    break;
                }
                case 'anova': {
                    setFormAnova(newData);
                    setField('anovaInput', formDataToText(newData));
                    break;
                }
            }
        },
        [setField],
    );

    // ── Handle contingency/anova column add/remove (need to update columns) ──
    const handleFormChangeWithColumns = useCallback(
        (newData: string[][]) => {
            syncFormToPaste(inputCategory, newData);
        },
        [inputCategory, syncFormToPaste],
    );

    // ── Sync paste text → form data when switching to form mode ──
    const handleModeSwitch = useCallback(
        (newMode: InputMode) => {
            if (newMode === 'form') {
                // Every grid is rebuilt, so no test can run on text its form does not show
                const column = (cells: string[]) =>
                    toGrid(
                        cells.map((v) => [v]),
                        1,
                        5,
                    );
                const table = (text: string, minRows: number) => {
                    const rows = readCells(text);
                    const cols = Math.max(...rows.map((r) => r.length), rows.length ? 2 : 3);
                    return toGrid(rows, cols, rows.length ? minRows : 3);
                };

                const rows = readCells(state.data1);
                const isTwoColumns =
                    inputCategory === 'dual' && state.data2.trim() === '' && rows.some((r) => r.length === 2);
                const group1 = isTwoColumns ? column(rows.map((r) => r[0] ?? '')) : column(rows.flat());
                const group2 = isTwoColumns
                    ? column(rows.map((r) => r[1] ?? ''))
                    : column(readCells(state.data2).flat());
                if (isTwoColumns) {
                    setField('data1', formDataToText(group1));
                    setField('data2', formDataToText(group2));
                }
                setFormData1(group1);
                setFormData2(group2);

                setFormPaired(toGrid(pairRows(state.paired1, state.paired2), 2, 5));

                const observed = readCells(state.observedInput).flat();
                const expected = readCells(state.expectedInput).flat();
                const frequencies = Array.from({ length: Math.max(observed.length, expected.length) }, (_, i) => [
                    observed[i] ?? '',
                    expected[i] ?? '',
                ]);
                setFormObsExp(toGrid(frequencies, 2, 4));

                setFormContingency(table(state.contingencyInput, 2));
                setFormAnova(table(state.anovaInput, 5));
            }
            setInputMode(newMode);
        },
        [inputCategory, state, setField],
    );

    // ── Reset also clears form data ──
    const handleReset = useCallback(() => {
        reset();
        setFormData1(createEmptyFormData(5, 1));
        setFormData2(createEmptyFormData(5, 1));
        setFormPaired(createEmptyFormData(5, 2));
        setFormObsExp(createEmptyFormData(4, 2));
        setFormContingency(createEmptyFormData(3, 3));
        setFormAnova(createEmptyFormData(5, 3));
    }, [reset]);

    return {
        inputMode,
        inputCategory,
        formColumns,
        currentFormData,
        handleFormChangeWithColumns,
        handleModeSwitch,
        handleReset,
    };
}
