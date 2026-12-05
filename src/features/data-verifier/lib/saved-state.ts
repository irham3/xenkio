import type { AuditEntry, ColumnMapping, DataSource, Project, SavedState, SourceInput } from '../types';
import { isArrayOf, isRecord, isString } from './storage';

const isStringRecord = (value: unknown): value is Record<string, string> =>
    isRecord(value) && Object.values(value).every(isString);

const isSourceInput = (value: unknown): value is SourceInput =>
    isRecord(value) && isString(value.id) && isString(value.name) && isString(value.content);

const isSource = (value: unknown): value is DataSource =>
    isRecord(value) &&
    [value.id, value.name, value.sourceKey, value.targetKey].every(isString) &&
    isArrayOf(value.headers, isString) &&
    isArrayOf(value.rows, isStringRecord);

const isMapping = (value: unknown): value is ColumnMapping =>
    isRecord(value) &&
    [value.sourceId, value.sourceColumn, value.targetColumn].every(isString) &&
    (value.matchType === 'exact' || value.matchType === 'contains' || value.matchType === 'fuzzy');

const isAuditEntry = (value: unknown): value is AuditEntry =>
    isRecord(value) &&
    typeof value.targetIndex === 'number' &&
    typeof value.timestamp === 'number' &&
    [value.column, value.oldValue, value.newValue].every(isString);

const isProject = (value: unknown): value is Project =>
    isRecord(value) &&
    isArrayOf(value.targetHeaders, isString) &&
    isArrayOf(value.targetRows, isStringRecord) &&
    isArrayOf(value.sources, isSource) &&
    isArrayOf(value.columnMappings, isMapping) &&
    isArrayOf(value.auditLog, isAuditEntry) &&
    isString(value.duplicateKey) &&
    [value.checkDuplicates, value.caseSensitive, value.ignoreWhitespace].every((flag) => typeof flag === 'boolean');

/** Reads the autosave of the previous version, which stored results next to the data. */
export function projectFromLegacy(value: unknown): Project | null {
    if (!isRecord(value)) return null;
    const project = {
        targetHeaders: value.targetHeaders,
        targetRows: value.targetRaw,
        sources: value.sources,
        columnMappings: value.columnMappings,
        checkDuplicates: value.checkDuplicates,
        duplicateKey: value.duplicateKey,
        caseSensitive: false,
        ignoreWhitespace: true,
        auditLog: [],
    };
    return isProject(project) && project.sources.length > 0 ? project : null;
}

export const isSavedState = (value: unknown): value is SavedState =>
    isRecord(value) &&
    isString(value.targetText) &&
    isArrayOf(value.sourceInputs, isSourceInput) &&
    value.sourceInputs.length > 0 &&
    typeof value.hasRun === 'boolean' &&
    (value.project === null || isProject(value.project));
