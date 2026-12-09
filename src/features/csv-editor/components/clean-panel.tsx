'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Engine } from '../lib/engine';
import { CAST_TYPES, isText, type TableOp } from '../lib/operations';
import { ident, str } from '../lib/sql-text';
import type { TableInfo } from '../lib/studio';
import { SelectField } from './table-bar';

type Action =
    | 'trim'
    | 'dedupe'
    | 'remove-empty'
    | 'fill-empty'
    | 'replace'
    | 'case'
    | 'split'
    | 'merge'
    | 'cast'
    | 'rename-column'
    | 'add-column'
    | 'drop-columns';

const ACTIONS: [Action, string][] = [
    ['trim', 'Trim spaces'],
    ['dedupe', 'Remove duplicate rows'],
    ['remove-empty', 'Remove empty rows'],
    ['fill-empty', 'Fill empty cells'],
    ['replace', 'Find and replace'],
    ['case', 'Change case'],
    ['split', 'Split a column'],
    ['merge', 'Merge columns'],
    ['cast', 'Change type'],
    ['rename-column', 'Rename a column'],
    ['add-column', 'Add a column'],
    ['drop-columns', 'Delete columns'],
];

const HELP: Record<Action, string> = {
    trim: 'Removes spaces, tabs and line breaks at the start and end of text cells.',
    dedupe: 'Keeps the first of each set of identical rows. Pick columns to compare only those, for example an email column.',
    'remove-empty':
        'With no columns picked, removes rows where every cell is empty. With columns picked, removes rows where any of them is empty.',
    'fill-empty': 'Fills empty cells with a value, or with the value above (fill down).',
    replace: 'Regular expressions use RE2 syntax; refer to groups as \\1, \\2 in the replacement.',
    case: 'Applies to text columns.',
    split: 'Adds one column per part after the original, which stays.',
    merge: 'Joins the values of the picked columns, in the order shown, into one new column. Empty cells are skipped.',
    cast: 'Values that do not fit the new type become empty. You are told how many before anything is lost for good: undo brings them back.',
    'rename-column': '',
    'add-column': 'Adds an empty column at the end.',
    'drop-columns': '',
};

/** Which actions pick several columns, and whether only text columns make sense. */
const MULTI: Partial<Record<Action, 'any' | 'text'>> = {
    trim: 'text',
    case: 'text',
    replace: 'text',
    dedupe: 'any',
    'remove-empty': 'any',
    merge: 'any',
    'drop-columns': 'any',
};
const SINGLE: Action[] = ['fill-empty', 'split', 'cast', 'rename-column'];

interface CleanPanelProps {
    engine: Engine;
    table: TableInfo;
    onApply: (op: TableOp) => Promise<boolean | undefined>;
    disabled: boolean;
}

export function CleanPanel({ engine, table, onApply, disabled }: CleanPanelProps) {
    const id = useId();
    const [action, setAction] = useState<Action>('trim');
    const [picked, setPicked] = useState<string[]>([]);
    const [columnChoice, setColumn] = useState('');
    const column = table.columns.some((entry) => entry.name === columnChoice)
        ? columnChoice
        : (table.columns[0]?.name ?? '');
    const [text, setText] = useState({
        find: '',
        replacement: '',
        value: '',
        delimiter: ',',
        separator: ' ',
        name: '',
    });
    const [flags, setFlags] = useState({ regex: false, matchCase: false, keep: true });
    const [mode, setMode] = useState<'upper' | 'lower' | 'title'>('title');
    const [fill, setFill] = useState<'value' | 'previous'>('value');
    const [type, setType] = useState<string>('BIGINT');
    const [problem, setProblem] = useState('');

    const multi = MULTI[action];
    const choices = multi === 'text' ? table.columns.filter(isText) : table.columns;

    const build = async (): Promise<TableOp | string> => {
        switch (action) {
            case 'trim':
            case 'case':
            case 'replace': {
                const columns = picked.length > 0 ? picked : choices.map((entry) => entry.name);
                if (columns.length === 0) return 'This table has no text columns.';
                if (action === 'trim') return { kind: 'trim', columns };
                if (action === 'case') return { kind: 'case', columns, mode };
                if (text.find === '') return 'Type what to find.';
                return { kind: 'replace', columns, find: text.find, replacement: text.replacement, ...flags };
            }
            case 'dedupe':
                return { kind: 'dedupe', columns: picked };
            case 'remove-empty':
                return { kind: 'remove-empty', columns: picked };
            case 'drop-columns':
                if (picked.length === 0) return 'Pick the columns to delete.';
                if (picked.length === table.columns.length) return 'Keep at least one column.';
                return { kind: 'drop-columns', columns: picked };
            case 'merge':
                if (picked.length < 2) return 'Pick two or more columns to merge.';
                return {
                    kind: 'merge',
                    columns: table.columns.map((c) => c.name).filter((name) => picked.includes(name)),
                    separator: text.separator,
                    name: text.name.trim() || 'merged',
                    keep: flags.keep,
                };
            case 'fill-empty':
                if (fill === 'value' && text.value === '') return 'Type the value to fill in.';
                return { kind: 'fill-empty', column, fill, value: text.value };
            case 'split': {
                if (text.delimiter === '') return 'Type the character to split on.';
                const [{ parts }] = await engine.rows<{ parts: number | null }>(
                    `SELECT max(len(string_split(CAST(${ident(column)} AS VARCHAR), ${str(text.delimiter)})))::DOUBLE AS parts FROM ${ident(table.name)}`,
                );
                if (!parts || parts < 2) return `No cell in ${column} contains “${text.delimiter}”.`;
                return { kind: 'split', column, delimiter: text.delimiter, parts: Math.min(20, parts) };
            }
            case 'cast':
                return { kind: 'cast', column, type };
            case 'rename-column': {
                const name = text.name.trim();
                if (name === '') return 'Type the new name.';
                if (
                    table.columns.some(
                        (entry) => entry.name.toLowerCase() === name.toLowerCase() && entry.name !== column,
                    )
                ) {
                    return `There is already a column called ${name}.`;
                }
                return { kind: 'rename-column', column, name };
            }
            case 'add-column': {
                const name = text.name.trim();
                if (name === '') return 'Type a name for the new column.';
                if (table.columns.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) {
                    return `There is already a column called ${name}.`;
                }
                return { kind: 'add-column', name, type };
            }
        }
    };

    const apply = async () => {
        setProblem('');
        const op = await build();
        if (typeof op === 'string') {
            setProblem(op);
            return;
        }
        const done = await onApply(op);
        if (done) setPicked([]);
    };

    const nameField = (label: string) => (
        <div className="space-y-1.5">
            <label htmlFor={`${id}-name`} className="block text-sm font-medium text-ink">
                {label}
            </label>
            <input
                id={`${id}-name`}
                value={text.name}
                onChange={(event) => setText({ ...text, name: event.target.value })}
                className="field text-sm"
            />
        </div>
    );

    return (
        <form
            className="space-y-4"
            onSubmit={(event) => {
                event.preventDefault();
                void apply();
            }}
        >
            <SelectField
                label="Action"
                value={action}
                onChange={(value) => {
                    setAction(value as Action);
                    setProblem('');
                }}
                options={ACTIONS}
            />
            {HELP[action] && <p className="text-sm text-gray-600">{HELP[action]}</p>}

            {multi && (
                <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-ink">
                        {action === 'dedupe' || action === 'remove-empty'
                            ? 'Columns to compare (none picked: all)'
                            : multi === 'text'
                              ? 'Text columns (none picked: all)'
                              : 'Columns'}
                    </legend>
                    <div className="max-h-56 space-y-0.5 overflow-y-auto rounded-lg border border-gray-200 p-1">
                        {choices.length === 0 && <p className="p-2 text-sm text-gray-600">No text columns.</p>}
                        {choices.map((entry) => (
                            <label
                                key={entry.name}
                                className={cn(
                                    'flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 text-sm sm:min-h-9',
                                    picked.includes(entry.name) ? 'bg-primary-50' : 'hover:bg-washi',
                                )}
                            >
                                <input
                                    type="checkbox"
                                    checked={picked.includes(entry.name)}
                                    onChange={(event) =>
                                        setPicked(
                                            event.target.checked
                                                ? [...picked, entry.name]
                                                : picked.filter((name) => name !== entry.name),
                                        )
                                    }
                                    className="size-4 accent-[var(--color-solid)]"
                                />
                                <span className="min-w-0 flex-1 truncate text-ink">{entry.name}</span>
                                <span className="font-mono text-xs text-gray-600">{entry.type.toLowerCase()}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            )}

            {SINGLE.includes(action) && (
                <SelectField
                    label="Column"
                    value={column}
                    onChange={setColumn}
                    options={table.columns.map((entry) => [entry.name, `${entry.name} (${entry.type.toLowerCase()})`])}
                />
            )}

            {action === 'replace' && (
                <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label htmlFor={`${id}-find`} className="block text-sm font-medium text-ink">
                                Find
                            </label>
                            <input
                                id={`${id}-find`}
                                value={text.find}
                                onChange={(event) => setText({ ...text, find: event.target.value })}
                                className="field font-mono text-sm"
                                spellCheck={false}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor={`${id}-replace`} className="block text-sm font-medium text-ink">
                                Replace with
                            </label>
                            <input
                                id={`${id}-replace`}
                                value={text.replacement}
                                onChange={(event) => setText({ ...text, replacement: event.target.value })}
                                className="field font-mono text-sm"
                                spellCheck={false}
                            />
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1">
                        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
                            <input
                                type="checkbox"
                                checked={flags.regex}
                                onChange={(event) => setFlags({ ...flags, regex: event.target.checked })}
                                className="size-4 accent-[var(--color-solid)]"
                            />
                            Regular expression
                        </label>
                        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
                            <input
                                type="checkbox"
                                checked={flags.matchCase}
                                onChange={(event) => setFlags({ ...flags, matchCase: event.target.checked })}
                                className="size-4 accent-[var(--color-solid)]"
                            />
                            Match case
                        </label>
                    </div>
                </div>
            )}

            {action === 'case' && (
                <SelectField
                    label="Case"
                    value={mode}
                    onChange={(value) => setMode(value as typeof mode)}
                    options={[
                        ['title', 'Title Case'],
                        ['upper', 'UPPER CASE'],
                        ['lower', 'lower case'],
                    ]}
                />
            )}

            {action === 'fill-empty' && (
                <div className="space-y-3">
                    <SelectField
                        label="Fill with"
                        value={fill}
                        onChange={(value) => setFill(value as typeof fill)}
                        options={[
                            ['value', 'A value'],
                            ['previous', 'The value above (fill down)'],
                        ]}
                    />
                    {fill === 'value' && (
                        <div className="space-y-1.5">
                            <label htmlFor={`${id}-value`} className="block text-sm font-medium text-ink">
                                Value
                            </label>
                            <input
                                id={`${id}-value`}
                                value={text.value}
                                onChange={(event) => setText({ ...text, value: event.target.value })}
                                className="field text-sm"
                            />
                        </div>
                    )}
                </div>
            )}

            {action === 'split' && (
                <div className="space-y-1.5">
                    <label htmlFor={`${id}-delimiter`} className="block text-sm font-medium text-ink">
                        Split on
                    </label>
                    <input
                        id={`${id}-delimiter`}
                        value={text.delimiter}
                        onChange={(event) => setText({ ...text, delimiter: event.target.value })}
                        className="field font-mono text-sm"
                        spellCheck={false}
                    />
                </div>
            )}

            {action === 'merge' && (
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <label htmlFor={`${id}-separator`} className="block text-sm font-medium text-ink">
                            Separator
                        </label>
                        <input
                            id={`${id}-separator`}
                            value={text.separator}
                            onChange={(event) => setText({ ...text, separator: event.target.value })}
                            className="field font-mono text-sm"
                            spellCheck={false}
                        />
                    </div>
                    {nameField('New column name')}
                    <label className="flex min-h-11 items-center gap-2 text-sm text-ink sm:col-span-2">
                        <input
                            type="checkbox"
                            checked={flags.keep}
                            onChange={(event) => setFlags({ ...flags, keep: event.target.checked })}
                            className="size-4 accent-[var(--color-solid)]"
                        />
                        Keep the original columns
                    </label>
                </div>
            )}

            {(action === 'cast' || action === 'add-column') && (
                <SelectField
                    label="Type"
                    value={type}
                    onChange={setType}
                    options={CAST_TYPES.map((entry) => [entry, entry.toLowerCase()])}
                />
            )}
            {action === 'rename-column' && nameField('New name')}
            {action === 'add-column' && nameField('Column name')}

            {problem && (
                <p role="alert" className="text-sm font-medium text-red-700">
                    {problem}
                </p>
            )}
            <Button type="submit" variant="outline" disabled={disabled} className="w-full sm:w-auto">
                Apply to {table.name}
            </Button>
        </form>
    );
}
