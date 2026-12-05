// Comparison engine. Keep free of runtime imports so data-utils.check.mjs can load it directly.
import type { AuditEntry, ColumnMapping, CompareOptions, MatchType, Project, VerificationRow } from '../types';

const MAX_FUZZY_LENGTH = 1000;
const FUZZY_THRESHOLD = 0.75;

export function normalizeValue(value: string, { caseSensitive, ignoreWhitespace }: CompareOptions): string {
    const unified = value.normalize('NFC');
    const spaced = ignoreWhitespace ? unified.replace(/\s+/g, ' ').trim() : unified;
    return caseSensitive ? spaced : spaced.toLowerCase();
}

const lettersAndDigits = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function similarity(a: string, b: string): number {
    const longest = Math.max(a.length, b.length);
    if (longest === 0) return 1;
    if (longest > MAX_FUZZY_LENGTH) return a === b ? 1 : 0;
    let previous = Array.from({ length: a.length + 1 }, (_, i) => i);
    for (let j = 1; j <= b.length; j++) {
        const current = [j];
        for (let i = 1; i <= a.length; i++) {
            current[i] = Math.min(
                current[i - 1] + 1,
                previous[i] + 1,
                previous[i - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
        }
        previous = current;
    }
    return (longest - previous[a.length]) / longest;
}

function isPartialMatch(source: string, target: string, matchType: MatchType): boolean {
    if (matchType === 'contains') {
        const a = lettersAndDigits(source);
        const b = lettersAndDigits(target);
        return a !== '' && b !== '' && (a.includes(b) || b.includes(a));
    }
    if (matchType === 'fuzzy') return similarity(source.toLowerCase(), target.toLowerCase()) >= FUZZY_THRESHOLD;
    return false;
}

export function compareData(project: Project): VerificationRow[] {
    const { targetRows, sources, columnMappings, checkDuplicates, duplicateKey, targetHeaders } = project;
    const normalize = (value: string | undefined) => normalizeValue(value ?? '', project);
    const labelColumn = targetHeaders.includes(duplicateKey) ? duplicateKey : targetHeaders[0];

    const indexes = sources.map((source) => {
        const byKey = new Map<string, { row: Record<string, string>; count: number }>();
        for (const row of source.rows) {
            const key = normalize(row[source.sourceKey]);
            if (key === '') continue;
            const entry = byKey.get(key);
            if (entry) entry.count++;
            else byKey.set(key, { row, count: 1 });
        }
        return byKey;
    });

    const duplicateCounts = new Map<string, number>();
    if (checkDuplicates) {
        for (const row of targetRows) {
            const key = normalize(row[duplicateKey]);
            if (key !== '') duplicateCounts.set(key, (duplicateCounts.get(key) ?? 0) + 1);
        }
    }

    const results: VerificationRow[] = targetRows.map((data, targetIndex) => {
        const matches = sources.map((source, i) => {
            const key = normalize(data[source.targetKey]);
            return key === '' ? undefined : indexes[i].get(key);
        });
        const mismatched: number[] = [];
        const partial: number[] = [];

        const sourceValues = columnMappings.map((mapping, mappingIndex) => {
            const match = matches[sources.findIndex((source) => source.id === mapping.sourceId)];
            if (!match) return null;
            const sourceValue = match.row[mapping.sourceColumn] ?? '';
            const targetValue = data[mapping.targetColumn] ?? '';
            if (normalize(sourceValue) !== normalize(targetValue)) {
                (isPartialMatch(sourceValue, targetValue, mapping.matchType) ? partial : mismatched).push(mappingIndex);
            }
            return sourceValue;
        });

        const missingFrom = sources.filter((_, i) => !matches[i]).map((source) => source.name);
        const isDuplicate = (duplicateCounts.get(normalize(data[duplicateKey])) ?? 0) > 1;
        const ambiguous = matches.some((match) => match !== undefined && match.count > 1);
        const status =
            mismatched.length > 0
                ? 'mismatch'
                : missingFrom.length > 0
                  ? 'missing_in_source'
                  : partial.length > 0
                    ? 'partial'
                    : isDuplicate || ambiguous
                      ? 'duplicate'
                      : 'identical';

        return {
            id: `target-${targetIndex}`,
            targetIndex,
            data,
            label: data[labelColumn] ?? '',
            status,
            mismatched,
            partial,
            sourceValues,
            missingFrom,
            isDuplicate,
            ambiguous,
        };
    });

    sources.forEach((source, sourceIndex) => {
        const targetKeys = new Set(targetRows.map((row) => normalize(row[source.targetKey])));
        let position = 0;
        for (const [key, { row, count }] of indexes[sourceIndex]) {
            if (targetKeys.has(key)) continue;
            results.push({
                id: `${source.id}-${position++}`,
                targetIndex: null,
                data: {},
                label: row[source.sourceKey] ?? '',
                status: 'missing_in_target',
                mismatched: [],
                partial: [],
                sourceValues: columnMappings.map((m) =>
                    m.sourceId === source.id ? (row[m.sourceColumn] ?? '') : null,
                ),
                missingFrom: [],
                isDuplicate: false,
                ambiguous: count > 1,
            });
        }
    });

    return results;
}

/** Copies reference values into the differing cells of the given rows and logs every change. */
export function applyFixes(project: Project, rows: VerificationRow[], timestamp: number): Project {
    const targetRows = [...project.targetRows];
    const changes: AuditEntry[] = [];

    for (const row of rows) {
        const { targetIndex } = row;
        if (targetIndex === null) continue;
        const next = { ...targetRows[targetIndex] };
        const changed = new Set<string>();
        for (const mappingIndex of [...row.mismatched, ...row.partial].sort((a, b) => a - b)) {
            const column = project.columnMappings[mappingIndex].targetColumn;
            const newValue = row.sourceValues[mappingIndex];
            const oldValue = next[column] ?? '';
            // When two sources feed one column, the first mapping wins.
            if (newValue === null || newValue === oldValue || changed.has(column)) continue;
            next[column] = newValue;
            changed.add(column);
            changes.push({ targetIndex, timestamp, column, oldValue, newValue });
        }
        if (changed.size > 0) targetRows[targetIndex] = next;
    }

    return changes.length === 0 ? project : { ...project, targetRows, auditLog: [...project.auditLog, ...changes] };
}

export function undoChange(project: Project, logIndex: number): Project {
    const entry = project.auditLog[logIndex];
    if (!entry) return project;
    return {
        ...project,
        targetRows: project.targetRows.map((row, i) =>
            i === entry.targetIndex ? { ...row, [entry.column]: entry.oldValue } : row,
        ),
        auditLog: project.auditLog.filter((_, i) => i !== logIndex),
    };
}

const ID_WORD = /(^|[^\p{L}])(id|email|e-mail|nik|nip|kode|code|sku|no|number|nomor)($|[^\p{L}])/iu;
const isIdHeader = (header: string) => ID_WORD.test(header) || /[a-z](Id|ID)$/.test(header);

export function guessKeys(targetHeaders: string[], sourceHeaders: string[]): { targetKey: string; sourceKey: string } {
    const pairs = targetHeaders.flatMap((targetKey) => {
        const sourceKey = sourceHeaders.find((header) => lettersAndDigits(header) === lettersAndDigits(targetKey));
        return sourceKey ? [{ targetKey, sourceKey }] : [];
    });
    return (
        pairs.find((pair) => isIdHeader(pair.targetKey)) ??
        pairs[0] ?? {
            targetKey: targetHeaders.find(isIdHeader) ?? targetHeaders[0],
            sourceKey: sourceHeaders.find(isIdHeader) ?? sourceHeaders[0],
        }
    );
}

/** Pairs every non-key target column with the first source column that has the same name. */
export function guessMappings(project: Pick<Project, 'targetHeaders' | 'sources'>): ColumnMapping[] {
    return project.targetHeaders.flatMap((targetColumn) => {
        const name = lettersAndDigits(targetColumn);
        for (const source of project.sources) {
            if (targetColumn === source.targetKey) continue;
            const sourceColumn = source.headers.find(
                (header) => header !== source.sourceKey && lettersAndDigits(header) === name,
            );
            if (sourceColumn && name !== '') {
                const mapping: ColumnMapping = { sourceId: source.id, sourceColumn, targetColumn, matchType: 'exact' };
                return [mapping];
            }
        }
        return [];
    });
}
