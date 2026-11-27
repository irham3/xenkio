import { isArrayOf, isRecord, isString } from '@/features/data-verifier/lib/storage';
import type { DataCheckerState, DataRow } from '../types';

const isRow = (value: unknown): value is DataRow =>
    isRecord(value) &&
    typeof value.index === 'number' &&
    [value.id, value.value, value.comment].every(isString) &&
    (value.status === 'unchecked' || value.status === 'valid' || value.status === 'invalid') &&
    (value.cells === undefined || isArrayOf(value.cells, isString));

const isRowList = (value: unknown): value is DataRow[] => isArrayOf(value, isRow);

export const isCheckerState = (value: unknown): value is DataCheckerState =>
    isRecord(value) &&
    isRowList(value.rows) &&
    typeof value.currentIndex === 'number' &&
    isArrayOf(value.history, isRowList) &&
    (value.headers === null || isArrayOf(value.headers, isString));
