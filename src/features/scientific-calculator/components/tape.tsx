'use client';

export interface HistoryEntry {
    id: number;
    expression: string;
    result: string;
}

interface TapeProps {
    history: HistoryEntry[];
    copiedField: string | null;
    onPick: (entry: HistoryEntry) => void;
    onCopy: (text: string, field: string) => void;
    onClear: () => void;
}

/** The paper tape of an adding machine: every calculation, newest first. */
export function Tape({ history, copiedField, onPick, onCopy, onClear }: TapeProps) {
    return (
        <section className="theme-fixed self-start drop-shadow-[0_10px_14px_var(--color-shade)]">
            <div className="receipt-paper text-[#0a1a2a]">
                <h2 className="text-lg font-semibold">History</h2>
                {history.length === 0 ? (
                    <p className="mt-2">Your calculations print here</p>
                ) : (
                    <>
                        <ul className="mt-2 max-h-96 overflow-y-auto">
                            {history.map((entry) => (
                                <li key={entry.id} className="border-b-2 border-dashed border-[#b9b29c] py-1">
                                    <button
                                        type="button"
                                        onClick={() => onPick(entry)}
                                        className="block min-h-11 w-full text-right font-mono hover:underline"
                                    >
                                        <span className="block break-all">{entry.expression}</span>
                                        <span className="block font-semibold break-all">= {entry.result}</span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Copy ${entry.result}`}
                                        onClick={() => onCopy(entry.result, 'h-' + entry.id)}
                                        className="link-action"
                                    >
                                        {copiedField === 'h-' + entry.id ? 'Copied' : 'Copy'}
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <button type="button" onClick={onClear} className="link-action mt-2">
                            Clear history
                        </button>
                    </>
                )}
            </div>
        </section>
    );
}
