import { ident } from './sql-text';

/**
 * One step of undo history. A `swap` keeps the table as it was under a hidden name, and undo or redo
 * swaps the two names, which costs nothing however big the table is. A `sql` step (a cell edit)
 * stores the statement for each direction.
 */
export type HistoryEntry =
    | { kind: 'swap'; label: string; table: string; snapshot: string }
    | { kind: 'sql'; label: string; table: string; undo: string; redo: string };

/** Snapshots kept in memory; the oldest goes first. Each one is a full copy of a table. */
const MAX_SNAPSHOTS = 12;
const MAX_ENTRIES = 200;

export const SNAPSHOT_PREFIX = '__undo_';

const swapSql = (table: string, snapshot: string) => {
    const spare = `${SNAPSHOT_PREFIX}swap`;
    return `ALTER TABLE ${ident(table)} RENAME TO ${ident(spare)}; ALTER TABLE ${ident(snapshot)} RENAME TO ${ident(table)}; ALTER TABLE ${ident(spare)} RENAME TO ${ident(snapshot)};`;
};

export class History {
    private undoStack: HistoryEntry[] = [];
    private redoStack: HistoryEntry[] = [];
    private counter = 0;

    constructor(private readonly run: (sql: string) => Promise<void>) {}

    get canUndo() {
        return this.undoStack.length > 0;
    }
    get canRedo() {
        return this.redoStack.length > 0;
    }
    get nextUndo() {
        return this.undoStack.at(-1)?.label;
    }
    get nextRedo() {
        return this.redoStack.at(-1)?.label;
    }

    /** A fresh hidden table name for a work copy or snapshot. */
    newName(): string {
        this.counter += 1;
        return `${SNAPSHOT_PREFIX}${this.counter}`;
    }

    /**
     * Records a rebuild: `work` already holds the changed copy of `table`. The old table is kept as the
     * snapshot and the copy takes its name.
     */
    async commitSwap(label: string, table: string, work: string): Promise<void> {
        await this.run(
            `ALTER TABLE ${ident(table)} RENAME TO ${ident(`${work}_old`)}; ALTER TABLE ${ident(work)} RENAME TO ${ident(table)};`,
        );
        await this.push({ kind: 'swap', label, table, snapshot: `${work}_old` });
    }

    async commitSql(label: string, table: string, redo: string, undo: string): Promise<void> {
        await this.run(redo);
        await this.push({ kind: 'sql', label, table, undo, redo });
    }

    async undo(): Promise<HistoryEntry | undefined> {
        const entry = this.undoStack.pop();
        if (!entry) return undefined;
        await this.run(entry.kind === 'swap' ? swapSql(entry.table, entry.snapshot) : entry.undo);
        this.redoStack.push(entry);
        return entry;
    }

    async redo(): Promise<HistoryEntry | undefined> {
        const entry = this.redoStack.pop();
        if (!entry) return undefined;
        await this.run(entry.kind === 'swap' ? swapSql(entry.table, entry.snapshot) : entry.redo);
        this.undoStack.push(entry);
        return entry;
    }

    /** Drops every step for `table`, for when it is replaced or removed outside the history. */
    async forget(table: string): Promise<void> {
        const gone = [...this.undoStack, ...this.redoStack].filter((entry) => entry.table === table);
        this.undoStack = this.undoStack.filter((entry) => entry.table !== table);
        this.redoStack = this.redoStack.filter((entry) => entry.table !== table);
        await this.drop(gone);
    }

    /** Follows a table rename made outside the history. */
    rename(from: string, to: string) {
        for (const entry of [...this.undoStack, ...this.redoStack]) {
            if (entry.table === from) entry.table = to;
        }
    }

    async clear(): Promise<void> {
        const gone = [...this.undoStack, ...this.redoStack];
        this.undoStack = [];
        this.redoStack = [];
        await this.drop(gone);
    }

    private async push(entry: HistoryEntry) {
        this.undoStack.push(entry);
        // A new change ends the redo path, so its snapshots are no longer reachable.
        const stale = this.redoStack;
        this.redoStack = [];
        const pruned: HistoryEntry[] = [];
        while (
            this.undoStack.length > MAX_ENTRIES ||
            this.undoStack.filter((step) => step.kind === 'swap').length > MAX_SNAPSHOTS
        ) {
            const oldest = this.undoStack.shift();
            if (oldest) pruned.push(oldest);
        }
        await this.drop([...stale, ...pruned]);
    }

    private async drop(entries: HistoryEntry[]) {
        const snapshots = entries.flatMap((entry) => (entry.kind === 'swap' ? [entry.snapshot] : []));
        if (snapshots.length > 0) {
            await this.run(snapshots.map((name) => `DROP TABLE IF EXISTS ${ident(name)};`).join(' '));
        }
    }
}
